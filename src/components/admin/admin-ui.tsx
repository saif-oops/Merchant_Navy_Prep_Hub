"use client";

import type { LucideIcon } from "lucide-react";
import { panel } from "@/components/ui/primitives";
import { cn } from "@/lib/format";

/** "8 Dec 2026, 5:42 pm" in India time. */
export function indiaDateTime(iso: string): string {
  return new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(iso));
}

export function indiaDate(iso: string): string {
  return new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric" }).format(new Date(iso));
}

export const rupees = (n: number) => `₹${n.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

const TONES = {
  blue: "from-sky-50 to-blue-100/70 ring-blue-200",
  green: "from-emerald-50 to-green-100/70 ring-emerald-200",
  violet: "from-violet-50 to-purple-100/70 ring-violet-200",
  amber: "from-amber-50 to-orange-100/70 ring-amber-200",
} as const;
const ICON_TONES = {
  blue: "from-sky-500 to-blue-700",
  green: "from-emerald-400 to-green-700",
  violet: "from-violet-400 to-purple-700",
  amber: "from-amber-400 to-orange-600",
} as const;

export function StatCard({
  icon: Icon,
  label,
  value,
  sub,
  tone = "blue",
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  sub?: string;
  tone?: keyof typeof TONES;
}) {
  return (
    <div className={cn("flex items-center gap-3 rounded-2xl bg-gradient-to-br p-4 ring-1 ring-inset", TONES[tone])}>
      <span className={cn("inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-sm", ICON_TONES[tone])}>
        <Icon className="size-5" aria-hidden />
      </span>
      <div className="min-w-0">
        <p className="text-sm text-ink-muted">{label}</p>
        <p className="font-display text-2xl font-bold text-ink tabular-nums">{value}</p>
        {sub && <p className="text-xs text-ink-muted">{sub}</p>}
      </div>
    </div>
  );
}

export function Notice({ tone, children }: { tone: "ok" | "error"; children: React.ReactNode }) {
  return (
    <p
      role={tone === "error" ? "alert" : "status"}
      className={cn("rounded-2xl px-4 py-3 text-sm font-medium ring-1", tone === "ok" ? "bg-emerald-50 text-emerald-800 ring-emerald-200" : "bg-red-50 text-danger ring-red-200")}
    >
      {children}
    </p>
  );
}

export const tableWrap = cn(panel, "overflow-x-auto");
export const th = "px-4 py-3 font-medium";
export const td = "px-4 py-3 align-top";
export const field = "rounded-full border border-line-strong bg-white px-3 py-2 text-sm text-ink";
export const box = "w-full rounded-2xl border border-line-strong bg-white px-3 py-2 text-sm text-ink";
export const chip = "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset";
