import type { ReactNode } from "react";
import { BookOpenCheck, CheckCircle2, Clock, Crosshair, LayoutGrid, ListChecks, Target, TrendingDown } from "lucide-react";
import { cn } from "@/lib/format";

/*
 * "Deep insights after every test": small previews of the real report pages
 * (src/components/report), filled with sample numbers for one IMU-CET mock.
 * Every panel matches a section students actually get after a test.
 */

function Panel({ icon: Icon, title, note, className, children }: { icon: typeof Target; title: string; note: string; className?: string; children: ReactNode }) {
  return (
    <div className={cn("lg-glass flex flex-col rounded-[26px] p-5", className)}>
      <div className="flex items-start gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand ring-1 ring-brand/15 ring-inset">
          <Icon className="size-[18px]" strokeWidth={1.9} aria-hidden />
        </span>
        <div className="min-w-0">
          <p className="font-display font-semibold text-ink">{title}</p>
          <p className="text-[13px] leading-snug text-ink-muted">{note}</p>
        </div>
      </div>
      <div className="mt-4 flex flex-1 flex-col justify-center">{children}</div>
    </div>
  );
}

/** Green / amber / red for a percentage, as in the report. */
const tone = (p: number) => (p >= 70 ? "emerald" : p >= 50 ? "amber" : "red");
const BAR = { emerald: "from-emerald-300 to-emerald-600", amber: "from-amber-200 to-amber-500", red: "from-red-300 to-red-600" };
const TEXT = { emerald: "text-emerald-700", amber: "text-amber-700", red: "text-red-600" };

function GlassBar({ pct, className }: { pct: number; className?: string }) {
  return (
    <div className={cn("h-2.5 rounded-full bg-white/75 shadow-[inset_0_1px_2px_rgb(2_30_78/0.12)]", className)}>
      <div className={cn("relative h-full overflow-hidden rounded-full bg-gradient-to-r", BAR[tone(pct)])} style={{ width: `${pct}%` }}>
        <span className="absolute inset-x-0 top-0 h-1/2 bg-white/40" />
      </div>
    </div>
  );
}

