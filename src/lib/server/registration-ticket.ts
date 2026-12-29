import "server-only";
import { createHash, randomBytes } from "node:crypto";
import type { NextRequest, NextResponse } from "next/server";

/**
 * Registration ticket: step 1 (register/start) puts a random value in an http-only cookie and keeps
 * only its hash with the pending details. Step 2 (register/verify) must come from the same browser,
 * so someone who restarts registration with another person's email cannot finish it for them.
 */
const COOKIE = "mnph_reg";
const PATH = "/api/auth/register";
const MAX_AGE_S = 15 * 60;

const hash = (ticket: string) => createHash("sha256").update(ticket).digest("hex");

/** A new ticket: the value for the cookie and the hash to store. */
export function newTicket(): { ticket: string; ticketHash: string } {
  const ticket = randomBytes(32).toString("base64url");
  return { ticket, ticketHash: hash(ticket) };
}

/** Hash of the ticket this browser holds, or "" when it has none. */
export function ticketHashFrom(req: NextRequest): string {
  const ticket = req.cookies.get(COOKIE)?.value;
  return ticket ? hash(ticket) : "";
}

export function setTicket(res: NextResponse, ticket: string) {
  res.cookies.set(COOKIE, ticket, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: PATH,
    maxAge: MAX_AGE_S,
  });
}

export function clearTicket(res: NextResponse) {
  res.cookies.set(COOKIE, "", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: PATH, maxAge: 0 });
}
