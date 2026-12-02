import "server-only";
import type { Collections } from "./db";
import type { ExamDoc, QuestionDoc, TestDoc } from "./test-models";
import type { DisplayMode, ExpectedCutoff, OptionKey, TestSection } from "@/lib/test-types";

/* Exam patterns as given by the owner. Editable later in admin; seeding never overwrites existing documents. */

const cutoff = (text: string, c: Omit<ExpectedCutoff, "text">): ExpectedCutoff => ({
  text: `Expected cutoff (unofficial estimate, not published by the exam body): ${text}`,
  ...c,
});

function sectionsOf(list: [string, number | null][], marksCorrect: number, negativeMarks: number): TestSection[] {
  return list.map(([subject, questions], i) => ({
    order: i + 1,
    subject,
    questions,
    marksCorrect,
    negativeMarks,
    idealTimeMinutes: null,
  }));
}

function exam(
  slug: string,
  name: string,
  durationMinutes: number,
  totalQuestions: number,
  totalMarks: number,
  defaultMarks: number,
  defaultNegative: number,
  displayMode: DisplayMode,
  subjects: [string, number | null][],
  expectedCutoff: ExpectedCutoff,
): ExamDoc {
  return {
    slug,
    name,
    status: "active",
    durationMinutes,
    totalQuestions,
    totalMarks,
    defaultMarks,
    defaultNegative,
    displayMode,
    expectedCutoff,
    sections: sectionsOf(subjects, defaultMarks, defaultNegative),
  };
}

const mixed = (...subjects: string[]): [string, null][] => subjects.map((s) => [s, null]);

export const EXAMS: ExamDoc[] = [
  exam("imu-cet", "IMU-CET", 180, 200, 200, 1, 0.25, "sectioned",
    [["Physics", 50], ["Maths", 50], ["English", 40], ["General Knowledge", 20], ["Quant & Reasoning", 20], ["Chemistry", 20]],
    cutoff("60-65% (120-130 marks)", { minPercent: 60, maxPercent: 65, minMarks: 120, maxMarks: 130 })),
  exam("fleet", "Fleet", 30, 50, 100, 2, 0, "mixed",
    mixed("Physics", "Chemistry", "Maths", "English", "Geography", "General Awareness", "Static GK"),
    cutoff("75%", { minPercent: 75, maxPercent: null, minMarks: 75, maxMarks: null })),
  exam("msc", "MSC", 90, 50, 50, 1, 0, "sectioned",
    [["English", 15], ["Physics", 13], ["Maths", 12], ["General Knowledge", 10]],
    cutoff("47-49 marks", { minPercent: 94, maxPercent: 98, minMarks: 47, maxMarks: 49 })),
  exam("anglo-eastern", "Anglo-Eastern", 120, 100, 100, 1, 0.33, "mixed",
    mixed("Physics", "Chemistry", "Maths", "Geography", "English", "Quant"),
    cutoff("60+ marks", { minPercent: 60, maxPercent: null, minMarks: 60, maxMarks: null })),
  exam("torm", "TORM", 12, 50, 50, 1, 0, "sectioned", [["Reasoning", 50]],
    cutoff("45+ marks", { minPercent: 90, maxPercent: null, minMarks: 45, maxMarks: null })),
  exam("synergy", "Synergy", 180, 200, 200, 1, 0.25, "sectioned",
    [["Physics", 34], ["Maths", 33], ["Chemistry", 33], ["Numerical Reasoning & DI", 25], ["Verbal Reasoning", 25],
      ["Non-verbal Reasoning", 25], ["English", 25]],
    cutoff("120+ marks", { minPercent: 60, maxPercent: null, minMarks: 120, maxMarks: null })),
  {
    slug: "great-eastern",
    name: "Great Eastern",
    status: "draft",
    durationMinutes: null,
    totalQuestions: null,
    totalMarks: null,
    defaultMarks: null,
    defaultNegative: null,
    displayMode: null,
    expectedCutoff: null,
    sections: [],
  },
];

