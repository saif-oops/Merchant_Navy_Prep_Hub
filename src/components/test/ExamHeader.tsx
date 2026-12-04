"use client";

import { Check, Clock, CloudOff, LayoutGrid, Loader2, Send, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/format";
import type { SaveStatus } from "./attempt-sync";
import { formatClock } from "./exam-utils";

/** Top bar of the test screen: title, student, save state, warnings, countdown, palette and submit. */
export function ExamHeader({
  title,
  studentName,
  saveStatus,
  violations,
  remaining,
  low,
  ended,
  onOpenPalette,
  onSubmit,
}: {
  title: string;
  studentName: string;
  saveStatus: SaveStatus;
  violations: { count: number; max: number };
  remaining: number | null;
  low: boolean;
  ended: boolean;
  onOpenPalette: () => void;
  onSubmit: () => void;
}) {
  return (
    <header className="gloss-navy flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 text-white sm:px-6">
      <div className="min-w-0 flex-1">
        <p className="truncate font-display text-base font-semibold sm:text-lg" data-testid="exam-title">{title}</p>
        <p className="truncate text-xs text-ice/80" data-testid="exam-student-name">{studentName}</p>
      </div>
      <SaveIndicator status={saveStatus} />
      <p
        data-testid="violation-count"
        className={cn("flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold", violations.count ? "bg-red-600/90" : "bg-white/15")}
        title="Warnings: leaving the tab or full screen, screenshots, right-click"
      >
        <ShieldAlert className="size-3.5" aria-hidden />
        {violations.count}/{violations.max}
      </p>
      <div
        data-testid="exam-countdown"
        className={cn("flex items-center gap-1.5 rounded-full px-3 py-1.5 font-display text-lg font-semibold tabular-nums", low ? "bg-red-600" : "bg-white/15")}
        aria-label="Time left"
      >
        <Clock className="size-4" aria-hidden />
        {remaining === null ? "--:--" : formatClock(remaining)}
      </div>
      <button type="button" onClick={onOpenPalette} className="rounded-full bg-white/15 p-2 lg:hidden" aria-label="Open question palette" data-testid="palette-open-button">
        <LayoutGrid className="size-5" />
      </button>
      <Button variant="white" size="sm" onClick={onSubmit} disabled={ended} data-testid="exam-submit-button">
        <Send className="size-4" aria-hidden />
        Submit
      </Button>
    </header>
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
    <p data-testid="save-status" data-status={status} className={cn("flex items-center gap-1.5 text-xs", status === "offline" ? "text-red-200" : "text-ice/80")} aria-live="polite">
      <Icon className={cn("size-3.5", status === "saving" && "animate-spin")} aria-hidden />
      {text}
    </p>
  );
}
