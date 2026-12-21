"use client";

import { useEffect, useState, type ReactNode } from "react";
import Image from "next/image";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  BarChart3,
  BookOpen,
  CircleCheck,
  PartyPopper,
  Receipt,
  CircleDashed,
  CircleSlash,
  Clock,
  FileText,
  Hourglass,
  LifeBuoy,
  Pencil,
  Play,
  RotateCcw,
  ShoppingBag,
  UserRound,
} from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { useCart } from "@/components/cart/CartProvider";
import { LineChart } from "@/components/report/charts";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Container, panel } from "@/components/ui/primitives";
import { cn, formatInr } from "@/lib/format";
import { PageLoading } from "@/components/PageLoading";
import { validateName, type StudentProfile } from "@/lib/auth";
import { StudentOverview, type StudentTab } from "./StudentOverview";
import { StudentShell } from "./StudentShell";
import type { DashboardData, DashboardTest } from "@/lib/dashboard-types";

const n2 = (n: number) => n.toLocaleString("en-IN", { maximumFractionDigits: 2 });
const dateText = (iso: string) =>
  new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(iso));

function Section({ icon: Icon, title, action, children, testId }: { icon: typeof BookOpen; title: string; action?: ReactNode; children: ReactNode; testId: string }) {
  return (
    <section className="ix-glass rounded-[28px] p-5 sm:p-7" data-testid={testId}>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <span className="inline-flex size-10 items-center justify-center rounded-xl bg-brand/10 text-brand ring-1 ring-brand/15 ring-inset">
          <Icon className="size-5" strokeWidth={1.9} aria-hidden />
        </span>
        <h2 className="font-display text-xl font-semibold text-ink sm:text-2xl">{title}</h2>
        {action && <div className="ml-auto">{action}</div>}
      </div>
      {children}
    </section>
  );
}

function minutesLeft(deadline: string): number {
  return Math.max(0, Math.ceil((Date.parse(deadline) - Date.now()) / 60_000));
}

/** One colour per test state: blue to start, amber in progress, green done, slate not ready yet. */
const STATE_STYLE: Record<DashboardTest["state"], { label: string; icon: typeof Clock; badge: string; dot: string }> = {
  "not-started": { label: "Not started", icon: CircleDashed, badge: "bg-sky-50 text-sky-800 ring-sky-200", dot: "bg-sky-500" },
  "in-progress": { label: "In progress", icon: Clock, badge: "bg-amber-50 text-amber-800 ring-amber-200", dot: "bg-amber-500" },
  submitted: { label: "Submitted", icon: CircleCheck, badge: "bg-emerald-50 text-emerald-800 ring-emerald-200", dot: "bg-emerald-500" },
  "coming-soon": { label: "Coming soon", icon: Hourglass, badge: "bg-slate-100 text-slate-600 ring-slate-200", dot: "bg-slate-300" },
};

/** Score chart colour for each exam on the dashboard, in order. */
const PROGRESS_COLORS = ["#0A4FA3", "#7C3AED", "#0D9488", "#D97706", "#DB2777", "#2563EB"];

function TestRow({ t }: { t: DashboardTest }) {
  const st = STATE_STYLE[t.state];
  const StateIcon = st.icon;
  const badge = (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset", st.badge)}>
      <StateIcon className="size-3.5" aria-hidden />
      {st.label}
    </span>
  );
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-line py-3 first:border-0" data-testid={`dash-test-${t.code}`}>
      <div className="flex w-full min-w-0 items-start gap-2.5 sm:w-auto sm:flex-1">
        <span className={cn("mt-2 size-2 shrink-0 rounded-full", st.dot)} aria-hidden />
        <div className="min-w-0">
        <p className="font-semibold text-ink">{t.title}</p>
        <p className="text-xs text-ink-muted">
          {t.durationMinutes} min · {n2(t.totalMarks)} marks
          {t.state === "submitted" && t.marks !== null && <> · Score <b className="text-emerald-700">{n2(t.marks)}</b></>}
        </p>
        </div>
      </div>
      {badge}
      {t.state === "not-started" && (
        <ButtonLink href={`/test/${t.code}`} variant="primary" size="sm">
          <Play className="size-4" aria-hidden />
          Start
        </ButtonLink>
      )}
      {t.state === "in-progress" && (
        <ButtonLink href={`/test/${t.code}`} variant="navy" size="sm">
          <RotateCcw className="size-4" aria-hidden />
          Resume{t.deadlineAt ? ` (${minutesLeft(t.deadlineAt)} min left)` : ""}
        </ButtonLink>
      )}
      {t.state === "submitted" && t.attemptId && (
        <ButtonLink href={`/report/${t.attemptId}`} variant="outline" size="sm">
          <FileText className="size-4" aria-hidden />
          View report
        </ButtonLink>
      )}
      {t.state === "coming-soon" && (
        <span className="flex items-center gap-1 text-xs text-ink-muted">
          <Hourglass className="size-3.5" aria-hidden />
          Questions being prepared
        </span>
      )}
    </li>
  );
}

