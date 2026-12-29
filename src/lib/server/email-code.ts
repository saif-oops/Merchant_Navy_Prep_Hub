import "server-only";
import { createHmac, randomInt, randomUUID, timingSafeEqual } from "node:crypto";
import { MongoServerError } from "mongodb";
import { OTP_LENGTH, PREVIEW_OTP } from "@/lib/auth";
import { getDb, type CodePurpose, type PendingRegistration } from "./db";
import { EmailConfigError, getEmailSender } from "./email";

/** Codes work for 10 minutes and allow 5 wrong tries; a new code replaces the old one at once. */
const CODE_TTL_MS = 10 * 60 * 1000;
export const MAX_CODE_TRIES = 5;

function hashCode(email: string, purpose: CodePurpose, code: string): string {
  const secret = process.env.OTP_HASH_SECRET;
  if (!secret) throw new EmailConfigError("OTP_HASH_SECRET is not set.");
  return createHmac("sha256", secret).update(`${purpose}:${email}:${code}`).digest("hex");
}

function sameHash(a: string, b: string): boolean {
  const x = Buffer.from(a, "hex");
  const y = Buffer.from(b, "hex");
  return x.length === y.length && timingSafeEqual(x, y);
}

/**
 * Email a new code and keep only its hash. For registration, `pending` holds the details (with the
 * password hash) until the code is confirmed. Returns whether the fixed test code was used.
 * Throws EmailConfigError when email is not set up, or the sender's error when sending fails.
 */
export async function issueCode(email: string, purpose: CodePurpose, pending: PendingRegistration | null = null): Promise<{ testMode: boolean }> {
  const sender = getEmailSender();
  const code = sender.testMode ? PREVIEW_OTP : String(randomInt(0, 10 ** OTP_LENGTH)).padStart(OTP_LENGTH, "0");
  const codeHash = hashCode(email, purpose, code);
  await sender.send({ to: email, code, purpose });

  const { emailCodes } = await getDb();
  const now = Date.now();
  const doc = { email, purpose, codeHash, nonce: randomUUID(), expiresAt: new Date(now + CODE_TTL_MS), attempts: 0, createdAt: new Date(now), pending };
  try {
    await emailCodes.replaceOne({ email, purpose }, doc, { upsert: true });
  } catch (err) {
    // Two parallel first-time upserts: the other one created the document, so replace it.
    if (!(err instanceof MongoServerError && err.code === 11000)) throw err;
    await emailCodes.replaceOne({ email, purpose }, doc);
  }
  return { testMode: sender.testMode };
}

/**
 * Check that codes can be issued (email sender and OTP_HASH_SECRET set up) without sending anything.
 * Throws EmailConfigError like issueCode. Returns whether the fixed test code is in use.
 */
export function codeSetup(): { testMode: boolean } {
  const sender = getEmailSender();
  if (!process.env.OTP_HASH_SECRET) throw new EmailConfigError("OTP_HASH_SECRET is not set.");
  return { testMode: sender.testMode };
}

export type CodeCheck =
  | { ok: true; pending: PendingRegistration | null }
  | { ok: false; reason: "expired" | "locked" | "wrong" | "used" };

/** Check a code once. The try is counted before checking, so parallel guesses cannot pass the limit. */
export async function checkCode(email: string, purpose: CodePurpose, code: string, ticketHash?: string): Promise<CodeCheck> {
  if (!new RegExp(`^\\d{${OTP_LENGTH}}$`).test(code)) return { ok: false, reason: "wrong" };
  const { emailCodes } = await getDb();
  const doc = await emailCodes.findOneAndUpdate(
    { email, purpose, expiresAt: { $gt: new Date() }, attempts: { $lt: MAX_CODE_TRIES } },
    { $inc: { attempts: 1 } },
    { returnDocument: "after" },
  );
  if (!doc) {
    const locked = await emailCodes.findOne({ email, purpose, expiresAt: { $gt: new Date() } }, { projection: { _id: 1 } });
    return { ok: false, reason: locked ? "locked" : "expired" };
  }
  if (!sameHash(hashCode(email, purpose, code), doc.codeHash)) {
    return { ok: false, reason: doc.attempts >= MAX_CODE_TRIES ? "locked" : "wrong" };
  }
  // Registration: the code works only in the browser that started this registration (its ticket),
  // so a second "start" with someone else's email and a different password cannot take over the account.
  if (ticketHash !== undefined && !sameHash(ticketHash, doc.pending?.ticketHash ?? "")) return { ok: false, reason: "used" };
  // Use exactly once: fails if a parallel request used it or a resend replaced it (new nonce).
  const used = await emailCodes.deleteOne({ _id: doc._id, nonce: doc.nonce });
  if (used.deletedCount !== 1) return { ok: false, reason: "used" };
  return { ok: true, pending: doc.pending ?? null };
}

export const CODE_ERRORS: Record<Exclude<CodeCheck, { ok: true }>["reason"], string> = {
  expired: "This code has expired. Please ask for a new one.",
  locked: "Too many wrong tries. Please ask for a new code.",
  wrong: "That code is not correct. Check the email and try again.",
  used: "This code is no longer valid. Use the latest code or ask for a new one.",
};
