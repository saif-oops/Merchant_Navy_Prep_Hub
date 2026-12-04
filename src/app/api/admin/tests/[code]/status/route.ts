import { NextResponse, type NextRequest } from "next/server";
import { findTest, requireAdmin, setTestStatus } from "@/lib/server/admin";
import { fail, readJson } from "@/lib/server/request";

/** Publish ({live: true}) or unpublish ({live: false}) a test. */
export async function POST(req: NextRequest, ctx: RouteContext<"/api/admin/tests/[code]/status">) {
  if (!(await requireAdmin(req))) return fail("Not found.", 404);
  const test = await findTest((await ctx.params).code);
  if (!test) return fail("Test not found.", 404);
  const body = await readJson(req);
  if (typeof body.live !== "boolean") return fail("Invalid request.", 400);
  const res = await setTestStatus(test, body.live);
  if (!res.ok) return fail(res.error, 409);
  return NextResponse.json({ ok: true, value: { status: res.status } });
}
