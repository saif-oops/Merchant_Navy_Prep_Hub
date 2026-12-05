import Image from "next/image";
import type { ReactNode } from "react";
import { cn } from "@/lib/format";
import { CircleCheck, ClipboardCheck, Clock, Ship } from "lucide-react";

export const n2 = (n: number) => n.toLocaleString("en-IN", { maximumFractionDigits: 2 });

/** "55 min" for long tests, "2m 05s" for short ones. */

export function duration(seconds: number, longTest: boolean): string {
  const s = Math.max(0, Math.round(seconds));
  if (longTest) return `${Math.round(s / 60)} min`;
  const m = Math.floor(s / 60);
  return m ? `${m}m ${String(s % 60).padStart(2, "0")}s` : `${s}s`;
}

/* ---------------- page frame ---------------- */

export function Sheet({ page, of, badge, children }: { page: number; of: number; badge: string; children: ReactNode }) {
  return (
    <section className="report-sheet relative overflow-hidden rounded-[28px] bg-white shadow-[0_30px_60px_-30px_rgb(2_30_78/0.45)] ring-1 ring-line" data-testid={`report-page-${page}`}>
      <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-[radial-gradient(60%_100%_at_0%_0%,rgb(114_166_203/0.28),transparent_70%),radial-gradient(50%_100%_at_100%_0%,rgb(1_114_195/0.14),transparent_70%)]" />
      <div className="relative px-5 pt-6 pb-36 sm:px-10 sm:pt-8">
        <header className="text-center">
          <div className="flex items-center justify-center gap-4">
            <span className="hidden h-px flex-1 bg-gradient-to-r from-transparent to-navy/60 sm:block" />
            <Image src="/brand/logo.png" alt="Merchant Navy Prep Hub" width={200} height={73} className="h-12 w-auto sm:h-14" />
            <span className="hidden h-px flex-1 bg-gradient-to-l from-transparent to-navy/60 sm:block" />
          </div>
          <h2 className="mt-4 flex items-center justify-center gap-3 font-display text-2xl font-bold text-ink sm:text-4xl">
            <ClipboardCheck className="size-8 text-steel sm:size-10" aria-hidden />
            Mock Test Performance Report
          </h2>
          <p className="mx-auto mt-3 inline-block rounded-full border border-amber-300 bg-gradient-to-b from-amber-50 to-amber-100 px-5 py-1 text-xs font-bold tracking-wide text-navy uppercase sm:text-sm">
            {badge}
          </p>
        </header>
        <div className="mt-8 space-y-8">{children}</div>
      </div>
      <Footer page={page} of={of} />
    </section>
  );
}

export function Footer({ page, of }: { page: number; of: number }) {
  return (
    <div className="absolute inset-x-0 bottom-0 h-28">
      <svg viewBox="0 0 1000 120" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
        <path d="M0,70 C160,40 320,95 500,70 C680,45 840,95 1000,62 L1000,120 L0,120 Z" fill="#72A6CB" opacity="0.45" />
        <path d="M0,88 C180,60 340,112 520,86 C700,60 860,110 1000,82 L1000,120 L0,120 Z" fill="#0172C3" opacity="0.85" />
        <path d="M0,104 C200,86 380,122 560,102 C740,84 880,120 1000,100 L1000,120 L0,120 Z" fill="#021E4E" />
      </svg>
      <Ship className="absolute bottom-12 left-1/2 size-10 -translate-x-1/2 text-white/90" aria-hidden />
      <p className="absolute right-5 bottom-4 rounded-full bg-navy px-4 py-1.5 text-sm font-semibold text-white ring-2 ring-white/70">
        Page {page} of {of}
      </p>
    </div>
  );
}

export function Band({ icon: Icon, children, aside }: { icon: typeof Clock; children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <h3
        className="gloss-navy flex items-center gap-3 py-2.5 pr-12 pl-4 font-display text-lg font-semibold text-white sm:text-xl"
        style={{ clipPath: "polygon(0 0, 100% 0, calc(100% - 26px) 100%, 0 100%)", borderRadius: "14px 0 0 14px" }}
      >
        <Icon className="size-5 sm:size-6" aria-hidden />
        {children}
      </h3>
      <span className="h-0.5 min-w-8 flex-1 bg-gradient-to-r from-brand/50 to-transparent" />
      {aside}
    </div>
  );
}

export function Table({ head, children, className }: { head: ReactNode[]; children: ReactNode; className?: string }) {
  return (
    <div className={cn("overflow-x-auto rounded-2xl ring-1 ring-line", className)}>
      <table className="w-full text-sm sm:min-w-[420px]">
        <thead>
          <tr className="gloss-navy text-white">
            {head.map((h, i) => (
              <th key={i} className={cn("px-2 py-2.5 font-semibold sm:px-3", i === 0 ? "text-left" : "text-center")}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

export const td = "border-t border-line px-2 py-2 text-center sm:px-3";

export const tdFirst = "border-t border-line px-2 py-2 text-left font-semibold text-ink sm:px-3";

/* ---------------- page 1 ---------------- */

export function StatCard({ icon: Icon, label, value, note, testId }: { icon: typeof Clock; label: string; value: ReactNode; note?: string; testId: string }) {
  return (
    <div className="overflow-hidden rounded-2xl ring-1 ring-line">
      <p className="gloss-navy flex items-center justify-center gap-2 py-2 text-sm font-semibold text-white">
        <Icon className="size-4" aria-hidden />
        {label}
      </p>
      <div className="bg-gradient-to-b from-white to-ice px-3 py-4 text-center">
        <p className="font-display text-2xl font-bold text-ink sm:text-3xl" data-testid={testId}>{value}</p>
        {note && <p className="mx-auto mt-1 inline-block rounded-full bg-ice px-2 text-[11px] text-ink-muted ring-1 ring-line">{note}</p>}
      </div>
    </div>
  );
}

export function CheckList({ items, icon: Icon = CircleCheck, iconClass }: { items: string[]; icon?: typeof Clock; iconClass: string }) {
  return (
    <ul className="space-y-2 text-sm text-ink">
      {items.map((t) => (
        <li key={t} className="flex items-start gap-2">
          <Icon className={cn("mt-0.5 size-4 shrink-0", iconClass)} aria-hidden />
          {t}
        </li>
      ))}
    </ul>
  );
}

/* ---------------- full report pages ---------------- */
