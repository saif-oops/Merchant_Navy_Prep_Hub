import { NextResponse, type NextRequest } from "next/server";
import { webhookMacValid } from "@/lib/server/instamojo";
import { confirmInstamojo } from "@/lib/server/orders";

/**
 * Instamojo webhook: a form POST after each payment, signed with the account's private salt
 * (INSTAMOJO_PRIVATE_SALT). Unlocks the order even if the student closed the page before returning.
 * The address is sent with each payment request, so nothing has to be set in the Instamojo dashboard.
 */
export async function POST(req: NextRequest) {
  const salt = process.env.INSTAMOJO_PRIVATE_SALT?.trim();
  if (!salt) return NextResponse.json({ ok: false, error: "Webhook not set up." }, { status: 503 });

  const raw = await req.text();
  if (raw.length > 20_000) return NextResponse.json({ ok: false }, { status: 413 });
  const fields: Record<string, string> = {};
  for (const [k, v] of new URLSearchParams(raw)) fields[k] = v;

  if (!webhookMacValid(fields, salt)) return NextResponse.json({ ok: false, error: "Bad signature." }, { status: 400 });
  if (fields.status === "Credit" && fields.payment_request_id) {
    await confirmInstamojo(fields.payment_request_id, fields.payment_id ?? "");
  }
  // Refunds: Instamojo's payment webhook only reports "Credit" or "Failed" for a payment; it sends nothing when a
  // payment is refunded later (there is no refund status or field in this payload). So a refund made in the Instamojo
  // dashboard does NOT take access away here: remove the series from the student in /admin → Students.
  // Always 200 for a valid signature, so Instamojo does not keep retrying.
  return NextResponse.json({ ok: true });
}
