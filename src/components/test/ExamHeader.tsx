"use client";

import { Check, CloudOff, LayoutGrid, Loader2, Send, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/format";
import type { SaveStatus } from "./attempt-sync";
import { formatClock, statusOf, type LocalAnswer, type QStatus } from "./exam-utils";

/** Track colours on the navy header. */
const TRACK: Record<QStatus, string> = {
  "not-visited": "bg-white/20",
  "not-answered": "bg-rose-400",
  answered: "bg-emerald-400",
  marked: "bg-violet-400",
  "answered-marked": "bg-violet-400",
};

/** Top bar of the test screen: title, student, save state, warnings, countdown, palette, submit and the progress track. */
export function ExamHeader({
  title,
  studentName,
  saveStatus,
  violations,
  remaining,
  totalMs,
  low,
  ended,
  groups,
  answers,
  current,
  onOpenPalette,
  onSubmit,
}: {
  title: string;
  studentName: string;
  saveStatus: SaveStatus;
  violations: { count: number; max: number };
  remaining: number | null;
  totalMs: number;
  low: boolean;
  ended: boolean;
  groups: { label: string; qNos: number[] }[];
  answers: Record<number, LocalAnswer>;
  current: number;
  onOpenPalette: () => void;
  onSubmit: () => void;
}) {
  const all = groups.flatMap((g) => g.qNos);
  const done = all.filter((q) => answers[q]?.selected).length;
  return (
    <header className="gloss-navy text-white">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-2 px-3 pt-3 pb-2.5 sm:gap-x-4 sm:px-6">
        <div className="w-full min-w-0 sm:w-auto sm:flex-1">
          <p className="truncate font-display text-base font-semibold sm:text-lg" data-testid="exam-title">{title}</p>
          <p className="flex min-w-0 items-center gap-3 text-xs text-ice/75">
            <span className="truncate" data-testid="exam-student-name">{studentName}</span>
            <SaveIndicator status={saveStatus} />
          </p>
        </div>
        <p
          data-testid="violation-count"
          className={cn("mr-auto flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold sm:mr-0", violations.count ? "bg-danger/90" : "bg-white/12")}
          title="Warnings: leaving the tab or full screen, screenshots, right-click"
        >
          <ShieldAlert className="size-3.5" aria-hidden />
          {violations.count}/{violations.max}
          <span className="sr-only"> warnings</span>
        </p>
        <Countdown remaining={remaining} totalMs={totalMs} low={low} />
        <button type="button" onClick={onOpenPalette} className="rounded-full bg-white/12 p-2 hover:bg-white/20 lg:hidden" aria-label="Open question palette" data-testid="palette-open-button">
          <LayoutGrid className="size-5" />
        </button>
        <Button variant="white" size="sm" onClick={onSubmit} disabled={ended} data-testid="exam-submit-button">
          <Send className="hidden size-4 sm:block" aria-hidden />
          Submit
        </Button>
      </div>

      <div className="flex items-center gap-3 px-3 pb-3 sm:px-6">
        <div className="flex h-2 min-w-0 flex-1 gap-1.5" aria-hidden>
          {groups.map((g) => (
            <div key={g.label} className="flex min-w-0 flex-1 gap-px" style={{ flexGrow: g.qNos.length }}>
              {g.qNos.map((q) => (
                <span
                  key={q}
                  className={cn(
                    "min-w-0 flex-1 rounded-full transition-colors",
                    TRACK[statusOf(answers[q])],
                    q === current ? "-my-0.5 bg-white shadow-[0_0_0_2px_rgb(43_147_222/0.7)]" : "",
                  )}
                />
              ))}
            </div>
          ))}
        </div>
        <p className="shrink-0 text-xs font-semibold text-ice/90 tabular-nums" data-testid="exam-progress">
          {done}/{all.length} answered
        </p>
      </div>
    </header>
  );
}

function Countdown({ remaining, totalMs, low }: { remaining: number | null; totalMs: number; low: boolean }) {
  const r = 15;
  const c = 2 * Math.PI * r;
  const left = remaining === null || totalMs <= 0 ? 1 : Math.min(1, Math.max(0, remaining / totalMs));
  return (
    <div className={cn("flex items-center gap-2 rounded-2xl py-1 pr-3.5 pl-1 transition-colors", low ? "bg-danger" : "bg-white/12")}>
      <svg viewBox="0 0 36 36" className="size-8 -rotate-90 sm:size-9" aria-hidden>
        <circle cx="18" cy="18" r={r} fill="none" stroke="currentColor" strokeOpacity={0.2} strokeWidth="4" />
        <circle
          cx="18"
          cy="18"
          r={r}
          fill="none"
          stroke={low ? "#ffffff" : "#2b93de"}
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - left)}
          className="transition-[stroke-dashoffset] duration-500 ease-linear"
        />
      </svg>
      <div className="leading-none">
        <p className="hidden text-[10px] font-medium text-ice/75 sm:block" aria-hidden>
          Time left
        </p>
        {/* role="timer" is not announced every second; screen readers read "Time left 12:34" when focused or browsed. */}
        <p data-testid="exam-countdown" role="timer" className="font-display text-lg sm:mt-0.5 font-semibold tabular-nums">
          <span className="sr-only">Time left </span>
          {remaining === null ? "--:--" : formatClock(remaining)}
        </p>
      </div>
    </div>
  );
}

function SaveIndicator({ status }: { status: SaveStatus }) {
  const map = {
    saved: { icon: Check, text: "Saved" },
    saving: { icon: Loader2, text: "Saving..." },
    offline: { icon: CloudOff, text: "Offline, will retry" },
  } as const;
  const { icon: Icon, text } = map[status];
  return (
    <span data-testid="save-status" data-status={status} className={cn("flex shrink-0 items-center gap-1", status === "offline" ? "text-red-200" : "text-ice/75")} aria-live="polite">
      <Icon className={cn("size-3.5", status === "saving" && "animate-spin")} aria-hidden />
      {text}
    </span>
  );
}
