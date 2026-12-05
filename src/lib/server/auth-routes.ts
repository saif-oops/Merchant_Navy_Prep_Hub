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

/** The response when sending an email failed. */
export function emailFailure(err: unknown): NextResponse {
  if (err instanceof EmailConfigError) {
    console.error(`[email] not set up: ${err.message}`);
    return fail("Email is not set up on the server yet. Please contact support.", 500, "email-not-configured");
  }
  console.error("[email] send failed", err);
  return fail("Could not send the email. Please try again in a minute.", 503, "send-failed");
}
