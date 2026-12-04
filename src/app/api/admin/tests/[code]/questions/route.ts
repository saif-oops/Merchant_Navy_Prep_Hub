import { NextResponse, type NextRequest } from "next/server";
import { adminQuestions, findTest, requireAdmin } from "@/lib/server/admin";
import { fail } from "@/lib/server/request";

/** All questions of a test with answers and solutions, for the admin preview only. */
export async function GET(req: NextRequest, ctx: RouteContext<"/api/admin/tests/[code]/questions">) {
  if (!(await requireAdmin(req))) return fail("Not found.", 404);
  const test = await findTest((await ctx.params).code);
  if (!test) return fail("Test not found.", 404);
  return NextResponse.json({ ok: true, value: await adminQuestions(test.code) }, { headers: { "Cache-Control": "no-store" } });
}
