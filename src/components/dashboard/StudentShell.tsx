"use client";

import { useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BarChart3, BookOpen, FileText, Gift, LayoutDashboard, LogOut, Menu, Receipt, ShoppingBag, UserRound, X } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { cn } from "@/lib/format";
import type { StudentTab } from "./StudentOverview";

const TABS: { key: StudentTab; label: string; icon: typeof BookOpen }[] = [
  { key: "overview", label: "Overview", icon: LayoutDashboard },
  { key: "tests", label: "My tests", icon: BookOpen },
  { key: "reports", label: "Reports", icon: FileText },
  { key: "progress", label: "Progress", icon: BarChart3 },
  { key: "orders", label: "Orders", icon: Receipt },
  { key: "profile", label: "Profile & help", icon: UserRound },
];

const linkClass = "flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-left text-sm font-semibold text-[#33506f] transition-colors hover:bg-white/60 hover:text-ink";

/** Student dashboard frame: glass sidebar with the logo and the student's name (a Menu button on phones), and the chosen section. */
export function StudentShell({
  tab,
  onTab,
  name,
  course,
  title,
  banners,
  children,
}: {
  tab: StudentTab;
  onTab: (t: StudentTab) => void;
  name: string;
  course: string;
  title: string;
  banners?: ReactNode;
  children: ReactNode;
}) {
  const router = useRouter();
  const { signOut } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const initials = name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  const pick = (t: StudentTab) => {
    onTab(t);
    setMenuOpen(false);
  };

  const sidebar = (
    <aside className="lg-glass flex flex-col gap-1 rounded-[30px] px-3.5 py-5" aria-label="Dashboard sections">
      <Link href="/" aria-label="Merchant Navy Prep Hub home" className="block px-2 pb-3">
        <Image src="/brand/logo.png" alt="Merchant Navy Prep Hub" width={180} height={51} sizes="180px" className="h-auto w-[180px]" />
      </Link>
      <nav className="mt-2 flex flex-col gap-1">
        {TABS.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            onClick={() => pick(key)}
            aria-current={tab === key ? "page" : undefined}
            className={cn(
              "flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-left text-sm font-semibold transition-colors",
              tab === key ? "lg-gloss" : "text-[#33506f] hover:bg-white/60 hover:text-ink",
            )}
            data-testid={`dash-tab-${key}`}
          >
            <Icon className="size-[18px]" strokeWidth={2} aria-hidden />
            {label}
          </button>
        ))}
      </nav>
      <div className="mt-4 flex flex-col gap-1 border-t border-white/70 pt-4">
        <Link href="/mock-tests" className={linkClass}>
          <Gift className="size-[18px]" strokeWidth={2} aria-hidden /> Free tests
        </Link>
        <Link href="/test-series" className={linkClass}>
          <ShoppingBag className="size-[18px]" strokeWidth={2} aria-hidden /> Buy test series
        </Link>
      </div>
      <div className="mt-4 flex items-center gap-2.5 rounded-2xl bg-white/55 p-2.5 shadow-[inset_0_1px_0_rgb(255_255_255/.9)]">
        <span className="lg-gloss flex size-10 shrink-0 items-center justify-center rounded-full text-sm font-bold" aria-hidden>
          {initials}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-ink">{name}</p>
          <p className="truncate text-xs text-ink-muted">{course}</p>
        </div>
        <button
          type="button"
          onClick={() => void signOut().then((ok) => ok && router.push("/"))}
          className="flex size-9 shrink-0 items-center justify-center rounded-full text-[#33506f] hover:bg-white hover:text-ink"
          aria-label="Log out"
          title="Log out"
        >
          <LogOut className="size-[18px]" strokeWidth={2} aria-hidden />
        </button>
      </div>
    </aside>
  );

  return (
    <div className="relative overflow-clip bg-gradient-to-b from-white via-[#f4f9fe] to-[#eaf3fb]">
      <div className="pointer-events-none absolute inset-0" aria-hidden>
        <div className="absolute -top-40 -right-20 size-[520px] rounded-full opacity-45 blur-[40px]" style={{ background: "radial-gradient(circle at 35% 35%, #4fb4ff, #0172c3 60%, transparent 72%)" }} />
        <div className="absolute top-[420px] left-[38%] size-[440px] rounded-full opacity-40 blur-[40px]" style={{ background: "radial-gradient(circle, #72a6cb, transparent 70%)" }} />
        <div className="absolute -bottom-32 -left-24 size-[420px] rounded-full opacity-35 blur-[40px]" style={{ background: "radial-gradient(circle, #2b93de, transparent 70%)" }} />
      </div>

      <div className="relative mx-auto flex max-w-[1480px] gap-6 px-3 pt-28 pb-16 sm:px-5 sm:pt-32">
        <div className="hidden w-[240px] shrink-0 lg:block">
          <div className="sticky top-28">{sidebar}</div>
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
          <h1 className="sr-only" data-testid="dash-welcome">
            {title}
          </h1>
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            className="lg-glass flex items-center gap-2 self-start rounded-full py-2 pr-4 pl-3 text-sm font-semibold text-ink lg:hidden"
            aria-label="Open dashboard menu"
          >
            <Menu className="size-5" strokeWidth={2} aria-hidden /> Menu
          </button>
          {banners}
          {children}
        </main>
      </div>
    </div>
  );
}
