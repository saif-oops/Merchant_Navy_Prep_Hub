import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, CalendarCheck, CheckCircle2, Clock, FileQuestion, Layers, ListChecks } from "lucide-react";
import { StartTestButton } from "@/components/auth/StartTestButton";
import { AddToCartButton } from "@/components/cart/AddToCartButton";
import { buttonClasses } from "@/components/ui/Button";
import { ContentStatusPill, LogoPlate, PatternStatusNote, Pill, panel } from "@/components/ui/primitives";
import { cn, formatDate, formatInr } from "@/lib/format";
import type { BlogPost, FreeTestView, ProductView, Update } from "@/lib/types";

const card = cn(panel, "lift sheen group relative flex flex-col justify-between p-6");

function CornerArrow() {
  return (
    <span
      className="absolute top-5 right-5 flex size-9 items-center justify-center rounded-full bg-white text-brand shadow-[0_6px_16px_-6px_rgb(2_30_78/0.4)] ring-1 ring-line transition-all group-hover:rotate-45 group-hover:bg-brand group-hover:text-white"
      aria-hidden
    >
      <ArrowUpRight className="size-4" />
    </span>
  );
}

export function IconTile({ icon, className }: { icon: React.ReactNode; className?: string }) {
  return (
    <span className={cn("icon-3d flex size-11 items-center justify-center rounded-2xl", className)} aria-hidden>
      {icon}
    </span>
  );
}

export function FreeTestCard({ test }: { test: FreeTestView }) {
  return (
    <article className={card}>
      <div>
        <div className="flex items-center justify-between gap-3">
          {test.logo ? (
            <LogoPlate src={test.logo} alt={`${test.examName} logo`} size="md" />
          ) : (
            <IconTile icon={<FileQuestion className="size-5" />} />
          )}
          <Pill tone="brand">Free with registration</Pill>
        </div>
        <h3 className="mt-5 font-display text-xl font-semibold text-ink">{test.title}</h3>
        <dl className="mt-4 grid gap-2 text-sm text-ink-muted">
          <div className="flex items-center gap-2">
            <FileQuestion className="size-4 text-brand" aria-hidden />
            <dt className="sr-only">Questions</dt>
            <dd>{test.questions ? `${test.questions} questions` : "Questions: to be announced"}</dd>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="size-4 text-brand" aria-hidden />
            <dt className="sr-only">Duration</dt>
            <dd>{test.durationMinutes ? `${test.durationMinutes} minutes` : "Duration: to be announced"}</dd>
          </div>
        </dl>
        <div className="mt-4">
          <PatternStatusNote status={test.patternStatus} />
        </div>
      </div>
      <StartTestButton testCode={test.testCode} className="mt-6 w-full" />
    </article>
  );
}

function Stat({ icon, value, label, onBrand }: { icon: React.ReactNode; value: string; label: string; onBrand: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <span
        className={cn(
          "flex size-10 items-center justify-center rounded-xl",
          onBrand ? "bg-white/20 text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.4)]" : "icon-3d",
        )}
        aria-hidden
      >
        {icon}
      </span>
      <span>
        <span className="block font-display text-lg leading-tight font-semibold">{value}</span>
        <span className={cn("block text-xs", onBrand ? "text-white/95" : "text-ink-muted")}>{label}</span>
      </span>
    </div>
  );
}