function ProfileCard({ data, onSaved }: { data: DashboardData; onSaved: (p: StudentProfile) => void }) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(data.profile.name);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const save = async () => {
    const problem = validateName(name);
    if (problem) return setError(problem);
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/me", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name }) });
      const out = (await res.json()) as { value?: StudentProfile; error?: string };
      if (!out.value) return setError(out.error ?? "Could not save. Please try again.");
      onSaved(out.value);
      setEditing(false);
    } catch {
      setError("Could not save. Check your internet and try again.");
    } finally {
      setBusy(false);
    }
  };

  const field = "mt-1 w-full rounded-xl border border-line-strong bg-white px-3 py-2 text-ink outline-none focus:border-brand";
  return (
    <Section
      icon={UserRound}
      title="My profile"
      testId="dash-profile"
      action={
        !editing && (
          <Button variant="outline" size="sm" onClick={() => setEditing(true)} data-testid="dash-edit-profile">
            <Pencil className="size-4" aria-hidden />
            Edit
          </Button>
        )
      }
    >
      {editing ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-medium text-ink">
            Full name
            <input className={field} value={name} onChange={(e) => setName(e.target.value)} data-testid="dash-name-input" />
          </label>
          {error && <p role="alert" className="text-sm font-medium text-danger sm:col-span-2">{error}</p>}
          <div className="flex gap-2 sm:col-span-2">
            <Button variant="primary" size="sm" onClick={save} disabled={busy} data-testid="dash-save-profile">
              {busy ? "Saving..." : "Save"}
            </Button>
            <Button variant="glass" size="sm" onClick={() => { setEditing(false); setName(data.profile.name); setError(null); }}>
              Cancel
            </Button>
          </div>
        </div>
      ) : (
        <dl className="grid gap-4 text-sm sm:grid-cols-4">
          {[
            ["Name", data.profile.name],
            ["Course", data.profile.course],
            ["Phone", `+91 xxxxxx${data.profile.phoneLast4}`],
            ["Email", data.profile.email],
          ].map(([k, v]) => (
            <div key={k}>
              <dt className="text-ink-muted">{k}</dt>
              <dd className="mt-0.5 font-semibold break-words text-ink">{v}</dd>
            </div>
          ))}
        </dl>
      )}
      {!editing && <p className="mt-4 text-xs text-ink-muted">Your phone number and email are your login and cannot be changed here. To change them, email us.</p>}
    </Section>
  );
}

const TAB_TITLES: Record<StudentTab, string> = {
  overview: "Overview",
  tests: "My tests",
  reports: "My reports",
  progress: "Progress",
  orders: "My orders",
  profile: "Profile & help",
};
const TAB_KEYS = Object.keys(TAB_TITLES) as StudentTab[];

