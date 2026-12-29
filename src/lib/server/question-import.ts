import "server-only";
import ExcelJS from "exceljs";
import katex from "katex";
import "katex/contrib/mhchem";
import type { QuestionDoc, TestDoc } from "./test-models";
import { OPTION_KEYS, type OptionKey } from "@/lib/test-types";

/**
 * Reads the "Questions" sheet of the question Excel file and checks every row against the test it is
 * meant for. Rules match the question-writing guide: exact subject names, LaTeX between $...$,
 * chemistry in \ce{...}, images as file names or [img:file.png], answer letter A–D, rows starting
 * with "EXAMPLE" skipped. Nothing is saved here.
 */

export const MAX_XLSX_BYTES = 5 * 1024 * 1024;
export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
export const MAX_IMAGES = 300;
/** Hard cap on rows in the question sheet; a test never has this many questions. */
export const MAX_SHEET_ROWS = 2000;
export const IMAGE_NAME = /^[\w-]+\.(png|jpe?g|webp|gif|svg)$/i;
const IMG_TOKEN = /\[img:([^\]\s]+)\]/gi;

export interface ImportIssue {
  /** Excel row number, or null for problems about the whole file. */
  row: number | null;
  message: string;
}

export interface RawRow {
  row: number;
  cells: Partial<Record<Field, string>>;
}

export interface ImportResult {
  questions: QuestionDoc[];
  errors: ImportIssue[];
  warnings: ImportIssue[];
  /** Every image file the questions refer to. */
  images: string[];
}

type Field =
  | "test_code"
  | "q_no"
  | "subject"
  | "topic"
  | "difficulty"
  | "text"
  | "image"
  | "A"
  | "B"
  | "C"
  | "D"
  | "answer"
  | "marks"
  | "negative"
  | "solution"
  | "solution_image";

/** Accepted header names (compared lower-case, with spaces, dots and dashes as underscores). */
const HEADERS: Record<Field, string[]> = {
  test_code: ["test_code", "test", "code"],
  q_no: ["q_no", "qno", "question_no", "question_number", "q_number", "no"],
  subject: ["subject", "section"],
  topic: ["topic", "chapter"],
  difficulty: ["difficulty", "level"],
  text: ["question", "question_text", "text", "question_statement"],
  image: ["image", "question_image", "image_file", "diagram"],
  A: ["option_a", "a", "opt_a", "option_1"],
  B: ["option_b", "b", "opt_b", "option_2"],
  C: ["option_c", "c", "opt_c", "option_3"],
  D: ["option_d", "d", "opt_d", "option_4"],
  answer: ["answer", "correct", "correct_option", "correct_answer", "answer_key", "key"],
  marks: ["marks", "marks_correct", "marks_override", "correct_marks", "plus_marks"],
  negative: ["negative", "negative_marks", "negative_override", "minus_marks"],
  solution: ["solution", "solution_text", "explanation"],
  solution_image: ["solution_image", "solution_img"],
};

const norm = (h: string) => h.trim().toLowerCase().replace(/[\s.\-/]+/g, "_").replace(/[()]/g, "");

/** Plain text of any Excel cell value (rich text, formula results, numbers, dates, links). */
export function cellText(v: ExcelJS.CellValue | undefined): string {
  if (v === null || v === undefined) return "";
  if (typeof v === "string") return v.replace(/\r\n?/g, "\n").trim();
  if (typeof v === "number" || typeof v === "boolean") return String(v);
  if (v instanceof Date) return v.toISOString();
  if (typeof v === "object") {
    if ("richText" in v && Array.isArray(v.richText)) return v.richText.map((r) => r.text).join("").replace(/\r\n?/g, "\n").trim();
    if ("result" in v) return cellText(v.result as ExcelJS.CellValue);
    if ("text" in v && typeof v.text === "string") return v.text.trim();
  }
  return "";
}