function ScoreSummary() {
  // 200 questions: 142 correct, 28 wrong, 30 skipped (sample)
  const parts = [
    { label: "Correct", n: 142, color: "#10b981" },
    { label: "Wrong", n: 28, color: "#ef4444" },
    { label: "Skipped", n: 30, color: "#cbd5e1" },
  ];
  const c = 2 * Math.PI * 26;
  const arcs = parts.map((p, i) => {
    const before = parts.slice(0, i).reduce((t, q) => t + q.n, 0);
    return { ...p, len: (p.n / 200) * c, offset: -(before / 200) * c };
  });
  return (
    <Panel icon={Target} title="Score & accuracy" note="Your result the moment you submit." className="md:col-span-2">
      <div className="flex items-center gap-5">
        <div className="relative size-28 shrink-0">
          <svg viewBox="0 0 64 64" className="size-full -rotate-90" aria-hidden>
            <circle cx="32" cy="32" r="26" fill="none" stroke="rgb(255 255 255 / .8)" strokeWidth="8" />
            {arcs.map((a) => (
              <circle key={a.label} cx="32" cy="32" r="26" fill="none" stroke={a.color} strokeWidth="8" strokeDasharray={`${a.len} ${c}`} strokeDashoffset={a.offset} />
            ))}
          </svg>
          <div className="absolute inset-[18%] flex flex-col items-center justify-center rounded-full bg-white/85 shadow-[inset_0_1px_0_#fff,0_6px_14px_-6px_rgb(2_30_78/0.35)]">
            <span className="font-display text-xl leading-none font-bold text-ink">135</span>
            <span className="text-[11px] text-ink-muted">of 200</span>
          </div>
        </div>
        <dl className="grid flex-1 grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4">
          {[
            ["Percentage", "67.5%"],
            ["Accuracy", "83.5%"],
            ["Attempt rate", "85%"],
            ["Negative marks", "−7"],
          ].map(([k, v]) => (
            <div key={k}>
              <dt className="text-[11px] font-semibold text-ink-muted">{k}</dt>
              <dd className={cn("font-display text-lg font-bold", k === "Negative marks" ? "text-red-600" : "text-ink")}>{v}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="mt-4 flex flex-wrap gap-3 text-xs font-semibold text-[#33506f]">
        {parts.map((p) => (
          <span key={p.label} className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-full" style={{ background: p.color }} aria-hidden /> {p.label} {p.n}
          </span>
        ))}
      </div>
    </Panel>
  );
}

function SubjectWise() {
  const rows = [
    { s: "Physics", p: 82 },
    { s: "Chemistry", p: 74 },
    { s: "Maths", p: 58 },
    { s: "English", p: 88 },
    { s: "Aptitude", p: 64 },
    { s: "GK", p: 41 },
  ];
  return (
    <Panel icon={BookOpenCheck} title="Subject-wise analysis" note="Correct, wrong, skipped and marks in every subject.">
      <ul className="space-y-2.5">
        {rows.map(({ s, p }) => (
          <li key={s} className="grid grid-cols-[5.2rem_1fr_2.6rem] items-center gap-3 text-sm">
            <span className="truncate font-medium text-[#33506f]">{s}</span>
            <GlassBar pct={p} />
            <span className={cn("text-right font-semibold tabular-nums", TEXT[tone(p)])}>{p}%</span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

function AccuracyOverTime() {
  const pts = [86, 84, 80, 77, 68, 59];
  const labels = ["0–20", "20–40", "40–60", "60–80", "80–100", "100–120"];
  const W = 300, H = 130, l = 20, r = 22, t = 12, b = 22;
  const x = (i: number) => l + (i * (W - l - r)) / (pts.length - 1);
  const y = (v: number) => t + ((100 - v) * (H - t - b)) / 50; // 50%..100% fills the height
  const line = pts.map((v, i) => `${i ? "L" : "M"}${x(i)},${y(v)}`).join(" ");
  return (
    <Panel icon={TrendingDown} title="Accuracy through the exam" note="See when you start to tire and make mistakes.">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Sample: accuracy falls from 86% in the first 20 minutes to 59% in the last 20.">
        <defs>
          <linearGradient id="rs-acc" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#10b981" />
            <stop offset=".6" stopColor="#f59e0b" />
            <stop offset="1" stopColor="#ef4444" />
          </linearGradient>
          <linearGradient id="rs-acc-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#2b93de" stopOpacity=".22" />
            <stop offset="1" stopColor="#2b93de" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={`${line} L${x(pts.length - 1)},${H - b} L${x(0)},${H - b} Z`} fill="url(#rs-acc-fill)" />
        <path d={line} fill="none" stroke="url(#rs-acc)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        {pts.map((v, i) => (
          <g key={i}>
            <circle cx={x(i)} cy={y(v)} r="4.5" fill="#fff" stroke={v >= 70 ? "#10b981" : v >= 60 ? "#f59e0b" : "#ef4444"} strokeWidth="2.5" />
            <text x={x(i)} y={H - 6} textAnchor="middle" fontSize="9" fill="#46648a">
              {labels[i]}
            </text>
          </g>
        ))}
      </svg>
      <p className="mt-2 rounded-xl bg-amber-50/80 px-3 py-2 text-xs font-medium text-amber-800 ring-1 ring-amber-200 ring-inset">
        Accuracy drops after 80 minutes: plan a quick check of the last section.
      </p>
    </Panel>
  );
}

function ChapterMap() {
  const groups = [
    { label: "Strong & fast", cls: "bg-emerald-100/90 text-emerald-800 ring-emerald-300", items: ["Waves", "Vectors", "Synonyms"] },
    { label: "Strong but slow", cls: "bg-amber-100/90 text-amber-800 ring-amber-300", items: ["Trigonometry", "Optics"] },
    { label: "Weak but fast", cls: "bg-orange-100/90 text-orange-800 ring-orange-300", items: ["Exponents", "Ports & oceans"] },
    { label: "Weak & slow", cls: "bg-red-100/90 text-red-800 ring-red-300", items: ["Thermodynamics", "Probability"] },
  ];
  return (
    <Panel icon={LayoutGrid} title="Chapter strength map" note="Every chapter sorted by accuracy and speed.">
      <div className="space-y-2.5">
        {groups.map((g) => (
          <div key={g.label} className="flex flex-wrap items-center gap-1.5">
            <span className="w-[7.2rem] shrink-0 text-xs font-semibold text-[#33506f]">{g.label}</span>
            {g.items.map((it) => (
              <span key={it} className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset", g.cls)}>
                {it}
              </span>
            ))}
          </div>
        ))}
      </div>
      <p className="mt-3 text-xs text-ink-muted">
        Negative marking cost you <b className="text-red-600">7 marks</b> on 28 wrong answers.
      </p>
    </Panel>
  );
}

function TimeManagement() {
  const rows = [
    { s: "Physics", min: 28, share: 23 },
    { s: "Maths", min: 34, share: 28 },
    { s: "Chemistry", min: 18, share: 15 },
    { s: "English", min: 12, share: 10 },
    { s: "Aptitude & GK", min: 22, share: 18 },
  ];
  return (
    <Panel icon={Clock} title="Time management" note="Where your 120 minutes went, subject by subject.">
      <div className="flex h-4 overflow-hidden rounded-full ring-1 ring-white/80" aria-hidden>
        {rows.map((r, i) => (
          <span key={r.s} style={{ width: `${r.share}%`, background: ["#0a5fae", "#2b93de", "#72a6cb", "#a5c8e4", "#7c3aed"][i] }} />
        ))}
        <span className="flex-1 bg-white/70" />
      </div>
      <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
        {rows.map((r, i) => (
          <li key={r.s} className="flex items-center gap-1.5 text-[#33506f]">
            <span className="size-2.5 rounded-full" style={{ background: ["#0a5fae", "#2b93de", "#72a6cb", "#a5c8e4", "#7c3aed"][i] }} aria-hidden />
            {r.s} <b className="ml-auto text-ink tabular-nums">{r.min}m</b>
          </li>
        ))}
        <li className="flex items-center gap-1.5 text-[#33506f]">
          <span className="size-2.5 rounded-full bg-white ring-1 ring-line" aria-hidden />
          Unused <b className="ml-auto text-ink tabular-nums">6m</b>
        </li>
      </ul>
      <p className="mt-3 text-xs text-ink-muted">
        Maths took the most time but gave the fewest marks per minute.
      </p>
    </Panel>
  );
}

function ActionPlan() {
  return (
    <Panel icon={Crosshair} title="Action plan for your next mock" note="A target score and what to study first.">
      <div className="rounded-2xl bg-gradient-to-br from-[#0a5fae] to-[#021e4e] p-4 text-white shadow-[inset_0_1px_0_rgb(255_255_255/.25)]">
        <p className="text-xs text-ice/80">Target for your next mock</p>
        <p className="font-display text-2xl font-bold">
          146 <span className="text-base font-semibold text-ice/80">/ 200</span>
        </p>
      </div>
      <ol className="mt-3 space-y-2 text-sm">
        {[
          ["Thermodynamics", "Physics", "4 marks missed"],
          ["Probability", "Maths", "3 marks missed"],
          ["Ports & oceans", "GK", "3 marks missed"],
        ].map(([ch, sub, m], i) => (
          <li key={ch} className="flex items-center gap-3">
            <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-brand/10 text-xs font-bold text-brand">{i + 1}</span>
            <span className="min-w-0 flex-1 truncate">
              <b className="text-ink">{ch}</b> <span className="text-ink-muted">({sub})</span>
            </span>
            <span className="shrink-0 text-xs font-semibold text-red-600">{m}</span>
          </li>
        ))}
      </ol>
    </Panel>
  );
}

function QuestionReview({ wide }: { wide: boolean }) {
  const opts = [
    { k: "A", t: "Air", st: "" },
    { k: "B", t: "Water", st: "wrong" },
    { k: "C", t: "Steel", st: "right" },
    { k: "D", t: "Vacuum", st: "" },
  ];
  return (
    <Panel icon={ListChecks} title="Question-wise solutions" note="Your answer, the right answer and how to solve it." className={wide ? "xl:col-span-2" : undefined}>
      <div className="rounded-2xl bg-white/70 p-4 shadow-[inset_0_1px_0_#fff] ring-1 ring-white/80">
        <div className="flex items-center justify-between text-xs font-semibold">
          <span className="text-[#33506f]">Q 17 · Physics</span>
          <span className="text-ink-muted">Time: 48s</span>
        </div>
        <p className="mt-1.5 text-sm font-semibold text-ink">Sound travels fastest through</p>
        <div className="mt-2 grid grid-cols-2 gap-1.5 text-xs">
          {opts.map((o) => (
            <span
              key={o.k}
              className={cn(
                "rounded-lg px-2.5 py-1.5 ring-1 ring-inset",
                o.st === "right" && "bg-emerald-50 font-semibold text-emerald-800 ring-emerald-300",
                o.st === "wrong" && "bg-red-50 font-semibold text-red-700 ring-red-300",
                !o.st && "bg-white/60 text-[#33506f] ring-line",
              )}
            >
              {o.k}. {o.t}
              {o.st === "wrong" && " · yours"}
            </span>
          ))}
        </div>
        <p className="mt-2.5 flex items-start gap-1.5 text-xs text-ink-muted">
          <CheckCircle2 className="mt-px size-3.5 shrink-0 text-emerald-600" aria-hidden />
          Sound moves fastest in solids, because their particles are packed closest.
        </p>
      </div>
    </Panel>
  );
}

/** "Deep insights after every test" for the paid pages. `stacked` keeps two columns at most, for narrow page columns. */
export function ReportShowcase({ stacked = false, className }: { stacked?: boolean; className?: string }) {
  return (
    <section aria-labelledby="report-showcase-title" className={className}>
      <div className={cn(!stacked && "text-center")}>
        <h2 id="report-showcase-title" className="font-display text-2xl font-semibold text-ink sm:text-3xl">
          Deep insights after every test
        </h2>
        <p className={cn("mt-2 text-ink-muted", !stacked && "mx-auto max-w-2xl")}>
          Submit a mock and get a full report straight away: your score, every subject and chapter, how you used your time,
          and exactly what to study before the next one. Here is a sample from an IMU-CET mock.
        </p>
      </div>

      <div className={cn("mt-8 grid gap-4 md:grid-cols-2", !stacked && "xl:grid-cols-3")}>
        <ScoreSummary />
        <SubjectWise />
        <ChapterMap />
        <AccuracyOverTime />
        <TimeManagement />
        <ActionPlan />
        <QuestionReview wide={!stacked} />
      </div>
      <p className={cn("mt-4 text-xs text-ink-muted", !stacked && "text-center")}>Sample numbers. Your report is built from your own answers.</p>
    </section>
  );
}
