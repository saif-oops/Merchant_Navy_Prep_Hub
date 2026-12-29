import { after, NextResponse, type NextRequest } from "next/server";
import { MongoServerError, ObjectId } from "mongodb";
import { validateEmail } from "@/lib/auth";
import { HOUR, emailFailure, ipConfigRefusal, ipKey, takeLimits } from "@/lib/server/auth-routes";
import { getDb, type StudentDoc } from "@/lib/server/db";
import { CODE_ERRORS, checkCode } from "@/lib/server/email-code";
import { clearTicket, ticketHashFrom } from "@/lib/server/registration-ticket";
import { fail, readJson, str } from "@/lib/server/request";
import { createSession, roleFor, toProfile } from "@/lib/server/session";
import { queueRegistration, syncQueuedRegistrations } from "@/lib/server/sheet-sync";

/** Registration step 2: the emailed code creates the account (email confirmed) and logs the student in. */
export async function POST(req: NextRequest) {
  const refused = ipConfigRefusal("Registration");
  if (refused) return refused;
  const body = await readJson(req);
  const email = str(body.email).trim().toLowerCase();
  const code = str(body.code);
  if (validateEmail(email)) return fail("Please start the registration again.", 400);

  const limits = await takeLimits([
    { key: ipKey("code-ip", req), limit: 30, windowMs: HOUR, message: "Too many tries from your network. Please try again in an hour." },
  ]);
  if ("response" in limits) return limits.response;

  let check;
  try {
    check = await checkCode(email, "register", code, ticketHashFrom(req));
  } catch (err) {
    return emailFailure(err);
  }
  if (!check.ok) return fail(CODE_ERRORS[check.reason], check.reason === "locked" ? 429 : 400, `code-${check.reason}`);
  const p = check.pending;
  if (!p) return fail("Please start the registration again.", 400);

  const now = new Date();
  const student: StudentDoc = {
    _id: new ObjectId(),
    name: p.name,
    phone: p.phone,
    email: p.email,
    course: p.course,
    role: roleFor(p.phone),
    purchases: [],
    createdAt: now,
    lastLoginAt: now,
    passwordHash: p.passwordHash,
    emailVerified: true,
    passwordChangedAt: now,
  };
  const { students } = await getDb();
  try {
    await students.insertOne(student);
  } catch (err) {
    if (err instanceof MongoServerError && err.code === 11000) {
      return fail("This number or email is already registered. Please log in instead.", 409, "already-registered");
    }
    throw err;
  }
  await queueRegistration(student);
  after(syncQueuedRegistrations);

  const res = NextResponse.json({ ok: true, value: toProfile(student) });
  clearTicket(res);
  await createSession(res, student, req.headers.get("user-agent") ?? "");
  return res;
}
