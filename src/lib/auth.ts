/**
 * Sign-in contract shared by the screens and the future backend.
 *
 * `authService` calls the server routes. The server re-validates everything,
 * sends the OTP through the provider chosen by OTP_PROVIDER, stores accounts
 * in MongoDB and keeps the session in an http-only cookie.
 */

export const COURSES = [
  { value: "dns", label: "DNS" },
  { value: "bsc-nautical-science", label: "B.Sc. in Nautical Science" },
  { value: "btech-marine-engineering", label: "B.Tech in Marine Engineering" },
  { value: "gp-rating", label: "GP Rating" },
] as const;

export type CourseValue = (typeof COURSES)[number]["value"];

export interface StudentProfile {
  name: string;
  /** 10-digit Indian mobile number, without +91. */
  phone: string;
  email: string;
  course: CourseValue;
  /**
   * Slugs of test series and packages this student has bought. Filled by the
   * backend after payment; a package unlocks every series it contains.
   */
  purchases?: string[];
}

export type OtpPurpose = "register" | "login";

export const OTP_LENGTH = 6;
export const RESEND_SECONDS = 30;

/* ------------------------------------------------------------------ */
/* Validation (used by the forms; the backend must validate again)     */
/* ------------------------------------------------------------------ */

export function normalisePhone(input: string): string {
  const digits = input.replace(/\D/g, "");
  return digits.length === 12 && digits.startsWith("91") ? digits.slice(2) : digits;
}

export function validateName(name: string): string | null {
  const n = name.trim();
  if (!n) return "Enter your full name.";
  if (n.length < 2) return "Name looks too short.";
  if (!/^[\p{L}\p{M} .'-]+$/u.test(n) || !/\p{L}/u.test(n)) return "Use letters only.";
  return null;
}

export function validatePhone(phone: string): string | null {
  const p = normalisePhone(phone);
  if (!p) return "Enter your mobile number.";
  if (!/^[6-9]\d{9}$/.test(p)) return "Enter a valid 10-digit Indian mobile number.";
  return null;
}

export function validateEmail(email: string): string | null {
  const e = email.trim();
  if (!e) return "Enter your email address.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e)) return "Enter a valid email address, like name@example.com.";
  return null;
}

export function validateCourse(course: string): string | null {
  return COURSES.some((c) => c.value === course) ? null : "Choose your course.";
}

/** Only allow redirects to paths on this site. */
export function safeNext(next: string | null | undefined): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.includes("\\") || /[\u0000-\u001f]/.test(next)) return "/";
  return next;
}

export function courseLabel(value: CourseValue): string {
  return COURSES.find((c) => c.value === value)?.label ?? value;
}

/* ------------------------------------------------------------------ */
/* Service: calls the server routes in src/app/api/auth                */
/* ------------------------------------------------------------------ */

/** Test code used only by the "console" OTP provider (needs ALLOW_TEST_OTP=true, never in live mode). */
export const PREVIEW_OTP = "123456";

type ErrorCode = "not-registered" | "already-registered";
type Result<T> = { ok: true; value: T } | { ok: false; error: string; code?: ErrorCode };

async function call<T>(url: string, body: unknown): Promise<Result<T>> {
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify(body),
    });
    const data = (await res.json()) as { ok?: boolean; value?: T; error?: string; code?: string };
    if (data.ok && data.value !== undefined) return { ok: true, value: data.value };
    const code = data.code === "not-registered" || data.code === "already-registered" ? data.code : undefined;
    return { ok: false, error: data.error ?? "Something went wrong. Please try again.", code };
  } catch {
    return { ok: false, error: "Could not reach the server. Check your connection and try again." };
  }
}

export const authService = {
  /** Step 1: ask for an OTP to be sent to the phone. */
  /** `testCode` is true only when the server uses the fixed test code (console provider). */
  requestOtp(phone: string, purpose: OtpPurpose): Promise<Result<{ sentTo: string; testCode: boolean }>> {
    return call("/api/auth/otp/request", { phone: normalisePhone(phone), purpose });
  },

  /** Step 2: check the OTP. Registration creates the account; both start a session cookie. */
  verifyOtp(phone: string, code: string, purpose: OtpPurpose, profile?: StudentProfile): Promise<Result<StudentProfile>> {
    return call("/api/auth/otp/verify", { phone: normalisePhone(phone), code, purpose, profile });
  },
};
