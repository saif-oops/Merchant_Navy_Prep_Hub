import { LayoutGrid, ListOrdered, MinusCircle, Palette } from "lucide-react";
import { cn } from "@/lib/format";
import type { HeatLevel, HeatTopic, ReportData } from "@/lib/report-types";
import { Band, n2 } from "./parts";

const LEVELS: { level: HeatLevel; title: string; colour: string; head: string; cell: string; box: string; chip: string; action: string }[] = [
  {
    level: "strong-fast",
    title: "Strong & Fast",
    colour: "Green",
    head: "bg-green-600 text-white",
    cell: "bg-green-50",
    box: "border-l-green-500 bg-gradient-to-r from-green-50 to-white ring-green-200",
    chip: "bg-green-100 text-green-900 ring-green-300",
    action: "Keep it up: short revision only",
  },
  {
    level: "strong-slow",
    title: "Strong but Slow",
    colour: "Yellow",
    head: "bg-yellow-400 text-ink",
    cell: "bg-yellow-50",
    box: "border-l-yellow-400 bg-gradient-to-r from-yellow-50 to-white ring-yellow-200",
    chip: "bg-yellow-100 text-yellow-900 ring-yellow-300",
    action: "Practise speed: timed drills",
  },
  {
    level: "weak-fast",
    title: "Weak but Fast",
    colour: "Orange",
    head: "bg-orange-500 text-white",
    cell: "bg-orange-50",
    box: "border-l-orange-500 bg-gradient-to-r from-orange-50 to-white ring-orange-200",
    chip: "bg-orange-100 text-orange-900 ring-orange-300",
    action: "Concept review: slow down, read carefully",
  },
  {
    level: "weak-slow",
    title: "Weak & Slow",
    colour: "Red",
    head: "bg-red-600 text-white",
    cell: "bg-red-50",
    box: "border-l-red-600 bg-gradient-to-r from-red-50 to-white ring-red-200",
    chip: "bg-red-100 text-red-900 ring-red-300",
    action: "Study first: clear your doubts",
  },
  {
    level: "not-tried",
    title: "Not Attempted",
    colour: "Grey",
    head: "bg-slate-500 text-white",
    cell: "bg-slate-50",
    box: "border-l-slate-500 bg-gradient-to-r from-slate-50 to-white ring-slate-200",
    chip: "bg-slate-100 text-slate-700 ring-slate-300",
    action: "Learn the basics, then try questions",
  },
];
const style = (level: HeatLevel) => LEVELS.find((l) => l.level === level)!;

function detail(t: HeatTopic): string {
  if (t.accuracy === null) return `${t.questions} question${t.questions === 1 ? "" : "s"}, none attempted`;
  return `${t.correct}/${t.attempted} correct, about ${t.avgSeconds}s per question (suggested ${t.idealSeconds}s)`;
}

function Chip({ t }: { t: HeatTopic }) {
  return (
    <span
      title={detail(t)}
      className={cn("inline-flex items-baseline gap-1 rounded-lg px-2 py-1 text-xs font-semibold ring-1 ring-inset", style(t.level).chip)}
    >
      {t.topic}
      <span className="font-normal opacity-75">{t.accuracy === null ? "–" : `${Math.round(t.accuracy)}%`}</span>
    </span>
  );
}

