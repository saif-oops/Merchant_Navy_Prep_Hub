"use client";

import Link from "next/link";
import { ArrowRight, ClipboardCheck, Crosshair, FileText, Flag, Target, Trophy } from "lucide-react";
import { IX, IxBars, IxCard, IxDelta, IxRadar, IxRing, IxStacked, IxStat } from "@/components/insights/Insights";
import { buttonClasses } from "@/components/ui/Button";
import type { DashboardData, DashboardTest } from "@/lib/dashboard-types";
import { cn } from "@/lib/format";

export type StudentTab = "overview" | "tests" | "reports" | "progress" | "orders" | "profile";

const n2 = (n: number) => n.toLocaleString("en-IN", { maximumFractionDigits: 2 });
const shortDate = (iso: string) => new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short" }).format(new Date(iso));
const minutesLeft = (deadline: string) => Math.max(0, Math.ceil((Date.parse(deadline) - Date.now()) / 60_000));
const avgOf = (xs: number[]) => (xs.length ? xs.reduce((t, v) => t + v, 0) / xs.length : null);
/** Short label for a subject on the radar. */
const shortSubject = (s: string) => ({ "General Knowledge": "GK", "General Aptitude": "Aptitude", Mathematics: "Maths" })[s] ?? s;

/** The student's home, laid out like an insights dashboard: ring, score bars, four stats, subject radar, answers per test. */
export function StudentOverview({ data, onGo }: { data: DashboardData; onGo: (t: StudentTab) => void }) {
  const reports = data.reports; // newest first
  const taken = reports.length;
  const oldestFirst = [...reports].reverse();
  const latest = reports[0];
  const previous = reports[1];

  const avg = avgOf(reports.map((r) => r.percentage));
  const avgBefore = avgOf(reports.slice(1).map((r) => r.percentage));
  const best = taken ? reports.reduce((b, r) => (r.percentage > b.percentage ? r : b)) : null;
  const acc = avgOf(reports.map((r) => r.accuracy));

  const allTests: DashboardTest[] = [...data.series.flatMap((s) => s.tests), ...data.freeTests];
  const inProgress = allTests.find((t) => t.state === "in-progress");
  const next = allTests.find((t) => t.state === "not-started");
  const finished = allTests.filter((t) => t.state === "submitted").length;
  const available = allTests.filter((t) => t.state !== "coming-soon").length;
  const left = allTests.filter((t) => t.state === "not-started").length;
  const comingSoon = allTests.length - available;

  const weakSure = data.chapters.filter((c) => c.attempted >= 2 && c.accuracy < 60);
  const weak = (weakSure.length ? weakSure : data.chapters.filter((c) => c.accuracy < 60)).slice(0, 5);
  const cutoffs = data.progress
    .filter((g) => g.cutoffMarks !== null && g.points.length)
    .map((g) => ({ exam: g.examName, total: g.totalMarks, cutoff: g.cutoffMarks!, latest: g.points.at(-1)!.marks, best: Math.max(...g.points.map((p) => p.marks)) }));

  const recent = oldestFirst.slice(-12);
  const radarSubjects = data.subjects.slice(0, 8);

  return (
    <>
      {/* What to do next */}
      {(inProgress || next) && (
        <div className="ix-glass flex flex-wrap items-center gap-4 rounded-[28px] px-6 py-5" data-testid="dash-next">
          <div className="min-w-0 flex-[1_1_260px]">
            <p className="ix-muted text-[13px] font-medium">{inProgress ? "Continue where you left off" : "Your next test"}</p>
            <p className="truncate text-lg font-bold text-[#0e1f2a]">{(inProgress ?? next)!.title}</p>
            <p className="ix-muted text-[13px]">
              {inProgress
                ? `${inProgress.deadlineAt ? `${minutesLeft(inProgress.deadlineAt)} minutes left` : "Time is running"} · your answers are saved`
                : `${next!.durationMinutes} minutes · ${n2(next!.totalMarks)} marks`}
            </p>
          </div>
          <Link href={`/test/${(inProgress ?? next)!.code}`} className={buttonClasses("primary", "lg", "w-full sm:w-auto")}>
            {inProgress ? "Resume test" : "Start test"} <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>
      )}
      {!inProgress && !next && latest && (
        <div className="ix-glass flex flex-wrap items-center gap-4 rounded-[28px] px-6 py-5" data-testid="dash-next">
          <div className="min-w-0 flex-[1_1_260px]">
            <p className="ix-muted text-[13px] font-medium">
              All {finished} of your tests are finished{comingSoon > 0 ? ` · ${comingSoon} more coming soon` : ""}
            </p>
            <p className="truncate text-lg font-bold text-[#0e1f2a]">
              Latest result: {n2(latest.percentage)}% in {latest.title}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href={`/report/${latest.attemptId}`} className={buttonClasses("primary", "sm")}>
              <FileText className="size-4" aria-hidden /> Open latest report
            </Link>
            <button type="button" onClick={() => onGo("progress")} className={buttonClasses("outline", "sm")}>
              Progress by exam
            </button>
          </div>
        </div>
      )}

      {/* Row 1: ring and score bars */}
      <div className="grid gap-4 lg:grid-cols-[1fr_2fr]">
        <IxCard title="Average score" sub={taken ? `Across ${taken} test${taken === 1 ? "" : "s"}` : "Take a test to start"}>
          <div className="mt-4 flex flex-1 flex-col items-center justify-center">
            <IxRing
              fraction={(avg ?? 0) / 100}
              center={avg === null ? "—" : `${n2(Math.round(avg * 10) / 10)}%`}
              centerSub="average"
              label={avg === null ? "No tests yet" : `Average score ${n2(Math.round(avg))}%`}
            />
            <div className="text-center">
              {avg !== null && avgBefore !== null ? (
                <IxDelta pct={avg - avgBefore} suffix=" pts" vs="after your last test" />
              ) : (
                <p className="ix-muted mt-2 text-xs">{taken ? "Your trend shows after the second test" : "No tests yet"}</p>
              )}
              <p className="ix-muted mt-1 text-xs">
                {finished} of {available} test{available === 1 ? "" : "s"} finished
              </p>
            </div>
          </div>
        </IxCard>

        <IxCard
          title="Your scores"
          sub={taken ? `Last ${recent.length} test${recent.length === 1 ? "" : "s"} · percent` : "Every test you submit adds a bar"}
          aside={
            taken ? (
              <div className="ix-glass flex gap-6 rounded-[18px] px-4 py-2.5" style={{ background: "rgb(255 255 255 / .7)" }}>
                <div>
                  <p className="ix-muted flex items-center gap-1.5 text-xs">
                    <Trophy className="size-3.5" aria-hidden /> Best
                  </p>
                  <p className="text-lg font-bold text-[#0e1f2a] tabular-nums">{best ? `${n2(best.percentage)}%` : "—"}</p>
                </div>
                <div>
                  <p className="ix-muted flex items-center gap-1.5 text-xs">
                    <FileText className="size-3.5" aria-hidden /> Latest
                  </p>
                  <p className="text-lg font-bold text-[#0e1f2a] tabular-nums">{latest ? `${n2(latest.percentage)}%` : "—"}</p>
                </div>
              </div>
            ) : undefined
          }
        >
          {taken ? (
            <>
              <p className="ix-muted mt-3 flex items-center gap-2 text-xs">
                <span className="size-2.5 rounded-[3px] bg-[#2b93de]" aria-hidden /> Score
                <span className="ml-auto">
                  Tests taken <b className="text-[#0e1f2a]">{taken}</b>
                </span>
              </p>
              <IxBars
                bars={recent.map((r, i) => ({
                  label: `T${oldestFirst.length - recent.length + i + 1}`,
                  value: r.percentage,
                  tip: [shortDate(r.submittedAt), r.title, `${n2(r.percentage)}% · ${n2(r.marks)}/${n2(r.totalMarks)} marks`],
                }))}
                max={100}
                format={(v) => `${v}%`}
                label={`Scores of your last ${recent.length} tests, from ${n2(recent[0].percentage)}% to ${n2(recent.at(-1)!.percentage)}%.`}
                everyNthLabel={1}
              />
            </>
          ) : (
            <p className="ix-muted mt-6 rounded-2xl bg-white/40 p-8 text-center text-sm">Your score chart starts with your first test.</p>
          )}
        </IxCard>
      </div>

      {/* Row 2: four stats */}
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <IxStat label="Tests taken" value={String(taken)} icon={ClipboardCheck} note={`${left} more ready for you`} testId="stat-taken" />
        <IxStat
          label="Average score"
          value={avg === null ? "—" : `${n2(Math.round(avg * 10) / 10)}%`}
          icon={Target}
          delta={avg !== null && avgBefore !== null ? { pct: avg - avgBefore, suffix: " pts", vs: "after last test" } : undefined}
          note={avg === null ? "Take a test to see it" : "across all your tests"}
        />
        <IxStat label="Best score" value={best ? `${n2(best.percentage)}%` : "—"} icon={Trophy} note={best ? best.title : "Your best test shows here"} />
        <IxStat
          label="Accuracy"
          value={acc === null ? "—" : `${n2(Math.round(acc * 10) / 10)}%`}
          icon={Crosshair}
          delta={latest && previous ? { pct: latest.accuracy - previous.accuracy, suffix: " pts", vs: "vs previous test" } : undefined}
          note={acc === null ? "Right answers of those attempted" : "right answers of those attempted"}
        />
      </div>

      {/* Row 3: subject radar and answers per test */}
      <div className="grid gap-4 lg:grid-cols-[1fr_1.25fr]">
        <IxCard title="Subject strength" aside={<span className="ix-muted text-[13px]">Score out of 100</span>}>
          <IxRadar
            axes={radarSubjects.map((s) => shortSubject(s.subject))}
            series={[
              { key: "accuracy", label: "Accuracy", color: IX.blue, values: radarSubjects.map((s) => s.accuracy) },
              { key: "attempt", label: "Attempt rate", color: IX.green, values: radarSubjects.map((s) => s.attemptRate) },
            ]}
            label={`Accuracy by subject: ${radarSubjects.map((s) => `${s.subject} ${Math.round(s.accuracy)}%`).join(", ")}.`}
            footer={(s) => {
              const vals = s.values;
              const lo = vals.length ? Math.min(...vals) : 0;
              const weakest = radarSubjects[vals.indexOf(lo)];
              return (
                <>
                  Weakest <b className="text-[#0e1f2a]">{weakest ? `${shortSubject(weakest.subject)} ${Math.round(lo)}` : "—"}</b>
                </>
              );
            }}
          />
        </IxCard>

        <IxCard title="Answers per test" sub="Right, wrong and skipped in each test">
          {taken ? (
            <IxStacked
              columns={recent.slice(-8).map((r, i, arr) => ({
                label: `T${oldestFirst.length - arr.length + i + 1}`,
                sub: `${r.title} · ${shortDate(r.submittedAt)}`,
                parts: [r.correct, r.wrong, r.skipped],
              }))}
              keys={[
                { name: "Right", color: IX.green },
                { name: "Wrong", color: IX.red },
                { name: "Skipped", color: IX.slate },
              ]}
              label="Right, wrong and skipped answers in each of your recent tests."
            />
          ) : (
            <p className="ix-muted mt-6 rounded-2xl bg-white/40 p-8 text-center text-sm">Shows up after your first test.</p>
          )}
        </IxCard>
      </div>

      {/* Row 4: cut-off, chapters to study, latest reports */}
      <div className="grid items-start gap-4 lg:grid-cols-3">
        <IxCard
          title={
            <span className="flex items-center gap-2">
              <Flag className="size-4 text-[#0172c3]" aria-hidden /> Cut-off check
            </span>
          }
        >
          <div className="mt-4 flex flex-col gap-3">
            {cutoffs.length ? (
              cutoffs.map((c) => {
                const gap = Math.round((c.cutoff - c.latest) * 100) / 100;
                const pct = Math.max(0, Math.min(100, (c.latest / c.total) * 100));
                const cut = Math.max(0, Math.min(100, (c.cutoff / c.total) * 100));
                return (
                  <div key={c.exam} className="rounded-2xl bg-white/45 p-4 shadow-[inset_0_1px_0_rgb(255_255_255/.8)]">
                    <p className="text-sm font-semibold text-[#0e1f2a]">{c.exam}</p>
                    <p className={cn("mt-1 font-bold", gap > 0 ? "text-amber-700" : "text-emerald-700")}>
                      {gap > 0 ? `${n2(gap)} marks to the cut-off` : `${n2(-gap)} marks above the cut-off`}
                    </p>
                    <div className="relative mt-3 h-2.5 rounded-full bg-white/70">
                      <div className="h-2.5 rounded-full bg-gradient-to-r from-[#7cc6ff] to-[#0a5fae]" style={{ width: `${pct}%` }} />
                      <span className="absolute -top-1 h-[18px] w-0.5 rounded bg-amber-500" style={{ left: `${cut}%` }} aria-hidden />
                    </div>
                    <p className="ix-muted mt-2 text-xs">
                      Latest {n2(c.latest)} · best {n2(c.best)} · cut-off {n2(c.cutoff)} of {n2(c.total)} (unofficial)
                    </p>
                  </div>
                );
              })
            ) : (
              <p className="ix-muted text-sm">After a full IMU-CET mock you will see how far you are from the expected cut-off.</p>
            )}
          </div>
        </IxCard>

        <IxCard title="Chapters to study next" sub="Weakest first, from every answer">
          {weak.length ? (
            <ul className="mt-4 grid gap-3">
              {weak.map((c) => (
                <li key={`${c.subject}-${c.topic}`}>
                  <div className="flex justify-between gap-3 text-sm">
                    <span className="min-w-0 truncate font-semibold text-[#0e1f2a]">
                      {c.topic} <span className="ix-muted font-normal">· {shortSubject(c.subject)}</span>
                    </span>
                    <b className={cn("shrink-0 tabular-nums", c.accuracy < 40 ? "text-red-700" : "text-amber-700")}>{c.accuracy}%</b>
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
            <p className="ix-muted mt-4 rounded-2xl bg-white/40 p-5 text-sm">
              {data.chapters.length ? "No weak chapters right now. Keep taking tests to stay sharp." : "Take a test and your weak chapters will show up here."}
            </p>
          )}
        </IxCard>

        <IxCard
          title="Latest reports"
          aside={
            <button type="button" onClick={() => onGo("reports")} className="text-sm font-semibold text-[#0172c3] hover:underline">
              All reports
            </button>
          }
        >
          <div className="mt-4 flex flex-col gap-2.5">
            {reports.length ? (
              reports.slice(0, 4).map((r) => (
                <Link
                  key={r.attemptId}
                  href={`/report/${r.attemptId}`}
                  className="flex items-center gap-3 rounded-2xl bg-white/45 p-3 shadow-[inset_0_1px_0_rgb(255_255_255/.8)] transition hover:bg-white/70"
                >
                  <span className="ix-glass flex size-9 shrink-0 items-center justify-center rounded-[10px] text-[#0172c3]">
                    <FileText className="size-4" strokeWidth={1.9} aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-[#0e1f2a]">{r.title}</span>
                    <span className="ix-muted text-xs">
                      {shortDate(r.submittedAt)} · {n2(r.marks)}/{n2(r.totalMarks)}
                    </span>
                  </span>
                  <span className="text-base font-bold text-[#0e1f2a] tabular-nums">{Math.round(r.percentage)}%</span>
                </Link>
              ))
            ) : (
              <p className="ix-muted text-sm">Your reports appear here after you submit a test.</p>
            )}
          </div>
        </IxCard>
      </div>
    </>
  );
}
