import "server-only";
import { randomBytes } from "node:crypto";
import type { ObjectId } from "mongodb";
import { planCart } from "@/lib/cart-plan";
import { getCartCatalogue } from "@/lib/data";
import type { CheckoutOrder, OrderSummary } from "@/lib/payment-types";
import { getDb, type OrderDoc, type StudentDoc } from "./db";
import {
  capturePayment,
  checkoutSignatureValid,
  createRazorpayOrder,
  fetchPayment,
  isTestMode,
  razorpayKeys,
  RazorpayError,
  type RazorpayPayment,
} from "./razorpay";
import { createPaymentRequest, getPaymentRequest, InstamojoError, instamojoKeys, rupeesToPaise } from "./instamojo";

export type PayResult<T> = { ok: true; value: T } | { ok: false; status: number; error: string };

const PAYMENTS_OFF = "Online payment is not open yet. Please try again later.";

export type PaymentProvider = "instamojo" | "razorpay";

/** Which gateway takes payments: PAYMENT_PROVIDER=razorpay switches back to Razorpay; anything else is Instamojo. */
export function paymentProvider(): PaymentProvider {
  return process.env.PAYMENT_PROVIDER?.trim().toLowerCase() === "razorpay" ? "razorpay" : "instamojo";
}

/**
 * Price the cart on the server and open an order with the active gateway.
 * `origin` is the site's public address, for Instamojo's return and webhook links.
 */
export async function startOrder(student: StudentDoc, slugs: unknown, origin: string): Promise<PayResult<CheckoutOrder>> {
  return paymentProvider() === "razorpay" ? startRazorpayOrder(student, slugs) : startInstamojoOrder(student, slugs, origin);
}

/** Instamojo: make a payment request for the cart and send the student to its payment page. */
async function startInstamojoOrder(student: StudentDoc, slugs: unknown, origin: string): Promise<PayResult<CheckoutOrder>> {
  const keys = instamojoKeys();
  if (!keys) return { ok: false, status: 503, error: PAYMENTS_OFF };
  const plan = planCart(slugs, await getCartCatalogue(), student.purchases);
  if (!plan.ok) return { ok: false, status: 400, error: plan.error };

  const receipt = `mnph_${Date.now().toString(36)}_${randomBytes(4).toString("hex")}`;
  let pr;
  try {
    pr = await createPaymentRequest(keys, {
      amountPaise: plan.amountPaise,
      purpose: "Merchant Navy Prep Hub",
      buyerName: student.name,
      email: student.email,
      phone: student.phone,
      redirectUrl: `${origin}/api/payments/instamojo/return`,
      // Instamojo can only reach a public https address; on localhost the return page alone confirms payments.
      webhookUrl: origin.startsWith("https://") && keys.salt ? `${origin}/api/payments/instamojo/webhook` : null,
    });
  } catch (err) {
    console.error("[pay] instamojo request not created:", err instanceof Error ? err.message : err);
    if (err instanceof InstamojoError && err.kind === "auth") return { ok: false, status: 401, error: "Payment setup problem. Please contact support." };
    // 403: the Instamojo account cannot take payments yet (not activated / payment requests not enabled).
    if (err instanceof InstamojoError && err.message.includes("→ 403")) return { ok: false, status: 503, error: PAYMENTS_OFF };
    return { ok: false, status: 500, error: "Could not start the payment. Please try again." };
  }
  if (!pr.id || !pr.longurl || rupeesToPaise(pr.amount) !== plan.amountPaise) {
    console.error("[pay] instamojo reply not usable:", JSON.stringify({ id: pr.id, longurl: Boolean(pr.longurl), amount: pr.amount, status: pr.status }));
    return { ok: false, status: 500, error: "Could not start the payment. Please try again." };
  }

  const { orders } = await getDb();
  await orders.insertOne({
    studentId: student._id,
    razorpayOrderId: `instamojo_${pr.id}`,
    instamojoRequestId: pr.id,
    source: "instamojo",
    receipt,
    items: plan.items,
    amountPaise: plan.amountPaise,
    currency: "INR",
    status: "created",
    paymentId: null,
    testMode: keys.test,
    createdAt: new Date(),
    paidAt: null,
  });
  return { ok: true, value: { provider: "instamojo", paymentUrl: pr.longurl, amountPaise: plan.amountPaise, items: plan.items, testMode: keys.test } };
}

/**
 * Confirm an Instamojo payment request (from the return page or the webhook): ask Instamojo itself,
 * and unlock only if the request is Completed for exactly the order's amount.
 */
export async function confirmInstamojo(requestId: string, paymentId: string): Promise<"paid" | "pending" | "failed" | "unknown"> {
  const keys = instamojoKeys();
  if (!keys || !requestId) return "unknown";
  const { orders } = await getDb();
  const order = await orders.findOne({ instamojoRequestId: requestId });
  if (!order) return "unknown";
  if (order.status === "paid") return "paid";
  let pr;
  try {
    pr = await getPaymentRequest(keys, requestId);
  } catch (err) {
    console.error("[pay] instamojo check failed:", err instanceof Error ? err.message : err);
    return "pending";
  }
  if (pr.status === "Completed" && rupeesToPaise(pr.amount) === order.amountPaise) {
    const safeId = /^[A-Za-z0-9_-]{4,64}$/.test(paymentId) ? paymentId : requestId;
    await markPaid(order, safeId);
    return "paid";
  }
  return pr.status === "Pending" ? "pending" : "failed";
}

