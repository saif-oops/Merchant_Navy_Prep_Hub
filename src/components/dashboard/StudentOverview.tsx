"use client";

import Link from "next/link";
import { ArrowRight, BookOpen, ClipboardCheck, FileText, Flag, Hourglass, LineChart, Target, Trophy } from "lucide-react";
import { Sparkline } from "@/components/admin/AdminCharts";
import { buttonClasses } from "@/components/ui/Button";
import type { DashboardData, DashboardTest } from "@/lib/dashboard-types";
import { cn } from "@/lib/format";
import { ScoreBars } from "./ScoreBars";

export type StudentTab = "overview" | "tests" | "reports" | "progress" | "orders" | "profile";

const glass = "lg-glass";
const n2 = (n: number) => n.toLocaleString("en-IN", { maximumFractionDigits: 2 });
const shortDate = (iso: string) => new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short" }).format(new Date(iso));
const minutesLeft = (deadline: string) => Math.max(0, Math.ceil((Date.parse(deadline) - Date.now()) / 60_000));

/** The student's home: what to do next, how they are doing, and which chapters to study. */
export function StudentOverview({ data, onGo }: { data: DashboardData; onGo: (t: StudentTab) => void }) {
  const reports = data.reports; // newest first
  const taken = reports.length;
  const avg = taken ? reports.reduce((t, r) => t + r.percentage, 0) / taken : null;
  const best = taken ? reports.reduce((b, r) => (r.percentage > b.percentage ? r : b)) : null;
  const trend = [...reports].reverse().slice(-8);
  const allTests: DashboardTest[] = [...data.series.flatMap((s) => s.tests), ...data.freeTests];
  const inProgress = allTests.find((t) => t.state === "in-progress");
  const next = allTests.find((t) => t.state === "not-started");
  const left = allTests.filter((t) => t.state === "not-started").length;
  const finished = allTests.filter((t) => t.state === "submitted").length;
  const available = allTests.filter((t) => t.state !== "coming-soon").length;
  const comingSoon = allTests.length - available;
  const latest = reports[0];
  // Chapters answered at least twice are surer; with too few, show the ones answered once too.
  const weakSure = data.chapters.filter((c) => c.attempted >= 2 && c.accuracy < 60);
  const weak = (weakSure.length ? weakSure : data.chapters.filter((c) => c.accuracy < 60)).slice(0, 5);
  const strong = [...data.chapters].filter((c) => c.attempted >= 2 && c.accuracy >= 75).sort((a, b) => b.accuracy - a.accuracy).slice(0, 6);
  const cutoffs = data.progress
    .filter((g) => g.cutoffMarks !== null && g.points.length)
    .map((g) => ({ exam: g.examName, total: g.totalMarks, cutoff: g.cutoffMarks!, latest: g.points.at(-1)!.marks, best: Math.max(...g.points.map((p) => p.marks)) }));

  const cards = [
    { label: "Tests taken", value: String(taken), sub: `${left} more ready for you`, icon: ClipboardCheck, color: "#0172c3", glow: "#4fb4ff", spark: [] as number[] },
    { label: "Average score", value: avg === null ? "—" : `${n2(Math.round(avg * 10) / 10)}%`, sub: taken ? "across all your tests" : "Take a test to see it", icon: Target, color: "#7c3aed", glow: "#a78bfa", spark: trend.map((r) => r.percentage) },
    { label: "Best score", value: best ? `${n2(best.percentage)}%` : "—", sub: best ? best.title : "Your best test shows here", icon: Trophy, color: "#059669", glow: "#34d399", spark: trend.map((r, i) => Math.max(...trend.slice(0, i + 1).map((x) => x.percentage))) },
    { label: "Test series", value: String(data.series.length), sub: data.series.length ? `${data.series.reduce((t, s) => t + s.tests.length, 0)} paid tests` : "Free tests only so far", icon: BookOpen, color: "#ea580c", glow: "#fdba74", spark: [] as number[] },
  ];

  return (
    <div className="space-y-5">
      {/* What to do next */}
      <div className="gloss-navy relative flex flex-wrap items-center gap-5 overflow-hidden rounded-[28px] p-6 text-white sm:p-7" data-testid="dash-next">
        <div className="pointer-events-none absolute -top-24 -right-16 size-72 rounded-full bg-sky/30 blur-3xl" aria-hidden />
        <div className="relative min-w-0 flex-[1_1_240px]">
          <p className="font-display text-lg font-semibold text-white">
            Welcome{taken ? " back" : ""}, {data.profile.name.split(/\s+/)[0]}
          </p>
          {inProgress || next ? (
            <>
              <p className="mt-3 text-sm text-ice/80">{inProgress ? "Continue where you left off" : "Your next test"}</p>
              <p className="font-display text-2xl font-semibold">{(inProgress ?? next)!.title}</p>
              <p className="mt-1 text-sm text-ice/80">
                {inProgress
                  ? `${inProgress.deadlineAt ? `${minutesLeft(inProgress.deadlineAt)} minutes left` : "Time is running"} · your answers are saved`
                  : `${next!.durationMinutes} minutes · ${n2(next!.totalMarks)} marks`}
              </p>
            </>
          ) : (
            <>
              <p className="mt-3 text-sm text-ice/80">{finished ? `All ${finished} of your tests are finished` : "No tests are open for you yet"}</p>
              <p className="font-display text-2xl font-semibold">
                {latest ? `Latest result: ${n2(latest.percentage)}% in ${latest.title}` : "Your results will show here"}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {latest && (
                  <Link href={`/report/${latest.attemptId}`} className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-2 text-sm font-semibold text-white ring-1 ring-white/25 ring-inset hover:bg-white/25">
                    <FileText className="size-4" strokeWidth={2} aria-hidden /> Open latest report
                  </Link>
                )}
                {data.chapters.length > 0 && (
                  <a href="#st-chapters" className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-2 text-sm font-semibold text-white ring-1 ring-white/25 ring-inset hover:bg-white/25">
                    <BookOpen className="size-4" strokeWidth={2} aria-hidden /> Chapters to revise
                  </a>
                )}
                <button type="button" onClick={() => onGo("progress")} className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-2 text-sm font-semibold text-white ring-1 ring-white/25 ring-inset hover:bg-white/25">
                  <LineChart className="size-4" strokeWidth={2} aria-hidden /> Progress by exam
                </button>
              </div>
              {comingSoon > 0 && (
                <p className="mt-3 flex items-center gap-1.5 text-sm text-ice/80">
                  <Hourglass className="size-4" strokeWidth={2} aria-hidden /> {comingSoon} more {comingSoon === 1 ? "test is" : "tests are"} coming soon in your series
                </p>
              )}
            </>
          )}
        </div>
        {inProgress || next ? (
          <Link href={`/test/${(inProgress ?? next)!.code}`} className={buttonClasses("white", "lg", "relative w-full sm:w-auto")}>
            {inProgress ? "Resume test" : "Start test"} <ArrowRight className="size-4" aria-hidden />
          </Link>
        ) : (
          available > 0 && (
            <div className="relative flex items-center gap-4 rounded-3xl bg-white/10 p-4 ring-1 ring-white/20 ring-inset">
              <svg viewBox="0 0 64 64" className="size-16 -rotate-90" aria-hidden>
                <circle cx="32" cy="32" r="27" fill="none" stroke="rgb(255 255 255 / .18)" strokeWidth="7" />
                <circle cx="32" cy="32" r="27" fill="none" stroke="#7cc6ff" strokeWidth="7" strokeLinecap="round" strokeDasharray={`${(finished / available) * 169.6} 169.6`} />
              </svg>
              <div>
                <p className="font-display text-2xl leading-none font-bold">
                  {finished}/{available}
                </p>
                <p className="mt-1 text-xs text-ice/80">tests finished</p>
                {best && <p className="mt-2 text-xs font-semibold text-white">Best {n2(best.percentage)}%</p>}
              </div>
            </div>
          )
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className={cn(glass, "flex min-w-0 flex-col gap-2.5 overflow-hidden rounded-[24px] p-4 sm:gap-3 sm:rounded-[26px] sm:p-[18px]")}>
              <div className="pointer-events-none absolute -top-16 -right-12 size-40 rounded-full opacity-30 blur-2xl" style={{ background: c.glow }} aria-hidden />
              <span
                className="relative flex size-11 items-center justify-center rounded-[14px]"
                style={{ color: c.color, background: `${c.color}14`, boxShadow: `inset 0 0 0 1px ${c.color}22` }}
              >
                <Icon className="size-[22px]" strokeWidth={1.9} aria-hidden />
              </span>
              <p className="relative text-sm font-semibold text-[#33506f]">{c.label}</p>
              <div className="relative flex items-end justify-between gap-3">
                <p className="font-display text-[26px] leading-none font-bold text-ink tabular-nums sm:text-[32px]">{c.value}</p>
                {c.spark.length > 1 && (
                  <span className="hidden sm:block">
                    <Sparkline values={c.spark} color={c.color} />
                  </span>
                )}
              </div>
              <p className="relative truncate text-xs text-ink-muted" title={c.sub}>
                {c.sub}
              </p>
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap gap-4">
        <section className={cn(glass, "min-w-0 flex-[2_1_520px] rounded-[28px] p-5 sm:p-6")} aria-labelledby="st-trend">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 id="st-trend" className="font-display text-xl font-semibold text-ink">
                Your scores
              </h2>
              <p className="text-[13px] text-ink-muted">Latest {trend.length || ""} tests · hover a bar for the test</p>
            </div>
            <button type="button" onClick={() => onGo("progress")} className="text-sm font-semibold text-brand hover:underline">
              Progress by exam
            </button>
          </div>
          {trend.length ? (
            <div className="mt-3">
              <ScoreBars points={trend.map((r) => ({ id: r.attemptId, title: r.title, date: shortDate(r.submittedAt), percent: r.percentage }))} />
            </div>
          ) : (
            <p className="mt-6 rounded-2xl bg-white/50 p-6 text-center text-sm text-ink-muted">Your score chart starts with your first test.</p>
          )}
        </section>

        <section className={cn(glass, "flex flex-[1_1_320px] flex-col gap-3 rounded-[28px] p-5 sm:p-6")} aria-labelledby="st-cutoff">
          <h2 id="st-cutoff" className="flex items-center gap-2 font-display text-xl font-semibold text-ink">
            <Flag className="size-5 text-brand" aria-hidden /> Cut-off check
          </h2>
          {cutoffs.length ? (
            cutoffs.map((c) => {
              const gap = Math.round((c.cutoff - c.latest) * 100) / 100;
              const pct = Math.max(0, Math.min(100, (c.latest / c.total) * 100));
              const cut = Math.max(0, Math.min(100, (c.cutoff / c.total) * 100));
              return (
                <div key={c.exam} className="rounded-2xl bg-white/45 p-4 shadow-[inset_0_1px_0_rgb(255_255_255/.8)]">
                  <p className="text-sm font-semibold text-ink">{c.exam}</p>
                  <p className={cn("mt-1 font-display text-lg font-semibold", gap > 0 ? "text-amber-700" : "text-emerald-700")}>
                    {gap > 0 ? `${n2(gap)} marks to the cut-off` : `${n2(-gap)} marks above the cut-off`}
                  </p>
                  <div className="relative mt-3 h-2.5 rounded-full bg-white/70">
                    <div className="h-2.5 rounded-full bg-gradient-to-r from-[#7cc6ff] to-[#0a5fae]" style={{ width: `${pct}%` }} />
                    <span className="absolute -top-1 h-[18px] w-0.5 rounded bg-amber-500" style={{ left: `${cut}%` }} aria-hidden />
                  </div>
                  <p className="mt-2 text-xs text-ink-muted">
                    Latest {n2(c.latest)} · best {n2(c.best)} · expected cut-off {n2(c.cutoff)} of {n2(c.total)} (unofficial)
                  </p>
                </div>
              );
            })
          ) : (
            <p className="text-sm text-ink-muted">After a full IMU-CET mock you will see how far you are from the expected cut-off.</p>
          )}
        </section>
      </div>

      <div className="flex flex-wrap gap-4">
        <section className={cn(glass, "min-w-0 flex-[2_1_520px] rounded-[28px] p-5 sm:p-6")} aria-labelledby="st-chapters">
          <h2 id="st-chapters" className="font-display text-xl font-semibold text-ink">
            Chapters to study next
          </h2>
          <p className="text-[13px] text-ink-muted">From every question you have answered. Weakest first.</p>
          {weak.length ? (
            <ul className="mt-4 grid gap-3">
              {weak.map((c) => (
                <li key={`${c.subject}-${c.topic}`}>
                  <div className="flex justify-between gap-3 text-sm">
                    <span className="min-w-0 truncate font-semibold text-ink">
                      {c.topic} <span className="font-normal text-ink-muted">· {c.subject}</span>
                    </span>
                    <span className="shrink-0 tabular-nums text-ink-muted">
                      {c.correct}/{c.attempted} right · <b className={c.accuracy < 40 ? "text-red-700" : "text-amber-700"}>{c.accuracy}%</b>
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 rounded-full bg-white/70">
                    <div
                      className={cn("h-2 rounded-full bg-gradient-to-r", c.accuracy < 40 ? "from-[#fb7185] to-[#dc2626]" : "from-[#fcd34d] to-[#ea580c]")}
                      style={{ width: `${Math.max(c.accuracy, 4)}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 rounded-2xl bg-white/50 p-5 text-sm text-ink-muted">
              {data.chapters.length ? "No weak chapters right now. Keep taking tests to stay sharp." : "Take a test and your weak chapters will show up here."}
            </p>
          )}
          {strong.length > 0 && (
            <div className="mt-5">
              <p className="text-sm font-semibold text-ink">Your strong chapters</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {strong.map((c) => (
                  <span key={`${c.subject}-${c.topic}`} className="rounded-full bg-emerald-100/80 px-3 py-1 text-xs font-semibold text-emerald-800">
                    {c.topic} · {c.accuracy}%
                  </span>
                ))}
              </div>
            </div>
          )}
        </section>

        <section className={cn(glass, "flex flex-[1_1_320px] flex-col gap-3 rounded-[28px] p-5 sm:p-6")} aria-labelledby="st-reports">
          <div className="flex items-center justify-between gap-2">
            <h2 id="st-reports" className="font-display text-xl font-semibold text-ink">
              Latest reports
            </h2>
            <button type="button" onClick={() => onGo("reports")} className="text-sm font-semibold text-brand hover:underline">
              All reports
            </button>
          </div>
          {reports.length ? (
            reports.slice(0, 4).map((r) => (
              <Link
                key={r.attemptId}
                href={`/report/${r.attemptId}`}
                className="flex items-center gap-3 rounded-2xl bg-white/45 p-3 shadow-[inset_0_1px_0_rgb(255_255_255/.8)] transition hover:bg-white/70"
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#7cc6ff] to-[#0a5fae] text-white shadow-[inset_0_1px_0_rgb(255_255_255/.6)]">
                  <FileText className="size-[18px]" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-ink">{r.title}</span>
                  <span className="text-xs text-ink-muted">
                    {shortDate(r.submittedAt)} · {n2(r.marks)}/{n2(r.totalMarks)}
                  </span>
                </span>
                <span className="font-display text-lg font-semibold text-ink tabular-nums">{Math.round(r.percentage)}%</span>
              </Link>
            ))
          ) : (
            <p className="text-sm text-ink-muted">Your reports appear here after you submit a test.</p>
          )}
        </section>
      </div>
    </div>
  );
}