/** Rows of the Questions sheet (or the first sheet), keyed by field. */
export async function readQuestionRows(data: ArrayBuffer, maxRows = MAX_SHEET_ROWS): Promise<{ rows: RawRow[]; errors: ImportIssue[] }> {
  const wb = new ExcelJS.Workbook();
  try {
    await wb.xlsx.load(data as never);
  } catch {
    return { rows: [], errors: [{ row: null, message: "This is not a readable .xlsx file. Save it from Excel as .xlsx and try again." }] };
  }
  const sheet = wb.worksheets.find((s) => norm(s.name) === "questions") ?? wb.worksheets[0];
  if (!sheet) return { rows: [], errors: [{ row: null, message: "The file has no sheets." }] };

  // The header row is the first row that has a question-number column.
  let headerRow = 0;
  const columns = new Map<number, Field>();
  for (let r = 1; r <= Math.min(sheet.rowCount, 15) && !headerRow; r++) {
    const found = new Map<number, Field>();
    sheet.getRow(r).eachCell((cell, col) => {
      const h = norm(cellText(cell.value));
      const field = (Object.keys(HEADERS) as Field[]).find((f) => HEADERS[f].includes(h));
      if (field && ![...found.values()].includes(field)) found.set(col, field);
    });
    if ([...found.values()].includes("q_no")) {
      headerRow = r;
      found.forEach((f, c) => columns.set(c, f));
    }
  }
  if (!headerRow) {
    return { rows: [], errors: [{ row: null, message: `No header row found in sheet "${sheet.name}". It needs a "q_no" column (download the template for this test).` }] };
  }
  const missing = (["q_no", "subject", "text", "A", "B", "C", "D", "answer"] as Field[]).filter((f) => ![...columns.values()].includes(f));
  if (missing.length) {
    return { rows: [], errors: [{ row: headerRow, message: `Missing column(s): ${missing.join(", ")}.` }] };
  }

  // Junk files with huge row counts are refused before the row-by-row loop (+1 for the EXAMPLE row).
  const limit = Math.min(Math.max(1, maxRows), MAX_SHEET_ROWS) + 1;
  if (sheet.rowCount - headerRow > limit) {
    return {
      rows: [],
      errors: [{ row: null, message: `The sheet "${sheet.name}" has ${sheet.rowCount - headerRow} rows below the header; this test needs at most ${limit}. Delete the extra rows and try again.` }],
    };
  }

  const rows: RawRow[] = [];
  for (let r = headerRow + 1; r <= sheet.rowCount; r++) {
    const cells: RawRow["cells"] = {};
    columns.forEach((field, col) => {
      const t = cellText(sheet.getRow(r).getCell(col).value);
      if (t) cells[field] = t;
    });
    if (Object.keys(cells).length) rows.push({ row: r, cells });
  }
  return { rows, errors: [] };
}

/** Problems in the LaTeX of one cell, or null. */
export function formulaProblem(text: string): string | null {
  const unescaped = text.replace(/\\\$/g, "");
  if ((unescaped.match(/\$/g)?.length ?? 0) % 2) return "has an odd number of $ signs (each formula needs an opening and a closing $)";
  for (const m of unescaped.matchAll(/\$([^$]+)\$/g)) {
    try {
      katex.renderToString(m[1], { throwOnError: true, output: "html" });
    } catch (err) {
      const why = err instanceof Error ? err.message.replace(/^KaTeX parse error:\s*/, "") : "cannot be read";
      return `formula $${m[1].slice(0, 40)}$ has an error: ${why.slice(0, 120)}`;
    }
  }
  return null;
}

function imagesIn(text: string): string[] {
  return [...text.matchAll(IMG_TOKEN)].map((m) => m[1]);
}

function answerLetter(raw: string): OptionKey | null {
  const s = raw.trim().toUpperCase().replace(/^OPTION\s*/, "").replace(/[().\s]/g, "");
  return (OPTION_KEYS as readonly string[]).includes(s) ? (s as OptionKey) : null;
}

const DIFFICULTY: Record<string, QuestionDoc["difficulty"]> = { easy: "easy", e: "easy", medium: "medium", m: "medium", moderate: "medium", hard: "hard", h: "hard", difficult: "hard" };

/**
 * Check rows against the test. `stored` are image names already saved for this test, `uploaded`
 * the ones sent with this file; every image a question uses must be in one of them.
 */
