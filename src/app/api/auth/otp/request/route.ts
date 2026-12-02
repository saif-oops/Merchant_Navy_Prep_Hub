import { NextResponse, type NextRequest } from "next/server";
import { normalisePhone, validatePhone, type OtpPurpose } from "@/lib/auth";
import { getDb } from "@/lib/server/db";
import { getOtpProvider } from "@/lib/server/otp-provider";
import { clientIp, fail, readJson, str } from "@/lib/server/request";

const OTP_TTL_MS = 5 * 60 * 1000;
const PHONE_LIMIT = 3;
const PHONE_WINDOW_MS = 10 * 60 * 1000;
const IP_LIMIT = 10;
const IP_WINDOW_MS = 60 * 60 * 1000;

export async function POST(req: NextRequest) {
  const body = await readJson(req);
  const purpose = str(body.purpose) as OtpPurpose;
  if (purpose !== "login" && purpose !== "register") return fail("Invalid request.", 400);
  const phoneError = validatePhone(str(body.phone));
  if (phoneError) return fail(phoneError, 400);
  const phone = normalisePhone(str(body.phone));
  const ip = clientIp(req);

  const { students, otpRequests, otpRate } = await getDb();

  const exists = Boolean(await students.findOne({ phone }, { projection: { _id: 1 } }));
  if (purpose === "login" && !exists) {
    return fail("No account uses this number yet. Please register first.", 404, "not-registered");
  }
  if (purpose === "register" && exists) {
    return fail("This number is already registered. Please log in instead.", 409, "already-registered");
  }

  const now = Date.now();
  const [byPhone, byIp] = await Promise.all([
    otpRate.countDocuments({ phone, createdAt: { $gt: new Date(now - PHONE_WINDOW_MS) } }),
    otpRate.countDocuments({ ip, createdAt: { $gt: new Date(now - IP_WINDOW_MS) } }),
  ]);
  if (byPhone >= PHONE_LIMIT) {
    return fail("Too many OTP requests for this number. Please wait 10 minutes and try again.", 429, "rate-limited");
  }
  if (byIp >= IP_LIMIT) {
    return fail("Too many OTP requests from your network. Please try again in an hour.", 429, "rate-limited");
  }
  await otpRate.insertOne({ phone, ip, createdAt: new Date(now) });

  let sent;
  try {
    sent = await getOtpProvider().send(phone);
  } catch (err) {
    console.error("[otp] send failed", err);
    return fail("We could not send the OTP right now. Please try again in a moment.", 503);
  }

  await otpRequests.deleteMany({ phone, purpose });
  await otpRequests.insertOne({
    phone,
    purpose,
    codeHash: sent.codeHash,
    providerRef: sent.providerRef,
    expiresAt: new Date(now + OTP_TTL_MS),
    attempts: 0,
    createdAt: new Date(now),
  });

  return NextResponse.json({ ok: true, value: { sentTo: phone } });
}
