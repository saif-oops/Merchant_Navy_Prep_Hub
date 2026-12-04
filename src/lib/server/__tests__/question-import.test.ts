import { describe, expect, it } from "vitest";
import { contentMatches, checkImages } from "@/lib/server/media";
import { completenessProblems, formulaProblem, validateRows, type RawRow } from "@/lib/server/question-import";

const test = {
  code: "IMUCET-01",
  totalQuestions: 3,
  displayMode: "sectioned" as const,
  sections: [
    { order: 1, subject: "Physics", questions: 2, marksCorrect: 1, negativeMarks: 0.25, idealTimeMinutes: null },
    { order: 2, subject: "Maths", questions: 1, marksCorrect: 1, negativeMarks: 0.25, idealTimeMinutes: null },
  ],
};

const good = (row: number, q_no: number, subject = "Physics", extra: RawRow["cells"] = {}): RawRow => ({
  row,
  cells: { test_code: "IMUCET-01", q_no: String(q_no), subject, text: "What is $2 + 2$?", A: "3", B: "4", C: "5", D: "6", answer: "B", solution: "$2 + 2 = 4$", ...extra },
});

describe("validateRows", () => {
  it("accepts a complete, correct file and fills marks from the pattern", () => {
    const r = validateRows([good(3, 1), good(4, 2), good(5, 3, "Maths")], test, new Set());
    expect(r.errors).toEqual([]);
    expect(r.questions.map((q) => q.qNo)).toEqual([1, 2, 3]);
    expect(r.questions[0]).toMatchObject({ correctOption: "B", marks: 1, negativeMarks: 0.25, subject: "Physics" });
    expect(r.warnings).toEqual([]);
  });

  it("skips EXAMPLE rows", () => {
    const r = validateRows([{ row: 2, cells: { test_code: "EXAMPLE", q_no: "0", subject: "Physics" } }, good(3, 1)], test, new Set());
    expect(r.errors).toEqual([]);
    expect(r.questions).toHaveLength(1);
  });

  it("reports every problem with its Excel row", () => {
    const r = validateRows(
      [
        good(3, 1, "physics"),
        good(4, 2, "Physics", { C: "" }),
        good(5, 3, "Maths", { answer: "E" }),
        good(6, 3, "Maths"),
        good(7, 9, "Chemistry"),
      ],
      test,
      new Set(),
    );
    const messages = r.errors.map((e) => `${e.row}: ${e.message}`);
    expect(messages).toContain('3: subject must be written exactly as "Physics".');
    expect(messages).toContain("4: option C is empty.");
    expect(messages.some((m) => m.startsWith("5: answer must be one letter"))).toBe(true);
    expect(messages).toContain("6: q_no 3 is used twice (also on row 5).");
    expect(messages.some((m) => m.startsWith("7: q_no 9 is more than"))).toBe(true);
    expect(messages.some((m) => m.startsWith('7: subject "Chemistry" is not in this test'))).toBe(true);
    expect(r.questions.map((q) => q.qNo)).toEqual([]);
  });

  it("flags a q_no used twice", () => {
    const r = validateRows([good(3, 1), good(4, 1)], test, new Set());
    expect(r.errors.map((e) => e.message)).toContain("q_no 1 is used twice (also on row 3).");
  });

  it("accepts (b), option C and lower-case answers", () => {
    const r = validateRows([good(3, 1, "Physics", { answer: "(b)" }), good(4, 2, "Physics", { answer: "Option C" }), good(5, 3, "Maths", { answer: "d" })], test, new Set());
    expect(r.questions.map((q) => q.correctOption)).toEqual(["B", "C", "D"]);
  });

  it("needs every referenced image to be uploaded", () => {
    const rows = [good(3, 1, "Physics", { image: "IMUCET01_q01.png", A: "[img:IMUCET01_q01_A.png]" })];
    const missing = validateRows(rows, test, new Set(["IMUCET01_q01.png"]));
    expect(missing.errors.map((e) => e.message)).toEqual(["Image IMUCET01_q01_A.png is used by a question but was not uploaded."]);
    const ok = validateRows(rows, test, new Set(["IMUCET01_q01.png", "IMUCET01_q01_A.png"]));
    expect(ok.errors).toEqual([]);
    expect(ok.images).toEqual(["IMUCET01_q01.png", "IMUCET01_q01_A.png"]);
  });

  it("catches broken formulas", () => {
    const r = validateRows([good(3, 1, "Physics", { text: "Find $\\frac{1}{2$" })], test, new Set());
    expect(r.errors[0].message).toMatch(/^question formula .* has an error/);
  });

  it("uses negative marks written with a minus, with a warning", () => {
    const r = validateRows([good(3, 1, "Physics", { negative: "-0.33" })], test, new Set());
    expect(r.questions[0].negativeMarks).toBe(0.33);
    expect(r.warnings.some((w) => w.message.includes("without a minus"))).toBe(true);
  });

  it("warns about a missing solution and an incomplete test", () => {
    const r = validateRows([good(3, 1, "Physics", { solution: undefined })], test, new Set());
    expect(r.errors).toEqual([]);
    expect(r.warnings.map((w) => w.message)).toContain("no solution given.");
    expect(r.warnings.some((w) => w.message.startsWith("1 of 3 questions"))).toBe(true);
  });
});

describe("formulas", () => {
  it("accepts maths and chemistry", () => {
    expect(formulaProblem("$\\vec{F} = m\\vec{a}$ and $\\ce{H2SO4}$")).toBeNull();
  });
  it("rejects an unclosed $", () => {
    expect(formulaProblem("cost is $5")).toMatch(/odd number of \$/);
  });
  it("allows an escaped dollar sign", () => {
    expect(formulaProblem("It costs \\$5")).toBeNull();
  });
});

describe("publishing", () => {
  it("needs every q_no and the right count per subject", () => {
    expect(completenessProblems(test, [{ qNo: 1, subject: "Physics" }, { qNo: 2, subject: "Physics" }, { qNo: 3, subject: "Maths" }])).toEqual([]);
    expect(completenessProblems(test, [{ qNo: 1, subject: "Physics" }, { qNo: 2, subject: "Maths" }, { qNo: 3, subject: "Maths" }])).toEqual([
      "Physics has 1 questions; the pattern needs 2.",
      "Maths has 2 questions; the pattern needs 1.",
    ]);
  });
});

describe("images", () => {
  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0]);
  it("checks the real file type, not just the name", () => {
    expect(contentMatches("a.png", png)).toBe(true);
    expect(contentMatches("a.jpg", png)).toBe(false);
    expect(contentMatches("a.svg", new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"></svg>'))).toBe(true);
    expect(contentMatches("a.svg", new TextEncoder().encode("<svg><script>alert(1)</script></svg>"))).toBe(false);
  });
  it("rejects bad names and duplicates", () => {
    expect(checkImages([{ name: "../x.png", bytes: png }])[0]).toMatch(/use only letters/);
    expect(checkImages([{ name: "a.png", bytes: png }, { name: "a.png", bytes: png }])).toEqual(["a.png was uploaded twice."]);
  });
});
