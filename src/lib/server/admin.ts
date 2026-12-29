import "server-only";
import ExcelJS from "exceljs";
import type { NextRequest } from "next/server";
import type { AdminTestRow } from "@/lib/admin-types";
import type { OptionKey } from "@/lib/test-types";
import { getDb, type StudentDoc } from "./db";
import { checkImages, saveImages, storedImageNames, type UploadImage } from "./media";
import { completenessProblems, MAX_SHEET_ROWS, readQuestionRows, validateRows, type ImportIssue } from "./question-import";
import { adminAllowedHere, getSessionStudent, isAdminPhone } from "./session";
import { scoreAttempt } from "./test-engine";
import type { AttemptDoc, QuestionDoc, TestDoc } from "./test-models";

/**
 * Admin = the stored role AND the phone is still in ADMIN_PHONES, checked on every request,
 * so removing a number from ADMIN_PHONES takes effect at once, even for open sessions.
 * Never admin while the shared test code can log anyone in (except on a developer's own computer).
 */
export function isAdminStudent(student: StudentDoc | null): boolean {
  if (!student || !isAdminPhone(student.phone)) return false;
  // On a developer's own computer (next dev) an admin number is admin even if its login was made in another mode;
  // everywhere else the role saved at login must also say admin.
  if (process.env.NODE_ENV === "development") return true;
  return student.role === "admin" && adminAllowedHere();
}

/** The signed-in admin, or null. Admin routes answer 404 to everyone else so they are not discoverable. */
export async function requireAdmin(req: NextRequest): Promise<StudentDoc | null> {
  const student = await getSessionStudent(req);
  return student && isAdminStudent(student) ? student : null;
}

/**
 * Write one entry to the admin audit trail (admin_log). Never throws: a logging problem must not undo or block the
 * action itself. Never pass passwords or codes in `details`.
 */
export async function logAdmin(admin: StudentDoc, action: string, target: string, details: Record<string, unknown> = {}): Promise<void> {
  try {
    const { adminLog } = await getDb();
    await adminLog.insertOne({ adminId: admin._id, adminPhone: admin.phone, action, target, details, at: new Date() });
  } catch (err) {
    console.error("[admin] audit log not written:", action, target, err instanceof Error ? err.message : err);
  }
}

export async function listAdminTests(): Promise<AdminTestRow[]> {
  const { tests, exams, questions } = await getDb();
  const [all, examDocs, counts] = await Promise.all([
    tests.find({}, { projection: { instructions: 0 } }).sort({ examSlug: 1, access: 1, testNo: 1 }).toArray(),
    exams.find({}, { projection: { slug: 1, name: 1, status: 1 } }).toArray(),
    questions.aggregate<{ _id: string; n: number }>([{ $group: { _id: "$testCode", n: { $sum: 1 } } }]).toArray(),
  ]);
  const examBy = new Map(examDocs.map((e) => [e.slug, e]));
  const countBy = new Map(counts.map((c) => [c._id, c.n]));
  return all.map((t) => ({
    code: t.code,
    title: t.title,
    examSlug: t.examSlug,
    examName: examBy.get(t.examSlug)?.name ?? t.examSlug,
    examActive: examBy.get(t.examSlug)?.status === "active",
    access: t.access,
    status: t.status,
    isDemo: Boolean(t.isDemo),
    totalQuestions: t.totalQuestions,
    questionCount: countBy.get(t.code) ?? 0,
    durationMinutes: t.durationMinutes,
    displayMode: t.displayMode,
  }));
}

export async function findTest(code: string): Promise<TestDoc | null> {
  if (!/^[A-Z0-9-]{3,40}$/.test(code)) return null;
  const { tests } = await getDb();
  return tests.findOne({ code });
}

/* ---------------- template ---------------- */

const COLUMNS = [
  { header: "test_code", key: "test_code", width: 16 },
  { header: "q_no", key: "q_no", width: 7 },
  { header: "subject", key: "subject", width: 22 },
  { header: "topic", key: "topic", width: 20 },
  { header: "difficulty", key: "difficulty", width: 11 },
  { header: "question", key: "question", width: 60 },
  { header: "image", key: "image", width: 22 },
  { header: "option_a", key: "option_a", width: 24 },
  { header: "option_b", key: "option_b", width: 24 },
  { header: "option_c", key: "option_c", width: 24 },
  { header: "option_d", key: "option_d", width: 24 },
  { header: "answer", key: "answer", width: 8 },
  { header: "marks", key: "marks", width: 8 },
  { header: "negative_marks", key: "negative_marks", width: 15 },
  { header: "solution", key: "solution", width: 60 },
  { header: "solution_image", key: "solution_image", width: 22 },
];

