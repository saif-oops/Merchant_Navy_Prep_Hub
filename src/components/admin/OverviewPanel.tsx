"use client";

import { AlertTriangle, Check, IndianRupee, Star, UserPlus } from "lucide-react";
import type { AdminKpi, AdminOverview } from "@/lib/admin-panel-types";
import { cn } from "@/lib/format";
import { DONUT_COLORS, Donut, MonthsChart, Sparkline } from "./AdminCharts";
import { glass, indiaDateTime, rupees } from "./admin-ui";

type Go = (tab: "tests" | "students" | "orders" | "results" | "articles") => void;

const RANGE_TEXT: Record<AdminOverview["range"], { now: string; before: string }> = {
  today: { now: "today", before: "vs yesterday" },
  week: { now: "in the last 7 days", before: "vs the 7 days before" },
  month: { now: "this month", before: "vs last month" },
  all: { now: "all time", before: "" },
};

const CARDS = [
  { key: "earnings", label: "Earned", icon: IndianRupee, color: "#059669", tile: "linear-gradient(135deg,#6ee7b7,#047857)", glow: "#34d399", money: true },
  { key: "students", label: "New students", icon: UserPlus, color: "#0172c3", tile: "linear-gradient(135deg,#7cc6ff,#0a5fae)", glow: "#4fb4ff", money: false },
  { key: "tests", label: "Tests taken", icon: Check, color: "#7c3aed", tile: "linear-gradient(135deg,#c4b5fd,#6d28d9)", glow: "#a78bfa", money: false },
  { key: "buyers", label: "Buyers", icon: Star, color: "#ea580c", tile: "linear-gradient(135deg,#fdba74,#c2410c)", glow: "#fdba74", money: false },
] as const;

/** "▲ 22%", "▼ 5%", "New" or nothing, comparing with the period before. */
function change(k: AdminKpi): { text: string; up: boolean } | null {
  if (k.previous === null) return null;
  if (k.previous === 0) return k.value > 0 ? { text: "New", up: true } : null;
  const p = Math.round(((k.value - k.previous) / k.previous) * 100);
  return { text: `${p >= 0 ? "▲" : "▼"} ${Math.abs(p)}%`, up: p >= 0 };
}

const ATTENTION_TONE = {
  red: { box: "bg-red-100/40", tile: "linear-gradient(135deg,#fb7185,#dc2626)", glow: "#dc2626" },
  amber: { box: "bg-amber-100/45", tile: "linear-gradient(135deg,#fcd34d,#ea580c)", glow: "#ea580c" },
  blue: { box: "bg-blue-100/45", tile: "linear-gradient(135deg,#7cc6ff,#0172c3)", glow: "#0172c3" },
};

