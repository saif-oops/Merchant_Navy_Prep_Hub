import { NextResponse, type NextRequest } from "next/server";
import { fail, readJson } from "@/lib/server/request";
import { getSessionStudent } from "@/lib/server/session";
import { SAVE_GRACE_MS, applySave, loadOwnAttempt } from "@/lib/server/test-engine";

export async function POST(req: NextRequest, ctx: RouteContext<"/api/attempts/[id]/save">) {
  const student = await getSessionStudent(req);
  if (!student) return fail("Please log in.", 401);
  const attempt = await loadOwnAttempt(student, (await ctx.params).id, SAVE_GRACE_MS);
  if (!attempt) return fail("Attempt not found.", 404);
  const saved = await applySave(attempt, await readJson(req));
  return NextResponse.json({
    ok: true,
    value: { status: saved?.status ?? "submitted", serverNow: new Date().toISOString(), deadlineAt: attempt.deadlineAt.toISOString() },
  });
}
