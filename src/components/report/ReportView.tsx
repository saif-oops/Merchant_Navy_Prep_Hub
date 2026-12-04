/** The performance report: page 1 for every test, pages 2–3 for the full (paid) report, then the answer review. */
import { BookOpenCheck, Crosshair, Layers, Percent, Trophy } from "lucide-react";
import type { ReportData } from "@/lib/report-types";
import { n2, Sheet, Band, StatCard } from "./parts";
import { Overview, SubjectTable, CutoffNote } from "./PageOne";
import { LockedTime } from "./TimeSection";
import { PageTwo } from "./PageTwo";
import { PageThree } from "./PageThree";
import { Review } from "./Review";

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
