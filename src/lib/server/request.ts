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
