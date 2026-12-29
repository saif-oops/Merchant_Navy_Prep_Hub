import "server-only";
import { isIP } from "node:net";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Client IP from the hosting platform's trusted header (env TRUSTED_IP_HEADER) only.
 * Returns null when the header is not configured or holds no valid IP.
 */
export function clientIp(req: NextRequest): string | null {
  const header = process.env.TRUSTED_IP_HEADER?.trim();
  if (!header) return null;
  // A trusted platform header holds exactly one IP; lists (like X-Forwarded-For) can be spoofed, so they are ignored.
  const value = req.headers.get(header)?.trim() ?? "";
  return isIP(value) ? value : null;
}

export async function readJson(req: NextRequest): Promise<Record<string, unknown>> {
  try {
    const body = await req.json();
    return body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

export const str = (v: unknown): string => (typeof v === "string" ? v : "");

export function fail(error: string, status: number, code?: string) {
  return NextResponse.json(code ? { ok: false, error, code } : { ok: false, error }, { status });
}

/**
 * The site's public address (https://… in production): NEXT_PUBLIC_SITE_URL when set, else the request's own origin.
 * Used for links a payment gateway sends the student back to.
 */
export function publicOrigin(req: NextRequest): string {
  const fromEnv = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, "");
  return fromEnv && /^https?:\/\//.test(fromEnv) ? fromEnv : req.nextUrl.origin;
}

/**
 * On the live site (SITE_MODE=live) payment return and webhook links must come from NEXT_PUBLIC_SITE_URL, never from
 * the request's Host header (which a client can set). Returns why payments must stay closed, or null when all is well.
 */
export function liveSiteUrlProblem(): string | null {
  if (process.env.SITE_MODE !== "live") return null;
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim() ?? "";
  if (!raw) return "NEXT_PUBLIC_SITE_URL is not set";
  let host: string;
  try {
    const url = new URL(raw);
    if (!/^https?:$/.test(url.protocol)) return "NEXT_PUBLIC_SITE_URL is not an http(s) address";
    host = url.hostname.toLowerCase();
  } catch {
    return "NEXT_PUBLIC_SITE_URL is not a valid address";
  }
  if (host === "localhost" || host === "127.0.0.1" || host === "[::1]" || host === "::1" || host.endsWith(".localhost")) {
    return "NEXT_PUBLIC_SITE_URL points to localhost";
  }
  return null;
}
