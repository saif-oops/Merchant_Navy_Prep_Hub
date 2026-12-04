import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowUpRight, Info } from "lucide-react";
import { cn } from "@/lib/format";
import type { ContentStatus, PatternStatus } from "@/lib/types";

export const TO_BE_ANNOUNCED = "To be announced";

/** Frosted card surface used across the site. */
export const panel = "glass glass-tint rounded-3xl";

export function Container({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("mx-auto w-full max-w-[1240px] px-4 sm:px-6 lg:px-8", className)}>{children}</div>;
}

/** A word framed like a selected chart object, with corner handles. */
export function Framed({ children }: { children: ReactNode }) {
  const handle = "absolute size-1.5 border border-brand bg-white";
  return (
    <span className="relative mx-1 inline-block border border-brand/60 bg-gradient-to-b from-white to-ice px-3 leading-tight text-brand shadow-[0_10px_30px_-12px_rgb(1_114_195/0.6)]">
      {children}
      <span className={cn(handle, "-top-1 -left-1")} aria-hidden />
      <span className={cn(handle, "-top-1 -right-1")} aria-hidden />
      <span className={cn(handle, "-bottom-1 -left-1")} aria-hidden />
      <span className={cn(handle, "-right-1 -bottom-1")} aria-hidden />
    </span>
  );
}

export function SectionIntro({
  id,
  title,
  text,
  align = "center",
  action,
  tone = "light",
}: {
  id?: string;
  title: ReactNode;
  text?: ReactNode;
  align?: "center" | "left";
  action?: { label: string; href: string };
  tone?: "light" | "dark";
}) {
  const dark = tone === "dark";
  return (
    <div
      className={cn(
        "mb-10 flex flex-col gap-4",
        align === "center" ? "items-center text-center" : "items-start sm:flex-row sm:items-end sm:justify-between",
      )}
    >
      <div className={cn(align === "center" && "flex flex-col items-center")}>
        <h2
          id={id}
          className={cn(
            "max-w-3xl font-display text-3xl font-semibold tracking-tight sm:text-4xl lg:text-[2.75rem] lg:leading-[1.1]",
            dark ? "text-white" : "text-ink",
          )}
        >
          {title}
        </h2>
        {text && <p className={cn("mt-4 max-w-2xl text-base sm:text-lg", dark ? "text-ice/80" : "text-ink-muted")}>{text}</p>}
      </div>
      {action && (
        <Link
          href={action.href}
          className={cn(
            "group inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition-colors",
            dark ? "border border-white/25 text-white hover:bg-white/10" : "glass text-ink hover:text-brand",
          )}
        >
          {action.label}
          <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
        </Link>
      )}
    </div>
  );
}

export function Pill({
  tone = "brand",
  className,
  children,
}: {
  tone?: "brand" | "outline" | "solid" | "dashed";
  className?: string;
  children: ReactNode;
}) {
  const tones = {
    brand: "bg-brand/10 text-brand ring-1 ring-inset ring-brand/25",
    outline: "bg-white/70 text-steel ring-1 ring-inset ring-line-strong",
    solid: "gloss-brand text-white",
    dashed: "bg-white/70 text-steel outline outline-1 outline-dashed outline-steel/50 -outline-offset-1",
  };
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold", tones[tone], className)}>
      {children}
    </span>
  );
}

/** Marks content that is not real yet or not verified. */
export function ContentStatusPill({ status }: { status: ContentStatus }) {
  if (status === "verified") return <Pill tone="brand">Verified</Pill>;
  return <Pill tone="dashed">{status === "sample" ? "Sample content" : "Draft"}</Pill>;
}

export function PatternStatusNote({ status, tone = "light" }: { status: PatternStatus; tone?: "light" | "dark" }) {
  if (status === "verified") return null;
  return (
    <p className={cn("flex items-start gap-1.5 text-xs", tone === "dark" ? "text-sky" : "text-steel")}>
      <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
      <span>Exam pattern being verified against official sources.</span>
    </p>
  );
}

/** Light header band for inner pages with mist, grid and a glossy orb. Leaves room for the fixed nav. */
export function PageHero({
  title,
  intro,
  children,
}: {
  title: ReactNode;
  intro?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="bg-mesh relative overflow-hidden border-b border-line">
      <div className="bg-chart-grid absolute inset-0" aria-hidden />
      <div className="orb animate-float-slow absolute -top-16 -right-16 size-56 rounded-full opacity-80 sm:size-72" aria-hidden />
      <Container className="relative pt-40 pb-14 sm:pt-44 sm:pb-16">
        <h1 className="max-w-4xl font-display text-4xl font-semibold tracking-tight text-ink sm:text-5xl">{title}</h1>
        {intro && <div className="mt-4 max-w-2xl text-base text-ink-muted sm:text-lg">{intro}</div>}
        {children}
      </Container>
    </div>
  );
}

export function Breadcrumb({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="mt-5 text-sm text-ink-muted">
      <ol className="flex flex-wrap items-center gap-1.5">
        {items.map((item, i) => (
          <li key={item.label} className="flex items-center gap-1.5">
            {i > 0 && <span aria-hidden>/</span>}
            {item.href ? (
              <Link href={item.href} className="hover:text-brand hover:underline">
                {item.label}
              </Link>
            ) : (
              <span aria-current="page" className="font-medium text-ink">
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function Notice({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-steel/40 bg-ice/70 p-5 text-sm leading-relaxed text-ink-muted">
      {title && <p className="mb-1.5 font-semibold text-ink">{title}</p>}
      <div className="space-y-2">{children}</div>
    </div>
  );
}

const plateSizes = {
  xs: { box: "h-8 w-12 rounded-lg p-1", px: 48 },
  sm: { box: "h-11 w-20 rounded-xl p-1.5", px: 80 },
  md: { box: "h-14 w-28 rounded-2xl p-2", px: 112 },
  lg: { box: "h-24 w-44 rounded-3xl p-3", px: 176 },
} as const;

/**
 * A white plate that shows a third-party logo at its own colours and shape.
 * Logos belong to their owners and are used only to identify the exam.
 */
export function LogoPlate({
  src,
  alt,
  size = "sm",
  className,
}: {
  src: string;
  alt: string;
  size?: keyof typeof plateSizes;
  className?: string;
}) {
  const s = plateSizes[size];
  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center bg-white shadow-[inset_0_1px_0_#fff,0_8px_18px_-10px_rgb(2_30_78/0.45)] ring-1 ring-line",
        s.box,
        className,
      )}
    >
      <span className="relative size-full">
        <Image src={src} alt={alt} fill sizes={`${s.px}px`} className="object-contain" />
      </span>
    </span>
  );
}

export function Fact({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex justify-between gap-4 border-b border-line py-3 text-sm last:border-0">
      <dt className="text-ink-muted">{label}</dt>
      <dd className="text-right font-semibold text-ink">{value}</dd>
    </div>
  );
}