/** Excel file for one test: q_no and subject filled in from the pattern, one EXAMPLE row, a Guide sheet. */
export async function buildTemplate(test: TestDoc): Promise<ArrayBuffer> {
  const wb = new ExcelJS.Workbook();
  wb.creator = "Merchant Navy Prep Hub";
  const ws = wb.addWorksheet("Questions", { views: [{ state: "frozen", ySplit: 1 }] });
  ws.columns = COLUMNS;
  const head = ws.getRow(1);
  head.font = { name: "Arial", bold: true, color: { argb: "FFFFFFFF" } };
  head.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF021E4E" } };

  ws.addRow({
    test_code: "EXAMPLE",
    q_no: 0,
    subject: test.sections[0]?.subject ?? "",
    topic: "Kinematics",
    difficulty: "medium",
    question: "A body starts from rest with acceleration $2\\ \\text{m/s}^2$. Its speed after $5$ s is",
    option_a: "$5$ m/s",
    option_b: "$10$ m/s",
    option_c: "$20$ m/s",
    option_d: "$25$ m/s",
    answer: "B",
    solution: "$v = u + at = 0 + 2 \\times 5 = 10$ m/s. Answer: (B).",
  }).font = { name: "Arial", italic: true, color: { argb: "FF46648A" } };

  // One row per question, subjects in pattern order (mixed tests: subject left for the writer).
  const counted = test.sections.every((s) => s.questions !== null);
  const plan: string[] = counted ? test.sections.flatMap((s) => Array.from({ length: s.questions ?? 0 }, () => s.subject)) : [];
  for (let qNo = 1; qNo <= test.totalQuestions; qNo++) {
    ws.addRow({ test_code: test.code, q_no: qNo, subject: plan[qNo - 1] ?? "" });
  }
  ws.eachRow((row, r) => {
    if (r === 1) return;
    row.alignment = { vertical: "top", wrapText: true };
  });
  const yellow = { type: "pattern" as const, pattern: "solid" as const, fgColor: { argb: "FFFFF5C2" } };
  for (let r = 3; r <= test.totalQuestions + 2; r++) {
    for (const c of [4, 5, 6, 7, 8, 9, 10, 11, 12, 15, 16]) ws.getRow(r).getCell(c).fill = yellow;
  }
  for (let r = 3; r <= test.totalQuestions + 2; r++) {
    ws.getRow(r).getCell(12).dataValidation = { type: "list", allowBlank: true, formulae: ['"A,B,C,D"'] };
    ws.getRow(r).getCell(5).dataValidation = { type: "list", allowBlank: true, formulae: ['"easy,medium,hard"'] };
  }

  const guide = wb.addWorksheet("Guide");
  guide.getColumn(1).width = 110;
  const lines = [
    `${test.code} · ${test.title}`,
    `${test.totalQuestions} questions · ${test.durationMinutes} minutes · ${test.displayMode === "sectioned" ? "sectioned" : "mixed"} paper`,
    "",
    "Subjects in this test (write them exactly like this):",
    ...test.sections.map((s) => `  • ${s.subject}${s.questions !== null ? `: ${s.questions} questions` : ""} · +${s.marksCorrect} / −${s.negativeMarks}`),
    "",
    "Fill only the yellow cells. The EXAMPLE row is skipped on upload.",
    "Formulas go between $...$ in LaTeX; chemistry inside \\ce{...}, e.g. $\\ce{H2SO4}$. New line inside a cell: Alt + Enter.",
    "Images: put the file name in 'image' (e.g. IMUCET01_q06.png), or write [img:file.png] inside a question, option or solution.",
    "Upload the images together with this file. Names may use letters, numbers, - and _ only.",
    "answer: one letter A, B, C or D. marks / negative_marks: leave empty to use the pattern; write negatives without a minus.",
    "Every question should have a solution.",
  ];
  lines.forEach((l, i) => {
    const cell = guide.getCell(i + 1, 1);
    cell.value = l;
    cell.font = { name: "Arial", bold: i === 0, size: i === 0 ? 14 : 11 };
  });
  return (await wb.xlsx.writeBuffer()) as ArrayBuffer;
}

