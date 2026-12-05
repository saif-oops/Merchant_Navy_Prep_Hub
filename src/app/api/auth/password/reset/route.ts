import { NextResponse, type NextRequest } from "next/server";
import { parseLoginId, validatePassword } from "@/lib/auth";
import { HOUR, ipKey, takeLimits } from "@/lib/server/auth-routes";
import { getDb } from "@/lib/server/db";
import { CODE_ERRORS, checkCode } from "@/lib/server/email-code";
import { hashPassword } from "@/lib/server/password";
import { clearLimit } from "@/lib/server/rate-limit";
import { fail, readJson, str } from "@/lib/server/request";
import { createSession, endAllSessions, roleFor, toProfile } from "@/lib/server/session";

/** Forgot password step 2: the emailed code and a new password. Signs out every device, then logs this one in. */
export async function POST(req: NextRequest) {
  const body = await readJson(req);
  const id = parseLoginId(str(body.id));
  const code = str(body.code);
  const password = str(body.password);
  if (!id) return fail("Enter your registered phone number or email.", 400);

  const { students } = await getDb();
  const student = await students.findOne("phone" in id ? { phone: id.phone } : { email: id.email });
  if (!student) return fail(CODE_ERRORS.expired, 400, "code-expired");
  const weak = validatePassword(password, { phone: student.phone, email: student.email });
  if (weak) return fail(weak, 400, "weak-password");

  const limits = await takeLimits([
    { key: ipKey("code-ip", req), limit: 30, windowMs: HOUR, message: "Too many tries from your network. Please try again in an hour." },
  ]);
  if ("response" in limits) return limits.response;

  const check = await checkCode(student.email, "reset", code);
  if (!check.ok) return fail(CODE_ERRORS[check.reason], check.reason === "locked" ? 429 : 400, `code-${check.reason}`);

  const now = new Date();
  const updated = await students.findOneAndUpdate(
    { _id: student._id },
    {
      $set: { passwordHash: await hashPassword(password), passwordChangedAt: now, emailVerified: true, lastLoginAt: now, role: roleFor(student.phone) },
    },
    { returnDocument: "after" },
  );
  if (!updated) return fail("Could not save the new password. Please try again.", 500);
  await Promise.all([endAllSessions(student._id), clearLimit(`login:${String(student._id)}`)]);

  const res = NextResponse.json({ ok: true, value: toProfile(updated) });
  await createSession(res, updated, req.headers.get("user-agent") ?? "");
  return res;
}
