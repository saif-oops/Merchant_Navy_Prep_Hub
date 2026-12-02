"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useId, useState, type FormEvent, type ReactNode } from "react";
import { AlertCircle, ArrowLeft, CheckCircle2, ChevronDown, Info, Loader2, Mail, Phone, ShieldCheck, User } from "lucide-react";
import { Button } from "@/components/ui/Button";
import {
  COURSES,
  OTP_LENGTH,
  PREVIEW_OTP,
  RESEND_SECONDS,
  authService,
  normalisePhone,
  safeNext,
  validateCourse,
  validateEmail,
  validateName,
  validatePhone,
  type CourseValue,
  type OtpPurpose,
  type StudentProfile,
} from "@/lib/auth";
import { cn } from "@/lib/format";
import { useAuth } from "./AuthProvider";
import { OtpInput } from "./OtpInput";

type Mode = "login" | "register";
type Errors = Partial<Record<"name" | "phone" | "email" | "course" | "otp" | "form", string>>;

/* ------------------------------------------------------------------ */
/* Small accessible field helpers                                      */
/* ------------------------------------------------------------------ */

const inputBase =
  "h-12 w-full scroll-mt-40 rounded-xl border bg-white pr-4 pl-11 text-[16px] text-ink shadow-[inset_0_2px_4px_rgb(2_30_78/0.05)] outline-none transition-colors placeholder:text-ink-muted/60 focus:border-brand focus:ring-4 focus:ring-brand/15";

function Field({
  id,
  label,
  icon,
  error,
  hint,
  children,
}: {
  id: string;
  label: string;
  icon: ReactNode;
  error?: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-ink">
        {label}
      </label>
      <div className="relative">
        <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-ink-muted" aria-hidden>
          {icon}
        </span>
        {children}
      </div>
      {hint && !error && (
        <p id={`${id}-hint`} className="mt-1.5 text-xs text-ink-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="mt-1.5 flex items-center gap-1 text-sm font-medium text-red-600">
          <AlertCircle className="size-4 shrink-0" aria-hidden />
          {error}
        </p>
      )}
    </div>
  );
}

const describe = (id: string, error?: string, hint?: boolean) =>
  error ? `${id}-error` : hint ? `${id}-hint` : undefined;

/* ------------------------------------------------------------------ */
/* Form                                                                */
/* ------------------------------------------------------------------ */

