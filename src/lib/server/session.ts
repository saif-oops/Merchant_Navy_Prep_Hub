import "server-only";
import { randomBytes } from "node:crypto";
import type { NextRequest, NextResponse } from "next/server";
import type { StudentProfile } from "@/lib/auth";
import { getDb, type StudentDoc } from "./db";

export const SESSION_COOKIE = "mnph_session";
const SESSION_DAYS = 30;
const SESSION_MS = SESSION_DAYS * 24 * 60 * 60 * 1000;

export function toProfile(s: StudentDoc): StudentProfile {
  return { name: s.name, phone: s.phone, email: s.email, course: s.course, purchases: s.purchases };
}

export function isAdminPhone(phone: string): boolean {
  return (process.env.ADMIN_PHONES ?? "")
    .split(",")
    .map((p) => p.replace(/\D/g, "").slice(-10))
    .includes(phone);
}

export async function createSession(res: NextResponse, student: StudentDoc, userAgent: string) {
  const { sessions } = await getDb();
  const token = randomBytes(32).toString("base64url");
  const now = new Date();
  await sessions.insertOne({
    _id: token,
    studentId: student._id,
    createdAt: now,
    expiresAt: new Date(now.getTime() + SESSION_MS),
    userAgent: userAgent.slice(0, 300),
  });
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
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
  const session = await sessions.findOne({ _id: token, expiresAt: { $gt: new Date() } });
  if (!session) return null;
  return students.findOne({ _id: session.studentId });
}
