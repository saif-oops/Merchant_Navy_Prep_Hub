"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  BarChart3,
  ExternalLink,
  FileSpreadsheet,
  IndianRupee,
  LayoutDashboard,
  LogOut,
  Newspaper,
  RefreshCw,
  Search,
  ShieldAlert,
  Users,
} from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { ButtonLink } from "@/components/ui/Button";
import { IxFrost, IxSeg, IxTabs } from "@/components/insights/Insights";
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
  {
    name: "Website",
    tabs: [{ key: "articles", label: "Updates & blog", icon: Newspaper }],
  },
] as const;
type Tab = (typeof GROUPS)[number]["tabs"][number]["key"];
const TAB_KEYS = GROUPS.flatMap((g) => g.tabs.map((t) => t.key)) as Tab[];

const RANGES: { key: AdminRange; label: string }[] = [
  { key: "today", label: "Today" },
  { key: "week", label: "7 days" },
  { key: "month", label: "This month" },
  { key: "all", label: "All time" },
];

const today = () =>
  new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());

/** /admin: glass pill tabs on top, the page title with search and period, and the chosen section. */
export function AdminShell() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const { user, signOut } = useAuth();
  const tab: Tab = TAB_KEYS.find((t) => t === params.get("tab")) ?? "overview";
  const range: AdminRange =
    RANGES.find((r) => r.key === params.get("range"))?.key ?? "month";
  const studentQuery = params.get("q") ?? "";

  const [access, setAccess] = useState<"checking" | "ok" | "denied" | "error">(
    "checking",
  );
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadNo, setLoadNo] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [frost, setFrost] = useState(0.35);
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
      } else if (r.status === 401)
        window.location.replace(`/login?next=${encodeURIComponent("/admin")}`);
      else
        setAccess((a) =>
          a === "ok" ? a : r.status === 404 ? "denied" : "error",
        );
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
        <h1 className="mt-3 font-display text-3xl font-semibold text-ink">
          {access === "denied"
            ? "Page not found"
            : "Could not load the admin page"}
        </h1>
        <p className="mt-2 text-ink-muted">
          {access === "denied"
            ? "This page is only for the site's administrators. Log in with an admin number."
            : "Check your internet and reload the page."}
        </p>
        <ButtonLink href="/" className="mt-6">
          Back to home
        </ButtonLink>
      </Container>
    );
  }

  const first = user?.name.trim().split(/\s+/)[0] ?? "Admin";
  const initials = (user?.name ?? "A")
    .split(/\s+/)
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const tabItems = GROUPS.flatMap((g) =>
    g.tabs.map((t) => ({ key: t.key as Tab, label: t.label, icon: t.icon })),
  );

  return (
    <div
      className="ix-page relative overflow-clip"
      style={{ ["--frost" as string]: frost }}
    >
      <div className="ix-bg" aria-hidden />
      <div className="relative z-[1] mx-auto max-w-[1240px] px-4 pt-6 pb-16 sm:px-6 sm:pt-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link
            href="/"
            aria-label="Merchant Navy Prep Hub home"
            className="ix-glass flex items-center rounded-full py-1.5 pr-4 pl-2"
          >
            <Image
              src="/brand/logo.png"
              alt="Merchant Navy Prep Hub"
              width={142}
              height={40}
              sizes="142px"
              priority
              className="h-10 w-auto"
            />
          </Link>

          <div className="order-3 w-full min-w-0 lg:order-none lg:w-auto">
            <IxTabs
              items={tabItems}
              value={tab}
              onChange={(k) => go(k)}
              label="Admin sections"
            />
          </div>

          <div className="flex items-center gap-2">
            <IxFrost value={frost} onChange={setFrost} />
            <button
              type="button"
              onClick={() => setLoadNo((n) => n + 1)}
              className="ix-glass flex size-10 items-center justify-center rounded-full"
              aria-label="Refresh the numbers"
            >
              <RefreshCw
                className={cn(
                  "size-4 text-[#0172c3]",
                  loading && "animate-spin",
                )}
                aria-hidden
              />
            </button>
            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                aria-label="Admin account menu"
                className="ix-glass flex size-10 items-center justify-center rounded-full text-sm font-bold text-[#0172c3]"
              >
                {initials}
              </button>
              {menuOpen && (
                <div
                  role="menu"
                  className="ix-glass absolute right-0 z-30 mt-2 w-56 rounded-2xl p-1.5"
                  style={{ background: "rgb(255 255 255 / .86)" }}
                >
                  <div className="px-3 py-2.5">
                    <p className="truncate text-sm font-bold text-[#0e1f2a]">
                      {user?.name ?? "Admin"}
                    </p>
                    <p className="ix-muted text-xs">Admin</p>
                  </div>
                  <Link
                    role="menuitem"
                    href="/"
                    target="_blank"
                    className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-[#0e1f2a] hover:bg-white/80"
                  >
                    <ExternalLink
                      className="size-4 text-[#0172c3]"
                      aria-hidden
                    />{" "}
                    View website
                  </Link>
                  <button
                    role="menuitem"
                    type="button"
                    onClick={() =>
                      void signOut().then((ok) => ok && router.push("/"))
                    }
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-[#0e1f2a] hover:bg-white/80"
                  >
                    <LogOut className="size-4 text-[#0172c3]" aria-hidden /> Log
                    out
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="ix-glass ix-panel mt-6">
          {tab === "overview" ? (
            <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
              <div>
                <h1 className="text-[22px] font-bold tracking-[-0.01em] text-[#0e1f2a] sm:text-[26px]">
                  Welcome back, {first}
                </h1>
                <p className="ix-muted mt-0.5 text-[13px]">{today()}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2 md:flex-nowrap">
                <form
                  className="ix-glass flex h-12 w-full items-center gap-2 rounded-full px-4 md:w-[270px] md:shrink-0"
                  onSubmit={(e) => {
                    e.preventDefault();
                    go("students", { q: search.trim() });
                  }}
                  role="search"
                >
                  <Search className="ix-muted size-4 shrink-0" aria-hidden />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    aria-label="Search students by name, phone or email"
                    placeholder="Search students"
                    className="w-full bg-transparent text-sm text-[#0e1f2a] outline-none placeholder:text-[rgba(14,31,42,.46)]"
                  />
                </form>
                <IxSeg
                  items={RANGES}
                  value={range}
                  onChange={setRange}
                  label="Period"
                  className="h-12 shrink-0"
                />
              </div>
            </div>
          ) : null}

          <div key={tab} className="ix-stagger flex flex-col gap-4">
            {tab === "overview" && overview && (
              <OverviewPanel data={overview} onGo={(t) => go(t)} />
            )}
            {tab === "tests" && <TestsPanel />}
            {tab === "students" && (
              <StudentsPanel key={studentQuery} initialQuery={studentQuery} />
            )}
            {tab === "orders" && <OrdersPanel />}
            {tab === "results" && <ResultsPanel />}
            {tab === "articles" && <ArticlesPanel />}
          </div>
        </div>
      </div>
    </div>
  );
}
