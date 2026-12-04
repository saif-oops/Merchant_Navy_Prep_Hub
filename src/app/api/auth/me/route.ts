import { NextResponse, type NextRequest } from "next/server";
import { validateEmail, validateName } from "@/lib/auth";
import { getDb } from "@/lib/server/db";
import { fail, readJson, str } from "@/lib/server/request";
import { getSessionStudent, toProfile } from "@/lib/server/session";

export async function GET(req: NextRequest) {
  const student = await getSessionStudent(req);
  if (!student) return fail("Not logged in.", 401);
  return NextResponse.json({ ok: true, value: toProfile(student) }, { headers: { "Cache-Control": "no-store" } });
}

/** Update the student's own name and email. The phone number cannot be changed here. */
export async function PATCH(req: NextRequest) {
  const student = await getSessionStudent(req);
  if (!student) return fail("Not logged in.", 401);
  const body = await readJson(req);
  const name = str(body.name).trim().replace(/\s+/g, " ");
  const email = str(body.email).trim();
  const error = validateName(name) ?? validateEmail(email);
  if (error) return fail(error, 400);
  if (name.length > 100 || email.length > 200) return fail("Name or email is too long.", 400);
  const { students } = await getDb();
  const updated = await students.findOneAndUpdate({ _id: student._id }, { $set: { name, email } }, { returnDocument: "after" });
  if (!updated) return fail("Could not save your details.", 500);
  return NextResponse.json({ ok: true, value: toProfile(updated) });
}
