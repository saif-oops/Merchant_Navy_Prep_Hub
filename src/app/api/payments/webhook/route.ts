import { NextResponse, type NextRequest } from "next/server";
import { confirmFromWebhook } from "@/lib/server/orders";
import { webhookSignatureValid } from "@/lib/server/razorpay";

interface WebhookBody {
  event?: string;
  payload?: {
    payment?: { entity?: { id?: string; order_id?: string; amount?: number; status?: string } };
    order?: { entity?: { id?: string; amount_paid?: number } };
  };
}

/**
 * Razorpay webhook. Set it in Razorpay Dashboard → Webhooks with events payment.captured and order.paid,
 * and the same secret in RAZORPAY_WEBHOOK_SECRET. Unlocks the order even if the student closed the page.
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
  // Always 200 for a valid signature, so Razorpay does not retry events we do not use.
  return NextResponse.json({ ok: true });
}
