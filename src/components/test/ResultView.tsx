import { BarChart3, CheckCircle2, Clock, MinusCircle, XCircle } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";
import { Container, Notice, Pill, panel } from "@/components/ui/primitives";
import type { ResultSummary } from "@/lib/test-types";
import { fmt2, formatClock } from "./exam-utils";

function Stat({ icon: Icon, label, value, testId }: { icon: typeof Clock; label: string; value: string; testId: string }) {
  return (
    <div className="lift rounded-2xl bg-white/70 p-4 ring-1 ring-line">
      <Icon className="size-5 text-brand" aria-hidden />
      <p className="mt-2 text-xs text-ink-muted">{label}</p>
      <p data-testid={testId} className="font-display text-2xl font-semibold text-ink">{value}</p>
    </div>
  );
}

/** Simple result for now; the full report comes in a later phase. */
export function ResultView({ result }: { result: ResultSummary }) {
  const o = result.overall;
  return (
    <Container className="pt-36 pb-20 sm:pt-40">
      <div data-testid="result-view" className={`${panel} p-6 sm:p-10`}>
        <div className="flex flex-wrap items-center gap-2">
          <Pill tone="brand">Submitted</Pill>
          {result.submitReason === "time-up" && <Pill tone="dashed">Submitted automatically when time was up</Pill>}
          {result.submitReason === "violations" && <Pill tone="dashed">Submitted automatically after too many fair-test warnings</Pill>}
        </div>
        <h1 className="mt-4 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">{result.title}</h1>
        <p className="mt-6 text-sm text-ink-muted">Your score</p>
        <p className="font-display text-5xl font-semibold text-ink">
          <span data-testid="result-marks">{fmt2(o.marks)}</span>
          <span className="text-2xl text-ink-muted"> / {fmt2(result.totalMarks)}</span>
        </p>
        <p className="mt-1 text-sm text-ink-muted" data-testid="result-percentage">{fmt2(o.percentage)}% of total marks</p>

        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat icon={CheckCircle2} label="Correct" value={String(o.correct)} testId="result-correct" />
          <Stat icon={XCircle} label="Wrong" value={String(o.wrong)} testId="result-wrong" />
          <Stat icon={MinusCircle} label="Skipped" value={String(o.skipped)} testId="result-skipped" />
          <Stat icon={Clock} label="Time used" value={formatClock(o.timeUsedSeconds * 1000)} testId="result-time-used" />
        </div>

        {result.subjects.length > 1 && (
          <div className="mt-8 overflow-x-auto">
            <table className="w-full min-w-[480px] text-sm">
              <thead>
                <tr className="border-b border-line text-left text-ink-muted">
                  <th className="py-2 pr-3 font-medium">Subject</th>
                  <th className="py-2 pr-3 font-medium">Correct</th>
                  <th className="py-2 pr-3 font-medium">Wrong</th>
                  <th className="py-2 pr-3 font-medium">Skipped</th>
                  <th className="py-2 pr-3 font-medium">Marks</th>
                </tr>
              </thead>
              <tbody>
                {result.subjects.map((s) => (
                  <tr key={s.subject} className="border-b border-line last:border-0" data-testid={`result-subject-${s.subject}`}>
                    <td className="py-2.5 pr-3 font-semibold text-ink">{s.subject}</td>
                    <td className="py-2.5 pr-3">{s.correct}</td>
                    <td className="py-2.5 pr-3">{s.wrong}</td>
                    <td className="py-2.5 pr-3">{s.skipped}</td>
                    <td className="py-2.5 pr-3 font-semibold">{fmt2(s.marks)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="mt-8">
          <Notice title="Report coming soon">
            <p className="flex items-start gap-2">
              <BarChart3 className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
              A detailed report with solutions, time per question and subject analysis will appear here in a later update.
            </p>
          </Notice>
        </div>
        <ButtonLink href="/mock-tests" variant="navy" className="mt-8" data-testid="result-back-link">Back to mock tests</ButtonLink>
      </div>
    </Container>
  );
}