/* ---------------- import ---------------- */

export interface ImportOutcome {
  saved: boolean;
  errors: ImportIssue[];
  warnings: ImportIssue[];
  questionCount: number;
  images: string[];
  /** Pattern gaps that still stop the test going live. */
  stillMissing: string[];
  status: TestDoc["status"];
  /** Live test only: what the corrected file changes, and how many attempts it touches. */
  correction: CorrectionPreview | null;
  /** After saving a correction: attempts given the corrected questions and marked again. */
  updated: CorrectionResult | null;
}

export interface CorrectionPreview {
  answerChanges: { qNo: number; from: OptionKey; to: OptionKey }[];
  /** Questions whose text, options, marks, image or solution changed (answer unchanged). */
  otherChanges: number[];
  attempts: number;
}

export interface CorrectionResult {
  attempts: number;
  remarked: number;
  marksChanged: number;
  /** Attempts not updated because a student kept saving at the same moment (5 tries lost the race). */
  skipped: number;
}

const COMPARED: (keyof QuestionDoc)[] = ["text", "image", "options", "marks", "negativeMarks", "solutionText", "solutionImage", "topic", "difficulty"];
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** Check (and with `save`, store) a question file and its images for one test. */
export async function importQuestions(test: TestDoc, file: ArrayBuffer, uploads: UploadImage[], save: boolean): Promise<ImportOutcome> {
  const empty = (errors: ImportIssue[]): ImportOutcome => ({
    saved: false,
    errors,
    warnings: [],
    questionCount: 0,
    images: [],
    stillMissing: [],
    status: test.status,
    correction: null,
    updated: null,
  });
  const live = test.status === "live";
  const { questions, tests, attempts } = await getDb();
  // Once students have taken the test, it takes only corrections, even when unpublished: past attempts are then
  // marked again with the corrected questions instead of keeping scores from the old answer key.
  const taken = live ? 0 : await attempts.countDocuments({ testCode: test.code });
  const correcting = live || taken > 0;

  const imageProblems = checkImages(uploads).map((message) => ({ row: null, message }));
  // Refuse sheets far longer than the test before reading them row by row.
  const { rows, errors: readErrors } = await readQuestionRows(file, Math.min(MAX_SHEET_ROWS, test.totalQuestions + 50));
  if (readErrors.length) return empty([...readErrors, ...imageProblems]);

  const available = new Set([...(await storedImageNames(test.code)), ...uploads.map((u) => u.name)]);
  const result = validateRows(rows, test, available);
  const errors = [...imageProblems, ...result.errors];
  const stillMissing = completenessProblems(test, result.questions);

  // A live test (or one students have already taken) takes only corrections: the same question numbers with the same subjects.
  let correction: CorrectionPreview | null = null;
  if (correcting && !result.errors.length) {
    const current = await questions.find({ testCode: test.code }, { projection: { _id: 0 } }).toArray();
    const byNo = new Map(current.map((q) => [q.qNo, q]));
    const sameSet = current.length === result.questions.length && result.questions.every((q) => byNo.get(q.qNo)?.subject === q.subject);
    if (!sameSet) {
      errors.push({
        row: null,
        message: live
          ? "This test is live, so only corrections are allowed: the same question numbers with the same subjects. To change which questions the test has, unpublish it first."
          : `Students have already taken this test (${taken} attempt${taken === 1 ? "" : "s"}), so only corrections are allowed: the same question numbers with the same subjects. Their attempts are marked again with the corrected questions. For a different set of questions, make a new test.`,
      });
    } else {
      const answerChanges: CorrectionPreview["answerChanges"] = [];
      const otherChanges: number[] = [];
      for (const q of result.questions) {
        const old = byNo.get(q.qNo)!;
        if (old.correctOption !== q.correctOption) answerChanges.push({ qNo: q.qNo, from: old.correctOption, to: q.correctOption });
        else if (COMPARED.some((k) => !same(old[k], q[k]))) otherChanges.push(q.qNo);
      }
      correction = { answerChanges, otherChanges, attempts: await attempts.countDocuments({ testCode: test.code }) };
    }
  }

  const outcome: ImportOutcome = {
    saved: false,
    errors,
    warnings: result.warnings,
    questionCount: result.questions.length,
    images: result.images,
    stillMissing,
    status: test.status,
    correction,
    updated: null,
  };
  if (!save || errors.length) return outcome;

  await saveImages(test.code, uploads);
  if (correcting) {
    // Replace each question in place, so a student starting the test at this moment never sees a half-saved set.
    await questions.bulkWrite(result.questions.map((q) => ({ replaceOne: { filter: { testCode: test.code, qNo: q.qNo }, replacement: q } })));
    return { ...outcome, saved: true, updated: await applyCorrections(test) };
  }
  // Attempts keep their own snapshot of the questions, so replacing the set never changes a running or past attempt.
  await questions.deleteMany({ testCode: test.code });
  if (result.questions.length) await questions.insertMany(result.questions);
  const status: TestDoc["status"] = stillMissing.length ? "draft" : "ready";
  await tests.updateOne({ code: test.code }, { $set: { status } });
  return { ...outcome, saved: true, status };
}

