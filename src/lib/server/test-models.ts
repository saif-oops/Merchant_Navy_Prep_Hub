import "server-only";
import type { ObjectId } from "mongodb";
import type { DisplayMode, ExpectedCutoff, OptionKey, ResultSummary, SubmitReason, TestSection, Visit } from "@/lib/test-types";

export interface ExamDoc {
  _id?: ObjectId;
  slug: string;
  name: string;
  status: "draft" | "active";
  durationMinutes: number | null;
  totalQuestions: number | null;
  totalMarks: number | null;
  defaultMarks: number | null;
  defaultNegative: number | null;
  displayMode: DisplayMode | null;
  expectedCutoff: ExpectedCutoff | null;
  sections: TestSection[];
}

export interface TestDoc {
  _id?: ObjectId;
  code: string;
  title: string;
  examSlug: string;
  /** Null for free tests. */
  productSlug: string | null;
  access: "free" | "paid";
  testNo: number;
  durationMinutes: number;
  totalQuestions: number;
  totalMarks: number;
  displayMode: DisplayMode;
  instructions: string[];
  sections: TestSection[];
  attemptsAllowed: number;
  /** Used in Phase 2B (anti-screenshot). */
  maxViolations: number;
  status: "draft" | "ready" | "live";
  /** Development demo test; shown only when env DEMO_TESTS=true. */
  isDemo?: boolean;
}

/** Matches the columns of the Excel question template. */
export interface QuestionDoc {
  _id?: ObjectId;
  testCode: string;
  qNo: number;
  subject: string;
  topic: string | null;
  difficulty: "easy" | "medium" | "hard" | null;
  text: string;
  image: string | null;
  options: Record<OptionKey, string>;
  correctOption: OptionKey;
  marks: number;
  negativeMarks: number;
  solutionText: string | null;
  solutionImage: string | null;
}

export interface AnswerDoc {
  qNo: number;
  selected: OptionKey | null;
  markedForReview: boolean;
  visits: Visit[];
  firstAnsweredAt: Date | null;
  lastChangedAt: Date | null;
}

export interface QuestionResult {
  qNo: number;
  subject: string;
  selected: OptionKey | null;
  correctOption: OptionKey;
  status: "correct" | "wrong" | "skipped";
  marksAwarded: number;
  timeSpentSeconds: number;
  visits: number;
  firstAnsweredAt: Date | null;
  lastChangedAt: Date | null;
}

export interface AttemptResult extends Omit<ResultSummary, "testCode" | "title" | "submitReason" | "submittedAt"> {
  questions: QuestionResult[];
}

export interface AttemptDoc {
  _id: ObjectId;
  studentId: ObjectId;
  testCode: string;
  examSlug: string;
  attemptNo: number;
  startedAt: Date;
  deadlineAt: Date;
  submittedAt: Date | null;
  submitReason: SubmitReason | null;
  status: "in-progress" | "submitted";
  currentQNo: number;
  /** Questions as they were when the attempt started; later re-imports do not change it. */
  questionSnapshot: QuestionDoc[];
  answers: AnswerDoc[];
  violations: { type: string; at: Date }[];
  result: AttemptResult | null;
  /** Bumped on every write so scoring never misses a save that raced with it. */
  rev: number;
}
