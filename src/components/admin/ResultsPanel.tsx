"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/Button";
import type { AdminResultRow, AdminTestResults } from "@/lib/admin-panel-types";
import { cn } from "@/lib/format";
import { api } from "./AdminApp";
import { chip, field, Notice, tableWrap, td, th } from "./admin-ui";

const n2 = (n: number) => n.toLocaleString("en-IN", { maximumFractionDigits: 2 });

/** A question most students get wrong may have a wrong answer key: worth a second look. */
const SUSPECT_BELOW = 25;

/** Results tab: attempts and average score per test, and question by question for one test. */
export function ResultsPanel() {
  const [rows, setRows] = useState<AdminResultRow[] | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void api<AdminResultRow[]>("/api/admin/results").then((r) => {
      if (cancelled) return;
      if (r.ok) setRows(r.value);
      else setError(r.error);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (open) return <TestDetail code={open} onBack={() => setOpen(null)} />;
  const shown = (rows ?? []).filter((r) => showAll || r.submitted > 0 || r.inProgress > 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-ink">Test results</h2>
          <p className="mt-1 text-sm text-ink-muted">Open a test to see how each question went and spot a wrong answer key.</p>
        </div>
        <label className="flex items-center gap-2 text-sm text-ink-muted">
          <input type="checkbox" checked={showAll} onChange={(e) => setShowAll(e.target.checked)} className="size-4 accent-blue-700" />
          Show tests nobody took yet
        </label>
      </div>
      {error && <Notice tone="error">{error}</Notice>}
      <div className={tableWrap}>
        <table className="w-full min-w-[820px] text-left text-sm">
          <thead className="text-ink-muted">
            <tr className="border-b border-line">
              <th scope="col" className={th}>Test</th>
              <th scope="col" className={th}>Taken</th>
              <th scope="col" className={th}>Students</th>
              <th scope="col" className={th}>Average</th>
              <th scope="col" className={th}>Highest</th>
              <th scope="col" className={cn(th, "text-right")}>Details</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((r) => (
              <tr key={r.code} className="border-b border-line last:border-0">
                <td className={td}>
                  <p className="font-semibold text-ink">{r.title}</p>
                  <p className="text-xs text-ink-muted">
                    {r.code} · {r.examName} · {r.status === "live" ? "Live" : r.status === "ready" ? "Ready" : "Draft"}
                  </p>
                </td>
                <td className={cn(td, "tabular-nums")}>
                  {r.submitted}
                  {r.inProgress > 0 && <span className="block text-xs text-ink-muted">{r.inProgress} in progress</span>}
                </td>
                <td className={cn(td, "tabular-nums")}>{r.students}</td>
                <td className={cn(td, "tabular-nums")}>
                  {r.averageMarks === null ? "—" : `${n2(r.averageMarks)} / ${n2(r.totalMarks)}`}
                  {r.averagePercent !== null && <span className="block text-xs text-ink-muted">{n2(r.averagePercent)}%</span>}
                </td>
                <td className={cn(td, "tabular-nums")}>{r.highestMarks === null ? "—" : n2(r.highestMarks)}</td>
                <td className={cn(td, "text-right")}>
                  <Button variant="outline" size="sm" disabled={!r.submitted} onClick={() => setOpen(r.code)}>
                    Questions
                  </Button>
                </td>
              </tr>
            ))}
            {rows && !shown.length && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-ink-muted">
                  No test has been taken yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function TestDetail({ code, onBack }: { code: string; onBack: () => void }) {
  const [data, setData] = useState<AdminTestResults | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sort, setSort] = useState<"qno" | "hardest">("qno");

  useEffect(() => {
    let cancelled = false;
    void api<AdminTestResults>(`/api/admin/results/${encodeURIComponent(code)}`).then((r) => {
      if (cancelled) return;
      if (r.ok) setData(r.value);
      else setError(r.error);
    });
    return () => {
      cancelled = true;
    };
  }, [code]);

  const qs = [...(data?.questions ?? [])].sort((a, b) =>
    sort === "qno" ? a.qNo - b.qNo : (a.correctPercent ?? 101) - (b.correctPercent ?? 101) || a.qNo - b.qNo,
  );
  const suspects = (data?.questions ?? []).filter((q) => q.attempted >= 5 && q.correctPercent !== null && q.correctPercent < SUSPECT_BELOW);

  return (
    <div className="space-y-6">
      <button type="button" onClick={onBack} className="flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline">
        <ArrowLeft className="size-4" aria-hidden /> All tests
      </button>
      {error && <Notice tone="error">{error}</Notice>}
      {data && (
        <>
          <div>
            <h2 className="font-display text-2xl font-semibold text-ink">{data.test.title}</h2>
            <p className="mt-1 text-sm text-ink-muted">
              {data.test.code} · taken {data.test.submitted} times by {data.test.students} students · average{" "}
              {data.test.averageMarks === null ? "—" : `${n2(data.test.averageMarks)} / ${n2(data.test.totalMarks)}`}
            </p>
          </div>

          {suspects.length > 0 && (
            <div className="flex items-start gap-3 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
              <p>
                Check the answer key of Q{suspects.map((q) => q.qNo).join(", Q")}: fewer than {SUSPECT_BELOW}% got {suspects.length === 1 ? "it" : "them"} right. If a
                key is wrong, fix it in the Excel and upload it with <b>Correct</b> on the Tests tab; every attempt is marked again.
              </p>
            </div>
          )}

          <select value={sort} onChange={(e) => setSort(e.target.value === "hardest" ? "hardest" : "qno")} className={field} aria-label="Order">
            <option value="qno">By question number</option>
            <option value="hardest">Hardest first</option>
          </select>

          <div className={tableWrap}>
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="text-ink-muted">
                <tr className="border-b border-line">
                  <th scope="col" className={th}>Q</th>
                  <th scope="col" className={th}>Subject · chapter</th>
                  <th scope="col" className={th}>Key</th>
                  <th scope="col" className={th}>Correct</th>
                  <th scope="col" className={th}>Wrong</th>
                  <th scope="col" className={th}>Skipped</th>
                  <th scope="col" className={th}>Most picked wrong</th>
                </tr>
              </thead>
              <tbody>
                {qs.map((q) => {
                  const pct = q.correctPercent;
                  const tone = pct === null ? "bg-slate-100 text-slate-600 ring-slate-200" : pct >= 60 ? "bg-emerald-50 text-emerald-800 ring-emerald-200" : pct >= SUSPECT_BELOW ? "bg-amber-50 text-amber-800 ring-amber-200" : "bg-red-50 text-red-800 ring-red-200";
                  return (
                    <tr key={q.qNo} className="border-b border-line last:border-0">
                      <td className={cn(td, "font-semibold text-ink")}>{q.qNo}</td>
                      <td className={cn(td, "text-ink-muted")}>
                        {q.subject}
                        {q.topic && <span className="block text-xs">{q.topic}</span>}
                      </td>
                      <td className={cn(td, "font-semibold")}>{q.answerKey}</td>
                      <td className={td}>
                        <span className={cn(chip, tone)}>{pct === null ? "—" : `${n2(pct)}%`}</span>
                        <span className="ml-1.5 text-xs text-ink-muted">
                          {q.correct}/{q.attempted}
                        </span>
                      </td>
                      <td className={cn(td, "tabular-nums")}>{q.wrong}</td>
                      <td className={cn(td, "tabular-nums")}>{q.skipped}</td>
                      <td className={td}>{q.topWrong ? `${q.topWrong.option} (${q.topWrong.count})` : "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