/** `bare` drops the card's own glass, for use on a carousel's glass slot. */
/** Middle card of the series carousel with its cover image: image on top, the facts compact below. */
function SeriesCoverCard({ product, banner }: { product: ProductView; banner: NonNullable<ProductView["banner"]> }) {
  return (
    <article className="group relative flex h-full flex-col">
      <div className="overflow-hidden rounded-t-[32px]">
        <Image
          src={banner.src}
          alt={banner.alt}
          width={1280}
          height={720}
          sizes="480px"
          className="aspect-video w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
      </div>
      <div className="flex flex-1 flex-col justify-between px-6 pt-4 pb-5">
        <div>
          <div className="flex items-start justify-between gap-3">
            <h3 className="font-display text-lg leading-snug font-semibold text-ink">
              <Link href={`/test-series/${product.slug}`} className="after:absolute after:inset-0">
                {product.title}
              </Link>
            </h3>
            <Pill tone="brand" className="mt-0.5 shrink-0">
              {product.testsCount} mock tests
            </Pill>
          </div>
          <p className="mt-2 flex items-baseline gap-2">
            <span className="font-display text-3xl font-semibold text-ink">{formatInr(product.priceInr)}</span>
            <span className="text-xs text-ink-muted">{formatInr(product.pricePerTestInr)} per test</span>
          </p>
          <ul className="mt-3 space-y-1.5 border-t border-line pt-3 text-sm text-ink-muted">
            {product.highlights.map((h) => (
              <li key={h} className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
                <span>{h}</span>
              </li>
            ))}
          </ul>
        </div>
        <AddToCartButton slug={product.slug} size="md" className="relative z-10 mt-4" />
      </div>
    </article>
  );
}

export function SeriesCard({ product, bare }: { product: ProductView; bare?: boolean }) {
  if (bare && product.banner) return <SeriesCoverCard product={product} banner={product.banner} />;
  const banner = bare ? null : product.banner;
  return (
    <article className={bare ? "group relative flex h-full flex-col justify-between p-7" : card}>
      {!banner && <CornerArrow />}
      <div>
        {banner ? (
          <div className="-mx-6 -mt-6 mb-5 overflow-hidden rounded-t-3xl">
            <Image
              src={banner.src}
              alt={banner.alt}
              width={1280}
              height={720}
              sizes="(min-width: 1024px) 380px, (min-width: 640px) 50vw, 100vw"
              className="aspect-video w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
          </div>
        ) : (
          product.logos[0] && <LogoPlate src={product.logos[0].src} alt={product.logos[0].alt} size="md" />
        )}
        <div className={banner ? "" : "mt-4"}>
          <Pill tone="outline">{product.testsCount} mock tests</Pill>
        </div>
        <h3 className="mt-3 pr-10 font-display text-lg leading-snug font-semibold text-ink">
          <Link href={`/test-series/${product.slug}`} className="after:absolute after:inset-0">
            {product.title}
          </Link>
        </h3>
        <p className="mt-4 font-display text-3xl font-semibold text-ink">{formatInr(product.priceInr)}</p>
        <p className="text-xs text-ink-muted">{formatInr(product.pricePerTestInr)} per test</p>
        <ul className="mt-5 space-y-2 text-sm text-ink-muted">
          {product.highlights.map((h) => (
            <li key={h} className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
              <span>{h}</span>
            </li>
          ))}
        </ul>
      </div>
      <AddToCartButton slug={product.slug} size="md" className="relative z-10 mt-6" />
    </article>
  );
}

/**
 * Large package card. "brand" is a glossy logo-blue card, "white" a raised white card.
 * Savings are calculated by the data layer from the real prices of the parts.
 */
