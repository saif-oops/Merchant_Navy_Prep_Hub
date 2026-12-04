import { cn } from "@/lib/format";
import { Target } from "lucide-react";
import type { ReportData } from "@/lib/report-types";
import { n2, Table, td, tdFirst } from "./parts";

export function Overview({ r }: { r: ReportData }) {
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

export function SubjectTable({ r }: { r: ReportData }) {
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

export function CutoffNote({ r }: { r: ReportData }) {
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
