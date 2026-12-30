import "server-only";
import { MongoClient, type Binary, type Collection, type Db, type ObjectId } from "mongodb";
import type { CourseValue, OtpPurpose } from "@/lib/auth";
import type { ExamDoc, TestDoc, QuestionDoc, AttemptDoc } from "./test-models";
import { seedTests } from "./test-seed";

export type Role = "student" | "admin";

export interface StudentDoc {
  _id: ObjectId;
  name: string;
  phone: string;
  email: string;
  course: CourseValue;
  role: Role;
  purchases: string[];
  createdAt: Date;
  lastLoginAt: Date;
  /** Set when the Google Sheet row could not even be queued; the next sync moves it to the queue. */
  sheetPending?: boolean;
  sheetRow?: SheetRow;
  /** scrypt hash (see password.ts). Missing for accounts made with phone OTP before passwords: they set one with "Forgot password". */
  passwordHash?: string;
  /** True once the student confirmed the email with a code (registration or password reset). */
  emailVerified?: boolean;
  passwordChangedAt?: Date;
}

export type CodePurpose = "register" | "reset";

/** Registration details kept with the email code until the student confirms it. */
export interface PendingRegistration {
  name: string;
  phone: string;
  email: string;
  course: CourseValue;
  passwordHash: string;
  /** SHA-256 of the random ticket in the browser cookie that started this registration. */
  ticketHash?: string;
}

export interface EmailCodeDoc {
  _id?: ObjectId;
  email: string;
  purpose: CodePurpose;
  /** HMAC of the code; the code itself is never stored. */
  codeHash: string;
  /** Random per-send value; a resend replaces it, so an older code can no longer be used. */
  nonce: string;
  expiresAt: Date;
  attempts: number;
  createdAt: Date;
  pending: PendingRegistration | null;
}

export interface OtpRequestDoc {
  _id?: ObjectId;
  phone: string;
  purpose: OtpPurpose;
  /** HMAC of the code for providers where we create the code; null when the provider checks it. */
  codeHash: string | null;
  /** Provider reference (e.g. VerifyNow verificationId). Never the code itself. */
  providerRef: string | null;
  /** Random per-send value; a resend replaces it, so an older code can no longer be consumed. */
  nonce: string;
  expiresAt: Date;
  attempts: number;
  createdAt: Date;
}

export interface RateLimitDoc {
  /** "phone:<10 digits>" or "ip:<address>". */
  _id: string;
  hits: { t: Date; id: string }[];
  expiresAt: Date;
}

export interface SessionDoc {
  _id: string;
  studentId: ObjectId;
  createdAt: Date;
  expiresAt: Date;
  userAgent: string;
}

export interface SheetRow {
  /** Unique per registration so the sheet can ignore a row it already has. */
  id: string;
  registeredAt: string;
  name: string;
  phone: string;
  email: string;
  course: string;
}

export interface SheetQueueDoc {
  _id?: ObjectId;
  row: SheetRow;
  attempts: number;
  lastError: string;
  lockedUntil: Date;
  createdAt: Date;
}

/** One Razorpay checkout. Prices are copied from the catalogue when the order is made. */
export interface OrderDoc {
  _id?: ObjectId;
  studentId: ObjectId;
  /**
   * Unique gateway order key (the collection has a unique index on it): the Razorpay order ID,
   * "instamojo_<payment request id>" for Instamojo, or "manual_…" for orders given from /admin.
   */
  razorpayOrderId: string;
  /** Instamojo payment request ID, for Instamojo orders. Missing for a moment while the request is being made. */
  instamojoRequestId?: string;
  /** Instamojo payment page of this order, so a second click within 30 minutes reuses it. */
  instamojoLongUrl?: string;
  receipt: string;
  items: { slug: string; title: string; priceInr: number }[];
  amountPaise: number;
  currency: "INR";
  /** "failed": the gateway never made the payment page. "refunded": paid, then refunded (access taken back). */
  status: "created" | "paid" | "failed" | "refunded";
  paymentId: string | null;
  /** Made with rzp_test_ keys: no real money. */
  testMode: boolean;
  /** "manual": given from /admin (offline payment or free access). Missing means Razorpay. */
  source?: "razorpay" | "instamojo" | "manual";
  /** Admin's note for a manual order. */
  note?: string;
  createdAt: Date;
  paidAt: Date | null;
  refundedAt?: Date;
  /** Gateway refund ID (Razorpay rfnd_…). */
  refundId?: string;
}

