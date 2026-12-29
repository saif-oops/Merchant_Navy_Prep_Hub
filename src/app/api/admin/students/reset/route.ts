import { NextResponse, type NextRequest } from "next/server";
import { normalisePhone, validatePhone } from "@/lib/auth";
import { logAdmin, requireAdmin } from "@/lib/server/admin";
import { loginLimitKeys } from "@/lib/server/auth-routes";
import { getDb } from "@/lib/server/db";
import { hashPassword, temporaryPassword } from "@/lib/server/password";
import { clearLimit } from "@/lib/server/rate-limit";
import { fail, readJson, str } from "@/lib/server/request";
import { endAllSessions } from "@/lib/server/session";

/**
 * Admin only: give a student a one-time password (for example when their email is wrong and the reset code
 * never arrives). Signs the student out everywhere. The password is shown once and never stored in plain text.
 */
export async function POST(req: NextRequest) {
  const admin = await requireAdmin(req);
  if (!admin) return fail("Not found.", 404);
  const body = await readJson(req);
  const phoneError = validatePhone(str(body.phone));
  if (phoneError) return fail(phoneError, 400);
  const phone = normalisePhone(str(body.phone));

  const { students } = await getDb();
  const student = await students.findOne({ phone }, { projection: { name: 1, email: 1, phone: 1 } });
  if (!student) return fail("No student uses this phone number.", 404);

  const password = temporaryPassword();
  await students.updateOne({ _id: student._id }, { $set: { passwordHash: await hashPassword(password), passwordChangedAt: new Date() } });
  await Promise.all([endAllSessions(student._id), clearLimit(loginLimitKeys(null, String(student._id)).account)]);
  // Never the password itself.
  await logAdmin(admin, "password.reset", student.phone, { studentId: String(student._id), name: student.name });
  return NextResponse.json(
    { ok: true, value: { name: student.name, email: student.email, phone: student.phone, password } },
    { headers: { "Cache-Control": "no-store" } },
  );
}
