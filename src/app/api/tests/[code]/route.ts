import { NextResponse, type NextRequest } from "next/server";
import { fail } from "@/lib/server/request";
import { getSessionStudent } from "@/lib/server/session";
import { loadTest, testOverview } from "@/lib/server/test-engine";

export async function GET(req: NextRequest, ctx: RouteContext<"/api/tests/[code]">) {
  const student = await getSessionStudent(req);
  if (!student) return fail("Please log in to take this test.", 401);
  const test = await loadTest((await ctx.params).code);
  if (!test) return fail("Test not found.", 404, undefined);
  return NextResponse.json({ ok: true, value: await testOverview(student, test) }, { headers: { "Cache-Control": "no-store" } });
}
