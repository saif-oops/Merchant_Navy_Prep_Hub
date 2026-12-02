"use client";

import { cn } from "@/lib/format";
import { STATUS_CLASS, STATUS_LABEL, STATUS_ORDER, countStatuses, statusOf, type LocalAnswer } from "./exam-utils";

export function Palette({
  label,
  qNos,
  answers,
  current,
  onJump,
}: {
  label: string;
  qNos: number[];
  answers: Record<number, LocalAnswer>;
  current: number;
  onJump: (qNo: number) => void;
}) {
  const counts = countStatuses(qNos, answers);
  return (
    <div data-testid="question-palette" className="flex flex-col gap-5">
      <ul className="grid grid-cols-2 gap-2 text-xs text-ink-muted" aria-label="Legend">
        {STATUS_ORDER.map((s) => (
          <li key={s} className={cn("flex items-center gap-2", s === "answered-marked" && "col-span-2")}>
            <span
              data-testid={`legend-count-${s}`}
              className={cn("inline-flex size-7 shrink-0 items-center justify-center rounded-lg text-[11px] font-bold", STATUS_CLASS[s])}
            >
              {counts[s]}
            </span>
            {STATUS_LABEL[s]}
          </li>
        ))}
      </ul>
      <div>
        <p className="mb-2 font-display text-sm font-semibold text-ink">{label}</p>
        <div className="grid grid-cols-5 gap-2">
          {qNos.map((q) => {
            const status = statusOf(answers[q]);
            return (
              <button
                key={q}
                type="button"
                data-testid={`palette-q-${q}`}
                data-status={status}
                onClick={() => onJump(q)}
                aria-label={`Question ${q}: ${STATUS_LABEL[status]}`}
                aria-current={q === current ? "step" : undefined}
                className={cn(
                  "relative flex h-10 items-center justify-center rounded-xl text-sm font-semibold transition-transform hover:-translate-y-0.5",
                  STATUS_CLASS[status],
                  q === current && "outline-2 outline-offset-2 outline-brand",
                )}
              >
                {q}
                {status === "answered-marked" && <span className="absolute -top-1 -right-1 size-2.5 rounded-full bg-brand-bright ring-2 ring-white" aria-hidden />}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
