import { NextResponse, type NextRequest } from "next/server";
import { confirmCheckout } from "@/lib/server/orders";
import { fail, readJson, str } from "@/lib/server/request";
import { getSessionStudent, toProfile } from "@/lib/server/session";

/** After Checkout: { razorpay_order_id, razorpay_payment_id, razorpay_signature } → products unlocked. */
export async function POST(req: NextRequest) {
  const student = await getSessionStudent(req);
  if (!student) return fail("Please log in again. Your payment is safe and will show on your dashboard.", 401);
  const body = await readJson(req);
  const result = await confirmCheckout(student, {
    orderId: str(body.razorpay_order_id).slice(0, 64),
    paymentId: str(body.razorpay_payment_id).slice(0, 64),
    signature: str(body.razorpay_signature).slice(0, 128),
  });
  if (!result.ok) return fail(result.error, result.status);
  return NextResponse.json({ ok: true, value: toProfile(result.value) });
}