/** Razorpay: price the cart on the server and open a Razorpay order for it. */
async function startRazorpayOrder(student: StudentDoc, slugs: unknown): Promise<PayResult<CheckoutOrder>> {
  const keys = razorpayKeys();
  if (!keys) return { ok: false, status: 503, error: PAYMENTS_OFF };
  const plan = planCart(slugs, await getCartCatalogue(), student.purchases);
  if (!plan.ok) return { ok: false, status: 400, error: plan.error };

  const receipt = `mnph_${Date.now().toString(36)}_${randomBytes(4).toString("hex")}`;
  let rzp;
  try {
    rzp = await createRazorpayOrder(plan.amountPaise, receipt, {
      student_id: String(student._id),
      products: plan.items.map((i) => i.slug).join(",").slice(0, 250),
    });
  } catch (err) {
    console.error("[pay] order not created:", err instanceof Error ? err.message : err);
    if (err instanceof RazorpayError && err.kind === "auth") return { ok: false, status: 401, error: "Payment setup problem. Please contact support." };
    return { ok: false, status: 500, error: "Could not start the payment. Please try again." };
  }
  if (rzp.amount !== plan.amountPaise) return { ok: false, status: 500, error: "Could not start the payment. Please try again." };

  const { orders } = await getDb();
  await orders.insertOne({
    studentId: student._id,
    razorpayOrderId: rzp.id,
    receipt,
    items: plan.items,
    amountPaise: plan.amountPaise,
    currency: "INR",
    status: "created",
    paymentId: null,
    testMode: isTestMode(keys.keyId),
    createdAt: new Date(),
    paidAt: null,
  });
  return {
    ok: true,
    value: {
      provider: "razorpay",
      keyId: keys.keyId,
      razorpayOrderId: rzp.id,
      amountPaise: plan.amountPaise,
      currency: "INR",
      items: plan.items,
      testMode: isTestMode(keys.keyId),
      prefill: { name: student.name, email: student.email, contact: `+91${student.phone}` },
    },
  };
}

/** Check with Razorpay that this payment really paid this order, capturing it if needed. */
async function paymentMatches(order: OrderDoc, paymentId: string): Promise<boolean> {
  let payment: RazorpayPayment = await fetchPayment(paymentId);
  if (payment.order_id !== order.razorpayOrderId || payment.amount !== order.amountPaise || payment.currency !== order.currency) return false;
  if (payment.status === "authorized") {
    try {
      payment = await capturePayment(paymentId, order.amountPaise);
    } catch {
      payment = await fetchPayment(paymentId); // captured meanwhile by the account's auto-capture
    }
  }
  return payment.status === "captured";
}

/**
 * Mark the order paid and give the student the products. Safe to run twice (checkout and webhook):
 * the order changes only once, and adding products uses $addToSet.
 */
async function markPaid(order: OrderDoc & { _id: ObjectId }, paymentId: string): Promise<void> {
  const { orders, students } = await getDb();
  await orders.updateOne({ _id: order._id, status: "created" }, { $set: { status: "paid", paymentId, paidAt: new Date() } });
  const fresh = await orders.findOne({ _id: order._id });
  if (fresh?.status !== "paid") return;
  await students.updateOne({ _id: order.studentId }, { $addToSet: { purchases: { $each: fresh.items.map((i) => i.slug) } } });
}

/** After Checkout succeeds in the browser: check the signature, then the payment itself, then unlock. */
export async function confirmCheckout(
  student: StudentDoc,
  input: { orderId: string; paymentId: string; signature: string },
): Promise<PayResult<StudentDoc>> {
  const keys = razorpayKeys();
  if (!keys) return { ok: false, status: 503, error: PAYMENTS_OFF };
  if (!input.orderId || !input.paymentId || !input.signature) return { ok: false, status: 400, error: "Payment details are missing." };

  const { orders, students } = await getDb();
  const order = await orders.findOne({ razorpayOrderId: input.orderId, studentId: student._id });
  if (!order) return { ok: false, status: 404, error: "We could not find this order." };
  if (!checkoutSignatureValid(input.orderId, input.paymentId, input.signature, keys.secret)) {
    return { ok: false, status: 400, error: "We could not verify this payment. If money was taken, contact support with your payment ID." };
  }

  if (order.status !== "paid") {
    let matches = false;
    try {
      matches = await paymentMatches(order, input.paymentId);
    } catch (err) {
      console.error("[pay] payment check failed:", err instanceof Error ? err.message : err);
      return { ok: false, status: 502, error: "Payment received but not confirmed yet. Refresh your dashboard in a minute." };
    }
    if (!matches) return { ok: false, status: 400, error: "This payment does not match your order. Contact support with your payment ID." };
  }
  await markPaid(order, order.paymentId ?? input.paymentId);
  const updated = await students.findOne({ _id: student._id });
  return { ok: true, value: updated ?? student };
}

/** Razorpay webhook (payment.captured or order.paid): unlock even if the student closed the page. */
export async function confirmFromWebhook(razorpayOrderId: string, paymentId: string, amountPaise: number): Promise<"paid" | "ignored"> {
  const { orders } = await getDb();
  const order = await orders.findOne({ razorpayOrderId });
  if (!order || amountPaise !== order.amountPaise) return "ignored";
  await markPaid(order, order.paymentId ?? paymentId);
  return "paid";
}

export async function listOrders(studentId: ObjectId): Promise<OrderSummary[]> {
  const { orders } = await getDb();
  const list = await orders.find({ studentId }).sort({ createdAt: -1 }).limit(30).toArray();
  return list
    .filter((o) => o.status === "paid" || Date.now() - o.createdAt.getTime() < 24 * 60 * 60 * 1000)
    .map((o) => ({
      id: String(o._id),
      receipt: o.receipt,
      items: o.items,
      amountInr: o.amountPaise / 100,
      status: o.status,
      createdAt: o.createdAt.toISOString(),
      paidAt: o.paidAt ? o.paidAt.toISOString() : null,
      testMode: o.testMode,
    }));
}
