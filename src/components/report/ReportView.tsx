import Image from "next/image";
import type { ReactNode } from "react";
import {
  ArrowRight,
  BarChart3,
  BookOpenCheck,
  CheckCircle2,
  CircleCheck,
  CircleX,
  ClipboardCheck,
  Clock,
  Crosshair,
  Layers,
  Lightbulb,
  Lock,
  MinusCircle,
  Percent,
  Ship,
  Target,
  TrendingUp,
  Trophy,
} from "lucide-react";
import { cn } from "@/lib/format";
import type { ReportData, ReportTimeRow } from "@/lib/report-types";
import { OPTION_KEYS } from "@/lib/test-types";
import { MediaImage, RichText } from "@/components/test/RichText";
import { Donut, LineChart, SUBJECT_COLORS, UNUSED_COLOR } from "./charts";

const n2 = (n: number) => n.toLocaleString("en-IN", { maximumFractionDigits: 2 });

/** "55 min" for long tests, "2m 05s" for short ones. */
function duration(seconds: number, longTest: boolean): string {
  const s = Math.max(0, Math.round(seconds));
  if (longTest) return `${Math.round(s / 60)} min`;
  const m = Math.floor(s / 60);
  return m ? `${m}m ${String(s % 60).padStart(2, "0")}s` : `${s}s`;
}

/* ---------------- page frame ---------------- */

function Sheet({ page, of, badge, children }: { page: number; of: number; badge: string; children: ReactNode }) {
  return (
    <section className="report-sheet relative overflow-hidden rounded-[28px] bg-white shadow-[0_30px_60px_-30px_rgb(2_30_78/0.45)] ring-1 ring-line" data-testid={`report-page-${page}`}>
      <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-[radial-gradient(60%_100%_at_0%_0%,rgb(114_166_203/0.28),transparent_70%),radial-gradient(50%_100%_at_100%_0%,rgb(1_114_195/0.14),transparent_70%)]" />
      <div className="relative px-5 pt-6 pb-36 sm:px-10 sm:pt-8">
        <header className="text-center">
          <div className="flex items-center justify-center gap-4">
            <span className="hidden h-px flex-1 bg-gradient-to-r from-transparent to-navy/60 sm:block" />
            <Image src="/brand/logo.png" alt="Merchant Navy Prep Hub" width={200} height={73} className="h-12 w-auto sm:h-14" />
            <span className="hidden h-px flex-1 bg-gradient-to-l from-transparent to-navy/60 sm:block" />
          </div>
          <h2 className="mt-4 flex items-center justify-center gap-3 font-display text-2xl font-bold text-ink sm:text-4xl">
            <ClipboardCheck className="size-8 text-steel sm:size-10" aria-hidden />
            Mock Test Performance Report
          </h2>
          <p className="mx-auto mt-3 inline-block rounded-full border border-amber-300 bg-gradient-to-b from-amber-50 to-amber-100 px-5 py-1 text-xs font-bold tracking-wide text-navy uppercase sm:text-sm">
            {badge}
          </p>
        </header>
        <div className="mt-8 space-y-8">{children}</div>
      </div>
      <Footer page={page} of={of} />
    </section>
  );
}

function Footer({ page, of }: { page: number; of: number }) {
  return (
    <div className="absolute inset-x-0 bottom-0 h-28">
      <svg viewBox="0 0 1000 120" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
        <path d="M0,70 C160,40 320,95 500,70 C680,45 840,95 1000,62 L1000,120 L0,120 Z" fill="#72A6CB" opacity="0.45" />
        <path d="M0,88 C180,60 340,112 520,86 C700,60 860,110 1000,82 L1000,120 L0,120 Z" fill="#0172C3" opacity="0.85" />
        <path d="M0,104 C200,86 380,122 560,102 C740,84 880,120 1000,100 L1000,120 L0,120 Z" fill="#021E4E" />
      </svg>
      <Ship className="absolute bottom-12 left-1/2 size-10 -translate-x-1/2 text-white/90" aria-hidden />
      <p className="absolute right-5 bottom-4 rounded-full bg-navy px-4 py-1.5 text-sm font-semibold text-white ring-2 ring-white/70">
        Page {page} of {of}
      </p>
    </div>
  );
}