export function DashboardApp() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const tab: StudentTab = TAB_KEYS.find((t) => t === params.get("tab")) ?? "overview";
  const setTab = (t: StudentTab) => router.replace(t === "overview" ? pathname : `${pathname}?tab=${t}`, { scroll: false });
  const { signIn } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [failed, setFailed] = useState(false);
  /** Bumped by "Try again" to load the dashboard again. */
  const [loadNo, setLoadNo] = useState(0);
  const { clear: clearCart } = useCart();
  /** Set after checkout sends the student here with ?paid=1. */
  // Read once in the browser; the server render shows the loading screen, so there is nothing to mismatch.
  const [justPaid] = useState(() => typeof window !== "undefined" && new URL(window.location.href).searchParams.get("paid") === "1");
  /** After Instamojo: ?payment=failed (did not go through) or ?payment=pending (still being confirmed). */
  const [payNote] = useState<"failed" | "pending" | null>(() => {
    if (typeof window === "undefined") return null;
    const v = new URL(window.location.href).searchParams.get("payment");
    return v === "failed" || v === "pending" ? v : null;
  });

  // Drop ?paid=1 / ?payment=… from the address so a refresh does not show the banner again.
  // A paid order also empties the cart (Instamojo payments finish on another site, away from the cart).
  useEffect(() => {
    if (!justPaid && !payNote) return;
    if (justPaid) clearCart();
    const url = new URL(window.location.href);
    url.searchParams.delete("paid");
    url.searchParams.delete("payment");
    window.history.replaceState(null, "", url.pathname + url.search + url.hash);
  }, [justPaid, payNote, clearCart]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const res = await fetch("/api/dashboard", { cache: "no-store" });
      if (res.status === 401) return router.replace("/login?next=/dashboard");
      const out = (await res.json().catch(() => ({}))) as { value?: DashboardData };
      if (cancelled) return;
      if (out.value) setData(out.value);
      else setFailed(true);
    })().catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [router, loadNo]);

  if (failed) {
    return (
      <Container className="pt-36 pb-24 sm:pt-40">
        <div className={`${panel} mx-auto max-w-xl p-8 text-center`}>
          <CircleSlash className="mx-auto size-10 text-steel" aria-hidden />
          <p className="mt-3 font-display text-xl font-semibold text-ink">Could not load your dashboard. Check your internet and try again.</p>
          <Button
            variant="primary"
            className="mt-6"
            onClick={() => {
              setFailed(false);
              setLoadNo((n) => n + 1);
            }}
          >
            Try again
          </Button>
        </div>
      </Container>
    );
  }
  if (!data) return <PageLoading />;

  const first = data.profile.name.trim().split(/\s+/)[0];
  const isNew = data.reports.length === 0 && !data.freeTests.some((t) => t.state === "in-progress");

  const views: Record<StudentTab, ReactNode> = {
    overview: <StudentOverview data={data} onGo={setTab} />,
    tests: (
      <Section
        icon={BookOpen}
        title="My test series"
        testId="dash-series"
        action={<ButtonLink href="/test-series" variant="outline" size="sm"><ShoppingBag className="size-4" aria-hidden />Buy test series</ButtonLink>}
      >
        {(() => {
          const groups = [
            { key: "free", title: "Free mock tests", tests: data.freeTests },
            ...data.series.map((s) => ({ key: s.slug, title: s.title, tests: s.tests })),
          ];
          const all = groups.flatMap((g) => g.tests).filter((t) => t.state !== "coming-soon");
          const taken = all.filter((t) => t.state === "submitted").length;
          return (
            <div className="space-y-5">
              <p className="text-sm text-ink-muted" data-testid="dash-series-summary">
                You have taken <strong className="text-ink">{taken}</strong> of {all.length} available test{all.length === 1 ? "" : "s"}.
              </p>
              {groups.map((g) => {
                const done = g.tests.filter((t) => t.state === "submitted").length;
                const open = g.tests.filter((t) => t.state !== "coming-soon").length;
                return (
                  <div
                    key={g.key}
                    id={g.key === "free" ? "free-tests" : undefined}
                    data-testid={g.key === "free" ? "dash-free" : undefined}
                    className="scroll-mt-32 overflow-hidden rounded-2xl bg-white/80 ring-1 ring-line"
                  >
                    <div className="border-b border-line bg-gradient-to-r from-sky-50 via-white to-emerald-50/60 px-4 py-3">
                      <div className="flex items-center justify-between gap-3">
                        <p className="font-display text-lg font-semibold text-ink">{g.title}</p>
                        <p className="shrink-0 rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-emerald-800 tabular-nums ring-1 ring-inset ring-emerald-200">
                          {done}/{open} taken
                        </p>
                      </div>
                      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-sky-100" aria-hidden>
                        <div className="h-full rounded-full bg-gradient-to-r from-sky-500 to-emerald-500" style={{ width: `${open ? (done / open) * 100 : 0}%` }} />
                      </div>
                    </div>
                    <ul className="px-4">{g.tests.map((t) => <TestRow key={t.code} t={t} />)}</ul>
                  </div>
                );
              })}
              {data.series.length === 0 && (
                <p className="text-sm text-ink-muted">Paid test series include full reports with time analysis and a study plan.</p>
              )}
            </div>
          );
        })()}
      </Section>
    ),
    reports: (
      <Section icon={FileText} title="My reports" testId="dash-reports">
        {data.reports.length === 0 ? (
          <p className="text-ink-muted">Your reports appear here after you submit a test.</p>
        ) : (
          <div className="overflow-x-auto rounded-2xl ring-1 ring-line">
            <table className="w-full min-w-[560px] text-sm">
              <thead>
                <tr className="gloss-navy text-left text-white">
                  {["Test", "Date", "Score", "Percentage", ""].map((h) => <th key={h} className="px-3 py-2.5 font-semibold">{h}</th>)}
                </tr>
              </thead>
              <tbody>
                {data.reports.map((r) => (
                  <tr key={r.attemptId} className="border-t border-line" data-testid={`dash-report-${r.attemptId}`}>
                    <td className="px-3 py-2.5 font-semibold text-ink">{r.title}</td>
                    <td className="px-3 py-2.5 text-ink-muted">{dateText(r.submittedAt)}</td>
                    <td className="px-3 py-2.5">{n2(r.marks)} / {n2(r.totalMarks)}</td>
                    <td className="px-3 py-2.5">{n2(r.percentage)}%</td>
                    <td className="px-3 py-2.5 text-right">
                      <ButtonLink href={`/report/${r.attemptId}`} variant="ghost" size="sm">View report / PDF</ButtonLink>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>
    ),
    progress: (
      <Section icon={BarChart3} title="Progress" testId="dash-progress">
        {data.progress.length === 0 ? (
          <p className="text-ink-muted">Your score chart appears after your first submitted test.</p>
        ) : (
          <div className="grid gap-5 lg:grid-cols-2">
            {data.progress.map((g, i) => {
              const top = Math.max(g.totalMarks, ...g.points.map((p) => p.marks));
              const step = Math.max(1, Math.ceil(top / 4));
              const color = PROGRESS_COLORS[i % PROGRESS_COLORS.length];
              const latest = g.points.at(-1)?.marks ?? 0;
              const best = Math.max(...g.points.map((p) => p.marks));
              return (
                <div
                  key={`${g.examName}-${g.totalMarks}`}
                  className="overflow-hidden rounded-2xl bg-white ring-1 ring-line"
                  style={{ borderTop: `4px solid ${color}` }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 px-4 pt-3" style={{ background: `linear-gradient(180deg, ${color}14, transparent)` }}>
                    <p className="font-semibold text-ink">{g.examName} <span className="text-sm font-normal text-ink-muted">(out of {n2(g.totalMarks)})</span></p>
                    <div className="flex gap-1.5 text-xs font-semibold">
                      <span className="rounded-full px-2.5 py-0.5 text-white" style={{ background: color }}>Latest {n2(latest)}</span>
                      <span className="rounded-full bg-white px-2.5 py-0.5" style={{ color, boxShadow: `inset 0 0 0 1px ${color}55` }}>Best {n2(best)}</span>
                    </div>
                  </div>
                  <div className="px-2 pb-2">
                  <LineChart
                    points={g.points.map((p) => ({ label: p.label, value: p.marks, caption: n2(p.marks) }))}
                    min={0}
                    max={step * 4}
                    ticks={[0, step, step * 2, step * 3, step * 4]}
                    tickFormat={(t) => n2(t)}
                    yTitle="Marks"
                    highlightLast
                    reference={g.cutoffMarks !== null ? { value: g.cutoffMarks, label: `Expected cutoff ${n2(g.cutoffMarks)} (unofficial)` } : undefined}
                    color={color}
                  />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Section>
    ),
    orders: (
        <Section icon={ShoppingBag} title="My orders" testId="dash-orders">
          {data.orders.length === 0 ? (
            <p className="text-ink-muted">No orders yet. Test series you buy will appear here.</p>
          ) : (
            <ul className="space-y-2.5" data-testid="dash-order-list">
              {data.orders.map((o) => (
                <li key={o.id} className="flex items-center gap-3.5 rounded-2xl bg-white/80 p-3 ring-1 ring-line">
                  {o.logos.length ? (
                    <span className="flex shrink-0 items-center" aria-hidden>
                      {o.logos.slice(0, 3).map((l, k) => (
                        <span
                          key={l.src}
                          className={cn("relative flex size-11 items-center justify-center rounded-xl bg-white p-1 shadow-[0_4px_10px_-4px_rgb(2_30_78/.35)] ring-1 ring-line", k > 0 && "-ml-3")}
                          style={{ zIndex: 3 - k }}
                        >
                          <span className="relative size-full">
                            <Image src={l.src} alt="" fill sizes="44px" className="object-contain" />
                          </span>
                        </span>
                      ))}
                      {o.logos.length > 3 && (
                        <span className="-ml-3 flex size-11 items-center justify-center rounded-xl bg-[#eaf3fb] text-xs font-bold text-[#0172c3] ring-1 ring-line">
                          +{o.logos.length - 3}
                        </span>
                      )}
                    </span>
                  ) : (
                    <span
                      className={cn(
                        "inline-flex size-11 shrink-0 items-center justify-center rounded-xl text-white",
                        o.status === "paid" ? "bg-gradient-to-br from-emerald-400 to-green-700" : "bg-slate-400",
                      )}
                    >
                      <Receipt className="size-4" aria-hidden />
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-ink">{o.items.map((i) => i.title).join(", ")}</p>
                    <p className="text-xs text-ink-muted">
                      {dateText(o.paidAt ?? o.createdAt)} · Receipt {o.receipt}
                      {o.testMode && " · Test payment"}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-display font-semibold text-ink tabular-nums">{formatInr(o.amountInr)}</p>
                    <span
                      className={cn(
                        "inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset",
                        o.status === "paid" ? "bg-emerald-50 text-emerald-800 ring-emerald-200" : "bg-slate-100 text-slate-600 ring-slate-200",
                      )}
                    >
                      {o.status === "paid" ? "Paid" : "Not completed"}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Section>
    ),
    profile: (
      <>
      <ProfileCard
        data={data}
        onSaved={(p) => {
          signIn(p);
          setData({ ...data, profile: { ...data.profile, name: p.name, email: p.email } });
        }}
      />
        <Section icon={LifeBuoy} title="Need help?" testId="dash-help">
          <div className="flex flex-wrap gap-2">
            <ButtonLink href="/test-series" variant="primary" size="sm">Buy more test series</ButtonLink>
            <ButtonLink href="/contact" variant="outline" size="sm">Contact support</ButtonLink>
            <ButtonLink href="/mock-tests" variant="ghost" size="sm">All free tests</ButtonLink>
          </div>
        </Section>
      </>
    ),
  };

  return (
    <StudentShell
      tab={tab}
      onTab={setTab}
      name={data.profile.name}
      course={data.profile.course}
      title={tab === "overview" ? `Welcome${isNew ? "" : " back"}, ${first}` : TAB_TITLES[tab]}
      banners={
        <>
      {justPaid && (
        <div className="flex flex-wrap items-center gap-4 rounded-3xl bg-gradient-to-r from-emerald-50 to-sky-50 p-5 ring-1 ring-inset ring-emerald-200" role="status" data-testid="dash-paid">
          <span className="inline-flex size-11 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-green-700 text-white">
            <PartyPopper className="size-6" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-display text-lg font-semibold text-emerald-950">Payment successful. Your test series is unlocked.</p>
            <p className="text-sm text-emerald-900/75">Open My tests in the menu to start it. The receipt is in Orders.</p>
          </div>
        </div>
      )}
      {payNote && (
        <div
          className={cn(
            "flex flex-wrap items-center gap-4 rounded-3xl p-5 ring-1 ring-inset",
            payNote === "failed" ? "bg-rose-50 ring-rose-200" : "bg-amber-50 ring-amber-200",
          )}
          role="status"
          data-testid="dash-payment-note"
        >
          <div className="min-w-0 flex-1">
            <p className={cn("font-display text-lg font-semibold", payNote === "failed" ? "text-rose-950" : "text-amber-950")}>
              {payNote === "failed" ? "Payment did not go through" : "Payment is being confirmed"}
            </p>
            <p className={cn("text-sm", payNote === "failed" ? "text-rose-900/80" : "text-amber-900/80")}>
              {payNote === "failed"
                ? "Your cart is saved, so you can try again from the cart. If money left your account, write to us from the Contact page with the time of payment."
                : "Your bank has sent the payment. Your tests unlock here within a few minutes; refresh this page to check."}
            </p>
          </div>
        </div>
      )}
      {isNew && (
        <div className="gloss-navy flex flex-wrap items-center gap-4 rounded-3xl p-6 text-white" data-testid="dash-get-started">
          <div className="min-w-0 flex-1">
            <p className="font-display text-xl font-semibold">Start with a free mock test</p>
            <p className="text-sm text-ice/85">See the real exam pattern, get your score and a report with worked solutions.</p>
          </div>
          <Button variant="white" onClick={() => setTab("tests")}>See free tests</Button>
        </div>
      )}
        </>
      }
    >
      {views[tab]}
    </StudentShell>
  );
}
