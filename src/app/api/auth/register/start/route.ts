import { NextResponse, type NextRequest } from "next/server";
import { maskEmail, normalisePhone, validateCourse, validateEmail, validateName, validatePassword, validatePhone, type CourseValue } from "@/lib/auth";
import { HOUR, MIN, emailFailure, giveBack, ipConfigRefusal, ipKey, takeLimits } from "@/lib/server/auth-routes";
import { getDb } from "@/lib/server/db";
import { issueCode } from "@/lib/server/email-code";
import { hashPassword } from "@/lib/server/password";
import { newTicket, setTicket } from "@/lib/server/registration-ticket";
import { clientIp, fail, readJson, str } from "@/lib/server/request";
import { turnstilePasses } from "@/lib/server/turnstile";

/** Registration step 1: check the details, keep them with a code, and email the code. Nothing is saved as an account yet. */
export async function POST(req: NextRequest) {
  const refused = ipConfigRefusal("Registration");
  if (refused) return refused;
  const body = await readJson(req);
  const name = str(body.name).trim().replace(/\s+/g, " ");
  const phone = normalisePhone(str(body.phone));
  const email = str(body.email).trim().toLowerCase();
  const course = str(body.course);
  const password = str(body.password);
  const error =
    validateName(name) ?? validatePhone(phone) ?? validateEmail(email) ?? validateCourse(course) ?? validatePassword(password, { phone, email });
  if (error) return fail(error, 400);
  if (name.length > 100 || email.length > 200) return fail("Registration details are too long.", 400);

  if (!(await turnstilePasses(str(body.turnstileToken), clientIp(req)))) {
    return fail("The security check did not pass. Please wait a moment and try again.", 400, "captcha");
  }

  const { students } = await getDb();
  const [byPhone, byEmail] = await Promise.all([
    students.findOne({ phone }, { projection: { _id: 1 } }),
    students.findOne({ email }, { projection: { _id: 1 } }),
  ]);
  if (byPhone) return fail("This number is already registered. Please log in instead.", 409, "already-registered");
  if (byEmail) return fail("This email is already registered. Please log in instead.", 409, "already-registered");

  const limits = await takeLimits([
    { key: `reg-email:${email}`, limit: 3, windowMs: 10 * MIN, message: "Too many codes for this email. Please wait 10 minutes." },
    { key: `reg-phone:${phone}`, limit: 3, windowMs: 10 * MIN, message: "Too many tries for this number. Please wait 10 minutes." },
    { key: ipKey("reg-ip", req), limit: 10, windowMs: HOUR, message: "Too many registrations from your network. Please try again in an hour." },
  ]);
  if ("response" in limits) return limits.response;

  try {
    const { ticket, ticketHash } = newTicket();
    const pending = { name, phone, email, course: course as CourseValue, passwordHash: await hashPassword(password), ticketHash };
    const { testMode } = await issueCode(email, "register", pending);
    const res = NextResponse.json({ ok: true, value: { sentTo: maskEmail(email), testCode: testMode } });
    setTicket(res, ticket);
    return res;
  } catch (err) {
    await giveBack(limits.slots);
    return emailFailure(err);
  }
}