function Band({ icon: Icon, children, aside }: { icon: typeof Clock; children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <h3
        className="gloss-navy flex items-center gap-3 py-2.5 pr-12 pl-4 font-display text-lg font-semibold text-white sm:text-xl"
        style={{ clipPath: "polygon(0 0, 100% 0, calc(100% - 26px) 100%, 0 100%)", borderRadius: "14px 0 0 14px" }}
      >
        <Icon className="size-5 sm:size-6" aria-hidden />
        {children}
      </h3>
      <span className="h-0.5 min-w-8 flex-1 bg-gradient-to-r from-brand/50 to-transparent" />
      {aside}
    </div>
  );
}

function Table({ head, children, className }: { head: ReactNode[]; children: ReactNode; className?: string }) {
  return (
    <div className={cn("overflow-x-auto rounded-2xl ring-1 ring-line", className)}>
      <table className="w-full min-w-[420px] text-sm">
        <thead>
          <tr className="gloss-navy text-white">
            {head.map((h, i) => (
              <th key={i} className={cn("px-3 py-2.5 font-semibold", i === 0 ? "text-left" : "text-center")}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

const td = "border-t border-line px-3 py-2 text-center";
const tdFirst = "border-t border-line px-3 py-2 text-left font-semibold text-ink";

/* ---------------- page 1 ---------------- */

function StatCard({ icon: Icon, label, value, note, testId }: { icon: typeof Clock; label: string; value: ReactNode; note?: string; testId: string }) {
  return (
    <div className="overflow-hidden rounded-2xl ring-1 ring-line">
      <p className="gloss-navy flex items-center justify-center gap-2 py-2 text-sm font-semibold text-white">
        <Icon className="size-4" aria-hidden />
        {label}
      </p>
      <div className="bg-gradient-to-b from-white to-ice px-3 py-4 text-center">
        <p className="font-display text-2xl font-bold text-ink sm:text-3xl" data-testid={testId}>{value}</p>
        {note && <p className="mx-auto mt-1 inline-block rounded-full bg-ice px-2 text-[11px] text-ink-muted ring-1 ring-line">{note}</p>}
      </div>
    </div>
  );
}

function Overview({ r }: { r: ReportData }) {
  const total = r.totalQuestions || 1;
  const parts = [
    { label: "Correct", value: r.overall.correct, cls: "bg-green-600" },
    { label: "Incorrect", value: r.overall.wrong, cls: "bg-red-600" },
    { label: "Unattempted", value: r.overall.skipped, cls: "bg-slate-400" },
  ];
  return (
    <div className="rounded-2xl p-5 ring-1 ring-line">
      <p className="text-center font-display text-lg font-semibold text-ink">
        Performance Overview (Total: {r.totalQuestions} questions)
      </p>
      <div className="mt-4 flex h-7 overflow-hidden rounded-full bg-slate-200" data-testid="report-overview-bar">
        {parts
          .filter((p) => p.value > 0)
          .map((p) => (
            <div key={p.label} className={cn(p.cls, "flex items-center justify-center text-xs font-bold text-white")} style={{ width: `${(p.value / total) * 100}%` }}>
              {p.value}
            </div>
          ))}
      </div>
      <div className="mt-3 flex flex-wrap justify-center gap-x-6 gap-y-1 text-sm text-ink">
        {parts.map((p) => (
          <span key={p.label} className="flex items-center gap-2">
            <span className={cn("size-3 rounded-sm", p.cls)} />
            {p.label}: <b>{p.value}</b>
          </span>
        ))}
      </div>
    </div>
  );
}

function SubjectTable({ r }: { r: ReportData }) {
  const t = r.overall;
  return (
    <Table head={["Subject", "Total Qs", "Correct", "Wrong", "Skipped", "Marks"]}>
      {r.subjects.map((s) => (
        <tr key={s.subject} data-testid={`report-subject-${s.subject}`}>
          <td className={tdFirst}>{s.subject}</td>
          <td className={td}>{s.totalQuestions}</td>
          <td className={cn(td, "bg-green-50 font-semibold text-green-700")}>{s.correct}</td>
          <td className={cn(td, "bg-red-50 font-semibold text-red-700")}>{s.wrong}</td>
          <td className={cn(td, "bg-slate-50")}>{s.skipped}</td>
          <td className={cn(td, "font-semibold text-ink")}>{n2(s.marks)}</td>
        </tr>
      ))}
      <tr className="gloss-navy font-bold text-white">
        <td className="px-3 py-2.5 text-left">Total</td>
        <td className="px-3 py-2.5 text-center">{r.totalQuestions}</td>
        <td className="px-3 py-2.5 text-center">{t.correct}</td>
        <td className="px-3 py-2.5 text-center">{t.wrong}</td>
        <td className="px-3 py-2.5 text-center">{t.skipped}</td>
        <td className="px-3 py-2.5 text-center" data-testid="report-total-marks">{n2(t.marks)}</td>
      </tr>
    </Table>
  );
}

function CutoffNote({ r }: { r: ReportData }) {
  const c = r.cutoff;
  if (!c) return null;
  const verdict = { above: "You are above the expected cutoff.", within: "You are within the expected cutoff range.", below: "You are below the expected cutoff." };
  const tone = c.status === "below" ? "bg-amber-50 text-amber-900 ring-amber-200" : "bg-green-50 text-green-900 ring-green-200";
  return (
    <div className={cn("flex items-start gap-3 rounded-2xl p-4 text-sm ring-1", tone)} data-testid="report-cutoff">
      <Target className="mt-0.5 size-5 shrink-0" aria-hidden />
      <p>
        {c.text}. Your score: <b>{n2(r.overall.marks)}</b>.{c.status && <> {verdict[c.status]}</>}
      </p>
    </div>
  );
}

/* ---------------- time management ---------------- */

function timeSlices(rows: ReportTimeRow[], unused: number, longTest: boolean) {
  return [
    ...rows.map((t, i) => ({ label: t.subject, value: t.seconds, color: SUBJECT_COLORS[i % SUBJECT_COLORS.length], caption: duration(t.seconds, longTest) })),
    { label: "Unused time", value: unused, color: UNUSED_COLOR, caption: duration(unused, longTest) },
  ];
}

function TimeTable({ r, rows, longTest }: { r: ReportData; rows: ReportTimeRow[]; longTest: boolean }) {
  const used = r.time.usedSeconds;
  return (
    <Table head={["Subject / Segment", "Time Taken", "Time Share"]}>
      {rows.map((t, i) => (
        <tr key={t.subject}>
          <td className={tdFirst}>
            <span className="flex items-center gap-2">
              <span className="size-3 rounded-sm" style={{ background: SUBJECT_COLORS[i % SUBJECT_COLORS.length] }} />
              {t.subject}
            </span>
          </td>
          <td className={td}>{duration(t.seconds, longTest)}</td>
          <td className={td}>{n2(t.share)}%</td>
        </tr>
      ))}
      {r.time.unusedSeconds !== null && (
        <tr>
          <td className={tdFirst}>
            <span className="flex items-center gap-2">
              <span className="size-3 rounded-sm" style={{ background: UNUSED_COLOR }} />
              Unused Time
            </span>
          </td>
          <td className={td}>{duration(r.time.unusedSeconds, longTest)}</td>
          <td className={td}>{n2((r.time.unusedSeconds / (r.durationMinutes * 60 || 1)) * 100)}%</td>
        </tr>
      )}
      {used !== null && (
        <tr className="gloss-navy font-bold text-white">
          <td className="px-3 py-2.5 text-left">Total</td>
          <td className="px-3 py-2.5 text-center">{duration(r.durationMinutes * 60, longTest)}</td>
          <td className="px-3 py-2.5 text-center">100%</td>
        </tr>
      )}
    </Table>
  );
}

function LockedTime({ r, longTest }: { r: ReportData; longTest: boolean }) {
  return (
    <div className="space-y-4" data-testid="report-locked-time">
      <Band icon={Clock} aside={<span className="rounded-full bg-sky/25 px-3 py-1 text-xs font-semibold text-steel ring-1 ring-sky/50">Limited Free View (~20%)</span>}>
        Time Management Analysis
      </Band>
      <div className="relative overflow-hidden rounded-2xl p-5 ring-1 ring-line">
        <div className="grid items-start gap-6 md:grid-cols-[260px_1fr] print:grid-cols-[260px_1fr]">
          {/* Decorative placeholder only: the real time split is not sent for free reports. */}
          <svg viewBox="0 0 260 260" className="mx-auto w-full max-w-[220px] blur-[3px]" aria-hidden>
            {[
              ["#0A4FA3", 0, 1.9],
              ["#2B93DE", 1.9, 2.6],
              ["#F97316", 2.6, 3.4],
              ["#F59E0B", 3.4, 4.2],
              ["#7C3AED", 4.2, 5.9],
              ["#16A34A", 5.9, 6.28],
            ].map(([c, a, b]) => (
              <path key={String(c)} d={`M ${130 + 94 * Math.cos(Number(a) - 1.57)} ${130 + 94 * Math.sin(Number(a) - 1.57)} A 94 94 0 ${Number(b) - Number(a) > Math.PI ? 1 : 0} 1 ${130 + 94 * Math.cos(Number(b) - 1.57)} ${130 + 94 * Math.sin(Number(b) - 1.57)}`} fill="none" stroke={String(c)} strokeWidth="56" />
            ))}
            <circle cx="130" cy="130" r="64" fill="#fff" />
          </svg>
          <div>
            <TimeTable r={r} rows={r.time.rows} longTest={longTest} />
            <div className="mt-3 space-y-2 blur-[4px]" aria-hidden>
              {Array.from({ length: Math.max(2, r.time.lockedRows) }, (_, i) => (
                <div key={i} className="flex h-8 items-center justify-between rounded-lg bg-ice px-3">
                  <span className="h-2.5 w-28 rounded bg-sky/60" />
                  <span className="h-2.5 w-12 rounded bg-amber-300/70" />
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="absolute inset-x-0 bottom-0 flex h-[62%] flex-col items-center justify-end bg-gradient-to-b from-white/0 via-navy/55 to-navy/85 px-4 pb-6 text-center">
          <span className="flex size-14 items-center justify-center rounded-2xl bg-gradient-to-b from-amber-300 to-amber-500 shadow-lg">
            <Lock className="size-7 text-navy" aria-hidden />
          </span>
          <p className="mt-3 font-display text-xl font-bold text-white sm:text-2xl">
            Unlock Full <span className="text-amber-300">Time Management Analysis</span>
          </p>
          <p className="mt-1 max-w-xl text-sm text-white/90">
            Upgrade to the Paid Mock Test Series to view complete subject-wise time analysis, step-by-step insights and improvement areas.
          </p>
          <a
            href={r.upgradeHref}
            className="mt-4 inline-flex items-center gap-2 rounded-full bg-gradient-to-b from-amber-300 to-amber-500 px-7 py-2.5 font-display text-lg font-bold text-navy shadow-lg hover:brightness-105"
            data-testid="report-upgrade-link"
          >
            Upgrade Now
            <ArrowRight className="size-5" aria-hidden />
          </a>
        </div>
      </div>
    </div>
  );
}

function CheckList({ items, icon: Icon = CircleCheck, iconClass }: { items: string[]; icon?: typeof Clock; iconClass: string }) {
  return (
    <ul className="space-y-2 text-sm text-ink">
      {items.map((t) => (
        <li key={t} className="flex items-start gap-2">
          <Icon className={cn("mt-0.5 size-4 shrink-0", iconClass)} aria-hidden />
          {t}
        </li>
      ))}
    </ul>
  );
}

/* ---------------- full report pages ---------------- */

function PageTwo({ r, longTest }: { r: ReportData; longTest: boolean }) {
  const f = r.full!;
  const totalLabel = `${r.durationMinutes} Min`;
  return (
    <>
      <div className="space-y-4">
        <Band icon={Clock}>Time Management Analysis</Band>
        <div className="grid items-center gap-6 rounded-2xl p-5 ring-1 ring-line md:grid-cols-[260px_1fr] print:grid-cols-[260px_1fr]">
          <Donut slices={timeSlices(r.time.rows, r.time.unusedSeconds ?? 0, longTest)} centerTop={totalLabel} centerBottom="Total Duration" />
          <TimeTable r={r} rows={r.time.rows} longTest={longTest} />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2 print:grid-cols-2">
        <div className="space-y-4">
          <Band icon={BarChart3}>Marks vs Minute</Band>
          <Table head={[`Subject`, longTest ? "Time (min)" : "Time", "Marks", "Marks / Min"]}>
            {r.time.rows.map((t) => (
              <tr key={t.subject}>
                <td className={tdFirst}>{t.subject}</td>
                <td className={td}>{longTest ? Math.round(t.seconds / 60) : duration(t.seconds, false)}</td>
                <td className={td}>{n2(t.marks)}</td>
                <td className={cn(td, "font-semibold")}>{n2(t.marksPerMinute)}</td>
              </tr>
            ))}
          </Table>
        </div>
        <div className="space-y-4">
          <Band icon={Crosshair}>Time Distribution Insights</Band>
          <div className="rounded-2xl p-5 ring-1 ring-line">
            <CheckList items={f.insights} iconClass="text-green-600" />
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <Band icon={Lightbulb}>Key Takeaways &amp; Recommendations for Improvement</Band>
        <div className="grid gap-4 md:grid-cols-2 print:grid-cols-2">
          <div className="rounded-2xl bg-red-50/70 p-5 ring-1 ring-red-100">
            <p className="flex items-center gap-2 font-display text-lg font-semibold text-red-700">
              <Target className="size-5" aria-hidden />
              Key Takeaways
            </p>
            <div className="mt-3">
              <CheckList items={f.takeaways} icon={CircleCheck} iconClass="text-red-600" />
            </div>
          </div>
          <div className="rounded-2xl bg-green-50/70 p-5 ring-1 ring-green-100">
            <p className="flex items-center gap-2 font-display text-lg font-semibold text-green-800">
              <TrendingUp className="size-5" aria-hidden />
              Recommendations
            </p>
            <div className="mt-3" data-testid="report-recommendations">
              <CheckList items={f.recommendations} iconClass="text-green-600" />
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

function PageThree({ r }: { r: ReportData }) {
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
              { icon: Crosshair, label: "Average Accuracy", value: `${n2(acc.average)}%`, sub: "" },
              { icon: TrendingUp, label: "Lowest Accuracy", value: acc.lowest ? `${n2(acc.lowest.accuracy!)}%` : "–", sub: acc.lowest?.label ?? "" },
              { icon: Trophy, label: "Highest Accuracy", value: acc.highest ? `${n2(acc.highest.accuracy!)}%` : "–", sub: acc.highest?.label ?? "" },
            ].map(({ icon: Icon, label, value, sub }) => (
              <div key={label} className="flex items-center gap-3 rounded-2xl bg-gradient-to-b from-white to-ice p-4 ring-1 ring-line">
                <Icon className="size-8 text-steel" aria-hidden />
                <div>
                  <p className="text-sm text-ink-muted">{label}</p>
                  <p className="font-display text-2xl font-bold text-ink">{value}</p>
                  {sub && <p className="text-xs text-ink-muted">({sub})</p>}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <Band icon={BarChart3}>Historical Performance &amp; Growth Tracking</Band>
        <div className="grid gap-4 rounded-2xl p-4 ring-1 ring-line lg:grid-cols-[1fr_260px] print:grid-cols-[1fr_260px]">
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

      <div className="space-y-4">
        <Band icon={Crosshair}>Master Strategy – Recommended Action Plan</Band>
        <div className="grid gap-5 rounded-2xl p-5 ring-1 ring-line md:grid-cols-2 print:grid-cols-2" data-testid="report-strategy">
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

function Review({ r }: { r: ReportData }) {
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

export function ReportView({ r }: { r: ReportData }) {
  const full = r.tier === "full" && r.full !== null;
  const pages = full ? 3 : 1;
  const badge = full ? "Paid Mock Test Series – Detailed Analysis" : "Free Mock Test Analysis";
  const longTest = r.durationMinutes >= 20;
  return (
    <div className="space-y-8" data-testid="report-view" data-tier={r.tier}>
      <Sheet page={1} of={pages} badge={badge}>
        <div className="text-center">
          <p className="font-display text-xl font-semibold text-ink">{r.title}</p>
          <p className="text-sm text-ink-muted">
            {r.studentName} · {r.examName} · {r.durationMinutes} minutes
          </p>
          {r.submitReason !== "manual" && (
            <p className="mx-auto mt-2 inline-block rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-900 ring-1 ring-amber-200">
              {r.submitReason === "time-up" ? "Submitted automatically when time was up" : "Submitted automatically after too many fair-test warnings"}
            </p>
          )}
        </div>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 print:grid-cols-4">
          <StatCard icon={Trophy} label="Final Score" value={<>{n2(r.overall.marks)}<span className="text-lg text-ink-muted"> / {n2(r.totalMarks)}</span></>} testId="report-score" />
          <StatCard icon={Percent} label="Percentage" value={`${n2(r.overall.percentage)}%`} note="this is not percentile" testId="report-percentage" />
          <StatCard icon={Crosshair} label="Accuracy" value={`${n2(r.overall.accuracy)}%`} testId="report-accuracy" />
          <StatCard icon={Layers} label="Attempt Rate" value={`${n2(r.overall.attemptRate)}%`} testId="report-attempt-rate" />
        </div>
        <Overview r={r} />
        <div className="space-y-4">
          <Band icon={BookOpenCheck}>Subject Wise Performance Analysis</Band>
          <SubjectTable r={r} />
        </div>
        <CutoffNote r={r} />
        {!full && <LockedTime r={r} longTest={longTest} />}
      </Sheet>
      {full && (
        <>
          <Sheet page={2} of={pages} badge={badge}>
            <PageTwo r={r} longTest={longTest} />
          </Sheet>
          <Sheet page={3} of={pages} badge={badge}>
            <PageThree r={r} />
          </Sheet>
        </>
      )}
      <Review r={r} />
    </div>
  );
}
