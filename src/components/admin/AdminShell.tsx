"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Anchor,
  BarChart3,
  ExternalLink,
  FileSpreadsheet,
  IndianRupee,
  LayoutDashboard,
  LogOut,
  Menu,
  Newspaper,
  RefreshCw,
  Search,
  ShieldAlert,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/primitives";
import { PageLoading } from "@/components/PageLoading";
import type { AdminOverview, AdminRange } from "@/lib/admin-panel-types";
import { cn } from "@/lib/format";
import { api, TestsPanel } from "./AdminApp";
import { ArticlesPanel } from "./ArticlesPanel";
import { OrdersPanel } from "./OrdersPanel";
import { OverviewPanel } from "./OverviewPanel";
import { ResultsPanel } from "./ResultsPanel";
import { StudentsPanel } from "./StudentsPanel";
import { glass } from "./admin-ui";

const GROUPS = [
  {
    name: "Main",
    tabs: [
      { key: "overview", label: "Dashboard", icon: LayoutDashboard },
      { key: "tests", label: "Tests", icon: FileSpreadsheet },
      { key: "results", label: "Results", icon: BarChart3 },
    ],
  },
  {
    name: "Leads",
    tabs: [
      { key: "students", label: "Students", icon: Users },
      { key: "orders", label: "Orders", icon: IndianRupee },
    ],
  },
  { name: "Website", tabs: [{ key: "articles", label: "Updates & blog", icon: Newspaper }] },
] as const;
type Tab = (typeof GROUPS)[number]["tabs"][number]["key"];
const TAB_KEYS = GROUPS.flatMap((g) => g.tabs.map((t) => t.key)) as Tab[];
const TITLES: Record<Tab, string> = { overview: "Dashboard", tests: "Mock tests", results: "Results", students: "Students", orders: "Orders", articles: "Updates & blog" };

const RANGES: { key: AdminRange; label: string }[] = [
  { key: "today", label: "Today" },
  { key: "week", label: "7 days" },
  { key: "month", label: "This month" },
  { key: "all", label: "All time" },
];

const today = () =>
  new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date());

