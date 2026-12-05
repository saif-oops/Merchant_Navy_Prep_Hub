"use client";

import { useState } from "react";
import { Check, Expand, Info, Play, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/primitives";
import { cn } from "@/lib/format";
import type { TestOverview } from "@/lib/test-types";
import { fullScreenRequired } from "./anti-cheat";
import { fmt2 } from "./exam-utils";

export function Instructions({ test, busy, error, onStart }: { test: TestOverview; busy: boolean; error: string | null; onStart: () => void }) {
  const [agreed, setAgreed] = useState(false);
  const [fullScreen] = useState(fullScreenRequired);
  const rules = [
    ...(fullScreen ? ["The test opens in full screen. Leaving full screen (for example with the Esc key) counts as a warning."] : []),
    "Switching to another tab, window or app counts as a warning, and the questions are hidden until you come back.",
    "Pressing the screenshot key (PrintScreen) or right-clicking counts as a warning.",
    "Copying, selecting text and printing are turned off during the test.",
    `After ${test.maxViolations} warning${test.maxViolations === 1 ? "" : "s"}, your test is submitted automatically.`,
    "Every screen shows a watermark with your name, part of your phone number and the time, so any photo or screenshot can be traced back to your account.",
  ];
  const showTime = test.sections.some((s) => s.idealTimeMinutes);
  const stats = [
    { value: String(test.totalQuestions), label: "questions" },
    { value: String(test.durationMinutes), label: "minutes" },
    { value: fmt2(test.totalMarks), label: "marks" },
  ];

  return (
    <Container className="pt-36 pb-20 sm:pt-40">
      <div data-testid="test-instructions">
        <section className="gloss-navy relative overflow-hidden rounded-3xl px-6 py-8 text-white sm:px-10 sm:py-10">
          <svg className="pointer-events-none absolute -right-10 -bottom-16 h-64 w-[520px] text-white/[0.06]" viewBox="0 0 520 256" fill="none" aria-hidden>
            {[0, 1, 2, 3].map((i) => (
              <path key={i} d={`M0 ${80 + i * 44} C 90 ${50 + i * 44}, 170 ${110 + i * 44}, 260 ${80 + i * 44} S 430 ${50 + i * 44}, 520 ${80 + i * 44}`} stroke="currentColor" strokeWidth="10" />
            ))}
          </svg>
          <p className="relative inline-flex rounded-full bg-white/12 px-3 py-1 text-xs font-semibold text-ice">{test.examName}</p>
          <h1 className="relative mt-4 max-w-2xl font-display text-3xl font-semibold tracking-tight sm:text-4xl">{test.title}</h1>
          <dl className="relative mt-8 flex flex-wrap gap-x-10 gap-y-4">
            {stats.map((s) => (
              <div key={s.label}>
                <dt className="sr-only">{s.label}</dt>
                <dd className="font-display text-4xl leading-none font-semibold tabular-nums">
                  {s.value}
                  <span className="ml-1.5 text-base font-medium text-ice/75">{s.label}</span>
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <div className="mt-6 grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
          <div className="flex flex-col gap-6">
            <section className="rounded-3xl bg-white p-6 ring-1 ring-line sm:p-8">
              <h2 className="font-display text-xl font-semibold text-ink">Instructions</h2>
              <ol className="mt-4 flex flex-col gap-3">
                {test.instructions.map((line, i) => (
                  <li key={line} className="flex gap-3 text-ink-muted">
                    <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-ice text-xs font-bold text-steel tabular-nums">{i + 1}</span>
                    <span className="pt-0.5">{line}</span>
                  </li>
                ))}
              </ol>
              {test.expectedCutoff && (
                <p className="mt-5 flex items-start gap-2 rounded-2xl bg-ice px-4 py-3 text-sm text-steel">
                  <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
                  {test.expectedCutoff.text}
                </p>
              )}
            </section>

            <section className="rounded-3xl bg-white p-6 ring-1 ring-line sm:p-8">
              <h2 className="font-display text-xl font-semibold text-ink">Sections and marking</h2>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[420px] text-sm">
                  <thead>
                    <tr className="border-b border-line text-left text-xs text-ink-muted">
                      <th className="py-2 pr-3 font-medium">Section</th>
                      <th className="py-2 pr-3 font-medium">Questions</th>
                      <th className="py-2 pr-3 font-medium">Correct</th>
                      <th className="py-2 pr-3 font-medium">Wrong</th>
                      {showTime && <th className="py-2 font-medium">Suggested time</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {test.sections.map((s) => (
                      <tr key={s.subject} className="border-b border-line last:border-0">
                        <td className="py-3 pr-3 font-semibold text-ink">{s.subject}</td>
                        <td className="py-3 pr-3 text-ink tabular-nums">{s.questions ?? "Mixed"}</td>
                        <td className="py-3 pr-3">
                          <span className="rounded-md bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700 tabular-nums">+{fmt2(s.marksCorrect)}</span>
                        </td>
                        <td className="py-3 pr-3">
                          {s.negativeMarks ? (
                            <span className="rounded-md bg-rose-50 px-2 py-0.5 font-semibold text-rose-700 tabular-nums">−{fmt2(s.negativeMarks)}</span>
                          ) : (
                            <span className="text-ink-muted">No negative</span>
                          )}
                        </td>
                        {showTime && <td className="py-3 text-ink-muted tabular-nums">{s.idealTimeMinutes ? `${s.idealTimeMinutes} min` : ""}</td>}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="mt-3 text-xs text-ink-muted">Unanswered questions get 0.</p>
            </section>
          </div>

          <aside className="rounded-3xl bg-white p-6 ring-1 ring-line sm:p-8 lg:sticky lg:top-28">
            <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-ink">
              <ShieldAlert className="size-5 text-brand" aria-hidden />
              Fair test rules
            </h2>
            <ul className="mt-4 flex flex-col gap-3 text-sm text-ink-muted" data-testid="fair-test-rules">
              {rules.map((line) => (
                <li key={line} className="flex gap-2.5">
                  <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-brand" aria-hidden />
                  {line}
                </li>
              ))}
            </ul>

            <label
              className={cn(
                "mt-6 flex cursor-pointer items-start gap-3 rounded-2xl p-4 text-sm font-medium text-ink ring-1 transition-colors",
                agreed ? "bg-emerald-50 ring-emerald-300" : "bg-ice ring-transparent hover:ring-line-strong",
              )}
            >
              <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="peer sr-only" data-testid="instructions-agree-checkbox" />
              <span
                className={cn(
                  "mt-px inline-flex size-5 shrink-0 items-center justify-center rounded-md ring-1 transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand",
                  agreed ? "bg-emerald-500 text-white ring-emerald-500" : "bg-white ring-line-strong",
                )}
                aria-hidden
              >
                {agreed && <Check className="size-3.5" strokeWidth={3} />}
              </span>
              I have read and understood the instructions
            </label>
            {error && <p role="alert" className="mt-4 text-sm font-medium text-danger">{error}</p>}
            <Button variant="primary" size="lg" className="sheen mt-5 w-full" disabled={!agreed || busy} onClick={onStart} data-testid="start-test-button">
              {fullScreen ? <Expand className="size-4" aria-hidden /> : <Play className="size-4" aria-hidden />}
              {busy ? "Starting..." : fullScreen ? "Enter full screen and start" : "Start test"}
            </Button>
            <p className="mt-3 text-center text-xs text-ink-muted">The timer starts as soon as the test opens.</p>
          </aside>
        </div>
      </div>
    </Container>
  );
}
