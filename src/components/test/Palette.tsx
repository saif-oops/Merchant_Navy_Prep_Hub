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
  const answered = counts.answered + counts["answered-marked"];
  const share = qNos.length ? answered / qNos.length : 0;
  const r = 26;
  const c = 2 * Math.PI * r;
  return (
    <div data-testid="question-palette" className="flex flex-col gap-6">
      <div className="flex items-center gap-4 rounded-2xl bg-ice p-4">
        <svg viewBox="0 0 64 64" className="size-16 shrink-0 -rotate-90" aria-hidden>
          <circle cx="32" cy="32" r={r} fill="none" stroke="rgb(22 79 136 / 0.14)" strokeWidth="7" />
          <circle cx="32" cy="32" r={r} fill="none" stroke="#10b981" strokeWidth="7" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - share)} className="transition-[stroke-dashoffset] duration-300" />
        </svg>
        <div>
          <p className="font-display text-2xl leading-none font-semibold text-ink tabular-nums">
            {answered}
            <span className="text-base text-ink-muted">/{qNos.length}</span>
          </p>
          <p className="mt-1 text-sm text-ink-muted">answered in {label}</p>
        </div>
      </div>

      <ul className="grid grid-cols-2 gap-x-3 gap-y-2.5 text-xs text-ink-muted" aria-label="Legend">
        {STATUS_ORDER.map((s) => (
          <li key={s} className={cn("flex items-center gap-2", s === "answered-marked" && "col-span-2")}>
            <span
              data-testid={`legend-count-${s}`}
              className={cn("relative inline-flex size-7 shrink-0 items-center justify-center rounded-lg text-[11px] font-bold", STATUS_CLASS[s])}
            >
              {counts[s]}
              {s === "answered-marked" && <Tick />}
            </span>
            {STATUS_LABEL[s]}
          </li>
        ))}
      </ul>

      <div>
        <p className="mb-3 font-display text-sm font-semibold text-ink">{label}</p>
        <div className="grid grid-cols-5 gap-2">
          {qNos.map((q) => {
            const status = statusOf(answers[q]);
            const here = q === current;
            return (
              <button
                key={q}
                type="button"
                data-testid={`palette-q-${q}`}
                data-status={status}
                onClick={() => onJump(q)}
                aria-label={`Question ${q}: ${STATUS_LABEL[status]}`}
                aria-current={here ? "step" : undefined}
                className={cn(
                  "relative flex aspect-square items-center justify-center rounded-xl text-sm font-semibold tabular-nums transition hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
                  STATUS_CLASS[status],
                  here && "scale-105 shadow-[0_0_0_2px_#fff,0_0_0_4px_#0172c3]",
                )}
              >
                {q}
                {status === "answered-marked" && <Tick />}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/** Small green dot: the question is answered as well as marked. */
function Tick() {
  return <span className="absolute -top-1 -right-1 size-3 rounded-full bg-emerald-400 ring-2 ring-white" aria-hidden />;
}
