import { NextResponse, type NextRequest } from "next/server";
import { listAdminTests, requireAdmin } from "@/lib/server/admin";
import { fail } from "@/lib/server/request";

export async function GET(req: NextRequest) {
  if (!(await requireAdmin(req))) return fail("Not found.", 404);
  return NextResponse.json({ ok: true, value: await listAdminTests() }, { headers: { "Cache-Control": "no-store" } });
}
