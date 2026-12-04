import { cn } from "@/lib/format";
import { BookOpenCheck, CheckCircle2, CircleX, MinusCircle } from "lucide-react";
import type { ReportData } from "@/lib/report-types";
import { OPTION_KEYS } from "@/lib/test-types";
import { MediaImage, RichText } from "@/components/test/RichText";
import { n2, duration } from "./parts";

export function Review({ r }: { r: ReportData }) {
  const label = { correct: "Correct", wrong: "Wrong", skipped: "Skipped" } as const;
  const tone = { correct: "bg-green-50 text-green-800 ring-green-200", wrong: "bg-red-50 text-red-800 ring-red-200", skipped: "bg-slate-50 text-slate-700 ring-slate-200" } as const;
  return (
    <section className="report-review rounded-[28px] bg-white p-5 ring-1 ring-line sm:p-8" data-testid="report-review">
      <h2 className="flex items-center gap-2 font-display text-2xl font-bold text-ink">
        <BookOpenCheck className="size-6 text-brand" aria-hidden />
        Question-wise review and solutions
      </h2>
      <ol className="mt-6 space-y-5">
        {r.review.map((q) => (
          <li key={q.qNo} className="rounded-2xl p-4 ring-1 ring-line" data-testid={`review-q-${q.qNo}`}>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="font-display font-semibold text-ink">Question {q.qNo}</span>
              <span className="rounded-full bg-ice px-2.5 py-0.5 text-xs font-semibold text-steel ring-1 ring-line">{q.subject}</span>
              <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1", tone[q.status])}>
                {label[q.status]} · {q.marksAwarded > 0 ? "+" : ""}{n2(q.marksAwarded)}
              </span>
              <span className="text-xs text-ink-muted">Time: {duration(q.timeSpentSeconds, false)}</span>
            </div>
            <div className="mt-3 text-ink">
              <RichText text={q.text} testCode={r.testCode} />
            </div>
            {q.image && <MediaImage testCode={r.testCode} file={q.image} className="mt-3" />}
            <div className="mt-3 grid gap-2 sm:grid-cols-2 print:grid-cols-2">
              {OPTION_KEYS.map((k) => {
                const correct = k === q.correctOption;
                const chosen = k === q.selected;
                return (
                  <div
                    key={k}
                    className={cn(
                      "flex items-start gap-2 rounded-xl p-3 text-sm ring-1",
                      correct ? "bg-green-50 ring-green-300" : chosen ? "bg-red-50 ring-red-300" : "bg-white ring-line",
                    )}
                  >
                    <span className={cn("inline-flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-bold", correct ? "bg-green-600 text-white" : chosen ? "bg-red-600 text-white" : "bg-ice text-steel")}>
                      {correct ? <CheckCircle2 className="size-4" aria-hidden /> : chosen ? <CircleX className="size-4" aria-hidden /> : k}
                    </span>
                    <RichText text={q.options[k]} testCode={r.testCode} />
                    {chosen && <span className="ml-auto shrink-0 text-xs font-semibold text-ink-muted">Your answer</span>}
                  </div>
                );
              })}
            </div>
            {q.selected === null && <p className="mt-2 flex items-center gap-1.5 text-xs text-ink-muted"><MinusCircle className="size-3.5" aria-hidden />Not answered</p>}
            {(q.solutionText || q.solutionImage) && (
              <div className="mt-3 rounded-xl bg-ice/70 p-3 text-sm text-ink ring-1 ring-line">
                <p className="font-semibold text-steel">Solution</p>
                {q.solutionText && <RichText text={q.solutionText} testCode={r.testCode} className="mt-1" />}
                {q.solutionImage && <MediaImage testCode={r.testCode} file={q.solutionImage} className="mt-2" />}
              </div>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}

/* ---------------- whole report ---------------- */
