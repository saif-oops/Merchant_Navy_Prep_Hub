import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { EmailConfigError } from "./email";
import { release, reserve, type Reservation } from "./rate-limit";
import { clientIp, fail } from "./request";

/** Shared pieces of the password login routes. */

export const MIN = 60 * 1000;
export const HOUR = 60 * MIN;

/**
 * Take one slot from each limit, or give back the ones taken and return the error response.
 * Limits whose key is null (no trusted client IP on this computer) are skipped.
 */
export async function takeLimits(
  limits: { key: string | null; limit: number; windowMs: number; message: string }[],
): Promise<{ slots: Reservation[] } | { response: NextResponse }> {
  const slots: Reservation[] = [];
  for (const l of limits) {
    if (!l.key) continue;
    const slot = await reserve(l.key, l.limit, l.windowMs);
    if (!slot) {
      await Promise.all(slots.map((s) => release(s)));
      return { response: fail(l.message, 429, "rate-limited") };
    }
    slots.push(slot);
  }
  return { slots };
}

export const giveBack = (slots: Reservation[]) => Promise.all(slots.map((s) => release(s)));

export function ipKey(prefix: string, req: NextRequest): string | null {
  const ip = clientIp(req);
  return ip ? `${prefix}:${ip}` : null;
}

/**
 * The live site must know each visitor's real IP (TRUSTED_IP_HEADER), or the per-network limits on
 * login, codes and password reset are skipped. Returns a 503 response then; null when all is well.
 */
export function ipConfigRefusal(what = "Login"): NextResponse | null {
  if (process.env.SITE_MODE !== "live" || process.env.TRUSTED_IP_HEADER?.trim()) return null;
  console.error("[auth] refused: SITE_MODE=live needs TRUSTED_IP_HEADER (the hosting platform's client-IP header), or the per-network limits do not work.");
  return fail(`${what} is not available right now. Please try again later.`, 503, "not-configured");
}

/**
 * Wrong-password limits. Counted per network + account (and per network), so someone who only knows a
 * student's phone or email cannot lock the student out: the student can still log in from their own network.
 * The per-account limit is only a high backstop against guessing spread over many networks.
 */
export function loginLimitKeys(ip: string | null, account: string) {
  return {
    pair: `login:${ip ?? "no-ip"}:${account}`,
    account: `login-acct:${account}`,
  };
}

/** The response when sending an email failed. */
export function emailFailure(err: unknown): NextResponse {
  if (err instanceof EmailConfigError) {
    console.error(`[email] not set up: ${err.message}`);
    return fail("Email is not set up on the server yet. Please contact support.", 500, "email-not-configured");
  }
  console.error("[email] send failed", err);
  return fail("Could not send the email. Please try again in a minute.", 503, "send-failed");
}
