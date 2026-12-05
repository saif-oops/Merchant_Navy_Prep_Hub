import { type NextRequest } from "next/server";
import { getDb } from "@/lib/server/db";
import { fail } from "@/lib/server/request";
import { getSessionStudent } from "@/lib/server/session";
import { loadImage } from "@/lib/server/media";
import { hasAccess, loadTest } from "@/lib/server/test-engine";
import { findTest, isAdminStudent } from "@/lib/server/admin";

/**
 * Question images for students with access; solution images only after they submitted an attempt.
 * Admins see every image of any test (for the preview before publishing).
 */
export async function GET(req: NextRequest, ctx: RouteContext<"/api/test-media/[code]/[file]">) {
  const { code, file } = await ctx.params;
  const ext = /^[\w-]+\.(png|jpe?g|webp|gif|svg)$/i.exec(file)?.[1]?.toLowerCase();
  if (!ext) return fail("Not found.", 404);
  const student = await getSessionStudent(req);
  if (!student) return fail("Please log in.", 401);
  const isAdmin = isAdminStudent(student);
  if (isAdmin) {
    if (!(await findTest(code))) return fail("Not found.", 404);
  } else {
    const test = await loadTest(code);
    if (!test || !(await hasAccess(student, test))) return fail("Not found.", 404);
  }

  const { questions, attempts } = await getDb();
  const tag = `[img:${file}]`;
  const asQuestion = await questions.findOne({
    testCode: code,
    $or: [{ image: file }, { text: { $regex: escape(tag) } }, ...["A", "B", "C", "D"].map((k) => ({ [`options.${k}`]: { $regex: escape(tag) } }))],
  });
  if (!asQuestion && !isAdmin) {
    const asSolution = await questions.findOne({ testCode: code, $or: [{ solutionImage: file }, { solutionText: { $regex: escape(tag) } }] });
    const submitted = asSolution && (await attempts.findOne({ studentId: student._id, testCode: code, status: "submitted" }, { projection: { _id: 1 } }));
    if (!submitted) return fail("Not found.", 404);
  }
  const image = await loadImage(code, file);
  if (!image) return fail("Not found.", 404);
  return new Response(new Uint8Array(image.bytes), {
    headers: {
      "Content-Type": image.contentType,
      "Cache-Control": "private, no-store",
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

function escape(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