export function BundleCard({ product, tone = "white" }: { product: ProductView; tone?: "brand" | "white" }) {
  const onBrand = tone === "brand";
  return (
    <article
      className={cn(
        "sheen relative grid gap-8 overflow-hidden rounded-[2rem] p-7 sm:p-10 lg:grid-cols-[1.3fr_1fr] lg:items-end",
        onBrand
          ? "gloss-brand text-white"
          : "bg-white text-ink shadow-[inset_0_1px_0_#fff,0_30px_60px_-30px_rgb(2_30_78/0.5)] ring-1 ring-line",
      )}
    >
      <div
        className={cn(
          "pointer-events-none absolute -top-24 -right-24 size-72 rounded-full border-[28px]",
          onBrand ? "border-white/10" : "border-brand/5",
        )}
        aria-hidden
      />
      <div className="relative">
        <div className="flex flex-wrap items-center gap-2">
          {product.label && (
            <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", onBrand ? "bg-white/20" : "bg-brand/10 text-[#015c9e]")}>
              {product.label}
            </span>
          )}
        </div>
        <h3 className="mt-3 font-display text-3xl leading-tight font-semibold sm:text-4xl">{product.title}</h3>
        {product.logos.length > 0 && (
          <ul className="mt-5 flex flex-wrap gap-2" aria-label="Exams covered">
            {product.logos.map((l) => (
              <li key={l.src}>
                <LogoPlate src={l.src} alt={l.alt} size="sm" />
              </li>
            ))}
          </ul>
        )}
        <ul className={cn("mt-5 space-y-2 text-sm sm:text-base", onBrand ? "text-white/90" : "text-ink-muted")}>
          {product.highlights.map((h) => (
            <li key={h} className="flex items-start gap-2">
              <CheckCircle2 className={cn("mt-0.5 size-4 shrink-0", onBrand ? "text-white" : "text-brand")} aria-hidden />
              <span>{h}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="relative">
        <div className="grid grid-cols-2 gap-4">
          <Stat icon={<Layers className="size-5" />} value={String(product.testsCount)} label="Mock tests" onBrand={onBrand} />
          <Stat icon={<ListChecks className="size-5" />} value={formatInr(product.pricePerTestInr)} label="Per test" onBrand={onBrand} />
        </div>
        <div className={cn("mt-6 border-t pt-5", onBrand ? "border-white/25" : "border-line")}>
          <p className="font-display text-4xl font-semibold sm:text-5xl">{formatInr(product.priceInr)}</p>
          {product.separateTotalInr !== null && product.savingsInr !== null && product.savingsInr > 0 && (
            <p className={cn("mt-1 text-sm", onBrand ? "text-white/95" : "text-ink-muted")}>
              <span className="line-through">{formatInr(product.separateTotalInr)}</span> if bought separately · save{" "}
              <strong className={onBrand ? "text-white" : "text-brand"}>{formatInr(product.savingsInr)}</strong>
            </p>
          )}
          <div className="mt-5 grid gap-2 sm:grid-cols-2">
            <AddToCartButton slug={product.slug} variant={onBrand ? "white" : "primary"} />
            <Link
              href={`/test-series/${product.slug}`}
              className={buttonClasses("outline", "lg", onBrand ? "border-white/50 bg-white/10 text-white hover:border-white hover:text-white" : "")}
            >
              View details <ArrowUpRight className="size-4" aria-hidden />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}

export function UpdateCard({ update }: { update: Update }) {
  return (
    <article className={card}>
      <CornerArrow />
      <div>
        <div className="flex flex-wrap items-center gap-2 pr-12">
          <Pill tone="solid">{update.category}</Pill>
          <ContentStatusPill status={update.status} />
        </div>
        {update.verifiedOn && (
          <p className="mt-4 flex items-center gap-1.5 text-xs text-ink-muted">
            <CalendarCheck className="size-3.5 text-brand" aria-hidden />
            Checked {formatDate(update.verifiedOn)}
          </p>
        )}
        <h3 className="mt-4 font-display text-lg leading-snug font-semibold text-ink">
          <Link href={`/updates/${update.slug}`} className="after:absolute after:inset-0">
            {update.title}
          </Link>
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-ink-muted">{update.summary}</p>
      </div>
    </article>
  );
}

export function PostCard({ post }: { post: BlogPost }) {
  return (
    <article className={card}>
      <CornerArrow />
      <div>
        <ContentStatusPill status={post.status} />
        <h3 className="mt-4 pr-8 font-display text-xl leading-snug font-semibold text-ink">
          <Link href={`/blog/${post.slug}`} className="after:absolute after:inset-0">
            {post.title}
          </Link>
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-ink-muted">{post.excerpt}</p>
      </div>
    </article>
  );
}
