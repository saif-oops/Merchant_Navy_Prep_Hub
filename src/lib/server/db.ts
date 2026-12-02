import "server-only";
import { MongoClient, type Collection, type Db, type ObjectId } from "mongodb";
import type { CourseValue, OtpPurpose } from "@/lib/auth";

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
}

export interface OtpRequestDoc {
  _id?: ObjectId;
  phone: string;
  purpose: OtpPurpose;
  /** HMAC of the code for providers where we create the code; null when the provider checks it. */
  codeHash: string | null;
  /** Provider reference (e.g. VerifyNow verificationId). Never the code itself. */
  providerRef: string | null;
  expiresAt: Date;
  attempts: number;
  createdAt: Date;
}

export interface OtpRateDoc {
  _id?: ObjectId;
  phone: string;
  ip: string;
  createdAt: Date;
}

export interface SessionDoc {
  _id: string;
  studentId: ObjectId;
  createdAt: Date;
  expiresAt: Date;
  userAgent: string;
}

export interface SheetRow {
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

interface Collections {
  students: Collection<StudentDoc>;
  otpRequests: Collection<OtpRequestDoc>;
  otpRate: Collection<OtpRateDoc>;
  sessions: Collection<SessionDoc>;
  sheetQueue: Collection<SheetQueueDoc>;
}

const g = globalThis as unknown as { __mnphDb?: Promise<Collections> };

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
    otpRate: db.collection<OtpRateDoc>("otp_rate_log"),
    sessions: db.collection<SessionDoc>("sessions"),
    sheetQueue: db.collection<SheetQueueDoc>("sheet_sync_queue"),
  };
  await Promise.all([
    c.students.createIndex({ phone: 1 }, { unique: true }),
    c.otpRequests.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    c.otpRequests.createIndex({ phone: 1, purpose: 1, createdAt: -1 }),
    c.otpRate.createIndex({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 }),
    c.otpRate.createIndex({ phone: 1, createdAt: -1 }),
    c.otpRate.createIndex({ ip: 1, createdAt: -1 }),
    c.sessions.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    c.sheetQueue.createIndex({ createdAt: 1 }),
  ]);
  return c;
}

/** Shared, lazily-connected collections (one client per server process). */
export function getDb(): Promise<Collections> {
  if (!g.__mnphDb) {
    g.__mnphDb = connect().catch((err) => {
      g.__mnphDb = undefined;
      throw err;
    });
  }
  return g.__mnphDb;
}
