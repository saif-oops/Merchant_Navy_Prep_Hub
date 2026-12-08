"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { BarChart3, FileSpreadsheet, IndianRupee, LayoutDashboard, Newspaper, ShieldAlert, Users } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/primitives";
import { PageLoading } from "@/components/PageLoading";
import type { AdminOverview } from "@/lib/admin-panel-types";
import { cn } from "@/lib/format";
import { api, TestsPanel } from "./AdminApp";
import { ArticlesPanel } from "./ArticlesPanel";
import { OrdersPanel } from "./OrdersPanel";
import { OverviewPanel } from "./OverviewPanel";
import { ResultsPanel } from "./ResultsPanel";
import { StudentsPanel } from "./StudentsPanel";

const TABS = [
  { key: "overview", label: "Overview", icon: LayoutDashboard },
  { key: "tests", label: "Tests", icon: FileSpreadsheet },
  { key: "students", label: "Students", icon: Users },
  { key: "orders", label: "Orders", icon: IndianRupee },
  { key: "results", label: "Results", icon: BarChart3 },
  { key: "articles", label: "Updates & blog", icon: Newspaper },
] as const;
type Tab = (typeof TABS)[number]["key"];

/** /admin: one page with tabs. The overview call also checks that the visitor is an admin. */
export function AdminShell() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const tab: Tab = TABS.find((t) => t.key === params.get("tab"))?.key ?? "overview";
  const [access, setAccess] = useState<"checking" | "ok" | "denied" | "error">("checking");
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [loadNo, setLoadNo] = useState(0);

  useEffect(() => {
    let cancelled = false;
    void api<AdminOverview>("/api/admin/overview").then((r) => {
      if (cancelled) return;
      if (r.ok) {
        setOverview(r.value);
        setAccess("ok");
      } else if (r.status === 401) window.location.replace(`/login?next=${encodeURIComponent("/admin")}`);
      else setAccess(r.status === 404 ? "denied" : "error");
    });
    return () => {
      cancelled = true;
    };
  }, [loadNo]);

  const go = (key: Tab) => {
    router.replace(key === "overview" ? pathname : `${pathname}?tab=${key}`, { scroll: false });
    if (key === "overview") setLoadNo((n) => n + 1);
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

  return (
    <Container className="space-y-6 pt-32 pb-20 sm:pt-36">
      <div>
        <h1 className="font-display text-3xl font-semibold text-ink sm:text-4xl">Admin</h1>
        <p className="mt-1 text-sm text-ink-muted">Tests, students, payments, results and site articles.</p>
      </div>

      <nav aria-label="Admin sections" className="-mx-4 overflow-x-auto px-4">
        <ul className="flex w-max gap-2 rounded-full bg-white/70 p-1.5 ring-1 ring-line">
          {TABS.map(({ key, label, icon: Icon }) => (
            <li key={key}>
              <button
                type="button"
                onClick={() => go(key)}
                aria-current={tab === key ? "page" : undefined}
                className={cn(
                  "flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-colors",
                  tab === key ? "gloss-brand text-white" : "text-ink-muted hover:bg-ice hover:text-ink",
                )}
              >
                <Icon className="size-4" aria-hidden />
                {label}
              </button>
            </li>
          ))}
        </ul>
      </nav>

      {tab === "overview" && overview && <OverviewPanel data={overview} onGo={go} />}
      {tab === "tests" && <TestsPanel />}
      {tab === "students" && <StudentsPanel />}
      {tab === "orders" && <OrdersPanel />}
      {tab === "results" && <ResultsPanel />}
      {tab === "articles" && <ArticlesPanel />}
    </Container>
  );
}
