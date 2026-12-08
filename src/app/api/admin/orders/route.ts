import { NextResponse, type NextRequest } from "next/server";
import { adminGuard, noStore } from "@/lib/server/admin-guard";
import { adminOrders } from "@/lib/server/admin-panels";

/** ?filter=paid|all|test */
export async function GET(req: NextRequest) {
  const denied = await adminGuard(req);
  if (denied) return denied;
  const f = req.nextUrl.searchParams.get("filter");
  return NextResponse.json({ ok: true, value: await adminOrders(f === "all" ? "all" : f === "test" ? "test" : "paid") }, noStore);
}
