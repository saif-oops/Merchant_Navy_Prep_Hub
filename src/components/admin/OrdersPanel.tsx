"use client";

import { useEffect, useState } from "react";
import { CalendarCheck, IndianRupee, Receipt, Wallet } from "lucide-react";
import type { AdminOrdersData } from "@/lib/admin-panel-types";
import { cn } from "@/lib/format";
import { api } from "./AdminApp";
import { chip, field, indiaDateTime, Notice, rupees, StatCard, tableWrap, td, th } from "./admin-ui";

type Filter = "paid" | "all" | "test";

/** Orders tab: every payment with the student and what they bought, and earnings so far. */
export function OrdersPanel() {
  const [filter, setFilter] = useState<Filter>("paid");
  const [data, setData] = useState<AdminOrdersData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void api<AdminOrdersData>(`/api/admin/orders?filter=${filter}`).then((r) => {
      if (cancelled) return;
      if (r.ok) {
        setData(r.value);
        setError(null);
      } else setError(r.error);
    });
    return () => {
      cancelled = true;
    };
  }, [filter]);

  const r = data?.revenue;
  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-semibold text-ink">Orders &amp; earnings</h2>
        <p className="mt-1 text-sm text-ink-muted">Earnings count real payments only (live online payments and series given with an amount). Test-mode payments are listed apart.</p>
      </div>

      {r && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard icon={IndianRupee} label="Today" value={rupees(r.todayInr)} tone="green" />
          <StatCard icon={CalendarCheck} label="This month" value={rupees(r.monthInr)} tone="blue" />
          <StatCard icon={Wallet} label="All time" value={rupees(r.totalInr)} tone="violet" />
          <StatCard icon={Receipt} label="Paid orders" value={String(r.paidOrders)} sub={r.testOrders ? `${r.testOrders} test payments apart` : undefined} tone="amber" />
        </div>
      )}

      <select value={filter} onChange={(e) => setFilter(e.target.value as Filter)} className={field} aria-label="Which orders">
        <option value="paid">Paid (real money)</option>
        <option value="all">All, including unfinished</option>
        <option value="test">Test-mode payments</option>
      </select>

      {error && <Notice tone="error">{error}</Notice>}

      <div className={tableWrap}>
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead className="text-ink-muted">
            <tr className="border-b border-line">
              <th scope="col" className={th}>Date</th>
              <th scope="col" className={th}>Student</th>
              <th scope="col" className={th}>Bought</th>
              <th scope="col" className={cn(th, "text-right")}>Amount</th>
              <th scope="col" className={th}>Status</th>
              <th scope="col" className={th}>Reference</th>
            </tr>
          </thead>
          <tbody>
            {data?.rows.map((o) => (
              <tr key={o.id} className="border-b border-line last:border-0">
                <td className={cn(td, "whitespace-nowrap text-ink-muted")}>{indiaDateTime(o.paidAt ?? o.createdAt)}</td>
                <td className={td}>
                  {o.student ? (
                    <>
                      <p className="font-semibold text-ink">{o.student.name}</p>
                      <p className="text-xs text-ink-muted">
                        +91 {o.student.phone} · {o.student.email}
                      </p>
                    </>
                  ) : (
                    <span className="text-ink-muted">Deleted student</span>
                  )}
                </td>
                <td className={td}>{o.items.map((i) => i.title).join(", ")}</td>
                <td className={cn(td, "text-right font-semibold text-ink tabular-nums")}>{rupees(o.amountInr)}</td>
                <td className={td}>
                  <div className="flex flex-wrap gap-1">
                    <span className={cn(chip, o.status === "paid" ? "bg-emerald-50 text-emerald-800 ring-emerald-200" : "bg-slate-100 text-slate-600 ring-slate-200")}>
                      {o.status === "paid" ? "Paid" : "Not completed"}
                    </span>
                    {o.source === "manual" && <span className={cn(chip, "bg-violet-50 text-violet-800 ring-violet-200")}>Given by admin</span>}
                    {o.testMode && <span className={cn(chip, "bg-amber-50 text-amber-800 ring-amber-200")}>Test</span>}
                  </div>
                </td>
                <td className={cn(td, "text-xs text-ink-muted")}>
                  <p>{o.paymentId ?? o.receipt}</p>
                  {o.note && <p className="text-ink">{o.note}</p>}
                </td>
              </tr>
            ))}
            {data && !data.rows.length && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-ink-muted">
                  No orders here yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {data && data.rows.length >= 300 && <p className="text-xs text-ink-muted">Showing the newest 300 orders.</p>}
    </div>
  );
}
