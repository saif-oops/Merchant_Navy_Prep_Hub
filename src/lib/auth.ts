/**
 * Sign-in contract shared by the screens and the server.
 *
 * Students register with their details and a password; a 6-digit code sent to their email confirms it.
 * They log in with their phone number or email and the password; a forgotten password is reset with a
 * code sent to the email. The server re-validates everything, stores accounts in MongoDB and keeps the
 * session in an http-only cookie. (Phone OTP routes still exist for a later switch to SMS.)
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

export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 128;

/** Passwords that are guessed first; refused whatever their length. */
const COMMON_PASSWORDS = new Set([
  "12345678", "123456789", "1234567890", "87654321", "11111111", "00000000", "12341234", "11223344",
  "password", "password1", "password123", "passw0rd", "qwerty123", "qwertyuiop", "asdfghjkl", "iloveyou",
  "abcd1234", "abc12345", "1q2w3e4r", "welcome1", "admin123", "india123", "letmein1", "sunshine",
  "merchantnavy", "merchant123", "navy1234", "imucet123", "imucet2027", "sailor123",
]);

/** Rules for a new password. `phone` and `email` are the student's own, which may not be used as the password. */
export function validatePassword(password: string, own: { phone?: string; email?: string } = {}): string | null {
  if (!password) return "Choose a password.";
  if (password.length < PASSWORD_MIN) return `Use at least ${PASSWORD_MIN} characters.`;
  if (password.length > PASSWORD_MAX) return `Use at most ${PASSWORD_MAX} characters.`;
  const lower = password.toLowerCase();
  if (COMMON_PASSWORDS.has(lower) || /^(.)\1+$/.test(password)) return "This password is too easy to guess. Choose another.";
  const phone = own.phone ? normalisePhone(own.phone) : "";
  if (phone && lower.includes(phone)) return "Do not use your phone number in the password.";
  const emailName = own.email?.split("@")[0]?.toLowerCase();
  if (emailName && emailName.length >= 4 && lower === emailName) return "Do not use your email name as the password.";
  return null;
}

/** "Phone number or email" field: a phone if it is all digits (spaces and +91 allowed), otherwise an email. */
export function parseLoginId(input: string): { phone: string } | { email: string } | null {
  const v = input.trim();
  if (!v) return null;
  if (/^[+\d\s-]+$/.test(v)) return validatePhone(v) ? null : { phone: normalisePhone(v) };
  return validateEmail(v) ? null : { email: v.toLowerCase() };
}

/** "sa****@gmail.com" */
export function maskEmail(email: string): string {
  const [name, domain] = email.split("@");
  if (!domain) return email;
  return `${name.slice(0, Math.min(2, name.length))}${"*".repeat(Math.max(2, name.length - 2))}@${domain}`;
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

/** Fixed test code for the "console" OTP and email senders (needs ALLOW_TEST_OTP=true, never in live mode). */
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

export interface CodeSent {
  /** Masked email the code went to (empty when nothing is revealed). */
  sentTo: string;
  /** True only when the server uses the fixed test code (console sender). */
  testCode: boolean;
}

export interface RegisterDetails {
  name: string;
  phone: string;
  email: string;
  course: CourseValue;
  password: string;
}

export const authService = {
  /** Registration step 1: check the details and email a 6-digit code. */
  registerStart(d: RegisterDetails, turnstileToken: string | null): Promise<Result<CodeSent>> {
    return call("/api/auth/register/start", { ...d, phone: normalisePhone(d.phone), email: d.email.trim().toLowerCase(), turnstileToken });
  },

  /** Registration step 2: the code creates the account and starts a session. */
  registerVerify(email: string, code: string): Promise<Result<StudentProfile>> {
    return call("/api/auth/register/verify", { email: email.trim().toLowerCase(), code });
  },

  /** Log in with the phone number or email and the password. */
  login(id: string, password: string): Promise<Result<StudentProfile>> {
    return call("/api/auth/login", { id: id.trim(), password });
  },

  /** Forgot password step 1: email a reset code to the account's email. */
  forgotPassword(id: string, turnstileToken: string | null): Promise<Result<CodeSent>> {
    return call("/api/auth/password/forgot", { id: id.trim(), turnstileToken });
  },

  /** Forgot password step 2: the code and a new password; logs out other devices and starts a session. */
  resetPassword(id: string, code: string, password: string): Promise<Result<StudentProfile>> {
    return call("/api/auth/password/reset", { id: id.trim(), code, password });
  },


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
