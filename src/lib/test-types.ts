/** Shapes shared by the mock test API and the test screen. Never contains correct answers or solutions. */

export type OptionKey = "A" | "B" | "C" | "D";
export const OPTION_KEYS: OptionKey[] = ["A", "B", "C", "D"];

export type DisplayMode = "sectioned" | "mixed";
export type SubmitReason = "manual" | "time-up" | "violations";

export interface TestSection {
  order: number;
  subject: string;
  /** Number of questions; null in mixed tests where subjects are only tagged per question. */
  questions: number | null;
  marksCorrect: number;
  negativeMarks: number;
  idealTimeMinutes: number | null;
}

export interface ExpectedCutoff {
  /** Always labelled as unofficial. */
  text: string;
  minPercent: number | null;
  maxPercent: number | null;
  minMarks: number | null;
  maxMarks: number | null;
}

/** What the instructions page needs, plus the student's access state. */
export interface TestOverview {
  code: string;
  title: string;
  examName: string;
  durationMinutes: number;
  totalQuestions: number;
  totalMarks: number;
  displayMode: DisplayMode;
  sections: TestSection[];
  instructions: string[];
  expectedCutoff: ExpectedCutoff | null;
  attemptsAllowed: number;
  attemptsUsed: number;
  /** Warnings allowed before the test is submitted automatically. */
  maxViolations: number;
  /** "ok": can start or resume; "buy": paid test not purchased; "used": no attempts left; "unavailable": not live. */
  access: "ok" | "buy" | "used" | "unavailable";
  productSlug: string | null;
  inProgressAttemptId: string | null;
  lastSubmittedAttemptId: string | null;
}

export interface QuestionForStudent {
  qNo: number;
  subject: string;
  text: string;
  image: string | null;
  options: Record<OptionKey, string>;
  marks: number;
  negativeMarks: number;
}

export interface Visit {
  /** Client-made id so an open visit can be updated as it grows. */
  id: string;
  enteredAt: string;
  leftAt: string;
}

export interface AnswerState {
  qNo: number;
  selected: OptionKey | null;
  markedForReview: boolean;
  visits: Visit[];
  firstAnsweredAt: string | null;
  lastChangedAt: string | null;
}

export interface AttemptView {
  id: string;
  testCode: string;
  title: string;
  studentName: string;
  /** Last 4 digits of the student's phone, for the watermark. */
  studentPhoneLast4: string;
  maxViolations: number;
  violationCount: number;
  status: "in-progress" | "submitted";
  displayMode: DisplayMode;
  sections: TestSection[];
  startedAt: string;
  deadlineAt: string;
  /** Server clock when this response was made; the countdown is computed from it. */
  serverNow: string;
  currentQNo: number;
  questions: QuestionForStudent[];
  answers: AnswerState[];
}

/** One change sent by autosave. Times are the browser's and are clamped by the server. */
export interface AnswerChange {
  qNo: number;
  selected: OptionKey | null;
  markedForReview: boolean;
  changedAt: string;
}

/** Anti-cheating events the test screen reports. */
export const VIOLATION_TYPES = ["tab-switch", "window-blur", "fullscreen-exit", "print-screen", "right-click"] as const;
export type ViolationType = (typeof VIOLATION_TYPES)[number];

export interface ViolationResponse {
  status: "in-progress" | "submitted";
  count: number;
  max: number;
  /** False when the server ignored the event as a duplicate of the previous one. */
  counted: boolean;
}

export interface SavePayload {
  changes: AnswerChange[];
  visits: (Visit & { qNo: number })[];
  currentQNo: number;
}

export interface ScoreLine {
  totalQuestions: number;
  attempted: number;
  correct: number;
  wrong: number;
  skipped: number;
  marks: number;
  timeSpentSeconds: number;
}

export interface ResultSummary {
  testCode: string;
  title: string;
  submitReason: SubmitReason;
  submittedAt: string;
  totalMarks: number;
  overall: ScoreLine & {
    /** Percentages 0-100, stored exactly; round only for display. */
    percentage: number;
    accuracy: number;
    attemptRate: number;
    timeUsedSeconds: number;
    unusedSeconds: number;
  };
  subjects: (ScoreLine & { subject: string })[];
}
