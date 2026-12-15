"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BarChart3, BookOpen, ChartNoAxesColumn, FileText, Gift, LayoutDashboard, LogOut, Receipt, ShoppingBag, UserRound } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { IxTabs } from "@/components/insights/Insights";
import type { StudentTab } from "./StudentOverview";

const TABS: { key: StudentTab; label: string; icon: typeof BookOpen }[] = [
  { key: "overview", label: "Overview", icon: LayoutDashboard },
  { key: "tests", label: "My tests", icon: BookOpen },
  { key: "reports", label: "Reports", icon: FileText },
  { key: "progress", label: "Progress", icon: BarChart3 },
  { key: "orders", label: "Orders", icon: Receipt },
  { key: "profile", label: "Profile", icon: UserRound },
];

const SUBTITLES: Record<StudentTab, string> = {
  overview: "Your scores, subjects and tests at a glance",
  tests: "Every test you can take, free and paid",
  reports: "A full report for every test you have submitted",
  progress: "Your marks over time for each exam",
  orders: "Payments and receipts",
  profile: "Your details and help",
};

/** Student dashboard frame: a glass pill tab bar, the page title, and the chosen section. */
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
  const menuRef = useRef<HTMLDivElement>(null);
  const initials = name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();

  useEffect(() => {
    if (!menuOpen) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !menuRef.current?.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [menuOpen]);

  return (
    <div className="ix-page relative overflow-clip">
      <div className="relative mx-auto max-w-[1180px] px-4 pt-28 pb-16 sm:px-6 sm:pt-32">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="flex size-[30px] items-center justify-center rounded-[10px] bg-gradient-to-br from-[#2b93de] to-[#0a5fae] text-white shadow-[inset_0_1px_1px_rgb(255_255_255/.6),0_8px_18px_-8px_#0172c3]">
              <ChartNoAxesColumn className="size-4" strokeWidth={2.2} aria-hidden />
            </span>
            <span className="text-[15px] font-extrabold tracking-[-0.01em] text-[#0e1f2a]">My dashboard</span>
          </div>

          <div className="order-3 w-full min-w-0 md:order-none md:w-auto">
            <IxTabs items={TABS} value={tab} onChange={onTab} label="Dashboard sections" />
          </div>

          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              aria-label={`Account menu for ${name}`}
              className="ix-glass flex size-10 items-center justify-center rounded-full text-sm font-bold text-[#0172c3]"
            >
              {initials}
            </button>
            {menuOpen && (
              <div role="menu" className="ix-glass absolute right-0 z-30 mt-2 w-60 rounded-2xl p-1.5" style={{ background: "rgb(255 255 255 / .86)" }}>
                <div className="px-3 py-2.5">
                  <p className="truncate text-sm font-bold text-[#0e1f2a]">{name}</p>
                  <p className="ix-muted truncate text-xs">{course}</p>
                </div>
                <Link role="menuitem" href="/mock-tests" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-[#0e1f2a] hover:bg-white/80">
                  <Gift className="size-4 text-[#0172c3]" aria-hidden /> Free tests
                </Link>
                <Link role="menuitem" href="/test-series" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-[#0e1f2a] hover:bg-white/80">
                  <ShoppingBag className="size-4 text-[#0172c3]" aria-hidden /> Buy test series
                </Link>
                <button
                  role="menuitem"
                  type="button"
                  onClick={() => void signOut().then((ok) => ok && router.push("/"))}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-[#0e1f2a] hover:bg-white/80"
                >
                  <LogOut className="size-4 text-[#0172c3]" aria-hidden /> Log out
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="mt-7 mb-5">
          <h1 className="text-[22px] font-bold tracking-[-0.01em] text-[#0e1f2a] sm:text-[26px]" data-testid="dash-welcome">
            {title}
          </h1>
          <p className="ix-muted mt-0.5 text-[13px]">{SUBTITLES[tab]}</p>
        </div>

        <div className="flex flex-col gap-4">
          {banners}
          {children}
        </div>
      </div>
    </div>
  );
}
