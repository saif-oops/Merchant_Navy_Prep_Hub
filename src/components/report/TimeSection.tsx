import { ArrowRight, Clock, Lock } from "lucide-react";
import type { ReportData, ReportTimeRow } from "@/lib/report-types";
import { SUBJECT_COLORS, UNUSED_COLOR } from "./charts";
import { n2, duration, Band, Table, td, tdFirst } from "./parts";

export function timeSlices(rows: ReportTimeRow[], unused: number, longTest: boolean) {
  return [
    ...rows.map((t, i) => ({ label: t.subject, value: t.seconds, color: SUBJECT_COLORS[i % SUBJECT_COLORS.length], caption: duration(t.seconds, longTest) })),
    { label: "Unused time", value: unused, color: UNUSED_COLOR, caption: duration(unused, longTest) },
  ];
}

export function TimeTable({ r, rows, longTest }: { r: ReportData; rows: ReportTimeRow[]; longTest: boolean }) {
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

export function LockedTime({ r, longTest }: { r: ReportData; longTest: boolean }) {
  return (
    <div className="space-y-4" data-testid="report-locked-time">
      <Band icon={Clock} aside={<span className="rounded-full bg-sky/25 px-3 py-1 text-xs font-semibold text-steel ring-1 ring-sky/50">Limited Free View (~20%)</span>}>
        Time Management Analysis
      </Band>
      <div className="relative overflow-hidden rounded-2xl p-5 ring-1 ring-line">
        <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 md:grid-cols-[260px_minmax(0,1fr)] print:grid-cols-[260px_1fr]">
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
        <div className="absolute inset-x-0 bottom-0 flex h-[72%] flex-col items-center justify-end bg-gradient-to-b from-white/0 via-navy/85 to-navy/95 px-4 pb-6 text-center backdrop-blur-[3px] md:h-[62%] md:via-navy/60 md:to-navy/85 md:backdrop-blur-none [mask-image:linear-gradient(to_bottom,transparent,black_18%)]">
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
