import { NextResponse, type NextRequest } from "next/server";
import { findTest, importQuestions, logAdmin, requireAdmin } from "@/lib/server/admin";
import { MAX_IMAGES, MAX_XLSX_BYTES } from "@/lib/server/question-import";
import { fail } from "@/lib/server/request";

/** Whole upload (Excel file + images): refused before it is read into memory. */
const MAX_UPLOAD_BYTES = 50 * 1024 * 1024;

/**
 * Check or save a question file for one test.
 * multipart/form-data: file (.xlsx), images (any number of image files), save ("1" to store; otherwise only checks).
 */
export async function POST(req: NextRequest, ctx: RouteContext<"/api/admin/tests/[code]/import">) {
  const admin = await requireAdmin(req);
  if (!admin) return fail("Not found.", 404);
  const test = await findTest((await ctx.params).code);
  if (!test) return fail("Test not found.", 404);

  // A missing length (chunked upload) is let through; the per-file limits below still apply.
  const length = Number(req.headers.get("content-length") ?? 0);
  if (length > MAX_UPLOAD_BYTES) return fail("The upload is larger than 50 MB. Send fewer images at a time.", 413);

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return fail("Send the file as a form upload.", 400);
  }
  const file = form.get("file");
  if (!(file instanceof File)) return fail("Choose the question Excel file (.xlsx).", 400);
  if (!/\.xlsx$/i.test(file.name)) return fail("The question file must be an .xlsx file.", 400);
  if (file.size > MAX_XLSX_BYTES) return fail("The Excel file is larger than 5 MB.", 400);
  const data = await file.arrayBuffer();
  // .xlsx files are zip archives: they start with "PK".
  const sig = new Uint8Array(data.slice(0, 2));
  if (sig[0] !== 0x50 || sig[1] !== 0x4b) return fail("This is not a real .xlsx file.", 400);

  const images = form.getAll("images").filter((f): f is File => f instanceof File && f.size > 0);
  if (images.length > MAX_IMAGES) return fail(`Upload at most ${MAX_IMAGES} images at a time.`, 400);
  const uploads = await Promise.all(images.map(async (f) => ({ name: f.name, bytes: new Uint8Array(await f.arrayBuffer()) })));

  const outcome = await importQuestions(test, data, uploads, form.get("save") === "1");
  if (outcome.saved) {
    await logAdmin(admin, outcome.updated ? "questions.correct" : "questions.import", test.code, {
      file: file.name.slice(0, 120),
      questions: outcome.questionCount,
      images: uploads.length,
      status: outcome.status,
      answerChanges: outcome.correction?.answerChanges ?? [],
      otherChanges: outcome.correction?.otherChanges ?? [],
      updated: outcome.updated,
    });
  }
  return NextResponse.json({ ok: true, value: outcome });
}
