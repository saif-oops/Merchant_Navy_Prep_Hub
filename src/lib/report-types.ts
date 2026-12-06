/**
 * Performance report shared by /api/attempts/[id]/report and the report pages.
 * Free reports leave out the locked parts entirely (they are not hidden on the page, they are never sent).
 */
import type { OptionKey, SubmitReason } from "./test-types";

export type ReportTier = "full" | "free";

export interface ReportSubjectRow {
  subject: string;
  totalQuestions: number;
  correct: number;
  wrong: number;
  skipped: number;
  marks: number;
  maxMarks: number;
  /** correct / attempted, 0-100; null when nothing was attempted. */
  accuracy: number | null;
}

export interface ReportTimeRow {
  subject: string;
  seconds: number;
  /** Share of the test's duration, 0-100. */
  share: number;
  marks: number;
  marksPerMinute: number;
  idealSeconds: number;
}

export interface ReportCutoff {
  /** Always says the cutoff is an unofficial estimate. */
  text: string;
  minMarks: number | null;
  maxMarks: number | null;
  status: "above" | "within" | "below" | null;
}

export interface AccuracyPoint {
  label: string;
  /** 0-100, or null when no answer was given in this part of the test. */
  accuracy: number | null;
  answered: number;
}

export interface HistoryPoint {
  label: string;
  testCode: string;
  marks: number;
  totalMarks: number;
  submittedAt: string;
}

export interface StrategyFocus {
  subject: string;
  marksLost: number;
  target: string;
}

/**
 * Chapter heat map: each chapter placed by accuracy (strong = 60% or more of attempted questions correct)
 * and speed (fast = average time per attempted question within the suggested time).
 */
export type HeatLevel = "strong-fast" | "strong-slow" | "weak-fast" | "weak-slow" | "not-tried";

export interface HeatTopic {
  topic: string;
  subject: string;
  questions: number;
  attempted: number;
  correct: number;
  /** Percent of attempted questions answered correctly; null when none attempted. */
  accuracy: number | null;
  avgSeconds: number;
  idealSeconds: number;
  marks: number;
  maxMarks: number;
  /** Marks taken away by negative marking in this chapter. */
  negativeLost: number;
  level: HeatLevel;
}

export interface ReportHeatmap {
  /** False when the questions have no chapter names: then each subject is one row. */
  byChapter: boolean;
  subjects: { subject: string; negativeLost: number; wrong: number; topics: HeatTopic[] }[];
  negativeLost: number;
  wrong: number;
  /** Chapters in the order to study them: most urgent first. */
  priority: HeatTopic[];
}

export interface ReportReviewQuestion {
  qNo: number;
  subject: string;
  text: string;
  image: string | null;
  options: Record<OptionKey, string>;
  selected: OptionKey | null;
  correctOption: OptionKey;
  status: "correct" | "wrong" | "skipped";
  marksAwarded: number;
  timeSpentSeconds: number;
  solutionText: string | null;
  solutionImage: string | null;
}

export interface ReportData {
  attemptId: string;
  tier: ReportTier;
  testCode: string;
  title: string;
  examName: string;
  studentName: string;
  studentPhoneLast4: string;
  startedAt: string;
  submittedAt: string;
  submitReason: SubmitReason;
  durationMinutes: number;
  totalQuestions: number;
  totalMarks: number;
  overall: {
    marks: number;
    percentage: number;
    accuracy: number;
    attemptRate: number;
    attempted: number;
    correct: number;
    wrong: number;
    skipped: number;
    timeUsedSeconds: number;
    unusedSeconds: number;
  };
  subjects: ReportSubjectRow[];
  cutoff: ReportCutoff | null;
  time: {
    /** Free reports get only the first two subjects. */
    rows: ReportTimeRow[];
    /** How many subject rows a free report leaves out. */
    lockedRows: number;
    usedSeconds: number | null;
    unusedSeconds: number | null;
  };
  /** Where "Upgrade Now" leads: the paid series for this exam. */
  upgradeHref: string;
  /** Only in full reports. */
  full: {
    insights: string[];
    takeaways: string[];
    recommendations: string[];
    accuracy: { points: AccuracyPoint[]; average: number; lowest: AccuracyPoint | null; highest: AccuracyPoint | null };
    history: { points: HistoryPoint[]; improvement: number | null; improvementPercent: number | null };
    heatmap: ReportHeatmap;
    strategy: {
      cutoffGap: number | null;
      focus: StrategyFocus[];
      nextTarget: number;
      plan: { subject: string; minutes: number }[];
    };
  } | null;
  review: ReportReviewQuestion[];
}
