import { after, NextResponse, type NextRequest } from "next/server";
import { MongoServerError, ObjectId } from "mongodb";
import {
  normalisePhone,
  validateCourse,
  validateEmail,
  validateName,
  validatePhone,
  type CourseValue,
  type OtpPurpose,
} from "@/lib/auth";
import { getDb, type StudentDoc } from "@/lib/server/db";
import { getOtpProvider, isTestOtpActive } from "@/lib/server/otp-provider";
import { reserve } from "@/lib/server/rate-limit";
import { clientIp, fail, readJson, str } from "@/lib/server/request";
import { createSession, isAdminPhone, toProfile } from "@/lib/server/session";
import { queueRegistration, syncQueuedRegistrations } from "@/lib/server/sheet-sync";

const MAX_ATTEMPTS = 5;
/** Code checks per network per hour, so one attacker cannot guess codes across many numbers. */
const IP_VERIFY_LIMIT = 30;
const IP_VERIFY_WINDOW_MS = 60 * 60 * 1000;
const TOO_MANY = "Too many wrong attempts. Please request a new OTP.";

export async function POST(req: NextRequest) {
  const body = await readJson(req);
  const purpose = str(body.purpose) as OtpPurpose;
  if (purpose !== "login" && purpose !== "register") return fail("Invalid request.", 400);
  const phoneError = validatePhone(str(body.phone));
  if (phoneError) return fail(phoneError, 400);
  const phone = normalisePhone(str(body.phone));
  const code = str(body.code);
  if (!/^\d{6}$/.test(code)) return fail("That code is not correct. Check the OTP and try again.", 400);

  let profile: { name: string; email: string; course: CourseValue } | null = null;
  if (purpose === "register") {
    const p = (body.profile && typeof body.profile === "object" ? body.profile : {}) as Record<string, unknown>;
    const name = str(p.name).trim().replace(/\s+/g, " ");
    const email = str(p.email).trim().toLowerCase();
    const course = str(p.course);
    const err = validateName(name) ?? validateEmail(email) ?? validateCourse(course);
    if (err) return fail(err, 400);
    if (name.length > 100 || email.length > 200) return fail("Registration details are too long.", 400);
    profile = { name, email, course: course as CourseValue };
  }

  const ip = clientIp(req);
  if (ip && !(await reserve(`verify-ip:${ip}`, IP_VERIFY_LIMIT, IP_VERIFY_WINDOW_MS))) {
    return fail("Too many attempts from your network. Please try again in an hour.", 429, "rate-limited");
  }

  const { otpRequests, students } = await getDb();
  // Count the attempt atomically before checking, so parallel guesses cannot bypass the limit.
  const otp = await otpRequests.findOneAndUpdate(
    { phone, purpose, expiresAt: { $gt: new Date() }, attempts: { $lt: MAX_ATTEMPTS } },
    { $inc: { attempts: 1 } },
    { returnDocument: "after" },
  );
  if (!otp) {
    const locked = await otpRequests.findOne({ phone, purpose, expiresAt: { $gt: new Date() } }, { projection: { _id: 1 } });
    if (locked) return fail(TOO_MANY, 429, "too-many-attempts");
    return fail("This OTP has expired. Please request a new one.", 400, "otp-expired");
  }

  let valid = false;
  try {
    valid = await getOtpProvider().check(phone, code, otp);
  } catch (err) {
    // The provider failed, not the student: give the attempt back.
    console.error("[otp] check failed", err);
    await otpRequests.updateOne({ _id: otp._id, nonce: otp.nonce, attempts: { $gt: 0 } }, { $inc: { attempts: -1 } });
    return fail("Could not verify the OTP, please try again.", 503, "verify-failed");
  }
  if (!valid) {
    if (otp.attempts >= MAX_ATTEMPTS) return fail(TOO_MANY, 429, "too-many-attempts");
    return fail("That code is not correct. Check the OTP and try again.", 400, "wrong-code");
  }
  // Consume exactly once. Fails if a parallel request used it or a resend replaced it (new nonce).
  const consumed = await otpRequests.deleteOne({ _id: otp._id, nonce: otp.nonce });
  if (consumed.deletedCount !== 1) {
    return fail("This OTP is no longer valid. Please use the latest code or request a new one.", 400, "otp-expired");
  }

  const now = new Date();
  // Never hand out admin while the shared preview code (123456) can log anyone in,
  // except on a developer's own computer (next dev), so the admin panel can be tried locally.
  const role = isAdminPhone(phone) && (!isTestOtpActive() || process.env.NODE_ENV === "development") ? "admin" : "student";
  let student: StudentDoc | null;

  if (purpose === "register") {
    const doc: StudentDoc = {
      _id: new ObjectId(),
      ...profile!,
      phone,
      role,
      purchases: [],
      createdAt: now,
      lastLoginAt: now,
    };
    try {
      await students.insertOne(doc);
    } catch (err) {
      if (err instanceof MongoServerError && err.code === 11000) {
        return fail("This number is already registered. Please log in instead.", 409, "already-registered");
      }
      throw err;
    }
    student = doc;
    await queueRegistration(doc);
    after(syncQueuedRegistrations);
  } else {
    student = await students.findOneAndUpdate(
      { phone },
      { $set: { lastLoginAt: now, role } },
      { returnDocument: "after" },
    );
    if (!student) return fail("Account not found. Please register first.", 404, "not-registered");
  }

  const res = NextResponse.json({ ok: true, value: toProfile(student) });
  await createSession(res, student, req.headers.get("user-agent") ?? "");
  return res;
}
