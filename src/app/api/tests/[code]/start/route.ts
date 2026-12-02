import { NextResponse, type NextRequest } from "next/server";
import { fail } from "@/lib/server/request";
import { getSessionStudent } from "@/lib/server/session";
import { loadTest, startAttempt } from "@/lib/server/test-engine";

export async function POST(req: NextRequest, ctx: RouteContext<"/api/tests/[code]/start">) {
  const student = await getSessionStudent(req);
  if (!student) return fail("Please log in to take this test.", 401);
  const test = await loadTest((await ctx.params).code);
  if (!test) return fail("Test not found.", 404);
  const res = await startAttempt(student, test);
  if (!res.ok) return NextResponse.json(res, { status: 403 });
  return NextResponse.json({ ok: true, value: { attemptId: res.attemptId } });
}