export function instructionsFor(t: Pick<TestDoc, "totalQuestions" | "durationMinutes" | "displayMode" | "attemptsAllowed">): string[] {
  return [
    `The test has ${t.totalQuestions} questions and lasts ${t.durationMinutes} minutes.`,
    "The timer runs on our server. Refreshing, closing the page or losing internet does not stop or add time.",
    "Marks for a correct answer and any negative marks for a wrong answer are shown for each section below. Unanswered questions get 0.",
    t.displayMode === "sectioned"
      ? "You can switch freely between sections and questions. One timer covers the whole test."
      : "All questions are in one list. You can move freely between them.",
    "Every answer is saved automatically. Use Mark for Review to come back later; answered questions marked for review are scored.",
    "You get warnings at 5 minutes and 1 minute left. When time is up, the test is submitted automatically.",
    `This test allows ${t.attemptsAllowed} attempt${t.attemptsAllowed === 1 ? "" : "s"}.`,
  ];
}

function testFrom(e: ExamDoc, code: string, title: string, testNo: number, productSlug: string | null): TestDoc {
  const base = {
    totalQuestions: e.totalQuestions ?? 0,
    durationMinutes: e.durationMinutes ?? 0,
    displayMode: e.displayMode ?? "mixed",
    attemptsAllowed: 1,
  } as const;
  return {
    code,
    title,
    examSlug: e.slug,
    productSlug,
    access: productSlug ? "paid" : "free",
    testNo,
    totalMarks: e.totalMarks ?? 0,
    sections: e.sections,
    instructions: e.status === "active" ? instructionsFor(base) : [],
    maxViolations: 3,
    status: "draft",
    ...base,
  };
}

const PAID: [string, string, string, number][] = [
  ["IMUCET", "imu-cet", "imu-cet-mock-test-series", 10],
  ["ANGLO", "anglo-eastern", "anglo-eastern-mock-test-series", 5],
  ["SYNERGY", "synergy", "synergy-mock-test-series", 5],
  ["GEAST", "great-eastern", "great-eastern-mock-test-series", 5],
  ["MSC", "msc", "msc-mock-test-series", 5],
  ["FLEET", "fleet", "fleet-mock-test-series", 5],
  ["TORM", "torm", "torm-mock-test-series", 5],
];

const byExam = (slug: string) => EXAMS.find((e) => e.slug === slug)!;
const pad = (n: number) => String(n).padStart(2, "0");

export const TESTS: TestDoc[] = [
  testFrom(byExam("imu-cet"), "IMUCET-FREE-01", "IMU-CET Free Mock Test 1", 1, null),
  testFrom(byExam("imu-cet"), "IMUCET-FREE-02", "IMU-CET Free Mock Test 2", 2, null),
  testFrom(byExam("anglo-eastern"), "ANGLO-FREE-01", "Anglo-Eastern Free Mock Test", 1, null),
  ...PAID.flatMap(([prefix, slug, product, count]) =>
    Array.from({ length: count }, (_, i) =>
      testFrom(byExam(slug), `${prefix}-${pad(i + 1)}`, `${byExam(slug).name} Mock Test ${i + 1}`, i + 1, product),
    ),
  ),
];

/* ---------- Development demo tests (hidden unless DEMO_TESTS=true) ---------- */

type Q = [subject: string, text: string, options: [string, string, string, string], correct: OptionKey, solution: string, image?: string];

function demoTest(code: string, title: string, minutes: number, mode: DisplayMode, sections: TestSection[], qs: Q[]) {
  const marksOf = (subject: string) => sections.find((s) => s.subject === subject)!;
  const totalMarks = qs.reduce((t, q) => t + marksOf(q[0]).marksCorrect, 0);
  const test: TestDoc = {
    code,
    title,
    examSlug: "demo",
    productSlug: null,
    access: "free",
    testNo: 1,
    durationMinutes: minutes,
    totalQuestions: qs.length,
    totalMarks,
    displayMode: mode,
    instructions: instructionsFor({ totalQuestions: qs.length, durationMinutes: minutes, displayMode: mode, attemptsAllowed: 1 }),
    sections,
    attemptsAllowed: 1,
    maxViolations: 3,
    status: "live",
    isDemo: true,
  };
  const questions: QuestionDoc[] = qs.map(([subject, text, [A, B, C, D], correctOption, solutionText, image], i) => ({
    testCode: code,
    qNo: i + 1,
    subject,
    topic: null,
    difficulty: "easy",
    text,
    image: image ?? null,
    options: { A, B, C, D },
    correctOption,
    marks: marksOf(subject).marksCorrect,
    negativeMarks: marksOf(subject).negativeMarks,
    solutionText,
    solutionImage: null,
  }));
  return { test, questions };
}

