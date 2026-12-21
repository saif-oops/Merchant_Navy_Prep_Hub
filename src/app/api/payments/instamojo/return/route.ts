import { NextResponse, type NextRequest } from "next/server";
import { HOUR } from "@/lib/server/auth-routes";
import { confirmInstamojo } from "@/lib/server/orders";
import { reserve } from "@/lib/server/rate-limit";
import { publicOrigin } from "@/lib/server/request";

/**
 * Instamojo sends the student here after the payment page, with ?payment_id=…&payment_status=…&payment_request_id=….
 * We never trust those values: the payment is checked with Instamojo before anything unlocks.
 */
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  const requestId = q.get("payment_request_id")?.trim() ?? "";
  const paymentId = q.get("payment_id")?.trim() ?? "";
  const said = q.get("payment_status");

  let result: Awaited<ReturnType<typeof confirmInstamojo>> = "unknown";
  if (requestId && (await reserve(`im-return:${requestId}`, 30, HOUR))) result = await confirmInstamojo(requestId, paymentId);

  const to = new URL("/dashboard", publicOrigin(req));
  if (result === "paid") to.searchParams.set("paid", "1");
  else {
    to.searchParams.set("tab", "orders");
    // Instamojo said Credit but it is not Completed yet: still being confirmed. Otherwise it did not go through.
    to.searchParams.set("payment", result === "pending" && said === "Credit" ? "pending" : "failed");
  }
  return NextResponse.redirect(to, 303);
}
