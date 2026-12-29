import { NextResponse, type NextRequest } from "next/server";
import { findTest, logAdmin, requireAdmin, setTestStatus } from "@/lib/server/admin";
import { fail, readJson } from "@/lib/server/request";

/** Publish ({live: true}) or unpublish ({live: false}) a test. */
export async function POST(req: NextRequest, ctx: RouteContext<"/api/admin/tests/[code]/status">) {
  const admin = await requireAdmin(req);
  if (!admin) return fail("Not found.", 404);
  const test = await findTest((await ctx.params).code);
  if (!test) return fail("Test not found.", 404);
  const body = await readJson(req);
  if (typeof body.live !== "boolean") return fail("Invalid request.", 400);
  const res = await setTestStatus(test, body.live);
  if (!res.ok) return fail(res.error, 409);
  await logAdmin(admin, body.live ? "test.publish" : "test.unpublish", test.code, { from: test.status, to: res.status });
  return NextResponse.json({ ok: true, value: { status: res.status } });
}
