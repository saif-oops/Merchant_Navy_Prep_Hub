import { NextResponse, type NextRequest } from "next/server";
import { randomUUID } from "node:crypto";
import { MongoServerError } from "mongodb";
import { normalisePhone, validatePhone, type OtpPurpose } from "@/lib/auth";
import { getDb } from "@/lib/server/db";
import { OtpConfigError, getOtpProvider, isTestOtpActive, type OtpProvider } from "@/lib/server/otp-provider";
import { release, reserve } from "@/lib/server/rate-limit";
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

  let provider: OtpProvider;
  try {
    provider = getOtpProvider();
  } catch (err) {
    if (!(err instanceof OtpConfigError)) throw err;
    console.error(`[otp] OTP login refused: ${err.message}`);
    return fail("OTP login is not set up on the server. Please contact support.", 500, "otp-not-configured");
  }

  const { students, otpRequests } = await getDb();
  const exists = Boolean(await students.findOne({ phone }, { projection: { _id: 1 } }));
  if (purpose === "login" && !exists) {
    return fail("No account uses this number yet. Please register first.", 404, "not-registered");
  }
  if (purpose === "register" && exists) {
    return fail("This number is already registered. Please log in instead.", 409, "already-registered");
  }

  const phoneSlot = await reserve(`phone:${phone}`, PHONE_LIMIT, PHONE_WINDOW_MS);
  if (!phoneSlot) {
    return fail("Too many OTP requests for this number. Please wait 10 minutes and try again.", 429, "rate-limited");
  }
  const ip = clientIp(req);
  const ipSlot = ip ? await reserve(`ip:${ip}`, IP_LIMIT, IP_WINDOW_MS) : null;
  if (ip && !ipSlot) {
    await release(phoneSlot);
    return fail("Too many OTP requests from your network. Please try again in an hour.", 429, "rate-limited");
  }

  let sent;
  try {
    sent = await provider.send(phone);
  } catch (err) {
    console.error("[otp] send failed", err);
    await Promise.all([release(phoneSlot), release(ipSlot)]);
    return fail("Could not send the OTP, please try again.", 503, "send-failed");
  }

  // One OTP per phone+purpose: replacing it makes the previous code invalid immediately.
  const now = Date.now();
  const doc = {
    phone,
    purpose,
    codeHash: sent.codeHash,
    providerRef: sent.providerRef,
    nonce: randomUUID(),
    expiresAt: new Date(now + OTP_TTL_MS),
    attempts: 0,
    createdAt: new Date(now),
  };
  try {
    await otpRequests.replaceOne({ phone, purpose }, doc, { upsert: true });
  } catch (err) {
    // Two parallel first-time upserts: the other one created the document, so replace it.
    if (!(err instanceof MongoServerError && err.code === 11000)) throw err;
    await otpRequests.replaceOne({ phone, purpose }, doc);
  }

  return NextResponse.json({ ok: true, value: { sentTo: phone, testCode: isTestOtpActive() } });
}
