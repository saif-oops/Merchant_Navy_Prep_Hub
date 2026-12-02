import { NextResponse, type NextRequest } from "next/server";
import { fail } from "@/lib/server/request";
import { getSessionStudent, toProfile } from "@/lib/server/session";

export async function GET(req: NextRequest) {
  const student = await getSessionStudent(req);
  if (!student) return fail("Not logged in.", 401);
  return NextResponse.json({ ok: true, value: toProfile(student) }, { headers: { "Cache-Control": "no-store" } });
}
