import { NextResponse, type NextRequest } from "next/server";
import { adminGuard, noStore } from "@/lib/server/admin-guard";
import { adminOrders } from "@/lib/server/admin-panels";

/** ?filter=paid|all|test&page=1 (50 a page) */
export async function GET(req: NextRequest) {
  const denied = await adminGuard(req);
  if (denied) return denied;
  const f = req.nextUrl.searchParams.get("filter");
  const page = Number(req.nextUrl.searchParams.get("page") ?? 1);
  return NextResponse.json({ ok: true, value: await adminOrders(f === "all" ? "all" : f === "test" ? "test" : "paid", page) }, noStore);
}