const DEMOS = [
  demoTest("DEMO-SECTIONED", "Demo: Sectioned Mock Test", 5, "sectioned",
    sectionsOf([["Physics", 3], ["Maths", 3]], 1, 0.25), [
      ["Physics", "What is the SI unit of force?", ["Joule", "Newton", "Watt", "Pascal"], "B", "Force is measured in newtons (N)."],
      ["Physics", "The diagram shows two arrows. Which of these quantities is a vector?", ["Mass", "Speed", "Velocity", "Temperature"], "C",
        "Velocity has both size and direction.", "vector-arrows.svg"],
      ["Physics", "A body falls freely from rest. Its speed after 2 s is (take $g = 10\\ \\text{m/s}^2$)", ["5 m/s", "10 m/s", "20 m/s", "40 m/s"], "C",
        "$v = gt = 10 \\times 2 = 20$ m/s."],
      ["Maths", "The value of $\\frac{3}{4} + \\frac{1}{4}$ is", ["$1$", "$\\frac{1}{2}$", "$\\frac{3}{16}$", "$2$"], "A", "$\\frac{3+1}{4} = 1$."],
      ["Maths", "If $x^2 = 49$ and $x > 0$, then $x$ equals", ["6", "7", "8", "49"], "B", "$\\sqrt{49} = 7$."],
      ["Maths", "$\\sin 90^\\circ$ equals", ["$0$", "$\\frac{1}{2}$", "$1$", "Not defined"], "C", "$\\sin 90^\\circ = 1$."],
    ]),
  demoTest("DEMO-MIXED", "Demo: Mixed Mock Test", 3, "mixed",
    sectionsOf(mixed("Physics", "Maths", "English", "General Knowledge"), 2, 0), [
      ["Physics", "Sound travels fastest through", ["Air", "Water", "Steel", "Vacuum"], "C", "Sound is fastest in solids."],
      ["Maths", "$2^5$ equals", ["10", "16", "32", "64"], "C", "$2^5 = 32$."],
      ["English", "Choose the correct spelling.", ["Recieve", "Receive", "Receeve", "Receve"], "B", "'i' before 'e' except after 'c'."],
      ["General Knowledge", "Port Blair is the capital of", ["Lakshadweep", "Andaman and Nicobar Islands", "Goa", "Puducherry"], "B",
        "Port Blair (Sri Vijaya Puram) is the capital of Andaman and Nicobar Islands."],
    ]),
];

/** Codes of every seeded test, for prerendering /test/[code]. */
export const SEEDED_TEST_CODES = [...TESTS, ...DEMOS.map((d) => d.test)].map((t) => t.code);

/** Idempotent: inserts missing exams, tests and demo questions; never overwrites edited documents. */
export async function seedTests(c: Collections): Promise<void> {
  await Promise.all([
    c.exams.bulkWrite(EXAMS.map((e) => ({ updateOne: { filter: { slug: e.slug }, update: { $setOnInsert: e }, upsert: true } }))),
    c.tests.bulkWrite(
      [...TESTS, ...DEMOS.map((d) => d.test)].map((t) => ({
        updateOne: { filter: { code: t.code }, update: { $setOnInsert: t }, upsert: true },
      })),
    ),
    c.questions.bulkWrite(
      DEMOS.flatMap((d) => d.questions).map((q) => ({
        updateOne: { filter: { testCode: q.testCode, qNo: q.qNo }, update: { $setOnInsert: q }, upsert: true },
      })),
    ),
  ]);
}
