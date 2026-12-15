import { BookOpenCheck, Clock, LayoutGrid, Lightbulb, Target, TrendingUp } from "lucide-react";
import { cn } from "@/lib/format";

/** What every test report contains, matching the sections of the real report pages. */
const FEATURES = [
  { icon: Target, title: "Score & accuracy", text: "Marks, percentage, accuracy and attempt rate for every test." },
  { icon: BookOpenCheck, title: "Subject-wise analysis", text: "How you did in each subject, with correct, wrong and skipped questions." },
  { icon: LayoutGrid, title: "Chapter strength map", text: "Strong and weak chapters at a glance, and marks lost to negative marking." },
  { icon: Clock, title: "Time management", text: "Marks scored minute by minute and the time spent on each question." },
  { icon: TrendingUp, title: "Growth tracking", text: "Your scores across every test you take, against the cut-off." },
  { icon: Lightbulb, title: "Action plan & solutions", text: "What to study before your next mock, and worked solutions for every question." },
];

/** Sample scores (percent) for the chart: an example, not a real student. */
const SAMPLE = [42, 50, 55, 57, 64, 70, 78];
const CUTOFF = 60;

/** Glass line chart of a sample student's scores over seven tests, red below the cut-off and green above it. */
function ScoreChart() {
  const W = 560;
  const H = 280;
  const left = 44;
  const right = 18;
  const top = 18;
  const bottom = 34;
  const min = 30;
  const max = 90;
  const x = (i: number) => left + (i * (W - left - right)) / (SAMPLE.length - 1);
  const y = (v: number) => top + ((max - v) * (H - top - bottom)) / (max - min);
  const line = SAMPLE.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const area = `${line} L${x(SAMPLE.length - 1)},${H - bottom} L${x(0)},${H - bottom} Z`;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Sample chart: scores rise from 42% in test 1 to 78% in test 7, crossing the 60% cut-off at test 5.">
      <defs>
        <linearGradient id="rs-area" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2b93de" stopOpacity=".32" />
          <stop offset="1" stopColor="#2b93de" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="rs-line" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#7cc6ff" />
          <stop offset="1" stopColor="#0a5fae" />
        </linearGradient>
      </defs>
      {[30, 45, 60, 75, 90].map((t) => (
        <g key={t}>
          <line x1={left} x2={W - right} y1={y(t)} y2={y(t)} stroke="#021e4e" strokeOpacity=".07" />
          <text x={left - 10} y={y(t) + 4} textAnchor="end" fontSize="11" fill="#46648a">
            {t}%
          </text>
        </g>
      ))}
      <line x1={left} x2={W - right} y1={y(CUTOFF)} y2={y(CUTOFF)} stroke="#f59e0b" strokeWidth="1.5" strokeDasharray="6 5" />
      <text x={W - right} y={y(CUTOFF) - 7} textAnchor="end" fontSize="11" fontWeight="600" fill="#b45309">
        Cut-off
      </text>
      <path d={area} fill="url(#rs-area)" />
      <path d={line} fill="none" stroke="url(#rs-line)" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
      {SAMPLE.map((v, i) => {
        const pass = v >= CUTOFF;
        return (
          <g key={i}>
            <circle cx={x(i)} cy={y(v)} r="9" fill="#fff" fillOpacity=".85" stroke="#fff" />
            <circle cx={x(i)} cy={y(v)} r="5.5" fill={pass ? "#10b981" : "#ef4444"} />
            <circle cx={x(i) - 1.5} cy={y(v) - 1.8} r="1.8" fill="#fff" fillOpacity=".75" />
            <text x={x(i)} y={H - 12} textAnchor="middle" fontSize="11" fontWeight="600" fill="#33506f">
              Test {i + 1}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** "Detailed performance report" section for the paid pages. `stacked` puts the list under the chart, for narrow columns. */
export function ReportShowcase({ stacked = false, className }: { stacked?: boolean; className?: string }) {
  return (
    <section aria-labelledby="report-showcase-title" className={className}>
      <div className={cn(stacked ? "" : "text-center")}>
        <h2 id="report-showcase-title" className="font-display text-2xl font-semibold text-ink sm:text-3xl">
          A detailed report after every test
        </h2>
        <p className={cn("mt-2 text-ink-muted", stacked ? "" : "mx-auto max-w-xl")}>
          Every mock test in our series ends with a full performance report, so you know exactly what to work on next.
        </p>
      </div>

      <div className={cn("mt-8 grid gap-5", !stacked && "lg:grid-cols-[1.25fr_1fr]")}>
        <div className="lg-glass flex flex-col rounded-[28px] p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="font-display text-lg font-semibold text-ink">Score progression</p>
              <p className="text-[13px] text-ink-muted">Sample report · 7 tests</p>
            </div>
            <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200 ring-inset">
              +36 points since test 1
            </span>
          </div>
          <div className="mt-4 flex flex-1 items-center">
            <ScoreChart />
          </div>
          <div className="mt-2 flex flex-wrap gap-4 text-xs font-semibold text-[#33506f]">
            <span className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-full bg-red-500" aria-hidden /> Below cut-off
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-full bg-emerald-500" aria-hidden /> Above cut-off
            </span>
          </div>
        </div>

        <ul className={cn("grid gap-3", stacked ? "sm:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-1")}>
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <li key={title} className="lg-glass flex items-start gap-3.5 rounded-[22px] p-4">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand ring-1 ring-brand/15 ring-inset">
                <Icon className="size-5" strokeWidth={1.9} aria-hidden />
              </span>
              <div>
                <p className="font-display font-semibold text-ink">{title}</p>
                <p className="mt-0.5 text-sm leading-relaxed text-ink-muted">{text}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
