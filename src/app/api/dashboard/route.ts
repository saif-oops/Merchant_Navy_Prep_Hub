import { NextResponse, type NextRequest } from "next/server";
import { buildDashboard } from "@/lib/server/dashboard";
import { fail } from "@/lib/server/request";
import { getSessionStudent } from "@/lib/server/session";

/** The signed-in student's dashboard: test series, free tests, reports and progress. */
export async function GET(req: NextRequest) {
  const student = await getSessionStudent(req);
  if (!student) return fail("Please log in.", 401);
  return NextResponse.json({ ok: true, value: await buildDashboard(student) }, { headers: { "Cache-Control": "no-store" } });
}
