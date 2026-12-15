"use client";

import { AlertTriangle, Check, IndianRupee, Star, UserPlus } from "lucide-react";
import { IX, IxBars, IxCard, IxDelta, IxRadar, IxRing, IxStacked, IxStat } from "@/components/insights/Insights";
import type { AdminKpi, AdminOverview } from "@/lib/admin-panel-types";
import { cn } from "@/lib/format";
import { indiaDateTime, rupees } from "./admin-ui";

type Go = (tab: "tests" | "students" | "orders" | "results" | "articles") => void;

const RANGE_TEXT: Record<AdminOverview["range"], { now: string; before: string }> = {
  today: { now: "today", before: "vs yesterday" },
  week: { now: "in the last 7 days", before: "vs the 7 days before" },
  month: { now: "this month", before: "vs last month" },
  all: { now: "all time", before: "" },
};

const CARDS = [
  { key: "earnings", label: "Earned", icon: IndianRupee, money: true },
  { key: "students", label: "New students", icon: UserPlus, money: false },
  { key: "tests", label: "Tests taken", icon: Check, money: false },
  { key: "buyers", label: "Buyers", icon: Star, money: false },
] as const;

/** Percent change against the period before; null when there is nothing to compare. */
function changePct(k: AdminKpi): number | null {
  if (k.previous === null || k.previous === 0) return null;
  return ((k.value - k.previous) / k.previous) * 100;
}

/** ₹1.2k / ₹3.4L style for chart ticks. */
const shortInr = (v: number) => (v >= 100000 ? `₹${Math.round(v / 10000) / 10}L` : v >= 1000 ? `₹${Math.round(v / 100) / 10}k` : `₹${Math.round(v)}`);

const ATTENTION_TONE = {
  red: { box: "bg-red-100/40", ink: "text-red-700" },
  amber: { box: "bg-amber-100/45", ink: "text-amber-700" },
  blue: { box: "bg-blue-100/45", ink: "text-[#0172c3]" },
};

const SERIES_COLORS = [IX.blue, IX.bright, IX.sky, IX.deep, IX.navy];

