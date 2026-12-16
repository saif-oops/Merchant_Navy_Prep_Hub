"use client";

import type { LucideIcon } from "lucide-react";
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
  blue: "from-sky-100/50 to-blue-100/20",
  green: "from-emerald-100/50 to-green-100/20",
  violet: "from-violet-100/50 to-purple-100/20",
  amber: "from-amber-100/50 to-orange-100/20",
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
    <div className={cn(glass, "flex items-center gap-3 rounded-[24px] bg-gradient-to-br p-4", TONES[tone])}>
      <span className={cn("inline-flex size-11 shrink-0 items-center justify-center rounded-[14px] bg-gradient-to-br text-white shadow-[inset_0_1.5px_0_rgb(255_255_255/.7),inset_0_-3px_8px_rgb(0_0_0/.18),0_10px_22px_-10px_rgb(2_30_78/.5)]", ICON_TONES[tone])}>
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

/** Clear "liquid glass" panel (globals.css). Add your own radius and padding. */
export const glass = "ix-glass";
export const tableWrap = cn(glass, "overflow-x-auto rounded-[26px]");
export const th = "px-4 py-3 font-medium";
export const td = "px-4 py-3 align-top";
export const field = "rounded-full border border-[#cfdeec] bg-white/85 px-3 py-2 text-sm text-ink shadow-[inset_0_1px_2px_rgb(2_30_78/.06)] focus:border-[#2b93de] focus:outline-none focus:ring-2 focus:ring-[#2b93de]/25";
export const box = "w-full rounded-2xl border border-[#cfdeec] bg-white/85 px-3 py-2.5 text-sm text-ink shadow-[inset_0_1px_2px_rgb(2_30_78/.06)] focus:border-[#2b93de] focus:outline-none focus:ring-2 focus:ring-[#2b93de]/25";
export const chip = "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset";
