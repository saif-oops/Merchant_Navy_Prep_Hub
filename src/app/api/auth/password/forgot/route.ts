import { NextResponse, type NextRequest } from "next/server";
import { maskEmail, parseLoginId } from "@/lib/auth";
import { HOUR, MIN, emailFailure, giveBack, ipKey, takeLimits } from "@/lib/server/auth-routes";
import { getDb } from "@/lib/server/db";
import { issueCode } from "@/lib/server/email-code";
import { clientIp, fail, readJson, str } from "@/lib/server/request";
import { turnstilePasses } from "@/lib/server/turnstile";

/** Forgot password step 1: email a reset code to the account's registered email. */
export async function POST(req: NextRequest) {
  const body = await readJson(req);
  const id = parseLoginId(str(body.id));
  if (!id) return fail("Enter your registered phone number or email.", 400);
  if (!(await turnstilePasses(str(body.turnstileToken), clientIp(req)))) {
    return fail("The security check did not pass. Please wait a moment and try again.", 400, "captcha");
  }

  const ipLimit = await takeLimits([
    { key: ipKey("forgot-ip", req), limit: 10, windowMs: HOUR, message: "Too many requests from your network. Please try again in an hour." },
  ]);
  if ("response" in ipLimit) return ipLimit.response;

  const { students } = await getDb();
  const student = await students.findOne("phone" in id ? { phone: id.phone } : { email: id.email }, { projection: { email: 1 } });
  if (!student) {
    await giveBack(ipLimit.slots);
    return fail("No account uses this phone number or email. Please register first.", 404, "not-registered");
  }

  const limits = await takeLimits([
    { key: `reset-email:${student.email}`, limit: 3, windowMs: 10 * MIN, message: "Too many codes for this account. Please wait 10 minutes." },
  ]);
  if ("response" in limits) return limits.response;

  try {
    const { testMode } = await issueCode(student.email, "reset");
    return NextResponse.json({ ok: true, value: { sentTo: maskEmail(student.email), testCode: testMode } });
  } catch (err) {
    await giveBack([...limits.slots, ...ipLimit.slots]);
    return emailFailure(err);
  }
}
