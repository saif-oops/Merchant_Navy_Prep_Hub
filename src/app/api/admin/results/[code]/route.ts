import { NextResponse, type NextRequest } from "next/server";
import { adminGuard, noStore } from "@/lib/server/admin-guard";
import { adminTestResults } from "@/lib/server/admin-panels";
import { fail } from "@/lib/server/request";

export async function GET(req: NextRequest, ctx: RouteContext<"/api/admin/results/[code]">) {
  const denied = await adminGuard(req);
  if (denied) return denied;
  const { code } = await ctx.params;
  const value = await adminTestResults(code);
  if (!value) return fail("Test not found.", 404);
  return NextResponse.json({ ok: true, value }, noStore);
}
