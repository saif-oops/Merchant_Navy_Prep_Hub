/** Student dashboard data shared by /api/dashboard and the /dashboard page. */
import type { OrderSummary } from "./payment-types";

export type TestState = "not-started" | "in-progress" | "submitted" | "coming-soon";

export interface DashboardTest {
  code: string;
  title: string;
  state: TestState;
  durationMinutes: number;
  totalMarks: number;
  /** In progress: when time runs out. */
  deadlineAt: string | null;
  /** Submitted: the latest submitted attempt. */
  attemptId: string | null;
  marks: number | null;
}

export interface DashboardSeries {
  slug: string;
  title: string;
  tests: DashboardTest[];
}

export interface DashboardReport {
  attemptId: string;
  testCode: string;
  title: string;
  submittedAt: string;
  marks: number;
  totalMarks: number;
  percentage: number;
  correct: number;
  wrong: number;
  skipped: number;
  /** Percent of attempted questions answered right. */
  accuracy: number;
}

/** One subject over all submitted tests. */
export interface DashboardSubject {
  subject: string;
  questions: number;
  attempted: number;
  correct: number;
  /** Percent of attempted questions answered right. */
  accuracy: number;
  /** Percent of the subject's questions the student attempted. */
  attemptRate: number;
}

export interface DashboardProgress {
  examName: string;
  totalMarks: number;
  /** Expected cutoff in marks (unofficial), if known for this paper. */
  cutoffMarks: number | null;
  points: { label: string; marks: number }[];
}

export interface DashboardData {
  profile: { name: string; email: string; course: string; phoneLast4: string };
  series: DashboardSeries[];
  freeTests: DashboardTest[];
  reports: DashboardReport[];
  progress: DashboardProgress[];
  /** Orders, each with the logos of the exams/companies it covers (for quick recognition). */
  orders: (OrderSummary & { logos: { src: string; alt: string }[] })[];
  /** Every chapter the student has answered questions in, across all submitted tests (weakest first). */
  chapters: DashboardChapter[];
  /** Accuracy and attempt rate per subject across submitted tests, in first-seen order. */
  subjects: DashboardSubject[];
}

export interface DashboardChapter {
  subject: string;
  topic: string;
  attempted: number;
  correct: number;
  /** Percent of attempted questions answered right. */
  accuracy: number;
}