/** A message sent from the Contact us form. */
export interface ContactMessageDoc {
  _id?: ObjectId;
  name: string;
  email: string;
  mobile: string | null;
  topic: string;
  message: string;
  /** "new" until an admin marks it done. */
  status: "new" | "done";
  /** Whether the copy to the site email went out (the message is kept either way). */
  emailed: boolean;
  createdAt: Date;
}

/** One admin action (who did what to what), for the audit trail. Never holds passwords. */
export interface AdminLogDoc {
  _id?: ObjectId;
  adminId: ObjectId;
  adminPhone?: string;
  /** e.g. "access.give", "access.remove", "password.reset", "test.publish", "test.unpublish", "questions.import", "article.save", "article.delete". */
  action: string;
  /** What it was done to: a phone, test code or article id. */
  target: string;
  details: Record<string, unknown>;
  at: Date;
}

/** An admission update or blog article written in /admin. */
export interface ArticleDoc {
  _id?: ObjectId;
  kind: "update" | "post";
  slug: string;
  title: string;
  /** Update: summary. Post: excerpt. */
  summary: string;
  /** Paragraphs. */
  body: string[];
  published: boolean;
  /** Updates only. */
  category: "IMU-CET" | "Sponsorship" | "Admissions" | "News" | null;
  sourceUrl: string | null;
  sourceLabel: string | null;
  verifiedOn: string | null;
  validUntil: string | null;
  /** Posts only. */
  author: string | null;
  publishedOn: string | null;
  createdAt: Date;
  updatedAt: Date;
}

/** A question or solution image uploaded from the admin panel. */
export interface MediaDoc {
  _id?: ObjectId;
  testCode: string;
  file: string;
  contentType: string;
  data: Binary;
  size: number;
  uploadedAt: Date;
}

export interface Collections {
  students: Collection<StudentDoc>;
  otpRequests: Collection<OtpRequestDoc>;
  emailCodes: Collection<EmailCodeDoc>;
  rateLimits: Collection<RateLimitDoc>;
  sessions: Collection<SessionDoc>;
  sheetQueue: Collection<SheetQueueDoc>;
  exams: Collection<ExamDoc>;
  tests: Collection<TestDoc>;
  questions: Collection<QuestionDoc>;
  attempts: Collection<AttemptDoc>;
  media: Collection<MediaDoc>;
  orders: Collection<OrderDoc>;
  articles: Collection<ArticleDoc>;
  adminLog: Collection<AdminLogDoc>;
  contactMessages: Collection<ContactMessageDoc>;
}

const g = globalThis as unknown as { __mnphDb?: Promise<Collections>; __mnphDbShape?: string };

/**
 * Names of the collections this code expects. The dev server keeps the connection across code reloads, so when a
 * collection is added (as "articles" was) an old cached connection without it is replaced instead of failing.
 */
const SHAPE = "students,otpRequests,emailCodes,rateLimits,sessions,sheetQueue,exams,tests,questions,attempts,media,orders,articles,adminLog,contactMessages";

