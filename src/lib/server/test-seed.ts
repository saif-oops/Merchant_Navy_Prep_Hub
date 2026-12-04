import "server-only";
import type { Collections } from "./db";
import type { ExamDoc, QuestionDoc, TestDoc } from "./test-models";
import { EXAM_DEFS, type ExamDef } from "@/lib/exam-patterns";
import type { DisplayMode, ExpectedCutoff, OptionKey, TestSection } from "@/lib/test-types";

/* Exam patterns as given by the owner. Editable later in admin; seeding never overwrites existing documents. */

const cutoff = (text: string, c: Omit<ExpectedCutoff, "text">): ExpectedCutoff => ({
  text: `Expected cutoff (unofficial estimate, not published by the exam body): ${text}`,
  ...c,
});

function sectionsOf(list: [string, number | null, number?][], marksCorrect: number, negativeMarks: number): TestSection[] {
  return list.map(([subject, questions, minutes], i) => ({
    order: i + 1,
    subject,
    questions,
    marksCorrect,
    negativeMarks,
    idealTimeMinutes: minutes ?? null,
  }));
}

function exam(def: ExamDef): ExamDoc {
  const p = def.pattern;
  if (!p) {
    return {
      slug: def.slug,
      name: def.name,
      status: "draft",
      durationMinutes: null,
      totalQuestions: null,
      totalMarks: null,
      defaultMarks: null,
      defaultNegative: null,
      displayMode: null,
      expectedCutoff: null,
      sections: [],
    };
  }
  const { text, ...range } = p.cutoff ?? { text: "", minPercent: null, maxPercent: null, minMarks: null, maxMarks: null };
  return {
    slug: def.slug,
    name: def.name,
    status: "active",
    durationMinutes: p.minutes,
    totalQuestions: p.questions,
    totalMarks: p.totalMarks,
    defaultMarks: p.marksCorrect,
    defaultNegative: p.negative,
    displayMode: p.displayMode,
    expectedCutoff: p.cutoff ? cutoff(text, range) : null,
    sections: sectionsOf(p.subjects, p.marksCorrect, p.negative),
  };
}

/** Patterns come from src/lib/exam-patterns.ts, the single source shared with the marketing pages. */
export const EXAMS: ExamDoc[] = EXAM_DEFS.map(exam);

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
    sectionsOf([["Physics", null], ["Maths", null], ["English", null], ["General Knowledge", null]], 2, 0), [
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
  await activateNewPatterns(c);
}

/**
 * An exam saved as a draft (no pattern yet) whose pattern has since been added to exam-patterns.ts:
 * fill in the exam and its still-draft tests. Edited or published documents are never touched.
 */
async function activateNewPatterns(c: Collections): Promise<void> {
  const drafts = await c.exams.find({ status: "draft" }, { projection: { slug: 1 } }).toArray();
  for (const { slug } of drafts) {
    const exam = EXAMS.find((e) => e.slug === slug && e.status === "active");
    if (!exam) continue;
    await c.exams.updateOne({ slug, status: "draft" }, { $set: { ...exam } });
    const tests = TESTS.filter((t) => t.examSlug === slug);
    if (!tests.length) continue;
    await c.tests.bulkWrite(
      tests.map((t) => ({
        updateOne: {
          filter: { code: t.code, status: "draft" },
          update: {
            $set: {
              totalQuestions: t.totalQuestions,
              durationMinutes: t.durationMinutes,
              totalMarks: t.totalMarks,
              displayMode: t.displayMode,
              sections: t.sections,
              instructions: t.instructions,
            },
          },
        },
      })),
    );
  }
}
