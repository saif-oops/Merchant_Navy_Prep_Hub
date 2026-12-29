import { NextResponse, type NextRequest } from "next/server";
import { confirmFromWebhook, refundFromWebhook } from "@/lib/server/orders";
import { fetchPayment, webhookSignatureValid } from "@/lib/server/razorpay";

interface WebhookBody {
  event?: string;
  payload?: {
    payment?: {
      entity?: { id?: string; order_id?: string; amount?: number; status?: string; amount_refunded?: number; refund_status?: string | null };
    };
    order?: { entity?: { id?: string; amount_paid?: number } };
    refund?: { entity?: { id?: string; payment_id?: string; amount?: number } };
  };
}

/**
 * Razorpay webhook. Set it in Razorpay Dashboard → Webhooks with events payment.captured, order.paid and
 * refund.processed, and the same secret in RAZORPAY_WEBHOOK_SECRET. Unlocks the order even if the student closed
 * the page, and takes access away again when the payment is fully refunded.
 */
export async function POST(req: NextRequest) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim();
  if (!secret) return NextResponse.json({ ok: false, error: "Webhook not set up." }, { status: 503 });
  const raw = await req.text();
  if (raw.length > 100_000) return NextResponse.json({ ok: false }, { status: 413 });
  if (!webhookSignatureValid(raw, req.headers.get("x-razorpay-signature") ?? "", secret)) {
    return NextResponse.json({ ok: false, error: "Bad signature." }, { status: 400 });
  }
  let body: WebhookBody;
  try {
    body = JSON.parse(raw) as WebhookBody;
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  const payment = body.payload?.payment?.entity;
  if ((body.event === "payment.captured" || body.event === "order.paid") && payment?.id && payment.order_id && typeof payment.amount === "number") {
    if (body.event === "payment.captured" || payment.status === "captured") {
      await confirmFromWebhook(payment.order_id, payment.id, payment.amount);
    }
  }
  if (body.event === "refund.processed" || body.event === "payment.refunded") {
    const refund = body.payload?.refund?.entity;
    const paymentId = payment?.id ?? refund?.payment_id;
    if (paymentId) {
      let orderId = payment?.order_id ?? null;
      let full = payment ? fullyRefunded(payment) : null;
      if (full === null || !orderId) {
        // The refund event may come without the payment: ask Razorpay for it.
        try {
          const p = await fetchPayment(paymentId);
          orderId = p.order_id;
          full = fullyRefunded(p);
        } catch (err) {
          console.error("[pay] refund webhook: payment lookup failed:", err instanceof Error ? err.message : err);
          return NextResponse.json({ ok: false }, { status: 502 }); // Razorpay retries later
        }
      }
      await refundFromWebhook({ razorpayOrderId: orderId, paymentId, refundId: refund?.id ?? null, fullyRefunded: full ?? false });
    }
  }
  // Always 200 for a valid signature, so Razorpay does not retry events we do not use.
  return NextResponse.json({ ok: true });
}

/** Fully refunded, partly refunded (false), or not known from these fields (null). */
function fullyRefunded(p: { amount?: number; status?: string; amount_refunded?: number; refund_status?: string | null }): boolean | null {
  if (p.refund_status === "full" || p.status === "refunded") return true;
  if (typeof p.amount === "number" && typeof p.amount_refunded === "number") return p.amount_refunded >= p.amount;
  if (p.refund_status === "partial") return false;
  return null;
}
