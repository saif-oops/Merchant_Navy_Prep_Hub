import { cn } from "@/lib/format";
import { BarChart3, CircleCheck, Clock, Crosshair, Lightbulb, Target, TrendingUp } from "lucide-react";
import type { ReportData } from "@/lib/report-types";
import { Donut } from "./charts";
import { n2, duration, Band, Table, td, tdFirst, CheckList } from "./parts";
import { timeSlices, TimeTable } from "./TimeSection";

export function PageTwo({ r, longTest }: { r: ReportData; longTest: boolean }) {
  const f = r.full!;
  const totalLabel = `${r.durationMinutes} Min`;
  return (
    <>
      <div className="space-y-4">
        <Band icon={Clock}>Time Management Analysis</Band>
        <div className="grid grid-cols-[minmax(0,1fr)] items-center gap-6 rounded-2xl p-5 ring-1 ring-line md:grid-cols-[260px_minmax(0,1fr)] print:grid-cols-[260px_1fr]">
          <Donut slices={timeSlices(r.time.rows, r.time.unusedSeconds ?? 0, longTest)} centerTop={totalLabel} centerBottom="Total Duration" />
          <TimeTable r={r} rows={r.time.rows} longTest={longTest} />
        </div>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-2 print:grid-cols-2">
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
        <div className="grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-2 print:grid-cols-2">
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
