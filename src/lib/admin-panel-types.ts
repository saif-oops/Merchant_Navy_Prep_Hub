/** Data shown on the /admin tabs other than Tests. Shared by the API routes and the admin screens. */

export interface AdminOverview {
  students: { total: number; today: number; week: number };
  attempts: { total: number; today: number; inProgress: number };
  tests: { live: number; total: number };
  /** Real payments only (live keys or manual); test-mode payments are counted apart. */
  revenue: { todayInr: number; monthInr: number; totalInr: number; paidOrders: number; testOrders: number };
  latestStudents: { name: string; phone: string; course: string; createdAt: string }[];
}

export interface AdminStudentRow {
  id: string;
  name: string;
  phone: string;
  email: string;
  emailVerified: boolean;
  course: string;
  role: "student" | "admin";
  purchases: { slug: string; title: string }[];
  testsTaken: number;
  createdAt: string;
  lastLoginAt: string;
}

export interface AdminStudentsPage {
  rows: AdminStudentRow[];
  total: number;
  page: number;
  pageSize: number;
}

export interface AdminOrderRow {
  id: string;
  student: { name: string; phone: string; email: string } | null;
  items: { slug: string; title: string; priceInr: number }[];
  amountInr: number;
  status: "created" | "paid";
  source: "razorpay" | "manual";
  testMode: boolean;
  receipt: string;
  paymentId: string | null;
  note: string | null;
  createdAt: string;
  paidAt: string | null;
}

export interface AdminOrdersData {
  rows: AdminOrderRow[];
  revenue: AdminOverview["revenue"];
}

export interface AdminResultRow {
  code: string;
  title: string;
  examName: string;
  status: "draft" | "ready" | "live";
  totalMarks: number;
  submitted: number;
  students: number;
  inProgress: number;
  averageMarks: number | null;
  averagePercent: number | null;
  highestMarks: number | null;
}

export interface AdminQuestionStat {
  qNo: number;
  subject: string;
  topic: string | null;
  answerKey: string;
  attempted: number;
  correct: number;
  wrong: number;
  skipped: number;
  correctPercent: number | null;
  /** The wrong option chosen most often, with how many chose it. */
  topWrong: { option: string; count: number } | null;
}

export interface AdminTestResults {
  test: AdminResultRow;
  questions: AdminQuestionStat[];
}

export type ArticleKind = "update" | "post";
export const UPDATE_CATEGORIES = ["IMU-CET", "Sponsorship", "Admissions", "News"] as const;

export interface AdminArticle {
  id: string;
  kind: ArticleKind;
  slug: string;
  title: string;
  summary: string;
  body: string;
  published: boolean;
  category: (typeof UPDATE_CATEGORIES)[number] | null;
  sourceUrl: string;
  sourceLabel: string;
  verifiedOn: string;
  validUntil: string;
  author: string;
  publishedOn: string;
  updatedAt: string;
}
