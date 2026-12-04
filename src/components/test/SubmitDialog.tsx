"use client";

import { useRef } from "react";
import { Send, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useFocusTrap } from "@/components/ui/useFocusTrap";
import { STATUS_LABEL, STATUS_ORDER, countStatuses, type LocalAnswer } from "./exam-utils";

export function SubmitDialog({
  groups,
  answers,
  busy,
  error,
  onCancel,
  onConfirm,
}: {
  groups: { label: string; qNos: number[] }[];
  answers: Record<number, LocalAnswer>;
  busy: boolean;
  error: string | null;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  useFocusTrap(boxRef, true);
  const rows = groups.map((g) => ({ label: g.label, total: g.qNos.length, counts: countStatuses(g.qNos, answers) }));
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-navy/50 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="submit-title">
      <div ref={boxRef} data-testid="submit-dialog" className="glass max-h-[90vh] w-full max-w-3xl overflow-auto rounded-3xl bg-white/95 p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <h2 id="submit-title" className="font-display text-2xl font-semibold text-ink">Submit the test?</h2>
          <button type="button" onClick={onCancel} className="rounded-full p-1.5 text-ink-muted hover:bg-ice" aria-label="Close" data-testid="submit-dialog-close">
            <X className="size-5" />
          </button>
        </div>
        <p className="mt-1 text-sm text-ink-muted">You cannot change your answers after submitting.</p>
        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <thead>
              <tr className="border-b border-line text-left text-ink-muted">
                <th className="py-2 pr-3 font-medium">Section</th>
                <th className="py-2 pr-3 font-medium">Questions</th>
                {STATUS_ORDER.map((s) => (
                  <th key={s} className="py-2 pr-3 font-medium">{STATUS_LABEL[s]}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.label} className="border-b border-line last:border-0" data-testid={`submit-row-${r.label}`}>
                  <td className="py-2.5 pr-3 font-semibold text-ink">{r.label}</td>
                  <td className="py-2.5 pr-3">{r.total}</td>
                  {STATUS_ORDER.map((s) => (
                    <td key={s} className="py-2.5 pr-3" data-testid={`submit-${r.label}-${s}`}>{r.counts[s]}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {error && <p role="alert" className="mt-4 text-sm font-medium text-red-600">{error}</p>}
        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <Button variant="outline" onClick={onCancel} disabled={busy} data-testid="submit-cancel-button">Back to test</Button>
          <Button variant="primary" onClick={onConfirm} disabled={busy} data-testid="submit-confirm-button">
            <Send className="size-4" aria-hidden />
            {busy ? "Submitting..." : "Confirm submit"}
          </Button>
        </div>
      </div>
    </div>
  );
}
