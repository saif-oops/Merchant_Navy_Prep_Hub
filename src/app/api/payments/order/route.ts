import { NextResponse, type NextRequest } from "next/server";
import { HOUR } from "@/lib/server/auth-routes";
import { startOrder } from "@/lib/server/orders";
import { reserve } from "@/lib/server/rate-limit";
import { fail, publicOrigin, readJson } from "@/lib/server/request";
import { getSessionStudent } from "@/lib/server/session";

/** Start checkout: { slugs: string[] } → an order with the active gateway (Instamojo or Razorpay), priced on the server. */
export async function POST(req: NextRequest) {
  const student = await getSessionStudent(req);
  if (!student) return fail("Please log in to pay.", 401);
  if (!(await reserve(`pay-order:${student._id}`, 20, HOUR))) return fail("Too many payment attempts. Please try again in an hour.", 429);
  const body = await readJson(req);
  const result = await startOrder(student, body.slugs, publicOrigin(req));
  if (!result.ok) return fail(result.error, result.status);
  return NextResponse.json({ ok: true, value: result.value }, { headers: { "Cache-Control": "no-store" } });
}
