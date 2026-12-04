/** Shapes shared by the admin API and the admin screen. */

export interface AdminTestRow {
  code: string;
  title: string;
  examSlug: string;
  examName: string;
  /** False while the exam pattern is a draft (e.g. Great Eastern). */
  examActive: boolean;
  access: "free" | "paid";
  status: "draft" | "ready" | "live";
  isDemo: boolean;
  totalQuestions: number;
  questionCount: number;
  durationMinutes: number;
  displayMode: "sectioned" | "mixed";
}

export interface AdminIssue {
  row: number | null;
  message: string;
}

export interface AdminImportResponse {
  saved: boolean;
  errors: AdminIssue[];
  warnings: AdminIssue[];
  questionCount: number;
  images: string[];
  stillMissing: string[];
  status: AdminTestRow["status"];
}

export interface AdminQuestion {
  qNo: number;
  subject: string;
  topic: string | null;
  difficulty: "easy" | "medium" | "hard" | null;
  text: string;
  image: string | null;
  options: Record<"A" | "B" | "C" | "D", string>;
  correctOption: "A" | "B" | "C" | "D";
  marks: number;
  negativeMarks: number;
  solutionText: string | null;
  solutionImage: string | null;
}
