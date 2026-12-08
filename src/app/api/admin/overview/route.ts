import { NextResponse, type NextRequest } from "next/server";
import { adminGuard, noStore } from "@/lib/server/admin-guard";
import { adminOverview } from "@/lib/server/admin-panels";

export async function GET(req: NextRequest) {
  const denied = await adminGuard(req);
  if (denied) return denied;
  const r = req.nextUrl.searchParams.get("range");
  const range = r === "today" || r === "week" || r === "all" ? r : "month";
  return NextResponse.json({ ok: true, value: await adminOverview(range) }, noStore);
}
