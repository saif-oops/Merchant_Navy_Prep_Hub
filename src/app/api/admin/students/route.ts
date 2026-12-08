import { NextResponse, type NextRequest } from "next/server";
import { adminGuard, noStore } from "@/lib/server/admin-guard";
import { adminStudents } from "@/lib/server/admin-panels";

/** ?q=search&page=1&filter=all|buyers */
export async function GET(req: NextRequest) {
  const denied = await adminGuard(req);
  if (denied) return denied;
  const p = req.nextUrl.searchParams;
  const value = await adminStudents(p.get("q") ?? "", Number(p.get("page") ?? 1), p.get("filter") === "buyers" ? "buyers" : "all");
  return NextResponse.json({ ok: true, value }, noStore);
}
