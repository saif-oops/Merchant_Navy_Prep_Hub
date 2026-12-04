import type { DisplayMode } from "./test-types";

/**
 * The one place where exam patterns are written down (as given by the owner, December 2026).
 * Used by the mock test seed (src/lib/server/test-seed.ts) and by the marketing pages (catalogue data),
 * so a change here shows up everywhere. Subject names must match the "Subject" column of the
 * question Excel template, because questions are tagged by subject.
 */

export interface ExamCutoff {
  /** Human wording, e.g. "60–65% (120–130 marks)". Always an unofficial estimate. */
  text: string;
  minPercent: number | null;
  maxPercent: number | null;
  minMarks: number | null;
  maxMarks: number | null;
}

export interface ExamPatternDef {
  minutes: number;
  questions: number;
  totalMarks: number;
  /** Marks for a correct answer. */
  marksCorrect: number;
  /** Marks taken off for a wrong answer (0 = no negative marking). */
  negative: number;
  displayMode: DisplayMode;
  /**
   * [subject, question count, ideal minutes]; the count is null when subjects are mixed through the paper.
   * Ideal minutes (optional) are the section times published for the exam; the report compares against them.
   */
  subjects: [string, number | null, number?][];
  cutoff: ExamCutoff | null;
}

export interface ExamDef {
  slug: string;
  name: string;
  /** Null while the pattern is not known yet; the exam stays a draft. */
  pattern: ExamPatternDef | null;
}

const mixed = (...subjects: string[]): [string, null][] => subjects.map((s) => [s, null]);

export const EXAM_DEFS: ExamDef[] = [
  {
    slug: "imu-cet",
    name: "IMU-CET",
    pattern: {
      minutes: 180,
      questions: 200,
      totalMarks: 200,
      marksCorrect: 1,
      negative: 0.25,
      displayMode: "sectioned",
      subjects: [
        ["Physics", 50],
        ["Maths", 50],
        ["English", 40],
        ["General Knowledge", 20],
        ["Quant & Reasoning", 20],
        ["Chemistry", 20],
      ],
      cutoff: { text: "60–65% (120–130 marks)", minPercent: 60, maxPercent: 65, minMarks: 120, maxMarks: 130 },
    },
  },
  {
    slug: "fleet",
    name: "Fleet",
    pattern: {
      minutes: 30,
      questions: 50,
      totalMarks: 100,
      marksCorrect: 2,
      negative: 0,
      displayMode: "mixed",
      subjects: mixed("Physics", "Chemistry", "Maths", "English", "Geography", "General Awareness", "Static GK"),
      cutoff: { text: "75%", minPercent: 75, maxPercent: null, minMarks: 75, maxMarks: null },
    },
  },
  {
    slug: "msc",
    name: "MSC",
    pattern: {
      minutes: 90,
      questions: 50,
      totalMarks: 50,
      marksCorrect: 1,
      negative: 0,
      displayMode: "sectioned",
      subjects: [
        ["English", 15],
        ["Physics", 13],
        ["Maths", 12],
        ["General Knowledge", 10],
      ],
      cutoff: { text: "47–49 marks", minPercent: 94, maxPercent: 98, minMarks: 47, maxMarks: 49 },
    },
  },
  {
    slug: "anglo-eastern",
    name: "Anglo-Eastern",
    pattern: {
      minutes: 120,
      questions: 100,
      totalMarks: 100,
      marksCorrect: 1,
      negative: 0.33,
      displayMode: "mixed",
      subjects: mixed("Physics", "Chemistry", "Maths", "Geography", "English", "Quant"),
      cutoff: { text: "60+ marks", minPercent: 60, maxPercent: null, minMarks: 60, maxMarks: null },
    },
  },
  {
    slug: "torm",
    name: "TORM",
    pattern: {
      minutes: 12,
      questions: 50,
      totalMarks: 50,
      marksCorrect: 1,
      negative: 0,
      displayMode: "sectioned",
      subjects: [["Reasoning", 50]],
      cutoff: { text: "45+ marks", minPercent: 90, maxPercent: null, minMarks: 45, maxMarks: null },
    },
  },
  {
    slug: "synergy",
    name: "Synergy",
    pattern: {
      minutes: 180,
      questions: 200,
      totalMarks: 200,
      marksCorrect: 1,
      negative: 0.25,
      displayMode: "sectioned",
      subjects: [
        ["Physics", 34],
        ["Maths", 33],
        ["Chemistry", 33],
        ["Numerical Reasoning & DI", 25],
        ["Verbal Reasoning", 25],
        ["Non-verbal Reasoning", 25],
        ["English", 25],
      ],
      cutoff: { text: "120+ marks", minPercent: 60, maxPercent: null, minMarks: 120, maxMarks: null },
    },
  },
  {
    slug: "great-eastern",
    name: "Great Eastern",
    // Written test of the GEIMS DNS entrance (Budding Mariners syllabus PDF, Dec 2026). The 72-question
    // psychometric test has no right or wrong answers and is not part of the mock test.
    pattern: {
      minutes: 120,
      questions: 102,
      totalMarks: 102,
      marksCorrect: 1,
      negative: 0.25,
      displayMode: "sectioned",
      subjects: [
        ["Logical Ability", 24, 35],
        ["English", 25, 25],
        ["Chemistry", 18, 15],
        ["Physics", 15, 15],
        ["Quantitative Ability", 20, 30],
      ],
      cutoff: null,
    },
  },
];

export function examDef(slug: string): ExamDef | null {
  return EXAM_DEFS.find((e) => e.slug === slug) ?? null;
}

/** "+1 for a correct answer, −0.25 for a wrong one" / "+2 for a correct answer, no negative marking". */
export function markingText(p: ExamPatternDef): string {
  const plus = `+${p.marksCorrect} for a correct answer`;
  return p.negative ? `${plus}, −${p.negative} for a wrong one` : `${plus}, no negative marking`;
}
