import { NextResponse, type NextRequest } from "next/server";
import { PASSWORD_MAX, parseLoginId } from "@/lib/auth";
import { HOUR, MIN, ipKey, takeLimits } from "@/lib/server/auth-routes";
import { getDb } from "@/lib/server/db";
import { verifyPassword } from "@/lib/server/password";
import { clearLimit, release } from "@/lib/server/rate-limit";
import { fail, readJson, str } from "@/lib/server/request";
import { createSession, roleFor, toProfile } from "@/lib/server/session";

const WRONG = "The phone number, email or password is not correct.";

/** Log in with the phone number or email and the password. */
export async function POST(req: NextRequest) {
  const body = await readJson(req);
  const id = parseLoginId(str(body.id));
  const password = str(body.password);
  if (!id || !password || password.length > PASSWORD_MAX) return fail(WRONG, 400, "wrong-login");

  // Failed tries per network; a successful login gives its slot back.
  const ipLimit = await takeLimits([
    { key: ipKey("login-ip", req), limit: 30, windowMs: HOUR, message: "Too many wrong tries from your network. Please try again in an hour." },
  ]);
  if ("response" in ipLimit) return ipLimit.response;

  const { students } = await getDb();
  const student = await students.findOne("phone" in id ? { phone: id.phone } : { email: id.email });
  // 5 tries per account (or per unknown name) in 15 minutes.
  const accountKey = `login:${student ? String(student._id) : JSON.stringify(id)}`;
  const account = await takeLimits([
    { key: accountKey, limit: 5, windowMs: 15 * MIN, message: "Too many wrong tries. Wait 15 minutes, or use “Forgot password”." },
  ]);
  if ("response" in account) return account.response;

  if (!student) {
    await verifyPassword(password, null);
    return fail(WRONG, 400, "wrong-login");
  }
  if (!student.passwordHash) {
    await verifyPassword(password, null);
    return fail("This account has no password yet. Use “Forgot password” to set one.", 400, "no-password");
  }
  if (!(await verifyPassword(password, student.passwordHash))) return fail(WRONG, 400, "wrong-login");

  await Promise.all([clearLimit(accountKey), ...ipLimit.slots.map((s) => release(s))]);
  const updated = await students.findOneAndUpdate(
    { _id: student._id },
    { $set: { lastLoginAt: new Date(), role: roleFor(student.phone) } },
    { returnDocument: "after" },
  );
  if (!updated) return fail(WRONG, 400, "wrong-login");
  const res = NextResponse.json({ ok: true, value: toProfile(updated) });
  await createSession(res, updated, req.headers.get("user-agent") ?? "");
  return res;
}