/** Chapter strength map: which chapters are strong or weak, and where to spend study time next. */
export function Heatmap({ r }: { r: ReportData }) {
  const h = r.full!.heatmap;
  const shown = LEVELS.filter((l) => l.level !== "not-tried" || h.priority.some((t) => t.level === "not-tried"));
  const hasNegative = h.negativeLost > 0;
  const worstNegative = [...h.subjects].sort((x, y) => y.negativeLost - x.negativeLost)[0];
  const studyNext = h.priority.filter((t) => t.level !== "strong-fast").slice(0, 8);

  return (
    <div className="space-y-4" data-testid="report-heatmap">
      <Band icon={LayoutGrid}>{h.byChapter ? "Chapter" : "Subject"} Strength Map &amp; Negative Marking Impact</Band>
      <div className="space-y-5 rounded-2xl bg-gradient-to-b from-white via-white to-sky-50/70 p-4 ring-1 ring-line sm:p-5">
        {/* Large screens and print: subjects down, the four (or five) groups across */}
        <div className="hidden overflow-hidden rounded-xl ring-1 ring-line md:block print:block">
          <table className="w-full table-fixed text-sm">
            <thead>
              <tr>
                <th className="gloss-navy w-36 px-3 py-2.5 text-left font-semibold text-white">Subject</th>
                {shown.map((l) => (
                  <th key={l.level} className={cn("px-2 py-2 text-center text-xs font-semibold", l.head)}>
                    {l.title}
                    <span className="block font-normal opacity-90">({l.colour})</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {h.subjects.map((s) => (
                <tr key={s.subject} className="border-t border-line">
                  <th scope="row" className="px-3 py-2.5 text-left align-top font-semibold text-ink">
                    {s.subject}
                    {s.negativeLost > 0 && (
                      <span className="mt-0.5 block text-xs font-medium text-red-700">−{n2(s.negativeLost)} negative</span>
                    )}
                  </th>
                  {shown.map((l) => {
                    const topics = s.topics.filter((t) => t.level === l.level);
                    return (
                      <td key={l.level} className={cn("px-2 py-2 align-top", l.cell)}>
                        <div className="flex flex-wrap gap-1">{topics.length ? topics.map((t) => <Chip key={t.topic} t={t} />) : <span className="text-xs text-ink-muted/60">–</span>}</div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Phones: one card per subject, chapters grouped by colour */}
        <div className="space-y-3 md:hidden print:hidden">
          {h.subjects.map((s) => (
            <div key={s.subject} className="overflow-hidden rounded-xl bg-white ring-1 ring-line">
              <p className="gloss-navy flex items-baseline justify-between gap-3 px-3 py-2 font-semibold text-white">
                {s.subject}
                {s.negativeLost > 0 && <span className="rounded-full bg-red-500 px-2 py-0.5 text-[11px] font-semibold text-white">−{n2(s.negativeLost)} negative</span>}
              </p>
              <div className="space-y-1.5 p-3">
                {shown.map((l) => {
                  const topics = s.topics.filter((t) => t.level === l.level);
                  if (!topics.length) return null;
                  return (
                    <div key={l.level} className="flex flex-wrap items-center gap-1">
                      <span className={cn("rounded-md px-1.5 py-0.5 text-[11px] font-semibold", l.head)}>{l.title}</span>
                      {topics.map((t) => <Chip key={t.topic} t={t} />)}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-[minmax(0,1fr)] gap-5 md:grid-cols-2 print:grid-cols-2">
          <div>
            <p className="flex items-center gap-2 font-display font-semibold text-ink">
              <Palette className="size-4 text-brand" aria-hidden />
              What each colour means
            </p>
            <ul className="mt-2 space-y-1.5 text-sm">
              {shown.map((l) => (
                <li key={l.level} className={cn("flex items-center gap-2.5 rounded-lg border-l-4 px-3 py-2 ring-1 ring-inset", l.box)}>
                  <span className={cn("shrink-0 rounded-md px-2 py-0.5 text-[11px] font-bold", l.head)}>{l.colour}</span>
                  <span>
                    <b className="text-ink">{l.title}</b> <span className="text-ink-muted">· {l.action}</span>
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-xs text-ink-muted">
              Strong = 60% or more of the attempted questions correct. Fast = within the suggested time per question. The % on
              each chapter is its accuracy.
            </p>
          </div>
          <div>
            <p className="flex items-center gap-2 font-display font-semibold text-ink">
              <ListOrdered className="size-4 text-brand" aria-hidden />
              Study order for your next mock
            </p>
            {studyNext.length ? (
              <ol className="mt-2 space-y-1.5 text-sm">
                {studyNext.map((t, i) => (
                  <li key={`${t.subject}-${t.topic}`} className={cn("flex items-start gap-2.5 rounded-lg border-l-4 px-3 py-2 ring-1 ring-inset", style(t.level).box)}>
                    <span className={cn("mt-px inline-flex size-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold", style(t.level).head)}>
                      {i + 1}
                    </span>
                    <span className="min-w-0">
                      <b className="text-ink">{t.topic}</b>
                      {h.byChapter && <span className="text-ink-muted"> ({t.subject})</span>}
                      <span className="block text-xs text-ink-muted">
                        {detail(t)}
                        {t.maxMarks - t.marks > 0 ? `; ${n2(t.maxMarks - t.marks)} marks missed` : ""}
                      </span>
                    </span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="mt-2 rounded-lg border-l-4 border-l-green-500 bg-green-50 px-3 py-2 text-sm text-green-800">Every {h.byChapter ? "chapter" : "subject"} is strong and fast. Keep revising and take the next mock.</p>
            )}
          </div>
        </div>

        {hasNegative && (
          <p className="flex items-start gap-3 rounded-xl bg-gradient-to-r from-rose-50 to-orange-50 px-4 py-3 text-sm text-red-900 ring-1 ring-inset ring-rose-200">
            <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-rose-500 to-red-600 text-white">
              <MinusCircle className="size-4" aria-hidden />
            </span>
            <span>
              Negative marking took away <b>{n2(h.negativeLost)} marks</b> on {h.wrong} wrong answer{h.wrong === 1 ? "" : "s"}
              {worstNegative && worstNegative.negativeLost > 0 ? `, most in ${worstNegative.subject} (−${n2(worstNegative.negativeLost)})` : ""}. In red
              and orange chapters, answer only when you can rule out at least two options.
            </span>
          </p>
        )}
      </div>
    </div>
  );
}