export function AuthForm({ initialMode = "login" }: { initialMode?: Mode }) {
  const router = useRouter();
  const params = useSearchParams();
  // Without a page to return to, students land on their dashboard.
  const next = params.get("next") ? safeNext(params.get("next")) : "/dashboard";
  const { signIn } = useAuth();
  const uid = useId();
  const ids = {
    name: `${uid}-name`,
    phone: `${uid}-phone`,
    email: `${uid}-email`,
    course: `${uid}-course`,
    otpNote: `${uid}-otp-note`,
  };

  const [mode, setMode] = useState<Mode>(params.get("mode") === "register" ? "register" : initialMode);
  const [step, setStep] = useState<"details" | "otp" | "done">("details");
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [form, setForm] = useState({ name: "", phone: "", email: "", course: "" as CourseValue | "" });
  const [otp, setOtp] = useState("");
  const [resendIn, setResendIn] = useState(0);
  const [testCode, setTestCode] = useState(false);

  useEffect(() => {
    if (resendIn <= 0) return;
    const t = setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [resendIn]);

  const switchMode = (m: Mode) => {
    setMode(m);
    setStep("details");
    setErrors({});
    setOtp("");
  };

  const set = (key: keyof typeof form) => (value: string) => {
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key as keyof Errors]) setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const purpose: OtpPurpose = mode;

  async function sendOtp(e?: FormEvent) {
    e?.preventDefault();
    const found: Errors = { phone: validatePhone(form.phone) ?? undefined };
    if (mode === "register") {
      found.name = validateName(form.name) ?? undefined;
      found.email = validateEmail(form.email) ?? undefined;
      found.course = validateCourse(form.course) ?? undefined;
    }
    if (Object.values(found).some(Boolean)) {
      setErrors(found);
      const first = (["name", "phone", "email", "course"] as const).find((k) => found[k]);
      if (first) {
        const el = document.getElementById(ids[first]);
        el?.focus({ preventScroll: true });
        el?.scrollIntoView({ block: "center", behavior: "smooth" });
      }
      return;
    }
    setBusy(true);
    setErrors({});
    const res = await authService.requestOtp(form.phone, purpose);
    setBusy(false);
    if (!res.ok) {
      setErrors({ form: res.error });
      return;
    }
    setTestCode(res.value.testCode);
    setOtp("");
    setStep("otp");
    setResendIn(RESEND_SECONDS);
    setTimeout(() => {
      const el = document.getElementById("otp-0");
      el?.focus({ preventScroll: true });
      el?.closest("form")?.scrollIntoView({ block: "center", behavior: "smooth" });
    }, 50);
  }

  async function verify(e?: FormEvent) {
    e?.preventDefault();
    if (!new RegExp(`^\\d{${OTP_LENGTH}}$`).test(otp)) {
      setErrors({ otp: `Enter all ${OTP_LENGTH} digits of the OTP.` });
      return;
    }
    setBusy(true);
    setErrors({});
    const profile: StudentProfile | undefined =
      mode === "register"
        ? { name: form.name, phone: normalisePhone(form.phone), email: form.email, course: form.course as CourseValue }
        : undefined;
    const res = await authService.verifyOtp(form.phone, otp, purpose, profile);
    setBusy(false);
    if (!res.ok) {
      setErrors({ otp: res.error });
      return;
    }
    signIn(res.value);
    setStep("done");
    setTimeout(() => router.push(next), 900);
  }

  async function resend() {
    setBusy(true);
    const res = await authService.requestOtp(form.phone, purpose);
    setBusy(false);
    if (!res.ok) return setErrors({ form: res.error });
    setTestCode(res.value.testCode);
    setOtp("");
    setErrors({});
    setResendIn(RESEND_SECONDS);
  }

  const masked = `+91 ${normalisePhone(form.phone).replace(/(\d{5})(\d{5})/, "$1 $2")}`;

  /* ---------- done ---------- */
  if (step === "done") {
    return (
      <div className="py-10 text-center" role="status">
        <span className="icon-3d mx-auto flex size-16 items-center justify-center rounded-2xl">
          <CheckCircle2 className="size-8" aria-hidden />
        </span>
        <p className="mt-5 font-display text-2xl font-semibold text-ink">
          {mode === "register" ? "Registration complete" : "You are logged in"}
        </p>
        <p className="mt-2 text-ink-muted">Taking you back…</p>
      </div>
    );
  }

  return (
    <div>
      {/* Tabs */}
      {step === "details" && (
        <div role="tablist" aria-label="Log in or register" className="grid grid-cols-2 rounded-full bg-ice p-1">
          {(["login", "register"] as const).map((m) => (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={mode === m}
              onClick={() => switchMode(m)}
              className={cn(
                "min-h-11 rounded-full text-[15px] font-semibold transition-all",
                mode === m ? "bg-white text-ink shadow-[0_6px_16px_-8px_rgb(2_30_78/0.4)]" : "text-ink-muted hover:text-ink",
              )}
            >
              {m === "login" ? "Log in" : "Register"}
            </button>
          ))}
        </div>
      )}

      {errors.form && (
        <div role="alert" className="mt-5 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
          <div>
            {errors.form}
            {errors.form.includes("register first") && (
              <button type="button" onClick={() => switchMode("register")} className="ml-1 font-semibold underline">
                Register now
              </button>
            )}
            {errors.form.includes("log in instead") && (
              <button type="button" onClick={() => switchMode("login")} className="ml-1 font-semibold underline">
                Log in
              </button>
            )}
          </div>
        </div>
      )}

      {/* ---------- details step ---------- */}
      {step === "details" && (
        <form onSubmit={sendOtp} noValidate className={cn("mt-5", mode === "register" ? "space-y-3" : "space-y-4")}>
          {mode === "register" && (
            <Field id={ids.name} label="Full name" icon={<User className="size-5" />} error={errors.name}>
              <input
                id={ids.name}
                autoComplete="name"
                value={form.name}
                onChange={(e) => set("name")(e.target.value)}
                aria-invalid={!!errors.name || undefined}
                aria-describedby={describe(ids.name, errors.name)}
                placeholder="Your full name"
                className={cn(inputBase, errors.name ? "border-red-500" : "border-line-strong")}
              />
            </Field>
          )}

          <Field
            id={ids.phone}
            label="Phone number"
            icon={<Phone className="size-5" />}
            error={errors.phone}
            hint={mode === "login" ? "We will send a one-time password (OTP) to this number." : undefined}
          >
            <span className="pointer-events-none absolute top-1/2 left-11 -translate-y-1/2 text-[16px] font-medium text-ink" aria-hidden>
              +91
            </span>
            <input
              id={ids.phone}
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              maxLength={11}
              value={form.phone}
              onChange={(e) => set("phone")(e.target.value.replace(/[^\d ]/g, ""))}
              aria-invalid={!!errors.phone || undefined}
              aria-describedby={describe(ids.phone, errors.phone, true)}
              placeholder="98765 43210"
              className={cn(inputBase, "pl-[5.1rem]", errors.phone ? "border-red-500" : "border-line-strong")}
            />
          </Field>

          {mode === "register" && (
            <>
              <Field id={ids.email} label="Email" icon={<Mail className="size-5" />} error={errors.email}>
                <input
                  id={ids.email}
                  type="email"
                  autoComplete="email"
                  value={form.email}
                  onChange={(e) => set("email")(e.target.value)}
                  aria-invalid={!!errors.email || undefined}
                  aria-describedby={describe(ids.email, errors.email)}
                  placeholder="name@example.com"
                  className={cn(inputBase, errors.email ? "border-red-500" : "border-line-strong")}
                />
              </Field>

              <Field id={ids.course} label="Course" icon={<ShieldCheck className="size-5" />} error={errors.course}>
                <select
                  id={ids.course}
                  value={form.course}
                  onChange={(e) => set("course")(e.target.value)}
                  aria-invalid={!!errors.course || undefined}
                  aria-describedby={describe(ids.course, errors.course)}
                  className={cn(
                    inputBase,
                    "appearance-none pr-10",
                    form.course ? "text-ink" : "text-ink-muted/70",
                    errors.course ? "border-red-500" : "border-line-strong",
                  )}
                >
                  <option value="" disabled>
                    Select your course
                  </option>
                  {COURSES.map((c) => (
                    <option key={c.value} value={c.value} className="text-ink">
                      {c.label}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute top-1/2 right-4 size-5 -translate-y-1/2 text-ink-muted" aria-hidden />
              </Field>
            </>
          )}

          <Button type="submit" size="lg" className="mt-2 w-full" disabled={busy}>
            {busy ? <Loader2 className="size-5 animate-spin" aria-hidden /> : null}
            {busy ? "Sending OTP…" : "Send OTP"}
          </Button>

          <p className="text-center text-xs leading-relaxed text-ink-muted">
            By continuing you agree to our{" "}
            <Link href="/terms" className="font-semibold text-brand hover:underline">
              Terms
            </Link>{" "}
            and{" "}
            <Link href="/privacy" className="font-semibold text-brand hover:underline">
              Privacy Policy
            </Link>
            .
          </p>
        </form>
      )}

      {/* ---------- OTP step ---------- */}
      {step === "otp" && (
        <form onSubmit={verify} noValidate>
          <button
            type="button"
            onClick={() => {
              setStep("details");
              setErrors({});
            }}
            className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-brand hover:text-steel"
          >
            <ArrowLeft className="size-4" aria-hidden />
            Change number
          </button>

          <h2 className="mt-2 font-display text-2xl font-semibold text-ink">Verify your number</h2>
          <p id={ids.otpNote} className="mt-1 text-ink-muted">
            Enter the {OTP_LENGTH}-digit OTP sent to <strong className="text-ink">{masked}</strong>.
          </p>

          {testCode && (
            <p className="mt-4 flex items-start gap-2 rounded-xl border border-dashed border-steel/40 bg-ice p-3 text-sm text-ink-muted">
              <Info className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
              <span>
                Preview build: no SMS is sent yet. Use the test code{" "}
                <strong className="font-mono text-ink">{PREVIEW_OTP}</strong>.
              </span>
            </p>
          )}

          <div className="mt-6">
            <label htmlFor="otp-0" className="sr-only">
              OTP
            </label>
            <OtpInput
              length={OTP_LENGTH}
              value={otp}
              onChange={(v) => {
                setOtp(v);
                if (errors.otp) setErrors({});
              }}
              invalid={!!errors.otp}
              describedBy={errors.otp ? `${ids.otpNote}-err` : ids.otpNote}
              disabled={busy}
            />
            {errors.otp && (
              <p id={`${ids.otpNote}-err`} role="alert" className="mt-2 flex items-center gap-1 text-sm font-medium text-red-600">
                <AlertCircle className="size-4 shrink-0" aria-hidden />
                {errors.otp}
              </p>
            )}
          </div>

          <Button type="submit" size="lg" className="mt-6 w-full" disabled={busy}>
            {busy ? <Loader2 className="size-5 animate-spin" aria-hidden /> : null}
            {busy ? "Verifying…" : mode === "register" ? "Verify and register" : "Verify and log in"}
          </Button>

          <p className="mt-4 text-center text-sm text-ink-muted" aria-live="polite">
            {resendIn > 0 ? (
              <>Resend OTP in {resendIn}s</>
            ) : (
              <button type="button" onClick={resend} disabled={busy} className="min-h-11 font-semibold text-brand hover:underline">
                Resend OTP
              </button>
            )}
          </p>
        </form>
      )}
    </div>
  );
}
