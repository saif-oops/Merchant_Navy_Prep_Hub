import { readFile } from "node:fs/promises";
import path from "node:path";
import { type NextRequest } from "next/server";
import { getDb } from "@/lib/server/db";
import { fail } from "@/lib/server/request";
import { getSessionStudent } from "@/lib/server/session";
import { hasAccess, loadTest } from "@/lib/server/test-engine";

const TYPES: Record<string, string> = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp", gif: "image/gif", svg: "image/svg+xml" };

/** Question images for students with access; solution images only after they submitted an attempt. */
export async function GET(req: NextRequest, ctx: RouteContext<"/api/test-media/[code]/[file]">) {
  const { code, file } = await ctx.params;
  const ext = /^[\w-]+\.(png|jpe?g|webp|gif|svg)$/i.exec(file)?.[1]?.toLowerCase();
  if (!ext) return fail("Not found.", 404);
  const student = await getSessionStudent(req);
  if (!student) return fail("Please log in.", 401);
  const test = await loadTest(code);
  if (!test || !(await hasAccess(student, test))) return fail("Not found.", 404);

  const { questions, attempts } = await getDb();
  const tag = `[img:${file}]`;
  const asQuestion = await questions.findOne({
    testCode: code,
    $or: [{ image: file }, { text: { $regex: escape(tag) } }, ...["A", "B", "C", "D"].map((k) => ({ [`options.${k}`]: { $regex: escape(tag) } }))],
  });
  if (!asQuestion) {
    const asSolution = await questions.findOne({ testCode: code, $or: [{ solutionImage: file }, { solutionText: { $regex: escape(tag) } }] });
    const submitted = asSolution && (await attempts.findOne({ studentId: student._id, testCode: code, status: "submitted" }, { projection: { _id: 1 } }));
    if (!submitted) return fail("Not found.", 404);
  }
  try {
    const data = await readFile(path.join(process.cwd(), "content", "test-media", code, file));
    return new Response(new Uint8Array(data), {
      headers: {
        "Content-Type": TYPES[ext],
        "Cache-Control": "private, no-store",
        "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return fail("Not found.", 404);
  }
}

function escape(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
