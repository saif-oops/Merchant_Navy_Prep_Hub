import { NextResponse, type NextRequest } from "next/server";
import { PASSWORD_MAX, parseLoginId } from "@/lib/auth";
import { HOUR, MIN, giveBack, ipConfigRefusal, loginLimitKeys, takeLimits } from "@/lib/server/auth-routes";
import { getDb, type StudentDoc } from "@/lib/server/db";
import { hashPassword, needsRehash, verifyPassword } from "@/lib/server/password";
import { clearLimit } from "@/lib/server/rate-limit";
import { clientIp, fail, readJson, str } from "@/lib/server/request";
import { createSession, roleFor, toProfile } from "@/lib/server/session";

// One message for every failure, so the answer never tells whether an account exists or has a password.
const WRONG = "The phone number, email or password is not correct. If you never set a password, use “Forgot password”.";

/** Log in with the phone number or email and the password. */
export async function POST(req: NextRequest) {
  const refused = ipConfigRefusal("Login");
  if (refused) return refused;
  const body = await readJson(req);
  const id = parseLoginId(str(body.id));
  const password = str(body.password);
  if (!id || !password || password.length > PASSWORD_MAX) return fail(WRONG, 400, "wrong-login");

  // Failed tries count; a successful login gives its slots back and clears this network's count.
  const ip = clientIp(req);
  const ipLimit = await takeLimits([
    { key: ip ? `login-ip:${ip}` : null, limit: 30, windowMs: HOUR, message: "Too many wrong tries from your network. Please try again in an hour." },
  ]);
  if ("response" in ipLimit) return ipLimit.response;

  const { students } = await getDb();
  const student = await students.findOne("phone" in id ? { phone: id.phone } : { email: id.email });
  const keys = loginLimitKeys(ip, student ? String(student._id) : JSON.stringify(id));
  const limits = await takeLimits([
    { key: keys.pair, limit: 10, windowMs: 15 * MIN, message: "Too many wrong tries. Wait 15 minutes, or use “Forgot password”." },
    { key: keys.account, limit: 50, windowMs: HOUR, message: "Too many wrong tries for this account. Please wait an hour, or use “Forgot password”." },
  ]);
  if ("response" in limits) {
    await giveBack(ipLimit.slots);
    return limits.response;
  }

  // verifyPassword does the same work without a hash, so the timing does not reveal the account either.
  if (!(await verifyPassword(password, student?.passwordHash ?? null)) || !student) return fail(WRONG, 400, "wrong-login");

  await Promise.all([clearLimit(keys.pair), giveBack([...ipLimit.slots, ...limits.slots.filter((s) => s.key !== keys.pair)])]);
  const set: Partial<StudentDoc> = { lastLoginAt: new Date(), role: roleFor(student.phone) };
  // Hashes made with the older, cheaper scrypt settings are upgraded on the next successful login.
  if (needsRehash(student.passwordHash)) set.passwordHash = await hashPassword(password);
  const updated = await students.findOneAndUpdate({ _id: student._id }, { $set: set }, { returnDocument: "after" });
  if (!updated) return fail(WRONG, 400, "wrong-login");
  const res = NextResponse.json({ ok: true, value: toProfile(updated) });
  await createSession(res, updated, req.headers.get("user-agent") ?? "");
  return res;
}
