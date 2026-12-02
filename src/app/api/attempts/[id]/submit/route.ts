import { NextResponse, type NextRequest } from "next/server";
import { fail, readJson } from "@/lib/server/request";
import { getSessionStudent } from "@/lib/server/session";
import { SAVE_GRACE_MS, applySave, loadOwnAttempt, resultSummary, submitAttempt } from "@/lib/server/test-engine";

/** Final save (optional) + submit. The client may only ask for "manual" or "time-up"; the server decides. */
export async function POST(req: NextRequest, ctx: RouteContext<"/api/attempts/[id]/submit">) {
  const student = await getSessionStudent(req);
  if (!student) return fail("Please log in.", 401);
  let attempt = await loadOwnAttempt(student, (await ctx.params).id, SAVE_GRACE_MS);
  if (!attempt) return fail("Attempt not found.", 404);
  const body = await readJson(req);
  if (attempt.status === "in-progress") attempt = await applySave(attempt, body);
  if (attempt?.status === "in-progress") attempt = await submitAttempt(attempt._id, body.reason === "time-up" ? "time-up" : "manual");
  const summary = attempt ? await resultSummary(attempt) : null;
  if (!summary) return fail("Could not submit the test, please try again.", 500);
  return NextResponse.json({ ok: true, value: summary });
}
