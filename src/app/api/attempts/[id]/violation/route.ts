import { NextResponse, type NextRequest } from "next/server";
import { fail, readJson } from "@/lib/server/request";
import { getSessionStudent } from "@/lib/server/session";
import { loadOwnAttempt, recordViolation } from "@/lib/server/test-engine";
import type { ViolationResponse } from "@/lib/test-types";

/**
 * One anti-cheating event (tab switch, leaving full screen, PrintScreen, right-click).
 * The server counts it, ignores duplicates, and submits the attempt when the limit is reached.
 */
export async function POST(req: NextRequest, ctx: RouteContext<"/api/attempts/[id]/violation">) {
  const student = await getSessionStudent(req);
  if (!student) return fail("Please log in.", 401);
  const attempt = await loadOwnAttempt(student, (await ctx.params).id);
  if (!attempt) return fail("Attempt not found.", 404);
  const body = await readJson(req);
  const outcome = await recordViolation(attempt, body.type);
  if (!outcome) return fail("Could not record the warning.", 500);
  const value: ViolationResponse = {
    status: outcome.attempt.status,
    count: outcome.attempt.violations.length,
    max: outcome.max,
    counted: outcome.counted,
  };
  return NextResponse.json({ ok: true, value }, { headers: { "Cache-Control": "no-store" } });
}