export function validateRows(
  rows: RawRow[],
  test: Pick<TestDoc, "code" | "totalQuestions" | "displayMode" | "sections">,
  available: Set<string>,
): ImportResult {
  const errors: ImportIssue[] = [];
  const warnings: ImportIssue[] = [];
  const questions: QuestionDoc[] = [];
  const images = new Set<string>();
  const seen = new Map<number, number>();
  const sections = new Map(test.sections.map((s) => [s.subject, s]));
  const subjectByLower = new Map(test.sections.map((s) => [s.subject.toLowerCase(), s.subject]));

  for (const { row, cells } of rows) {
    const first = Object.values(cells)[0] ?? "";
    if (/^example/i.test(first) || /^example/i.test(cells.test_code ?? "")) continue;
    const err = (message: string) => errors.push({ row, message });
    const before = errors.length;

    if (cells.test_code && cells.test_code.toUpperCase() !== test.code) err(`test_code is "${cells.test_code}", but this file is being uploaded for ${test.code}.`);

    const qNo = Number(cells.q_no);
    if (!cells.q_no || !Number.isInteger(qNo) || qNo < 1) err("q_no must be a whole number starting at 1.");
    else if (qNo > test.totalQuestions) err(`q_no ${qNo} is more than the ${test.totalQuestions} questions in this test.`);
    else if (seen.has(qNo)) err(`q_no ${qNo} is used twice (also on row ${seen.get(qNo)}).`);
    else seen.set(qNo, row);

    let subject = cells.subject ?? "";
    if (!subject) err("subject is empty.");
    else if (!sections.has(subject)) {
      const fixed = subjectByLower.get(subject.toLowerCase());
      if (fixed) err(`subject must be written exactly as "${fixed}".`);
      else err(`subject "${subject}" is not in this test. Use one of: ${[...sections.keys()].join(", ")}.`);
      subject = "";
    }

    const text = cells.text ?? "";
    if (!text) err("question text is empty.");
    const options = {} as Record<OptionKey, string>;
    for (const k of OPTION_KEYS) {
      options[k] = cells[k] ?? "";
      if (!options[k]) err(`option ${k} is empty.`);
    }
    const correct = answerLetter(cells.answer ?? "");
    if (!correct) err(`answer must be one letter: A, B, C or D${cells.answer ? ` (found "${cells.answer}")` : ""}.`);

    let difficulty: QuestionDoc["difficulty"] = null;
    if (cells.difficulty) {
      difficulty = DIFFICULTY[cells.difficulty.toLowerCase()] ?? null;
      if (!difficulty) err(`difficulty must be easy, medium or hard (found "${cells.difficulty}").`);
    }

    const section = sections.get(subject);
    const number = (raw: string | undefined, fallback: number, label: string) => {
      if (!raw) return fallback;
      const n = Number(raw);
      if (!Number.isFinite(n)) {
        err(`${label} must be a number (found "${raw}").`);
        return fallback;
      }
      if (n < 0) warnings.push({ row, message: `${label} is written as ${raw}; it is used as ${Math.abs(n)} (write it without a minus).` });
      return Math.abs(n);
    };
    const marks = number(cells.marks, section?.marksCorrect ?? 1, "marks");
    const negativeMarks = number(cells.negative, section?.negativeMarks ?? 0, "negative marks");

    const fields: [string, string | undefined][] = [["question", text], ...OPTION_KEYS.map((k) => [`option ${k}`, options[k]] as [string, string]), ["solution", cells.solution]];
    for (const [label, value] of fields) {
      if (!value) continue;
      const problem = formulaProblem(value);
      if (problem) err(`${label} ${problem}.`);
      imagesIn(value).forEach((f) => images.add(f));
    }
    for (const [label, file] of [["image", cells.image], ["solution_image", cells.solution_image]] as const) {
      if (!file) continue;
      if (!IMAGE_NAME.test(file)) err(`${label} "${file}" is not a valid file name (letters, numbers, - and _, then .png, .jpg, .webp, .gif or .svg).`);
      else images.add(file);
    }
    if (!cells.solution && !cells.solution_image) warnings.push({ row, message: "no solution given." });

    if (errors.length === before && correct) {
      questions.push({
        testCode: test.code,
        qNo,
        subject,
        topic: cells.topic ?? null,
        difficulty,
        text,
        image: cells.image ?? null,
        options,
        correctOption: correct,
        marks,
        negativeMarks,
        solutionText: cells.solution ?? null,
        solutionImage: cells.solution_image ?? null,
      });
    }
  }

  for (const file of images) {
    if (!IMAGE_NAME.test(file)) errors.push({ row: null, message: `Image "[img:${file}]" has an invalid file name.` });
    else if (!available.has(file)) errors.push({ row: null, message: `Image ${file} is used by a question but was not uploaded.` });
  }
  if (rows.length && !questions.length && !errors.length) errors.push({ row: null, message: "No question rows found (rows starting with EXAMPLE are skipped)." });

  questions.sort((a, b) => a.qNo - b.qNo);
  warnings.push(...completenessProblems(test, questions).map((message) => ({ row: null, message })));
  return { questions, errors, warnings, images: [...images].sort() };
}

/** What still stops the test from going live (empty when it can be published). */
export function completenessProblems(test: Pick<TestDoc, "totalQuestions" | "displayMode" | "sections">, questions: Pick<QuestionDoc, "qNo" | "subject">[]): string[] {
  const problems: string[] = [];
  const have = new Set(questions.map((q) => q.qNo));
  const missing = Array.from({ length: test.totalQuestions }, (_, i) => i + 1).filter((n) => !have.has(n));
  if (missing.length) {
    const list = missing.slice(0, 12).join(", ") + (missing.length > 12 ? ` and ${missing.length - 12} more` : "");
    problems.push(`${questions.length} of ${test.totalQuestions} questions. Missing q_no: ${list}.`);
  }
  for (const s of test.sections) {
    if (s.questions === null) continue;
    const n = questions.filter((q) => q.subject === s.subject).length;
    if (n !== s.questions) problems.push(`${s.subject} has ${n} questions; the pattern needs ${s.questions}.`);
  }
  return problems;
}
