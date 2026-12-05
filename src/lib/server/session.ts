import "server-only";
import { createHash, randomBytes } from "node:crypto";
import type { NextRequest, NextResponse } from "next/server";
import type { StudentProfile } from "@/lib/auth";
import { getDb, type Role, type StudentDoc } from "./db";
import { isTestEmailActive } from "./email";
import { isTestOtpActive } from "./otp-provider";

export const SESSION_COOKIE = "mnph_session";
const SESSION_DAYS = 30;
const SESSION_MS = SESSION_DAYS * 24 * 60 * 60 * 1000;
/** One account stays logged in on at most this many devices; a new login signs out the oldest. */
export const MAX_DEVICES = 2;

/**
 * Sessions are stored by a SHA-256 hash of the cookie value, never the value itself,
 * so a leaked copy of the database cannot be used to log in as anyone.
 */
export function sessionId(token: string): string {
  return createHash("sha256").update(token).digest("base64url");
}

export function toProfile(s: StudentDoc): StudentProfile {
  return { name: s.name, phone: s.phone, email: s.email, course: s.course, purchases: s.purchases };
}

export function isAdminPhone(phone: string): boolean {
  return (process.env.ADMIN_PHONES ?? "")
    .split(",")
    .map((p) => p.replace(/\D/g, "").slice(-10))
    .includes(phone);
}

/**
 * Nobody gets the admin role while the shared test code (123456) can log anyone in,
 * except under `next dev` on a developer's own computer.
 */
export function adminAllowedHere(): boolean {
  return !(isTestOtpActive() || isTestEmailActive()) || process.env.NODE_ENV === "development";
}

/** Role for a login: admin only for numbers in ADMIN_PHONES, and only where admin is allowed. */
export function roleFor(phone: string): Role {
  return isAdminPhone(phone) && adminAllowedHere() ? "admin" : "student";
}

export async function createSession(res: NextResponse, student: StudentDoc, userAgent: string) {
  const { sessions } = await getDb();
  const token = randomBytes(32).toString("base64url");
  const now = new Date();
  await sessions.insertOne({
    _id: sessionId(token),
    studentId: student._id,
    createdAt: now,
    expiresAt: new Date(now.getTime() + SESSION_MS),
    userAgent: userAgent.slice(0, 300),
  });
  const older = await sessions
    .find({ studentId: student._id }, { projection: { _id: 1 }, sort: { createdAt: -1 } })
    .skip(MAX_DEVICES)
    .toArray();
  if (older.length) await sessions.deleteMany({ _id: { $in: older.map((s) => s._id) } });
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
}

/** Sign the student out everywhere (after a password change or an admin reset). */
export async function endAllSessions(studentId: StudentDoc["_id"]): Promise<void> {
  const { sessions } = await getDb();
  await sessions.deleteMany({ studentId });
}

export function clearSessionCookie(res: NextResponse) {
  res.cookies.set(SESSION_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

/** The signed-in student for this request, or null. */
export async function getSessionStudent(req: NextRequest): Promise<StudentDoc | null> {
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const { sessions, students } = await getDb();
  const session = await sessions.findOne({ _id: sessionId(token), expiresAt: { $gt: new Date() } });
  if (!session) return null;
  return students.findOne({ _id: session.studentId });
}
