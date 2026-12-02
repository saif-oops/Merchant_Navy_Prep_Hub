"use client";

import { useRef } from "react";
import { cn } from "@/lib/format";

/**
 * One box per digit. Typing moves forward, Backspace moves back, and pasting
 * a full code fills every box. The first box carries autocomplete="one-time-code"
 * so phones can fill the SMS code automatically.
 */
export function OtpInput({
  length,
  value,
  onChange,
  invalid,
  describedBy,
  disabled,
}: {
  length: number;
  value: string;
  onChange: (value: string) => void;
  invalid?: boolean;
  describedBy?: string;
  disabled?: boolean;
}) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  // Empty boxes are kept as spaces inside `value`, so clearing one box never shifts the others.
  const digits = Array.from({ length }, (_, i) => (value[i] ?? "").trim());
  const emit = (next: string[]) => onChange(next.map((d) => d || " ").join("").trimEnd());

  const setAt = (index: number, digit: string) => {
    const next = digits.slice();
    next[index] = digit;
    emit(next);
  };

  const fill = (text: string, from: number) => {
    const clean = text.replace(/\D/g, "").slice(0, length - from);
    if (!clean) return;
    const next = digits.slice();
    clean.split("").forEach((d, i) => (next[from + i] = d));
    emit(next);
    refs.current[Math.min(from + clean.length, length - 1)]?.focus();
  };

  return (
    <div className="flex justify-between gap-2" role="group" aria-label={`${length}-digit OTP`} aria-describedby={describedBy}>
      {digits.map((d, i) => (
        <input
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          id={i === 0 ? "otp-0" : undefined}
          type="text"
          inputMode="numeric"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          maxLength={length}
          disabled={disabled}
          aria-label={`Digit ${i + 1}`}
          aria-invalid={invalid || undefined}
          value={d}
          onChange={(e) => {
            const v = e.target.value.replace(/\D/g, "");
            if (v.length > 1) return fill(v, i);
            setAt(i, v);
            if (v && i < length - 1) refs.current[i + 1]?.focus();
          }}
          onKeyDown={(e) => {
            if (e.key === "Backspace" && !d && i > 0) refs.current[i - 1]?.focus();
            if (e.key === "ArrowLeft" && i > 0) refs.current[i - 1]?.focus();
            if (e.key === "ArrowRight" && i < length - 1) refs.current[i + 1]?.focus();
          }}
          onPaste={(e) => {
            e.preventDefault();
            fill(e.clipboardData.getData("text"), i);
          }}
          onFocus={(e) => e.target.select()}
          className={cn(
            "h-14 w-full min-w-0 rounded-xl border bg-white text-center font-display text-2xl font-semibold text-ink shadow-[inset_0_2px_4px_rgb(2_30_78/0.06)] outline-none transition-colors focus:border-brand focus:ring-4 focus:ring-brand/15 disabled:opacity-60 sm:h-16",
            invalid ? "border-red-500" : "border-line-strong",
          )}
        />
      ))}
    </div>
  );
}
