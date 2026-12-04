import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { ExamPattern } from "./types";

/** Merge Tailwind class names, letting later classes win. */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const inr = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 1 });

/** ₹1,444 style, Indian digit grouping. */
export function formatInr(amount: number): string {
  return `₹${inr.format(amount)}`;
}

const dateFormat = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

/** "2026-11-30" → "30 Nov 2026". */
export function formatDate(isoDate: string): string {
  return dateFormat.format(new Date(`${isoDate}T00:00:00Z`));
}

/** "200 questions, 3 hours, −0.25 per wrong answer" for page descriptions. */
export function patternSummary(p: ExamPattern): string {
  const time = p.minutes % 60 === 0 ? `${p.minutes / 60} hour${p.minutes === 60 ? "" : "s"}` : `${p.minutes} minutes`;
  const negative = /−([\d.]+)/.exec(p.marking)?.[1];
  return `${p.questions} questions, ${time}, ${negative ? `−${negative} per wrong answer` : "no negative marking"}`;
}
