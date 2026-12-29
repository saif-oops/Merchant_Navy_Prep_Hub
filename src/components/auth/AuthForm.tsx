"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useId, useState, type FormEvent, type ReactNode } from "react";
import { AlertCircle, ArrowLeft, CheckCircle2, ChevronDown, Eye, EyeOff, Info, KeyRound, Loader2, Lock, Mail, Phone, ShieldCheck, User } from "lucide-react";
import { Button } from "@/components/ui/Button";
import {
  COURSES,
  OTP_LENGTH,
  PASSWORD_MIN,
  PREVIEW_OTP,
  RESEND_SECONDS,
  authService,
  parseLoginId,
  safeNext,
  validateCourse,
  validateEmail,
  validateName,
  validatePassword,
  validatePhone,
  type CourseValue,
  type StudentProfile,
} from "@/lib/auth";
import { cn } from "@/lib/format";
import { useAuth } from "./AuthProvider";
import { OtpInput } from "./OtpInput";
import { Turnstile, turnstileEnabled } from "./Turnstile";

type Mode = "login" | "register" | "forgot";
type FieldKey = "id" | "name" | "phone" | "email" | "course" | "password" | "newPassword";
type Errors = Partial<Record<FieldKey | "code" | "form", string>>;

/* ------------------------------------------------------------------ */
/* Small accessible field helpers                                      */
/* ------------------------------------------------------------------ */

const inputBase =
  "h-11 w-full scroll-mt-40 rounded-xl border bg-white pr-4 pl-11 text-[16px] text-ink shadow-[inset_0_2px_4px_rgb(2_30_78/0.05)] outline-none transition-colors placeholder:text-ink-muted/60 focus:border-brand focus:ring-4 focus:ring-brand/15";

function Field({
  id,
  label,
  icon,
  error,
  hint,
  aside,
  children,
}: {
  id: string;
  label: string;
  icon: ReactNode;
  error?: string;
  hint?: string;
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="block text-sm font-semibold text-ink">
          {label}
        </label>
        {aside}
      </div>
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
        <p id={`${id}-error`} className="mt-1.5 flex items-center gap-1 text-sm font-medium text-danger">
          <AlertCircle className="size-4 shrink-0" aria-hidden />
          {error}
        </p>
      )}
    </div>
  );
}

const describe = (id: string, error?: string, hint?: boolean) => (error ? `${id}-error` : hint ? `${id}-hint` : undefined);

/** Password box with a show/hide button. */
function PasswordInput({
  id,
  value,
  onChange,
  error,
  hint,
  autoComplete,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  hint?: boolean;
  autoComplete: "current-password" | "new-password";
}) {
  const [shown, setShown] = useState(false);
  return (
    <>
      <input
        id={id}
        type={shown ? "text" : "password"}
        autoComplete={autoComplete}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={!!error || undefined}
        aria-describedby={describe(id, error, hint)}
        placeholder={autoComplete === "new-password" ? `At least ${PASSWORD_MIN} characters` : "Your password"}
        className={cn(inputBase, "pr-12", error ? "border-danger" : "border-line-strong")}
      />
      <button
        type="button"
        onClick={() => setShown((s) => !s)}
        className="absolute top-1/2 right-1.5 flex size-10 -translate-y-1/2 items-center justify-center rounded-lg text-ink-muted hover:bg-ice hover:text-ink"
        aria-label={shown ? "Hide password" : "Show password"}
        aria-pressed={shown}
      >
        {shown ? <EyeOff className="size-5" aria-hidden /> : <Eye className="size-5" aria-hidden />}
      </button>
    </>
  );
}

function FormError({ message, onSwitch }: { message: string; onSwitch: (m: Mode) => void }) {
  return (
    <div role="alert" className="mt-5 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
      <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
      <div>
        {message}
        {/register first/i.test(message) && (
          <button type="button" onClick={() => onSwitch("register")} className="ml-1 font-semibold underline">
            Register now
          </button>
        )}
        {/log in instead/i.test(message) && (
          <button type="button" onClick={() => onSwitch("login")} className="ml-1 font-semibold underline">
            Log in
          </button>
        )}
        {/forgot password/i.test(message) && (
          <button type="button" onClick={() => onSwitch("forgot")} className="ml-1 font-semibold underline">
            Reset password
          </button>
        )}
      </div>
    </div>
  );
}

