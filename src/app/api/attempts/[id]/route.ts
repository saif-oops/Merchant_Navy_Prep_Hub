import { NextResponse, type NextRequest } from "next/server";
import { fail } from "@/lib/server/request";
import { getSessionStudent } from "@/lib/server/session";
import { attemptView, loadOwnAttempt } from "@/lib/server/test-engine";

/** The attempt for the test screen, without correct answers or solutions. */
export async function GET(req: NextRequest, ctx: RouteContext<"/api/attempts/[id]">) {
  const student = await getSessionStudent(req);
  if (!student) return fail("Please log in.", 401);
  const attempt = await loadOwnAttempt(student, (await ctx.params).id);
  if (!attempt) return fail("Attempt not found.", 404);
  return NextResponse.json({ ok: true, value: await attemptView(attempt, student) }, { headers: { "Cache-Control": "no-store" } });
}
