import { cn } from "@/lib/format";
import { BarChart3, CircleCheck, Crosshair, Target, TrendingDown, TrendingUp, Trophy } from "lucide-react";
import type { ReportData } from "@/lib/report-types";
import { LineChart } from "./charts";
import { Heatmap } from "./Heatmap";
import { n2, Band } from "./parts";

/** Accuracy cards: blue for the average, rose for the dip, green for the peak. */
const ACC_TONES = {
  blue: { card: "bg-gradient-to-br from-sky-50 to-blue-100/70 ring-blue-200", bar: "bg-blue-600", icon: "bg-gradient-to-br from-sky-500 to-blue-700", label: "text-blue-900/70", value: "text-blue-950" },
  rose: { card: "bg-gradient-to-br from-rose-50 to-red-100/70 ring-rose-200", bar: "bg-rose-500", icon: "bg-gradient-to-br from-rose-400 to-red-600", label: "text-rose-900/70", value: "text-rose-950" },
  green: { card: "bg-gradient-to-br from-emerald-50 to-green-100/70 ring-emerald-200", bar: "bg-emerald-500", icon: "bg-gradient-to-br from-emerald-400 to-green-700", label: "text-emerald-900/70", value: "text-emerald-950" },
};

export function PageThree({ r }: { r: ReportData }) {
  const f = r.full!;
  const acc = f.accuracy;
  const hist = f.history;
  const histMax = Math.max(r.totalMarks, ...hist.points.map((p) => p.marks));
  const histMin = Math.min(0, ...hist.points.map((p) => p.marks));
  const step = Math.max(1, Math.ceil((histMax - histMin) / 4));
  const histTicks = Array.from({ length: 5 }, (_, i) => histMin + i * step).filter((t) => t <= histMax + step);
  return (
    <>
      <div className="space-y-4">
        <Band icon={Crosshair}>Accuracy Throughout the Examination</Band>
        <div className="rounded-2xl p-4 ring-1 ring-line">
          <LineChart
            points={acc.points.map((p) => ({ label: p.label, value: p.accuracy, caption: p.accuracy === null ? undefined : `${n2(p.accuracy)}%` }))}
            min={0}
            max={100}
            ticks={[0, 25, 50, 75, 100]}
            tickFormat={(t) => `${t}%`}
            yTitle="Accuracy (%)"
            xTitle="Time interval"
          />
          <div className="mt-3 grid gap-3 sm:grid-cols-3 print:grid-cols-3">
            {[
              { icon: Crosshair, label: "Average Accuracy", value: `${n2(acc.average)}%`, sub: "", tone: ACC_TONES.blue },
              { icon: TrendingDown, label: "Lowest Accuracy", value: acc.lowest ? `${n2(acc.lowest.accuracy!)}%` : "–", sub: acc.lowest?.label ?? "", tone: ACC_TONES.rose },
              { icon: Trophy, label: "Highest Accuracy", value: acc.highest ? `${n2(acc.highest.accuracy!)}%` : "–", sub: acc.highest?.label ?? "", tone: ACC_TONES.green },
            ].map(({ icon: Icon, label, value, sub, tone }) => (
              <div key={label} className={cn("relative flex items-center gap-3 overflow-hidden rounded-2xl p-4 ring-1 ring-inset", tone.card)}>
                <span className={cn("absolute inset-y-0 left-0 w-1.5", tone.bar)} aria-hidden />
                <span className={cn("ml-1 inline-flex size-12 shrink-0 items-center justify-center rounded-xl text-white shadow-sm", tone.icon)}>
                  <Icon className="size-6" aria-hidden />
                </span>
                <div>
                  <p className={cn("text-sm font-medium", tone.label)}>{label}</p>
                  <p className={cn("font-display text-2xl font-bold", tone.value)}>{value}</p>
                  {sub && <p className={cn("text-xs", tone.label)}>({sub})</p>}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <Band icon={BarChart3}>Historical Performance &amp; Growth Tracking</Band>
        <div className="grid grid-cols-[minmax(0,1fr)] gap-4 rounded-2xl p-4 ring-1 ring-line lg:grid-cols-[minmax(0,1fr)_260px] print:grid-cols-[1fr_260px]">
          <LineChart
            points={hist.points.map((p) => ({ label: p.label, value: p.marks, caption: n2(p.marks) }))}
            min={histMin}
            max={histMin + step * 4}
            ticks={histTicks}
            tickFormat={(t) => n2(t)}
            yTitle={`Marks (out of ${n2(r.totalMarks)})`}
            highlightLast
          />
          <div className="self-center overflow-hidden rounded-2xl ring-1 ring-line">
            <p className="gloss-navy flex items-center gap-2 px-4 py-2.5 font-display font-semibold text-white">
              <BarChart3 className="size-4" aria-hidden />
              Growth Summary
            </p>
            <dl className="text-sm">
              {[
                ["Last Mock Score", hist.points.length ? n2(hist.points.at(-1)!.marks) : "–", ""],
                ["Improvement", hist.improvement === null ? "–" : `${hist.improvement >= 0 ? "+" : ""}${n2(hist.improvement)}`, hist.improvement !== null && hist.improvement >= 0],
                ["Improvement %", hist.improvementPercent === null ? "–" : `${hist.improvementPercent >= 0 ? "+" : ""}${n2(hist.improvementPercent)}%`, hist.improvementPercent !== null && hist.improvementPercent >= 0],
              ].map(([k, v, good]) => (
                <div key={String(k)} className="flex justify-between border-t border-line px-4 py-2.5">
                  <dt className="text-ink">{k}</dt>
                  <dd className={cn("font-bold", good ? "text-green-700" : "text-ink")}>{v}</dd>
                </div>
              ))}
            </dl>
            {hist.points.length < 2 && <p className="border-t border-line px-4 py-2 text-xs text-ink-muted">Take more tests of this exam to see your growth.</p>}
          </div>
        </div>
      </div>

      <Heatmap r={r} />

      <div className="space-y-4">
        <Band icon={Crosshair}>Master Strategy – Recommended Action Plan</Band>
        <div className="grid grid-cols-[minmax(0,1fr)] gap-5 rounded-2xl p-5 ring-1 ring-line md:grid-cols-2 print:grid-cols-2" data-testid="report-strategy">
          <div className="space-y-3 text-sm text-ink">
            {f.strategy.cutoffGap !== null && (
              <p className="flex items-start gap-2">
                <Target className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
                {f.strategy.cutoffGap > 0
                  ? <>You need about <b>{n2(f.strategy.cutoffGap)} more marks</b> to reach the expected cutoff.</>
                  : <>You are at or above the expected cutoff. Keep your accuracy up.</>}
              </p>
            )}
            <p className="flex items-start gap-2">
              <TrendingUp className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
              <span>Target for your next mock: <b>{n2(f.strategy.nextTarget)} / {n2(r.totalMarks)}</b></span>
            </p>
            {f.strategy.focus.length > 0 && (
              <div>
                <p className="font-semibold">Focus subjects</p>
                <ul className="mt-1 space-y-1.5">
                  {f.strategy.focus.map((x) => (
                    <li key={x.subject} className="flex items-start gap-2">
                      <CircleCheck className="mt-0.5 size-4 shrink-0 text-green-600" aria-hidden />
                      <span><b>{x.subject}</b> ({n2(x.marksLost)} marks lost). {x.target}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
          <div>
            <p className="text-sm font-semibold text-ink">Time plan for the next mock</p>
            <ul className="mt-2 divide-y divide-line rounded-xl bg-ice/60 text-sm ring-1 ring-line">
              {f.strategy.plan.map((p) => (
                <li key={p.subject} className="flex justify-between px-3 py-2">
                  <span>{p.subject}</span>
                  <b>{p.minutes} min</b>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </>
  );
}

/* ---------------- solutions ---------------- */
