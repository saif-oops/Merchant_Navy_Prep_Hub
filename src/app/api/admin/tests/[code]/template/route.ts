import { type NextRequest } from "next/server";
import { buildTemplate, findTest, requireAdmin } from "@/lib/server/admin";
import { fail } from "@/lib/server/request";

/** Download the question Excel template for one test. */
export async function GET(req: NextRequest, ctx: RouteContext<"/api/admin/tests/[code]/template">) {
  if (!(await requireAdmin(req))) return fail("Not found.", 404);
  const test = await findTest((await ctx.params).code);
  if (!test) return fail("Test not found.", 404);
  const data = await buildTemplate(test);
  return new Response(data, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${test.code}_questions.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
}
