"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BarChart3,
  BookOpen,
  FileText,
  Gift,
  LayoutDashboard,
  LogOut,
  Receipt,
  ShoppingBag,
  UserRound,
} from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { IxFrost, IxTabs } from "@/components/insights/Insights";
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
  const [frost, setFrost] = useState(0.35);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const initials = name
    .split(/\s+/)
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  useEffect(() => {
    if (!menuOpen) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent) {
        if (e.key !== "Escape") return;
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      } else if (!menuRef.current?.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [menuOpen]);

  return (
    <div
      className="ix-page relative"
      style={{ ["--frost" as string]: frost }}
    >
      <div className="ix-bg" aria-hidden />
      <div className="relative z-[1] mx-auto max-w-[1180px] px-4 pt-6 pb-16 sm:px-6 sm:pt-8">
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

          <div className="order-3 w-full min-w-0 md:order-none md:w-auto">
            <IxTabs
              items={TABS}
              value={tab}
              onChange={onTab}
              label="Dashboard sections"
            />
          </div>

          <div className="flex items-center gap-2">
            <IxFrost value={frost} onChange={setFrost} />
            <div className="relative" ref={menuRef}>
              {/* A disclosure (button + plain list of links), not an ARIA menu, so Tab moves through the items. */}
              <button
                ref={menuButtonRef}
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                aria-expanded={menuOpen}
                aria-controls="account-menu"
                aria-label={`Account menu for ${name}`}
                className="ix-glass flex size-10 items-center justify-center rounded-full text-sm font-bold text-[#0172c3]"
              >
                {initials}
              </button>
              {menuOpen && (
                <div
                  id="account-menu"
                  className="ix-glass absolute right-0 z-30 mt-2 w-60 rounded-2xl p-1.5"
                  style={{ background: "rgb(255 255 255 / .86)" }}
                >
                  <div className="px-3 py-2.5">
                    <p className="truncate text-sm font-bold text-[#0e1f2a]">
                      {name}
                    </p>
                    <p className="ix-muted truncate text-xs">{course}</p>
                  </div>
                  <Link
                    href="/mock-tests"
                    className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-[#0e1f2a] hover:bg-white/80"
                  >
                    <Gift className="size-4 text-[#0172c3]" aria-hidden /> Free
                    tests
                  </Link>
                  <Link
                    href="/test-series"
                    className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-[#0e1f2a] hover:bg-white/80"
                  >
                    <ShoppingBag
                      className="size-4 text-[#0172c3]"
                      aria-hidden
                    />{" "}
                    Buy test series
                  </Link>
                  <button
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
          <div className="mb-5">
            <h1
              className="text-[22px] font-bold tracking-[-0.01em] text-[#0e1f2a] sm:text-[26px]"
              data-testid="dash-welcome"
            >
              {title}
            </h1>
            <p className="ix-muted mt-0.5 text-[13px]">{SUBTITLES[tab]}</p>
          </div>

          <div key={tab} className="ix-stagger flex flex-col gap-4">
            {banners}
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
