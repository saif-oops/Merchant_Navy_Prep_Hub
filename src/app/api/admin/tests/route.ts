import { NextResponse, type NextRequest } from "next/server";
import { listAdminTests, requireAdmin } from "@/lib/server/admin";
import { getSessionStudent } from "@/lib/server/session";
import { fail } from "@/lib/server/request";

export async function GET(req: NextRequest) {
  if (!(await requireAdmin(req))) {
    // Logged out: 401 so the admin screen can send the visitor to the login page. Logged in, not admin: 404.
    return (await getSessionStudent(req)) ? fail("Not found.", 404) : fail("Not logged in.", 401);
  }
  return NextResponse.json({ ok: true, value: await listAdminTests() }, { headers: { "Cache-Control": "no-store" } });
}