async function connect(): Promise<Collections> {
  const url = process.env.MONGO_URL;
  const name = process.env.DB_NAME;
  if (!url || !name) throw new Error("MONGO_URL and DB_NAME must be set.");
  const client = new MongoClient(url);
  await client.connect();
  const db: Db = client.db(name);
  const c: Collections = {
    students: db.collection<StudentDoc>("students"),
    otpRequests: db.collection<OtpRequestDoc>("otp_requests"),
    emailCodes: db.collection<EmailCodeDoc>("email_codes"),
    rateLimits: db.collection<RateLimitDoc>("rate_limits"),
    sessions: db.collection<SessionDoc>("sessions"),
    sheetQueue: db.collection<SheetQueueDoc>("sheet_sync_queue"),
    exams: db.collection<ExamDoc>("exams"),
    tests: db.collection<TestDoc>("tests"),
    questions: db.collection<QuestionDoc>("questions"),
    attempts: db.collection<AttemptDoc>("attempts"),
    media: db.collection<MediaDoc>("media"),
    orders: db.collection<OrderDoc>("orders"),
    articles: db.collection<ArticleDoc>("articles"),
    adminLog: db.collection<AdminLogDoc>("admin_log"),
    contactMessages: db.collection<ContactMessageDoc>("contact_messages"),
  };
  await Promise.all([
    c.students.createIndex({ phone: 1 }, { unique: true }),
    // Email is a login name, so it must be unique. Older test data may hold duplicates: then log and carry on
    // (registration still refuses an email that is already in use).
    c.students
      .createIndex({ email: 1 }, { unique: true, name: "email_unique" })
      .catch((err) => console.error("[db] could not make students.email unique; remove duplicate emails:", String(err))),
    c.emailCodes.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    c.emailCodes.createIndex({ email: 1, purpose: 1 }, { unique: true, name: "email_purpose_unique" }),
    c.sessions.createIndex({ studentId: 1, createdAt: -1 }),
    c.otpRequests.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    c.otpRequests.createIndex({ phone: 1, purpose: 1 }, { unique: true, name: "phone_purpose_unique" }),
    c.rateLimits.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    c.sessions.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    c.sheetQueue.createIndex({ lockedUntil: 1, createdAt: 1 }),
    c.exams.createIndex({ slug: 1 }, { unique: true }),
    c.tests.createIndex({ code: 1 }, { unique: true }),
    c.questions.createIndex({ testCode: 1, qNo: 1 }, { unique: true }),
    c.attempts.createIndex({ studentId: 1, testCode: 1, attemptNo: 1 }, { unique: true }),
    c.attempts.createIndex({ status: 1, deadlineAt: 1 }),
    c.media.createIndex({ testCode: 1, file: 1 }, { unique: true }),
    c.orders.createIndex({ razorpayOrderId: 1 }, { unique: true }),
    // Sparse: an Instamojo order is saved before its payment request exists, so the field can be missing at first.
    c.orders.createIndex({ instamojoRequestId: 1 }, { sparse: true }),
    c.orders.createIndex({ studentId: 1, createdAt: -1 }),
    c.orders.createIndex({ status: 1, createdAt: -1 }),
    c.articles.createIndex({ kind: 1, slug: 1 }, { unique: true }),
    c.students.createIndex({ createdAt: -1 }),
    c.attempts.createIndex({ testCode: 1, status: 1 }),
    c.adminLog.createIndex({ at: -1 }),
    c.contactMessages.createIndex({ status: 1, createdAt: -1 }),
  ]);
  // Exams, the planned tests and the demo tests are written only when SEED_TESTS=true (local and preview),
  // never as a side effect of the live site starting. Seeding only inserts what is missing.
  if (process.env.SEED_TESTS === "true") await seedTests(c);
  return c;
}

/** Shared, lazily-connected collections (one client per server process). */
export function getDb(): Promise<Collections> {
  if (!g.__mnphDb || g.__mnphDbShape !== SHAPE) {
    g.__mnphDbShape = SHAPE;
    g.__mnphDb = connect().catch((err) => {
      g.__mnphDb = undefined;
      throw err;
    });
  }
  return g.__mnphDb;
}