/** Dashboard tab, laid out like an insights dashboard: buyers ring, daily earnings, four numbers, students by course, last 7 days. */
export function OverviewPanel({ data, onGo }: { data: AdminOverview; onGo: Go }) {
  const words = RANGE_TEXT[data.range];
  const { students: allStudents, buyers: allBuyers } = data.totals;
  const share = allStudents ? allBuyers / allStudents : 0;
  const month = data.months.at(-1);
  const total30 = data.daily.reduce((t, d) => t + d.earningsInr, 0);
  const seriesTotal = data.bySeries.reduce((t, s) => t + s.amountInr, 0);
  const courses = data.byCourse.slice(0, 8);
  const courseMax = Math.max(...courses.map((c) => c.students), 1);

  return (
    <>
      {/* Row 1: ring and daily earnings */}
      <div className="grid gap-4 lg:grid-cols-[1fr_2fr]">
        <IxCard title="Students who bought" sub="All time">
          <div className="mt-4 flex flex-1 flex-col items-center justify-center">
            <IxRing
              fraction={share}
              center={allStudents ? `${Math.round(share * 1000) / 10}%` : "—"}
              centerSub="bought a series"
              label={`${allBuyers} of ${allStudents} students bought a test series.`}
            />
            <div className="text-center">
              <IxDelta pct={changePct(data.kpis.buyers)} vs={`buyers ${words.before || words.now}`} />
              <p className="ix-muted mt-1 text-xs">
                {allBuyers.toLocaleString("en-IN")} of {allStudents.toLocaleString("en-IN")} students
              </p>
            </div>
          </div>
        </IxCard>

        <IxCard
          title="Earnings"
          sub="Last 30 days · real payments, INR"
          aside={
            <div className="ix-glass flex gap-6 rounded-[18px] px-4 py-2.5" style={{ background: "rgb(255 255 255 / .7)" }}>
              <div>
                <p className="ix-muted text-xs">This month</p>
                <p className="text-lg font-bold text-[#0e1f2a] tabular-nums">{rupees(month?.earningsInr ?? 0)}</p>
              </div>
              <div>
                <p className="ix-muted text-xs">Paid orders</p>
                <p className="text-lg font-bold text-[#0e1f2a] tabular-nums">{data.daily.reduce((t, d) => t + d.orders, 0)}</p>
              </div>
            </div>
          }
        >
          <p className="ix-muted mt-3 flex items-center gap-2 text-xs">
            <span className="size-2.5 rounded-[3px] bg-[#2b93de]" aria-hidden /> Earned per day
            <span className="ml-auto">
              Total <b className="text-[#0e1f2a]">{rupees(total30)}</b>
            </span>
          </p>
          <IxBars
            bars={data.daily.map((d) => ({ label: d.label, value: d.earningsInr, tip: [d.label, rupees(d.earningsInr), `${d.orders} paid order${d.orders === 1 ? "" : "s"}`] }))}
            format={shortInr}
            label={`Earnings per day for the last 30 days, ${rupees(total30)} in total.`}
            everyNthLabel={7}
          />
        </IxCard>
      </div>

      {/* Row 2: four numbers for the chosen period */}
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {CARDS.map((c) => {
          const k = data.kpis[c.key];
          const pct = changePct(k);
          return (
            <div key={c.key} data-testid={`admin-kpi-${c.key}`}>
              <IxStat
                label={`${c.label} ${words.now}`}
                value={c.money ? rupees(k.value) : k.value.toLocaleString("en-IN")}
                icon={c.icon}
                delta={pct !== null ? { pct, vs: words.before } : undefined}
                note={k.previous === 0 && k.value > 0 ? `New · ${k.sub}` : k.sub}
              />
            </div>
          );
        })}
      </div>

      {/* Row 3: students by course and the last 7 days */}
      <div className="grid gap-4 lg:grid-cols-[1fr_1.25fr]">
        <IxCard title="Students by course" aside={<span className="ix-muted text-[13px]">Share of the largest</span>}>
          <IxRadar
            axes={courses.map((c) => c.course)}
            series={[{ key: "students", label: "Students", color: IX.blue, values: courses.map((c) => (c.students / courseMax) * 100) }]}
            label={`Students per course: ${courses.map((c) => `${c.course} ${c.students}`).join(", ")}.`}
            footer={() =>
              courses[0] ? (
                <>
                  Largest <b className="text-[#0e1f2a]">{courses[0].course} {courses[0].students}</b>
                </>
              ) : (
                "No students yet"
              )
            }
          />
        </IxCard>

        <IxCard title="Last 7 days" sub="New students, buyers and tests taken each day">
          <IxStacked
            columns={data.sparkDays.map((d, i) => ({
              label: d.split(" ")[0],
              sub: d,
              parts: [data.kpis.students.spark[i] ?? 0, data.kpis.buyers.spark[i] ?? 0, data.kpis.tests.spark[i] ?? 0],
            }))}
            keys={[
              { name: "New students", color: IX.bright },
              { name: "Buyers", color: IX.green },
              { name: "Tests taken", color: IX.amber },
            ]}
            label="New students, buyers and tests taken on each of the last 7 days."
          />
        </IxCard>
      </div>

      {/* Row 4: newest students, then needs attention and earnings by series */}
      <div className="grid items-start gap-4 lg:grid-cols-[1.7fr_1fr]">
        <IxCard
          title="Newest students"
          aside={
            <button type="button" onClick={() => onGo("students")} className="text-sm font-semibold text-[#0172c3] hover:underline">
              All students
            </button>
          }
        >
          {data.latestStudents.length === 0 ? (
            <p className="ix-muted mt-3 text-sm">No students yet.</p>
          ) : (
            <div className="mt-2 overflow-x-auto">
              <table className="w-full min-w-[520px] border-separate border-spacing-0 text-left text-sm">
                <thead className="ix-muted text-[13px]">
                  <tr>
                    <th scope="col" className="border-b border-[rgba(14,31,42,.08)] px-3 py-2.5 font-semibold">Student</th>
                    <th scope="col" className="border-b border-[rgba(14,31,42,.08)] px-3 py-2.5 font-semibold">Course</th>
                    <th scope="col" className="border-b border-[rgba(14,31,42,.08)] px-3 py-2.5 font-semibold">Bought</th>
                    <th scope="col" className="border-b border-[rgba(14,31,42,.08)] px-3 py-2.5 font-semibold">Joined</th>
                  </tr>
                </thead>
                <tbody>
                  {data.latestStudents.map((s, i) => (
                    <tr key={`${s.phone}-${i}`}>
                      <th scope="row" className="border-b border-[rgba(14,31,42,.06)] px-3 py-3 text-left font-semibold text-[#0e1f2a]">
                        <span className="flex items-center gap-2.5">
                          <span className="ix-glass flex size-[34px] shrink-0 items-center justify-center rounded-full text-[12px] text-[#0172c3]" aria-hidden>
                            {s.name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase()}
                          </span>
                          <span>
                            {s.name}
                            <span className="ix-muted block text-xs font-normal">+91 {s.phone}</span>
                          </span>
                        </span>
                      </th>
                      <td className="border-b border-[rgba(14,31,42,.06)] px-3 py-3 text-[#0e1f2a]">{s.course}</td>
                      <td className="border-b border-[rgba(14,31,42,.06)] px-3 py-3">
                        {s.bought.length ? (
                          <span className="flex flex-wrap gap-1">
                            {s.bought.map((b) => (
                              <span key={b} className="rounded-full bg-emerald-100/80 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                                {b}
                              </span>
                            ))}
                          </span>
                        ) : (
                          <span className="ix-muted">—</span>
                        )}
                      </td>
                      <td className="ix-muted border-b border-[rgba(14,31,42,.06)] px-3 py-3 whitespace-nowrap">{indiaDateTime(s.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </IxCard>

        <div className="grid gap-4">
        <IxCard title="Needs attention">
          <div className="mt-4 flex flex-col gap-2.5">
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
                    <span className={cn("ix-glass flex size-8 shrink-0 items-center justify-center rounded-[10px] text-sm font-bold", t.ink)} aria-hidden>
                      {a.tone === "red" ? <AlertTriangle className="size-4" /> : a.badge}
                    </span>
                    <span className="text-[13px] leading-snug text-[#0e1f2a]">
                      <b>{a.title}</b> {a.text}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </IxCard>
        <IxCard title="Earnings by series" sub={`Real payments ${words.now}`}>
          {data.bySeries.length ? (
            <ul className="mt-4 grid gap-3 text-[13px]">
              {data.bySeries.map((s, i) => {
                const pct = seriesTotal ? Math.round((s.amountInr / seriesTotal) * 100) : 0;
                return (
                  <li key={s.slug}>
                    <div className="flex justify-between gap-2">
                      <span className="min-w-0 truncate font-semibold text-[#0e1f2a]">{s.title.replace(" Mock Test Series", "")}</span>
                      <span className="shrink-0 tabular-nums">
                        <b>{rupees(s.amountInr)}</b> <span className="ix-muted">{pct}%</span>
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 rounded-full bg-white/60">
                      <div className="h-2 rounded-full" style={{ width: `${Math.max(pct, 3)}%`, background: SERIES_COLORS[i % SERIES_COLORS.length] }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="ix-muted mt-4 text-sm">When students pay, the split by series shows here.</p>
          )}
        </IxCard>

        </div>
      </div>
    </>
  );
}