/** Dashboard tab: numbers for the chosen period, the last 6 months, earnings by series, newest students and to-dos. */
export function OverviewPanel({ data, onGo }: { data: AdminOverview; onGo: Go }) {
  const words = RANGE_TEXT[data.range];
  const seriesTotal = data.bySeries.reduce((t, s) => t + s.amountInr, 0);

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {CARDS.map((c) => {
          const k = data.kpis[c.key];
          const ch = change(k);
          const Icon = c.icon;
          return (
            <div key={c.key} className={cn(glass, "flex flex-col gap-3 overflow-hidden rounded-[26px] p-[18px]")} data-testid={`admin-kpi-${c.key}`}>
              <div className="pointer-events-none absolute -top-16 -right-12 size-40 rounded-full opacity-30 blur-2xl" style={{ background: c.glow }} aria-hidden />
              <div className="relative flex items-center justify-between">
                <span
                  className="flex size-11 items-center justify-center rounded-[14px] text-white"
                  style={{ background: c.tile, boxShadow: `inset 0 1.5px 0 rgb(255 255 255 / .7), inset 0 -3px 8px rgb(0 0 0 / .18), 0 10px 22px -8px ${c.color}` }}
                >
                  <Icon className="size-5" aria-hidden />
                </span>
                {ch && (
                  <span
                    className={cn("rounded-full bg-white/70 px-2.5 py-1 text-xs font-bold shadow-[inset_0_1px_0_#fff]", ch.up ? "text-emerald-700" : "text-red-700")}
                    title={words.before}
                  >
                    {ch.text}
                  </span>
                )}
              </div>
              <p className="relative text-sm font-semibold text-[#33506f]">
                {c.label} {words.now}
              </p>
              <div className="relative flex items-end justify-between gap-3">
                <p className="font-display text-[34px] leading-none font-bold text-ink tabular-nums">{c.money ? rupees(k.value) : k.value.toLocaleString("en-IN")}</p>
                <Sparkline values={k.spark} color={c.color} />
              </div>
              <p className="relative text-xs text-ink-muted">{k.sub}</p>
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap gap-4">
        <section className={cn(glass, "min-w-0 flex-[2_1_520px] rounded-[28px] p-5 sm:p-6")} aria-labelledby="ov-chart">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 id="ov-chart" className="font-display text-xl font-semibold text-ink">
                Earnings &amp; registrations
              </h2>
              <p className="text-[13px] text-ink-muted">Last 6 months · hover a month for its numbers</p>
            </div>
            <div className="flex gap-4 text-xs font-semibold text-[#33506f]">
              <span className="flex items-center gap-1.5">
                <span className="size-3 rounded bg-gradient-to-b from-[#5fb6ff] to-brand" aria-hidden />
                Earnings
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-[3px] w-3.5 rounded bg-teal-500" aria-hidden />
                New students
              </span>
            </div>
          </div>
          <div className="mt-3">
            <MonthsChart months={data.months} />
          </div>
        </section>

        <section className={cn(glass, "flex-[1_1_320px] rounded-[28px] p-5 sm:p-6")} aria-labelledby="ov-series">
          <h2 id="ov-series" className="font-display text-xl font-semibold text-ink">
            Earnings by series
          </h2>
          <p className="text-[13px] text-ink-muted">Real payments {words.now}</p>
          <div className="my-2 flex justify-center">
            <Donut parts={data.bySeries.map((s) => ({ label: s.title, value: s.amountInr }))} total={seriesTotal} caption={seriesTotal ? `${data.bySeries.length} series` : "No payments yet"} />
          </div>
          {data.bySeries.length ? (
            <ul className="grid gap-2.5 text-[13px]">
              {data.bySeries.map((s, i) => {
                const col = DONUT_COLORS[Math.min(i, DONUT_COLORS.length - 1)];
                const pct = seriesTotal ? Math.round((s.amountInr / seriesTotal) * 100) : 0;
                return (
                  <li key={s.slug}>
                    <div className="flex justify-between gap-2">
                      <span className="flex min-w-0 items-center gap-2 font-semibold text-ink">
                        <span className="size-2.5 shrink-0 rounded-full" style={{ background: col.dot, boxShadow: `0 0 8px ${col.dot}` }} aria-hidden />
                        <span className="truncate">{s.title.replace(" Mock Test Series", "")}</span>
                      </span>
                      <span className="shrink-0 tabular-nums">
                        <b>{rupees(s.amountInr)}</b> <span className="text-ink-muted">{pct}%</span>
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 rounded-full bg-white/60">
                      <div className="h-1.5 rounded-full" style={{ width: `${pct}%`, background: `linear-gradient(90deg, ${col.from}, ${col.to})` }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-center text-sm text-ink-muted">When students pay, the split by series shows here.</p>
          )}
        </section>
      </div>

      <div className="flex flex-wrap gap-4">
        <section className={cn(glass, "min-w-0 flex-[2_1_520px] rounded-[28px] p-5 sm:p-6")} aria-labelledby="ov-new">
          <div className="flex items-center justify-between gap-3">
            <h2 id="ov-new" className="font-display text-xl font-semibold text-ink">
              Newest students
            </h2>
            <button type="button" onClick={() => onGo("students")} className="text-sm font-semibold text-brand hover:underline">
              All students
            </button>
          </div>
          {data.latestStudents.length === 0 ? (
            <p className="mt-3 text-sm text-ink-muted">No students yet.</p>
          ) : (
            <div className="mt-2 overflow-x-auto">
              <table className="w-full min-w-[560px] border-separate border-spacing-0 text-left text-sm">
                <thead className="text-[13px] text-ink-muted">
                  <tr>
                    <th scope="col" className="border-b border-line px-3 py-2.5 font-semibold">Student</th>
                    <th scope="col" className="border-b border-line px-3 py-2.5 font-semibold">Course</th>
                    <th scope="col" className="border-b border-line px-3 py-2.5 font-semibold">Bought</th>
                    <th scope="col" className="border-b border-line px-3 py-2.5 font-semibold">Joined</th>
                  </tr>
                </thead>
                <tbody>
                  {data.latestStudents.map((s, i) => (
                    <tr key={`${s.phone}-${i}`}>
                      <th scope="row" className="border-b border-line/60 px-3 py-3 text-left font-semibold text-ink">
                        <span className="flex items-center gap-2.5">
                          <span
                            className="flex size-[34px] shrink-0 items-center justify-center rounded-full text-[13px] text-white shadow-[inset_0_1px_0_rgb(255_255_255/.6)]"
                            style={{ background: `linear-gradient(135deg, ${DONUT_COLORS[i % 4].from}, ${DONUT_COLORS[i % 4].to})` }}
                            aria-hidden
                          >
                            {s.name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase()}
                          </span>
                          <span>
                            {s.name}
                            <span className="block text-xs font-normal text-ink-muted">+91 {s.phone}</span>
                          </span>
                        </span>
                      </th>
                      <td className="border-b border-line/60 px-3 py-3 text-ink">{s.course}</td>
                      <td className="border-b border-line/60 px-3 py-3">
                        {s.bought.length ? (
                          <span className="flex flex-wrap gap-1">
                            {s.bought.map((b) => (
                              <span key={b} className="rounded-full bg-emerald-100/80 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                                {b}
                              </span>
                            ))}
                          </span>
                        ) : (
                          <span className="text-ink-muted">—</span>
                        )}
                      </td>
                      <td className="border-b border-line/60 px-3 py-3 whitespace-nowrap text-ink-muted">{indiaDateTime(s.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className={cn(glass, "flex flex-[1_1_320px] flex-col gap-3 rounded-[28px] p-5 sm:p-6")} aria-labelledby="ov-todo">
          <h2 id="ov-todo" className="font-display text-xl font-semibold text-ink">
            Needs attention
          </h2>
          {data.attention.length === 0 ? (
            <p className="flex items-center gap-2 rounded-[18px] bg-emerald-100/45 p-3 text-sm text-emerald-900 shadow-[inset_0_1px_0_rgb(255_255_255/.8)]">
              <Check className="size-4" aria-hidden /> Nothing needs you right now.
            </p>
          ) : (
            data.attention.map((a, i) => {
              const t = ATTENTION_TONE[a.tone];
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => onGo(a.tab)}
                  className={cn("flex gap-3 rounded-[18px] p-3 text-left shadow-[inset_0_1px_0_rgb(255_255_255/.8)] transition hover:brightness-[1.03]", t.box)}
                >
                  <span
                    className="flex size-9 shrink-0 items-center justify-center rounded-xl font-bold text-white"
                    style={{ background: t.tile, boxShadow: `inset 0 1px 0 rgb(255 255 255 / .6), 0 8px 16px -6px ${t.glow}` }}
                    aria-hidden
                  >
                    {a.tone === "red" ? <AlertTriangle className="size-4" /> : a.badge}
                  </span>
                  <span className="text-[13px] leading-snug text-ink">
                    <b>{a.title}</b> {a.text}
                  </span>
                </button>
              );
            })
          )}
        </section>
      </div>
    </div>
  );
}
