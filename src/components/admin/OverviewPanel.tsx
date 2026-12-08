"use client";

import { CalendarDays, ClipboardCheck, FileSpreadsheet, IndianRupee, TrendingUp, UserPlus, Users } from "lucide-react";
import { panel } from "@/components/ui/primitives";
import type { AdminOverview } from "@/lib/admin-panel-types";
import { cn } from "@/lib/format";
import { indiaDateTime, rupees, StatCard } from "./admin-ui";

type Go = (tab: "tests" | "students" | "orders" | "results" | "articles") => void;

/** First tab: today's numbers at a glance and the newest registrations. */
export function OverviewPanel({ data, onGo }: { data: AdminOverview; onGo: Go }) {
  const r = data.revenue;
  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Users} label="Students" value={String(data.students.total)} sub={`${data.students.today} today · ${data.students.week} in 7 days`} />
        <StatCard icon={ClipboardCheck} label="Tests taken" value={String(data.attempts.total)} sub={`${data.attempts.today} today · ${data.attempts.inProgress} in progress`} tone="violet" />
        <StatCard icon={IndianRupee} label="Earned this month" value={rupees(r.monthInr)} sub={`${rupees(r.todayInr)} today`} tone="green" />
        <StatCard icon={FileSpreadsheet} label="Live tests" value={`${data.tests.live} / ${data.tests.total}`} sub="published / all mock tests" tone="amber" />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <section className={cn(panel, "p-5")} aria-labelledby="ov-new">
          <div className="flex items-center justify-between gap-3">
            <h2 id="ov-new" className="flex items-center gap-2 font-display text-lg font-semibold text-ink">
              <UserPlus className="size-5 text-brand" aria-hidden /> Newest registrations
            </h2>
            <button type="button" onClick={() => onGo("students")} className="text-sm font-semibold text-brand hover:underline">
              All students
            </button>
          </div>
          {data.latestStudents.length === 0 ? (
            <p className="mt-3 text-sm text-ink-muted">No students yet.</p>
          ) : (
            <ul className="mt-3 divide-y divide-line">
              {data.latestStudents.map((s) => (
                <li key={s.phone} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-2.5 text-sm">
                  <span>
                    <b className="text-ink">{s.name}</b> <span className="text-ink-muted">· +91 {s.phone} · {s.course}</span>
                  </span>
                  <span className="text-xs text-ink-muted">{indiaDateTime(s.createdAt)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className={cn(panel, "p-5")} aria-labelledby="ov-money">
          <div className="flex items-center justify-between gap-3">
            <h2 id="ov-money" className="flex items-center gap-2 font-display text-lg font-semibold text-ink">
              <TrendingUp className="size-5 text-brand" aria-hidden /> Payments
            </h2>
            <button type="button" onClick={() => onGo("orders")} className="text-sm font-semibold text-brand hover:underline">
              All orders
            </button>
          </div>
          <dl className="mt-3 space-y-2 text-sm">
            {[
              ["Today", rupees(r.todayInr)],
              ["This month", rupees(r.monthInr)],
              ["All time", rupees(r.totalInr)],
              ["Paid orders", String(r.paidOrders)],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between border-b border-line pb-2 last:border-0">
                <dt className="text-ink-muted">{k}</dt>
                <dd className="font-semibold text-ink tabular-nums">{v}</dd>
              </div>
            ))}
          </dl>
          {r.testOrders > 0 && (
            <p className="mt-3 flex items-center gap-1.5 text-xs text-ink-muted">
              <CalendarDays className="size-3.5" aria-hidden /> {r.testOrders} test-mode payment{r.testOrders === 1 ? "" : "s"} not counted (no real money).
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
