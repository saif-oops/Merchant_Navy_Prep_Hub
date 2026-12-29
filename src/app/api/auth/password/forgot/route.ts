import { after, NextResponse, type NextRequest } from "next/server";
import { parseLoginId } from "@/lib/auth";
import { HOUR, MIN, emailFailure, giveBack, ipConfigRefusal, ipKey, takeLimits } from "@/lib/server/auth-routes";
import { getDb } from "@/lib/server/db";
import { codeSetup, issueCode } from "@/lib/server/email-code";
import { clientIp, fail, readJson, str } from "@/lib/server/request";
import { turnstilePasses } from "@/lib/server/turnstile";

/**
 * Forgot password step 1: email a reset code to the account's registered email.
 * The answer is the same whether or not an account exists (and the email is sent after the response),
 * so this form cannot be used to find out who is registered.
 */
export async function POST(req: NextRequest) {
  const refused = ipConfigRefusal("Password reset");
  if (refused) return refused;
  const body = await readJson(req);
  const id = parseLoginId(str(body.id));
  if (!id) return fail("Enter your registered phone number or email.", 400);
  if (!(await turnstilePasses(str(body.turnstileToken), clientIp(req)))) {
    return fail("The security check did not pass. Please wait a moment and try again.", 400, "captcha");
  }

  // Limits on the network and on what was typed apply the same to registered and unknown names.
  const limits = await takeLimits([
    { key: ipKey("forgot-ip", req), limit: 10, windowMs: HOUR, message: "Too many requests from your network. Please try again in an hour." },
    { key: `reset-id:${JSON.stringify(id)}`, limit: 3, windowMs: 10 * MIN, message: "Too many codes asked for. Please wait 10 minutes." },
  ]);
  if ("response" in limits) return limits.response;

  let testMode: boolean;
  try {
    ({ testMode } = codeSetup());
  } catch (err) {
    await giveBack(limits.slots);
    return emailFailure(err);
  }

  const { students } = await getDb();
  const student = await students.findOne("phone" in id ? { phone: id.phone } : { email: id.email }, { projection: { email: 1 } });
  if (student) {
    // A quiet cap per email too (the same email can be asked for by phone and by email address).
    const slot = await takeLimits([{ key: `reset-email:${student.email}`, limit: 3, windowMs: 10 * MIN, message: "" }]);
    if ("slots" in slot) {
      after(async () => {
        try {
          await issueCode(student.email, "reset");
        } catch (err) {
          // Only logged: the answer has gone already. Give the slots back so "Send a new code" works.
          emailFailure(err);
          await giveBack([...slot.slots, ...limits.slots]);
        }
      });
    }
  }
  return NextResponse.json({ ok: true, value: { sentTo: "", testCode: testMode } });
}