/**
 * Give every attempt of a test the current (corrected) questions, keeping each student's answers and times,
 * and mark the submitted ones again. Reports and dashboards read from the attempt, so they update too.
 */
export async function applyCorrections(test: TestDoc): Promise<CorrectionResult> {
  const { questions, attempts } = await getDb();
  const current = new Map((await questions.find({ testCode: test.code }, { projection: { _id: 0 } }).toArray()).map((q) => [q.qNo, q]));
  const ids = await attempts.find({ testCode: test.code }, { projection: { _id: 1 } }).toArray();
  const out: CorrectionResult = { attempts: ids.length, remarked: 0, marksChanged: 0, skipped: 0 };

  for (const { _id } of ids) {
    let settled = false;
    for (let i = 0; i < 5 && !settled; i++) {
      const a = await attempts.findOne({ _id });
      if (!a) {
        settled = true;
        break;
      }
      const snapshot = a.questionSnapshot.map((q) => {
        const fixed = current.get(q.qNo);
        return fixed && fixed.subject === q.subject ? fixed : q;
      });
      if (same(snapshot, a.questionSnapshot)) {
        settled = true;
        break;
      }
      const set: Partial<AttemptDoc> = { questionSnapshot: snapshot };
      let marksChanged = false;
      if (a.status === "submitted" && a.result) {
        set.result = scoreAttempt({ ...a, questionSnapshot: snapshot }, test, a.submittedAt ?? a.deadlineAt);
        marksChanged = set.result.overall.marks !== a.result.overall.marks;
      }
      // Only if nothing else wrote to the attempt meanwhile (a save or a submit); otherwise read it again.
      const done = await attempts.updateOne({ _id, rev: a.rev }, { $set: set, $inc: { rev: 1 } });
      if (done.modifiedCount === 1) {
        if (set.result) out.remarked++;
        if (marksChanged) out.marksChanged++;
        settled = true;
      }
    }
    if (!settled) out.skipped++;
  }
  if (out.skipped) console.error(`[admin] corrections for ${test.code}: ${out.skipped} attempt(s) skipped (busy); upload the same file again to finish them.`);
  return out;
}

/** Every question of a test with answers, for the admin preview. */
export async function adminQuestions(code: string): Promise<QuestionDoc[]> {
  const { questions } = await getDb();
  return questions.find({ testCode: code }, { projection: { _id: 0 } }).sort({ qNo: 1 }).toArray();
}

/** Publish or unpublish. Publishing needs a complete test whose exam is active. */
export async function setTestStatus(test: TestDoc, live: boolean): Promise<{ ok: true; status: TestDoc["status"] } | { ok: false; error: string }> {
  const { tests, exams, questions } = await getDb();
  if (!live) {
    const qs = await questions.find({ testCode: test.code }, { projection: { qNo: 1, subject: 1 } }).toArray();
    const status: TestDoc["status"] = completenessProblems(test, qs).length ? "draft" : "ready";
    await tests.updateOne({ code: test.code }, { $set: { status } });
    return { ok: true, status };
  }
  const exam = await exams.findOne({ slug: test.examSlug }, { projection: { status: 1 } });
  if (!test.isDemo && exam?.status !== "active") return { ok: false, error: "The exam pattern for this test is still a draft." };
  const qs = await questions.find({ testCode: test.code }, { projection: { qNo: 1, subject: 1 } }).toArray();
  const problems = completenessProblems(test, qs);
  if (problems.length) return { ok: false, error: `Not ready to publish: ${problems.join(" ")}` };
  await tests.updateOne({ code: test.code }, { $set: { status: "live" } });
  return { ok: true, status: "live" };
}
