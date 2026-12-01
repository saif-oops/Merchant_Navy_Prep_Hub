/**
 * Sign-in contract shared by the screens and the future backend.
 *
 * Today `authService` is a PREVIEW implementation: no SMS is sent, the OTP is
 * always PREVIEW_OTP, and accounts are kept only in this browser. In the
 * backend phase, replace the bodies of `requestOtp` and `verifyOtp` with API
 * calls to the real OTP provider; the screens do not need to change.
 */

export const COURSES = [
  { value: "dns", label: "DNS" },
  { value: "bsc-nautical-science", label: "B.Sc. in Nautical Science" },
  { value: "btech-marine-engineering", label: "B.Tech in Marine Engineering" },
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
  if (!/^[\p{L} .'-]+$/u.test(n)) return "Use letters only.";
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
  if (!next || !next.startsWith("/") || next.startsWith("//")) return "/";
  return next;
}

export function courseLabel(value: CourseValue): string {
  return COURSES.find((c) => c.value === value)?.label ?? value;
}

/* ------------------------------------------------------------------ */
/* Preview service                                                     */
/* ------------------------------------------------------------------ */

/** Test code accepted while the site is in preview. Never used in live mode. */
export const PREVIEW_OTP = "123456";

const USERS_KEY = "mnph-preview-accounts-v1";

type Result<T> = { ok: true; value: T } | { ok: false; error: string; code?: "not-registered" | "already-registered" };

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

function readAccounts(): Record<string, StudentProfile> {
  try {
    const raw = JSON.parse(localStorage.getItem(USERS_KEY) ?? "{}");
    return raw && typeof raw === "object" ? raw : {};
  } catch {
    return {};
  }
}

function writeAccounts(accounts: Record<string, StudentProfile>) {
  try {
    localStorage.setItem(USERS_KEY, JSON.stringify(accounts));
  } catch {
    /* storage unavailable */
  }
}

export const authService = {
  /** Step 1: ask for an OTP to be sent to the phone. */
  async requestOtp(phone: string, purpose: OtpPurpose): Promise<Result<{ sentTo: string }>> {
    await wait(600);
    const p = normalisePhone(phone);
    const exists = Boolean(readAccounts()[p]);
    if (purpose === "login" && !exists) {
      return { ok: false, code: "not-registered", error: "No account uses this number yet. Please register first." };
    }
    if (purpose === "register" && exists) {
      return { ok: false, code: "already-registered", error: "This number is already registered. Please log in instead." };
    }
    return { ok: true, value: { sentTo: p } };
  },

  /** Step 2: check the OTP. Registration saves the profile; login returns it. */
  async verifyOtp(
    phone: string,
    code: string,
    purpose: OtpPurpose,
    profile?: StudentProfile,
  ): Promise<Result<StudentProfile>> {
    await wait(700);
    if (code !== PREVIEW_OTP) return { ok: false, error: "That code is not correct. Check the OTP and try again." };
    const p = normalisePhone(phone);
    const accounts = readAccounts();
    if (purpose === "register") {
      if (!profile) return { ok: false, error: "Registration details are missing." };
      const saved = { ...profile, phone: p, name: profile.name.trim(), email: profile.email.trim() };
      writeAccounts({ ...accounts, [p]: saved });
      return { ok: true, value: saved };
    }
    const existing = accounts[p];
    return existing ? { ok: true, value: existing } : { ok: false, error: "Account not found. Please register." };
  },
};
