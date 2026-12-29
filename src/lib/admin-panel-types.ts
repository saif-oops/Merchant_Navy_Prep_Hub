/** Data shown on the /admin tabs other than Tests. Shared by the API routes and the admin screens. */

/** Earnings from real payments only (live Razorpay and series given with an amount); test-mode payments apart. */
export interface AdminRevenue {
  todayInr: number;
  monthInr: number;
  totalInr: number;
  paidOrders: number;
  testOrders: number;
}

export type AdminRange = "today" | "week" | "month" | "all";

export interface AdminKpi {
  value: number;
  /** Same measure for the period before (null for "all time"). */
  previous: number | null;
  /** One value per day for the last 7 days, oldest first. */
  spark: number[];
  sub: string;
}

export interface AdminAttention {
  tone: "red" | "amber" | "blue";
  badge: string;
  title: string;
  text: string;
  tab: "tests" | "results" | "orders" | "students";
}

export interface AdminOverview {
  range: AdminRange;
  kpis: { earnings: AdminKpi; students: AdminKpi; tests: AdminKpi; buyers: AdminKpi };
  /** Last 6 calendar months (India time), oldest first. */
  months: { key: string; label: string; earningsInr: number; students: number }[];
  /** Earnings in the chosen period by product, largest first. */
  bySeries: { slug: string; title: string; amountInr: number }[];
  latestStudents: { name: string; phone: string; course: string; bought: string[]; createdAt: string }[];
  attention: AdminAttention[];
  tests: { live: number; total: number };
  /** All-time totals, for the "students who bought" ring. */
  totals: { students: number; buyers: number };
  /** Earnings per day for the last 30 days (India time), oldest first. */
  daily: { day: string; label: string; earningsInr: number; orders: number }[];
  /** The last 7 days (India time) matching the kpis' spark arrays, oldest first, e.g. "12 Dec". */
  sparkDays: string[];
  /** Registered students per course, largest first. */
  byCourse: { course: string; students: number }[];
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
  status: "created" | "paid" | "failed" | "refunded";
  source: "razorpay" | "instamojo" | "manual";
  testMode: boolean;
  receipt: string;
  paymentId: string | null;
  note: string | null;
  createdAt: string;
  paidAt: string | null;
}

export interface AdminOrdersData {
  rows: AdminOrderRow[];
  revenue: AdminRevenue;
  total: number;
  page: number;
  pageSize: number;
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
