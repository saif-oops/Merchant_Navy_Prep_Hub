import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Razorpay Standard Checkout, called with fetch (no SDK). Keys come from the environment only:
 * RAZORPAY_KEY_ID (public, starts rzp_test_ or rzp_live_), RAZORPAY_KEY_SECRET and, for webhooks,
 * RAZORPAY_WEBHOOK_SECRET. The secrets never leave the server.
 */
const API = "https://api.razorpay.com/v1";

export class RazorpayError extends Error {
  constructor(
    message: string,
    /** "config": keys missing; "auth": Razorpay refused the keys; "api": any other failure. */
    readonly kind: "config" | "auth" | "api",
  ) {
    super(message);
  }
}

export function razorpayKeys(): { keyId: string; secret: string } | null {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim();
  const secret = process.env.RAZORPAY_KEY_SECRET?.trim();
  return keyId && secret ? { keyId, secret } : null;
}

/** True for rzp_test_ keys: no real money moves. */
export const isTestMode = (keyId: string) => keyId.startsWith("rzp_test_");

async function call<T>(path: string, init: { method: "GET" | "POST"; body?: unknown }): Promise<T> {
  const keys = razorpayKeys();
  if (!keys) throw new RazorpayError("Razorpay keys are not set.", "config");
  let res: Response;
  try {
    res = await fetch(`${API}${path}`, {
      method: init.method,
      headers: {
        Authorization: `Basic ${Buffer.from(`${keys.keyId}:${keys.secret}`).toString("base64")}`,
        ...(init.body ? { "Content-Type": "application/json" } : {}),
      },
      body: init.body ? JSON.stringify(init.body) : undefined,
      signal: AbortSignal.timeout(15_000),
      cache: "no-store",
    });
  } catch (err) {
    throw new RazorpayError(`Could not reach Razorpay: ${String(err)}`, "api");
  }
  const data = (await res.json().catch(() => ({}))) as T & { error?: { description?: string } };
  if (res.status === 401) throw new RazorpayError("Razorpay refused the API keys.", "auth");
  if (!res.ok) throw new RazorpayError(data.error?.description ?? `Razorpay error ${res.status}`, "api");
  return data;
}

export interface RazorpayOrder {
  id: string;
  amount: number;
  currency: string;
  receipt: string;
  status: string;
}

export interface RazorpayPayment {
  id: string;
  order_id: string | null;
  amount: number;
  currency: string;
  /** created, authorized, captured, refunded or failed. */
  status: string;
  /** Paise refunded so far. */
  amount_refunded?: number;
  /** null, "partial" or "full". */
  refund_status?: string | null;
}

export function createRazorpayOrder(amountPaise: number, receipt: string, notes: Record<string, string>): Promise<RazorpayOrder> {
  return call<RazorpayOrder>("/orders", { method: "POST", body: { amount: amountPaise, currency: "INR", receipt, notes } });
}

export function fetchPayment(paymentId: string): Promise<RazorpayPayment> {
  return call<RazorpayPayment>(`/payments/${encodeURIComponent(paymentId)}`, { method: "GET" });
}

/** Capture an authorized payment (most accounts capture automatically; this covers the rest). */
export function capturePayment(paymentId: string, amountPaise: number): Promise<RazorpayPayment> {
  return call<RazorpayPayment>(`/payments/${encodeURIComponent(paymentId)}/capture`, {
    method: "POST",
    body: { amount: amountPaise, currency: "INR" },
  });
}

function sameHex(expected: string, given: string): boolean {
  if (!/^[0-9a-f]+$/i.test(given) || given.length !== expected.length) return false;
  return timingSafeEqual(Buffer.from(expected, "hex"), Buffer.from(given, "hex"));
}

/** Checkout signature: HMAC-SHA256(order_id + "|" + payment_id) with the key secret. */
export function checkoutSignatureValid(orderId: string, paymentId: string, signature: string, secret: string): boolean {
  const expected = createHmac("sha256", secret).update(`${orderId}|${paymentId}`).digest("hex");
  return sameHex(expected, signature);
}

/** Webhook signature: HMAC-SHA256 of the raw request body with the webhook secret. */
export function webhookSignatureValid(rawBody: string, signature: string, secret: string): boolean {
  const expected = createHmac("sha256", secret).update(rawBody).digest("hex");
  return sameHex(expected, signature);
}