function TestCodeNote() {
  return (
    <p className="mt-4 flex items-start gap-2 rounded-xl border border-dashed border-steel/40 bg-ice p-3 text-sm text-ink-muted">
      <Info className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
      <span>
        Preview build: no email is sent yet. Use the test code <strong className="font-mono text-ink">{PREVIEW_OTP}</strong>.
      </span>
    </p>
  );
}

/* ------------------------------------------------------------------ */
/* Form                                                                */
/* ------------------------------------------------------------------ */

export function AuthForm({ initialMode = "login" }: { initialMode?: "login" | "register" }) {
  const router = useRouter();
  const params = useSearchParams();
  // Without a page to return to, students land on their dashboard.
  const next = params.get("next") ? safeNext(params.get("next")) : "/dashboard";
  const { signIn } = useAuth();
  const uid = useId();
  const ids: Record<FieldKey | "codeNote", string> = {
    id: `${uid}-id`,
    name: `${uid}-name`,
    phone: `${uid}-phone`,
    email: `${uid}-email`,
    course: `${uid}-course`,
    password: `${uid}-password`,
    newPassword: `${uid}-new-password`,
    codeNote: `${uid}-code-note`,
  };

  const [mode, setMode] = useState<Mode>(params.get("mode") === "register" ? "register" : initialMode);
  const [step, setStep] = useState<"details" | "code" | "done">("details");
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [form, setForm] = useState({ id: "", name: "", phone: "", email: "", course: "" as CourseValue | "", password: "", newPassword: "" });
  const [code, setCode] = useState("");
  const [sentTo, setSentTo] = useState("");
  const [testCode, setTestCode] = useState(false);
  const [resendIn, setResendIn] = useState(0);
  // Security check for the two steps that send an email.
  const [captcha, setCaptcha] = useState<string | null>(null);
  const [captchaReset, setCaptchaReset] = useState(0);
  const captchaMissing = () => {
    if (!turnstileEnabled || captcha) return false;
    setErrors({ form: "The security check is still running. Please wait a moment and try again." });
    return true;
  };
  const takeCaptcha = () => {
    const token = captcha;
    setCaptchaReset((n) => n + 1);
    return token;
  };

  useEffect(() => {
    if (resendIn <= 0) return;
    const t = setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [resendIn]);

  const switchMode = (m: Mode) => {
    setMode(m);
    setStep("details");
    setErrors({});
    setCode("");
    setForm((f) => ({ ...f, password: "", newPassword: "" }));
  };

  const set = (key: keyof typeof form) => (value: string) => {
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key as keyof Errors] || errors.form) setErrors((e) => ({ ...e, [key]: undefined, form: undefined }));
  };

  /** Show field errors and move to the first one. Returns true when there were errors. */
  function showErrors(found: Errors, order: FieldKey[]): boolean {
    if (!Object.values(found).some(Boolean)) return false;
    setErrors(found);
    const first = order.find((k) => found[k]);
    if (first) {
      const el = document.getElementById(ids[first]);
      el?.focus({ preventScroll: true });
      el?.scrollIntoView({ block: "center", behavior: "smooth" });
    }
    return true;
  }

  function finish(profile: StudentProfile) {
    signIn(profile);
    setStep("done");
    setTimeout(() => router.push(next), 900);
  }

  function toCodeStep(to: string, test: boolean) {
    setSentTo(to);
    setTestCode(test);
    setCode("");
    setStep("code");
    setResendIn(RESEND_SECONDS);
    setTimeout(() => {
      const el = document.getElementById("otp-0");
      el?.focus({ preventScroll: true });
      el?.closest("form")?.scrollIntoView({ block: "center", behavior: "smooth" });
    }, 50);
  }

  /* ---------- log in ---------- */
  async function logIn(e: FormEvent) {
    e.preventDefault();
    const found: Errors = {
      id: parseLoginId(form.id) ? undefined : "Enter your registered phone number or email.",
      password: form.password ? undefined : "Enter your password.",
    };
    if (showErrors(found, ["id", "password"])) return;
    setBusy(true);
    setErrors({});
    const res = await authService.login(form.id, form.password);
    setBusy(false);
    if (!res.ok) return setErrors({ form: res.error });
    finish(res.value);
  }

  /* ---------- register ---------- */
  async function startRegister(e?: FormEvent) {
    e?.preventDefault();
    const found: Errors = {
      name: validateName(form.name) ?? undefined,
      phone: validatePhone(form.phone) ?? undefined,
      email: validateEmail(form.email) ?? undefined,
      course: validateCourse(form.course) ?? undefined,
      password: validatePassword(form.password, { phone: form.phone, email: form.email }) ?? undefined,
    };
    if (showErrors(found, ["name", "phone", "email", "course", "password"]) || captchaMissing()) return;
    setBusy(true);
    setErrors({});
    const res = await authService.registerStart(
      {
        name: form.name,
        phone: form.phone,
        email: form.email,
        course: form.course as CourseValue,
        password: form.password,
      },
      takeCaptcha(),
    );
    setBusy(false);
    if (!res.ok) return setErrors({ form: res.error });
    toCodeStep(res.value.sentTo, res.value.testCode);
  }

  async function finishRegister(e: FormEvent) {
    e.preventDefault();
    if (!new RegExp(`^\\d{${OTP_LENGTH}}$`).test(code)) return setErrors({ code: `Enter all ${OTP_LENGTH} digits of the code.` });
    setBusy(true);
    setErrors({});
    const res = await authService.registerVerify(form.email, code);
    setBusy(false);
    if (!res.ok) return setErrors({ code: res.error });
    finish(res.value);
  }

  /* ---------- forgot password ---------- */
  async function startReset(e?: FormEvent) {
    e?.preventDefault();
    if (showErrors({ id: parseLoginId(form.id) ? undefined : "Enter your registered phone number or email." }, ["id"]) || captchaMissing()) return;
    setBusy(true);
    setErrors({});
    const res = await authService.forgotPassword(form.id, takeCaptcha());
    setBusy(false);
    if (!res.ok) return setErrors({ form: res.error });
    toCodeStep(res.value.sentTo, res.value.testCode);
  }

  async function finishReset(e: FormEvent) {
    e.preventDefault();
    const found: Errors = {
      newPassword: validatePassword(form.newPassword) ?? undefined,
    };
    if (!new RegExp(`^\\d{${OTP_LENGTH}}$`).test(code)) found.code = `Enter all ${OTP_LENGTH} digits of the code.`;
    if (found.code && !found.newPassword) return setErrors(found);
    if (showErrors(found, ["newPassword"])) return;
    setBusy(true);
    setErrors({});
    const res = await authService.resetPassword(form.id, code, form.newPassword);
    setBusy(false);
    if (!res.ok) {
      if (/password|characters|guess/i.test(res.error) && !/code/i.test(res.error)) return setErrors({ newPassword: res.error });
      return setErrors({ code: res.error });
    }
    finish(res.value);
  }

  async function resend() {
    if (turnstileEnabled && !captcha) return setErrors({ code: "The security check is still running. Please wait a moment and try again." });
    setBusy(true);
    setErrors({});
    const token = takeCaptcha();
    const res =
      mode === "register"
        ? await authService.registerStart({ name: form.name, phone: form.phone, email: form.email, course: form.course as CourseValue, password: form.password }, token)
        : await authService.forgotPassword(form.id, token);
    setBusy(false);
    if (!res.ok) return setErrors({ code: res.error });
    setTestCode(res.value.testCode);
    setCode("");
    setResendIn(RESEND_SECONDS);
  }

  /* ---------- done ---------- */
  if (step === "done") {
    return (
      <div className="py-10 text-center" role="status">
        <span className="icon-3d mx-auto flex size-16 items-center justify-center rounded-2xl">
          <CheckCircle2 className="size-8" aria-hidden />
        </span>
        <p className="mt-5 font-display text-2xl font-semibold text-ink">
          {mode === "register" ? "Registration complete" : mode === "forgot" ? "Password changed" : "You are logged in"}
        </p>
        <p className="mt-2 text-ink-muted">Taking you there…</p>
      </div>
    );
  }

  const codeBox = (
    <div className="mt-6">
      <label htmlFor="otp-0" className="sr-only">
        Code
      </label>
      <OtpInput
        length={OTP_LENGTH}
        value={code}
        onChange={(v) => {
          setCode(v);
          if (errors.code) setErrors((e) => ({ ...e, code: undefined }));
        }}
        invalid={!!errors.code}
        describedBy={errors.code ? `${ids.codeNote}-err` : ids.codeNote}
        disabled={busy}
      />
      {errors.code && (
        <p id={`${ids.codeNote}-err`} role="alert" className="mt-2 flex items-center gap-1 text-sm font-medium text-danger">
          <AlertCircle className="size-4 shrink-0" aria-hidden />
          {errors.code}
        </p>
      )}
    </div>
  );

  const resendLine = (
    <p className="mt-4 text-center text-sm text-ink-muted" aria-live="polite">
      {resendIn > 0 ? (
        <>Send a new code in {resendIn}s</>
      ) : (
        <button type="button" onClick={resend} disabled={busy} className="min-h-11 font-semibold text-brand hover:underline">
          Send a new code
        </button>
      )}
    </p>
  );

  const backButton = (label: string, to: Mode, keepMode = false) => (
    <button
      type="button"
      onClick={() => {
        if (!keepMode) return switchMode(to);
        setStep("details");
        setErrors({});
      }}
      className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-brand hover:text-steel"
    >
      <ArrowLeft className="size-4" aria-hidden />
      {label}
    </button>
  );

  const terms = (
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
  );

  const spinner = busy ? <Loader2 className="size-5 animate-spin" aria-hidden /> : null;

  return (
    <div>
      {/* Tabs */}
      {step === "details" && mode !== "forgot" && (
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

      {errors.form && <FormError message={errors.form} onSwitch={switchMode} />}

      {/* ---------- log in ---------- */}
      {mode === "login" && (
        <form onSubmit={logIn} noValidate className="mt-4 space-y-4">
          <Field id={ids.id} label="Phone number or email" icon={<User className="size-5" />} error={errors.id}>
            <input
              id={ids.id}
              autoComplete="username"
              value={form.id}
              onChange={(e) => set("id")(e.target.value)}
              aria-invalid={!!errors.id || undefined}
              aria-describedby={describe(ids.id, errors.id)}
              placeholder="98765 43210 or name@gmail.com"
              className={cn(inputBase, errors.id ? "border-danger" : "border-line-strong")}
            />
          </Field>
          <Field
            id={ids.password}
            label="Password"
            icon={<Lock className="size-5" />}
            error={errors.password}
            aside={
              <button type="button" onClick={() => switchMode("forgot")} className="text-sm font-semibold text-brand hover:underline">
                Forgot password?
              </button>
            }
          >
            <PasswordInput id={ids.password} value={form.password} onChange={set("password")} error={errors.password} autoComplete="current-password" />
          </Field>
          <Button type="submit" size="lg" className="mt-2 w-full" disabled={busy}>
            {spinner}
            {busy ? "Logging in…" : "Log in"}
          </Button>
          {terms}
        </form>
      )}

      {/* ---------- register: details ---------- */}
      {mode === "register" && step === "details" && (
        <form onSubmit={startRegister} noValidate className="mt-4 space-y-2.5">
          <Field id={ids.name} label="Full name" icon={<User className="size-5" />} error={errors.name}>
            <input
              id={ids.name}
              autoComplete="name"
              value={form.name}
              onChange={(e) => set("name")(e.target.value)}
              aria-invalid={!!errors.name || undefined}
              aria-describedby={describe(ids.name, errors.name)}
              placeholder="Your full name"
              className={cn(inputBase, errors.name ? "border-danger" : "border-line-strong")}
            />
          </Field>

          <Field id={ids.phone} label="Phone number" icon={<Phone className="size-5" />} error={errors.phone}>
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
              aria-describedby={describe(ids.phone, errors.phone)}
              placeholder="98765 43210"
              className={cn(inputBase, "pl-[5.1rem]", errors.phone ? "border-danger" : "border-line-strong")}
            />
          </Field>

          <Field
            id={ids.email}
            label="Email"
            icon={<Mail className="size-5" />}
            error={errors.email}
          >
            <input
              id={ids.email}
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={(e) => set("email")(e.target.value)}
              aria-invalid={!!errors.email || undefined}
              aria-describedby={describe(ids.email, errors.email)}
              placeholder="name@gmail.com"
              className={cn(inputBase, errors.email ? "border-danger" : "border-line-strong")}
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
                errors.course ? "border-danger" : "border-line-strong",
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

          <Field id={ids.password} label="Create a password" icon={<Lock className="size-5" />} error={errors.password}>
            <PasswordInput id={ids.password} value={form.password} onChange={set("password")} error={errors.password} autoComplete="new-password" />
          </Field>

          <Button type="submit" size="lg" className="mt-2 w-full" disabled={busy}>
            {spinner}
            {busy ? "Sending code…" : "Continue"}
          </Button>
          {terms}
        </form>
      )}

      {/* ---------- register: code ---------- */}
      {mode === "register" && step === "code" && (
        <form onSubmit={finishRegister} noValidate>
          {backButton("Change details", "register", true)}
          <h2 className="mt-2 font-display text-2xl font-semibold text-ink">Confirm your email</h2>
          <p id={ids.codeNote} className="mt-1 text-ink-muted">
            Enter the {OTP_LENGTH}-digit code sent to <strong className="text-ink">{sentTo}</strong>. Check the spam folder too.
          </p>
          {testCode && <TestCodeNote />}
          {codeBox}
          <Button type="submit" size="lg" className="mt-6 w-full" disabled={busy}>
            {spinner}
            {busy ? "Checking…" : "Confirm and register"}
          </Button>
          {resendLine}
        </form>
      )}

      {/* ---------- forgot password: who ---------- */}
      {mode === "forgot" && step === "details" && (
        <form onSubmit={startReset} noValidate className="space-y-4">
          {backButton("Back to log in", "login")}
          <div>
            <h2 className="font-display text-2xl font-semibold text-ink">Reset your password</h2>
            <p className="mt-1 text-ink-muted">We will email a code to your registered email address.</p>
          </div>
          <Field id={ids.id} label="Phone number or email" icon={<User className="size-5" />} error={errors.id}>
            <input
              id={ids.id}
              autoComplete="username"
              value={form.id}
              onChange={(e) => set("id")(e.target.value)}
              aria-invalid={!!errors.id || undefined}
              aria-describedby={describe(ids.id, errors.id)}
              placeholder="98765 43210 or name@gmail.com"
              className={cn(inputBase, errors.id ? "border-danger" : "border-line-strong")}
            />
          </Field>
          <Button type="submit" size="lg" className="w-full" disabled={busy}>
            {spinner}
            {busy ? "Sending code…" : "Send code"}
          </Button>
          <p className="text-center text-xs leading-relaxed text-ink-muted">
            No access to that email? Write to us from the Contact page with your registered phone number.
          </p>
        </form>
      )}

      {/* ---------- forgot password: code + new password ---------- */}
      {mode === "forgot" && step === "code" && (
        <form onSubmit={finishReset} noValidate>
          {backButton("Back", "forgot", true)}
          <h2 className="mt-2 font-display text-2xl font-semibold text-ink">Choose a new password</h2>
          <p id={ids.codeNote} className="mt-1 text-ink-muted">
            If an account uses this phone number or email, we sent a {OTP_LENGTH}-digit code to its registered email
            {sentTo && <> (<strong className="text-ink">{sentTo}</strong>)</>}. Check the spam folder too.
          </p>
          {testCode && <TestCodeNote />}
          {codeBox}
          <div className="mt-5">
            <Field id={ids.newPassword} label="New password" icon={<KeyRound className="size-5" />} error={errors.newPassword}>
              <PasswordInput id={ids.newPassword} value={form.newPassword} onChange={set("newPassword")} error={errors.newPassword} autoComplete="new-password" />
            </Field>
          </div>
          <Button type="submit" size="lg" className="mt-6 w-full" disabled={busy}>
            {spinner}
            {busy ? "Saving…" : "Save password and log in"}
          </Button>
          <p className="mt-3 text-center text-xs text-ink-muted">This logs you out on every other device.</p>
          {resendLine}
        </form>
      )}

      {/* Stays mounted through both steps, so "Send a new code" has a fresh token too */}
      {mode !== "login" && (
        <div className="mt-3">
          <Turnstile onToken={setCaptcha} resetKey={captchaReset} />
        </div>
      )}
    </div>
  );
}
