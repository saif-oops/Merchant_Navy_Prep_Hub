"use client";

import { useEffect, useRef } from "react";
import { AlertTriangle, Clock, Send, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useFocusTrap } from "@/components/ui/useFocusTrap";
import { cn } from "@/lib/format";
import { STATUS_BAR, STATUS_LABEL, STATUS_ORDER, countStatuses, formatClock, type LocalAnswer } from "./exam-utils";

export function SubmitDialog({
  groups,
  answers,
  remaining,
  busy,
  error,
  onCancel,
  onConfirm,
}: {
  groups: { label: string; qNos: number[] }[];
  answers: Record<number, LocalAnswer>;
  remaining: number | null;
  busy: boolean;
  error: string | null;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  useFocusTrap(boxRef, true);
  // Escape closes the dialog (not while the submit is in progress).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) {
        e.preventDefault();
        onCancel();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [busy, onCancel]);
  const rows = groups.map((g) => ({ label: g.label, total: g.qNos.length, counts: countStatuses(g.qNos, answers) }));
  const all = countStatuses(groups.flatMap((g) => g.qNos), answers);
  const total = rows.reduce((t, r) => t + r.total, 0);
  const answered = all.answered + all["answered-marked"];
  const left = total - answered;
  const review = all.marked + all["answered-marked"];

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-navy/50 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="submit-title">
      <div ref={boxRef} data-testid="submit-dialog" className="max-h-[90vh] w-full max-w-3xl overflow-auto rounded-3xl bg-white shadow-2xl">
        <div className="gloss-navy flex items-start justify-between gap-4 px-6 py-5 text-white sm:px-8">
          <div>
            <h2 id="submit-title" className="font-display text-2xl font-semibold">Submit the test?</h2>
            <p className="mt-1 text-sm text-ice/80">You cannot change your answers after submitting.</p>
          </div>
          <button type="button" onClick={onCancel} className="rounded-full p-1.5 text-ice hover:bg-white/15" aria-label="Close" data-testid="submit-dialog-close">
            <X className="size-5" />
          </button>
        </div>

        <div className="p-6 sm:p-8">
          <div className="flex flex-wrap items-end gap-x-8 gap-y-4">
            <div>
              <p className="font-display text-4xl leading-none font-semibold text-ink tabular-nums">
                {answered}
                <span className="text-xl text-ink-muted">/{total}</span>
              </p>
              <p className="mt-1.5 text-sm text-ink-muted">questions answered</p>
            </div>
            {remaining !== null && (
              <p className="flex items-center gap-1.5 rounded-full bg-ice px-3 py-1.5 text-sm font-semibold text-steel tabular-nums">
                <Clock className="size-4" aria-hidden />
                {formatClock(remaining)} left
              </p>
            )}
          </div>

          {(left > 0 || review > 0) && (
            <p className="mt-5 flex items-start gap-2 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
              <span>
                {left > 0 && `${left} question${left === 1 ? " is" : "s are"} not answered. `}
                {review > 0 && `${review} ${review === 1 ? "is" : "are"} marked for review.`}
              </span>
            </p>
          )}

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {rows.map((r) => {
              const done = r.counts.answered + r.counts["answered-marked"];
              return (
                <div key={r.label} className="rounded-2xl p-4 ring-1 ring-line" data-testid={`submit-row-${r.label}`}>
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="font-display font-semibold text-ink">{r.label}</p>
                    <p className="text-sm text-ink-muted tabular-nums">
                      <span className="font-semibold text-ink">{done}</span>/{r.total}
                    </p>
                  </div>
                  <div className="mt-3 flex h-2 overflow-hidden rounded-full bg-ice" aria-hidden>
                    {STATUS_ORDER.filter((s) => s !== "not-visited").map((s) => (
                      <span key={s} className={STATUS_BAR[s]} style={{ width: `${(r.counts[s] / Math.max(1, r.total)) * 100}%` }} />
                    ))}
                  </div>
                  <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
                    {STATUS_ORDER.map((s) => (
                      <div key={s} className={cn("flex items-center gap-1.5", s === "answered-marked" && "col-span-2")}>
                        <span className={cn("size-2 shrink-0 rounded-full", s === "not-visited" ? "bg-white ring-1 ring-line-strong" : STATUS_BAR[s])} aria-hidden />
                        <dt className="text-ink-muted">{STATUS_LABEL[s]}</dt>
                        <dd className="ml-auto font-semibold text-ink tabular-nums" data-testid={`submit-${r.label}-${s}`}>{r.counts[s]}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              );
            })}
          </div>

          {error && <p role="alert" className="mt-4 text-sm font-medium text-danger">{error}</p>}
          <div className="mt-6 flex flex-wrap justify-end gap-3">
            <Button variant="outline" onClick={onCancel} disabled={busy} data-testid="submit-cancel-button">Back to test</Button>
            <Button variant="primary" onClick={onConfirm} disabled={busy} data-testid="submit-confirm-button">
              <Send className="size-4" aria-hidden />
              {busy ? "Submitting..." : "Submit test"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
