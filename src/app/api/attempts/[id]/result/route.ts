import { NextResponse, type NextRequest } from "next/server";
import { fail } from "@/lib/server/request";
import { getSessionStudent } from "@/lib/server/session";
import { loadOwnAttempt, resultSummary } from "@/lib/server/test-engine";

export async function GET(req: NextRequest, ctx: RouteContext<"/api/attempts/[id]/result">) {
  const student = await getSessionStudent(req);
  if (!student) return fail("Please log in.", 401);
  const attempt = await loadOwnAttempt(student, (await ctx.params).id);
  if (!attempt) return fail("Attempt not found.", 404);
  const summary = await resultSummary(attempt);
  if (!summary) return fail("This attempt has not been submitted yet.", 409);
  return NextResponse.json({ ok: true, value: summary }, { headers: { "Cache-Control": "no-store" } });
}
