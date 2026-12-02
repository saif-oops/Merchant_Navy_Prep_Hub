import { NextResponse, type NextRequest } from "next/server";
import { fail } from "@/lib/server/request";
import { buildReport } from "@/lib/server/report";
import { getSessionStudent } from "@/lib/server/session";
import { loadOwnAttempt } from "@/lib/server/test-engine";

/** Performance report for the student's own submitted attempt. Free reports never include the locked parts. */
export async function GET(req: NextRequest, ctx: RouteContext<"/api/attempts/[id]/report">) {
  const student = await getSessionStudent(req);
  if (!student) return fail("Please log in.", 401);
  const attempt = await loadOwnAttempt(student, (await ctx.params).id);
  if (!attempt) return fail("Report not found.", 404);
  if (attempt.status !== "submitted") return fail("This test is still in progress.", 409, "in-progress");
  const report = await buildReport(attempt, student);
  if (!report) return fail("Could not build the report.", 500);
  return NextResponse.json({ ok: true, value: report }, { headers: { "Cache-Control": "no-store" } });
}