/** /admin: glass sidebar, a top bar with search and period, and the chosen section. */
export function AdminShell() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const { user, signOut } = useAuth();
  const tab: Tab = TAB_KEYS.find((t) => t === params.get("tab")) ?? "overview";
  const range: AdminRange = RANGES.find((r) => r.key === params.get("range"))?.key ?? "month";
  const studentQuery = params.get("q") ?? "";

  const [access, setAccess] = useState<"checking" | "ok" | "denied" | "error">("checking");
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadNo, setLoadNo] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [search, setSearch] = useState(studentQuery);

  useEffect(() => {
    let cancelled = false;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- shows the spinner on the refresh button while the numbers load
    setLoading(true);
    void api<AdminOverview>(`/api/admin/overview?range=${range}`).then((r) => {
      if (cancelled) return;
      setLoading(false);
      if (r.ok) {
        setOverview(r.value);
        setAccess("ok");
      } else if (r.status === 401) window.location.replace(`/login?next=${encodeURIComponent("/admin")}`);
      else setAccess((a) => (a === "ok" ? a : r.status === 404 ? "denied" : "error"));
    });
    return () => {
      cancelled = true;
    };
  }, [range, loadNo]);

  const go = useCallback(
    (next: Tab, extra?: Record<string, string>) => {
      const q = new URLSearchParams();
      if (next !== "overview") q.set("tab", next);
      if (range !== "month") q.set("range", range);
      for (const [k, v] of Object.entries(extra ?? {})) if (v) q.set(k, v);
      router.replace(q.size ? `${pathname}?${q}` : pathname, { scroll: false });
      setMenuOpen(false);
    },
    [pathname, range, router],
  );

  const setRange = (r: AdminRange) => {
    const q = new URLSearchParams(params.toString());
    if (r === "month") q.delete("range");
    else q.set("range", r);
    router.replace(q.size ? `${pathname}?${q}` : pathname, { scroll: false });
  };

  if (access === "checking") return <PageLoading />;
  if (access !== "ok") {
    return (
      <Container className="pt-40 pb-24 text-center">
        <ShieldAlert className="mx-auto size-10 text-steel" aria-hidden />
        <h1 className="mt-3 font-display text-3xl font-semibold text-ink">{access === "denied" ? "Page not found" : "Could not load the admin page"}</h1>
        <p className="mt-2 text-ink-muted">
          {access === "denied" ? "This page is only for the site's administrators. Log in with an admin number." : "Check your internet and reload the page."}
        </p>
        <ButtonLink href="/" className="mt-6">
          Back to home
        </ButtonLink>
      </Container>
    );
  }

  const first = user?.name.trim().split(/\s+/)[0] ?? "Admin";
  const initials = (user?.name ?? "A").split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();

  const sidebar = (
    <aside className={cn(glass, "flex flex-col gap-1 rounded-[30px] px-3.5 py-5")} aria-label="Admin sections">
      <div className="flex items-center gap-2.5 px-2.5 pb-3">
        <span className="lg-gloss flex size-[42px] items-center justify-center rounded-[14px]">
          <Anchor className="size-5" aria-hidden />
        </span>
        <div>
          <p className="font-display text-base leading-tight font-bold text-ink">Merchant Navy</p>
          <p className="text-xs text-ink-muted">Prep Hub · Admin</p>
        </div>
      </div>
      <nav className="flex flex-col gap-1">
        {GROUPS.map((g) => (
          <div key={g.name} className="flex flex-col gap-1">
            <p className="mx-3.5 mt-4 mb-1 text-xs font-semibold text-ink-muted">{g.name}</p>
            {g.tabs.map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                type="button"
                onClick={() => go(key)}
                aria-current={tab === key ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-left text-sm font-semibold transition-colors",
                  tab === key ? "lg-gloss" : "text-[#33506f] hover:bg-white/50 hover:text-ink",
                )}
              >
                <Icon className="size-[18px]" aria-hidden />
                {label}
              </button>
            ))}
          </div>
        ))}
      </nav>
      <div className="mt-auto flex flex-col gap-1 pt-6">
        <Link href="/" target="_blank" className="flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-semibold text-[#33506f] hover:bg-white/50 hover:text-ink">
          <ExternalLink className="size-[18px]" aria-hidden /> View website
        </Link>
        <button
          type="button"
          onClick={() => void signOut().then((ok) => ok && router.push("/"))}
          className="flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-left text-sm font-semibold text-[#33506f] hover:bg-white/50 hover:text-ink"
        >
          <LogOut className="size-[18px]" aria-hidden /> Log out
        </button>
      </div>
    </aside>
  );

  return (
    <div className="relative overflow-hidden bg-gradient-to-b from-white via-[#f4f9fe] to-[#eaf3fb]">
      {/* Soft logo-blue light behind the glass */}
      <div className="pointer-events-none absolute inset-0" aria-hidden>
        <div className="absolute -top-40 -right-20 size-[520px] rounded-full opacity-45 blur-[40px]" style={{ background: "radial-gradient(circle at 35% 35%, #4fb4ff, #0172c3 60%, transparent 72%)" }} />
        <div className="absolute top-[420px] left-[38%] size-[440px] rounded-full opacity-40 blur-[40px]" style={{ background: "radial-gradient(circle, #72a6cb, transparent 70%)" }} />
        <div className="absolute -bottom-32 -left-24 size-[420px] rounded-full opacity-35 blur-[40px]" style={{ background: "radial-gradient(circle, #2b93de, transparent 70%)" }} />
        <div className="absolute right-[6%] bottom-20 size-[300px] rounded-full opacity-20 blur-[40px]" style={{ background: "radial-gradient(circle, #164f88, transparent 70%)" }} />
      </div>

      <div className="relative mx-auto flex max-w-[1480px] gap-6 px-3 pt-28 pb-16 sm:px-5 sm:pt-32">
        {/* Large screens: sidebar on the left. Phones and tablets: it opens from the Menu button. */}
        <div className="hidden w-[250px] shrink-0 lg:block">
          <div className="sticky top-28 flex min-h-[calc(100vh-9rem)] flex-col">{sidebar}</div>
        </div>
        {menuOpen && (
          <div className="fixed inset-0 z-[75] bg-navy/30 backdrop-blur-sm lg:hidden" onClick={() => setMenuOpen(false)}>
            <div className="h-full w-[min(290px,85vw)] p-3" onClick={(e) => e.stopPropagation()}>
              <div className="flex h-full flex-col">
                <button type="button" onClick={() => setMenuOpen(false)} className="mb-2 ml-auto flex size-10 items-center justify-center rounded-full bg-white/80" aria-label="Close menu">
                  <X className="size-5" aria-hidden />
                </button>
                {sidebar}
              </div>
            </div>
          </div>
        )}

        <main className="flex min-w-0 flex-1 flex-col gap-5">
          <header className={cn(glass, "flex flex-wrap items-center gap-3 rounded-3xl p-3")}>
            <button type="button" onClick={() => setMenuOpen(true)} className="lg-well flex size-11 items-center justify-center rounded-full lg:hidden" aria-label="Open admin menu">
              <Menu className="size-5 text-ink" aria-hidden />
            </button>
            <form
              className="lg-well flex min-w-[200px] flex-[1_1_260px] items-center gap-2 rounded-full px-4 py-2.5"
              onSubmit={(e) => {
                e.preventDefault();
                go("students", { q: search.trim() });
              }}
              role="search"
            >
              <Search className="size-4 shrink-0 text-ink-muted" aria-hidden />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Search students by name, phone or email"
                placeholder="Search student, phone or email"
                className="w-full bg-transparent text-sm text-ink outline-none placeholder:text-ink-muted"
              />
            </form>
            {tab === "overview" && (
              <div role="group" aria-label="Period" className="lg-well flex gap-1 rounded-full p-1">
                {RANGES.map((r) => (
                  <button
                    key={r.key}
                    type="button"
                    onClick={() => setRange(r.key)}
                    aria-pressed={range === r.key}
                    className={cn("rounded-full px-3.5 py-2 text-[13px] font-semibold", range === r.key ? "lg-gloss" : "text-[#33506f] hover:text-ink")}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            )}
            <button
              type="button"
              onClick={() => setLoadNo((n) => n + 1)}
              className={cn(glass, "flex size-11 items-center justify-center rounded-full")}
              aria-label="Refresh the numbers"
            >
              <RefreshCw className={cn("size-[18px] text-brand", loading && "animate-spin")} aria-hidden />
            </button>
            <div className="flex items-center gap-2.5 pl-1">
              <span className="lg-gloss flex size-[42px] items-center justify-center rounded-full text-sm font-bold" aria-hidden>
                {initials}
              </span>
              <div className="hidden sm:block">
                <p className="text-sm font-semibold text-ink">{user?.name ?? "Admin"}</p>
                <p className="text-xs text-ink-muted">Admin</p>
              </div>
            </div>
          </header>

          <div>
            <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-[34px]">{tab === "overview" ? `Welcome back, ${first}` : TITLES[tab]}</h1>
            <p className="mt-1 text-[15px] text-[#33506f]">{today()}</p>
          </div>

          {tab === "overview" && overview && <OverviewPanel data={overview} onGo={(t) => go(t)} />}
          {tab === "tests" && <TestsPanel />}
          {tab === "students" && <StudentsPanel key={studentQuery} initialQuery={studentQuery} />}
          {tab === "orders" && <OrdersPanel />}
          {tab === "results" && <ResultsPanel />}
          {tab === "articles" && <ArticlesPanel />}
        </main>
      </div>
    </div>
  );
}
