import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { SeriesCard } from "@/components/cards/cards";
import { LiquidCarousel, type CarouselSizes } from "@/components/ui/LiquidCarousel";
import { LogoPlate } from "@/components/ui/primitives";
import { cn, formatInr } from "@/lib/format";
import type { ProductView } from "@/lib/types";

const shortName = (p: ProductView) => p.title.replace(" Mock Test Series", "");

/** Side pill: the company logo, with the price under it in the near slots. */
function SidePill({ product, far, dark }: { product: ProductView; far?: boolean; dark?: boolean }) {
  const logo = product.logos[0];
  return (
    <span className="flex flex-col items-center gap-2 px-1 text-center">
      {logo && <LogoPlate src={logo.src} alt="" size={far ? "xs" : "sm"} className={far ? "" : "h-10 w-16"} />}
      {!far && (
        <span className={cn("font-display text-sm font-semibold", dark ? "text-white" : "text-ink")}>
          {formatInr(product.priceInr)}
        </span>
      )}
    </span>
  );
}

const cardSizes: CarouselSizes = {
  // Tall enough for the cover image (16:9) above the price, highlights and button.
  center: { w: 460, h: 565 },
  near: { w: 116, h: 390 },
  far: { w: 84, h: 230 },
  gap: 20,
  bridge: 46,
  radius: 32,
};

/** Individual test series cards: swipeable cards on phones, the liquid-glass carousel on larger screens. */
export function SeriesCarousel({
  products,
  label = "Individual test series",
  className,
}: {
  products: ProductView[];
  label?: string;
  className?: string;
}) {
  return (
    <div className={className}>
      {/* Phones and small tablets: plain cards to swipe through. The liquid carousel is for larger screens. */}
      <ul aria-label={label} className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pt-1 pb-4 sm:-mx-6 sm:px-6 md:hidden">
        {products.map((p) => (
          <li key={p.slug} className="w-[85%] max-w-sm shrink-0 snap-center">
            <SeriesCard product={p} />
          </li>
        ))}
      </ul>
      <div className="hidden md:block">
        <LiquidCarousel
          label={label}
          sizes={cardSizes}
          items={products.map((p) => ({
            key: p.slug,
            label: p.title,
            full: <SeriesCard product={p} bare />,
            compact: <SidePill product={p} />,
            compactFar: <SidePill product={p} far />,
          }))}
        />
      </div>
    </div>
  );
}

const tileSizes: CarouselSizes = {
  center: { w: 360, h: 104 },
  near: { w: 104, h: 76 },
  far: { w: 72, h: 54 },
  gap: 14,
  bridge: 22,
  radius: 22,
};

/** One single series as a link: logo, name, number of tests and price. */
function SingleSeriesLink({ product: p, className }: { product: ProductView; className?: string }) {
  return (
    <Link href={`/test-series/${p.slug}`} className={cn("group flex items-center justify-between gap-3 px-5", className)}>
      <span className="flex items-center gap-3">
        {p.logos[0] && <LogoPlate src={p.logos[0].src} alt={p.logos[0].alt} size="xs" className="h-10 w-14" />}
        <span>
          <span className="block font-semibold text-white">{shortName(p)}</span>
          <span className="text-xs text-ice/70">{p.testsCount} tests</span>
        </span>
      </span>
      <span className="flex items-center gap-2 font-display text-lg font-semibold text-white">
        {formatInr(p.priceInr)}
        <ArrowUpRight className="size-4 text-sky transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
      </span>
    </Link>
  );
}

/** The single series on the navy packages panel: a list on phones, a liquid-glass carousel on larger screens. */
export function SingleSeriesTiles({ products }: { products: ProductView[] }) {
  return (
    <>
      {/* Phones and small tablets: a plain list. The liquid carousel is for larger screens. */}
      <ul aria-label="Single series" className="space-y-2 md:hidden">
        {products.map((p) => (
          <li key={p.slug}>
            <SingleSeriesLink product={p} className="min-h-[72px] rounded-2xl bg-white/10 ring-1 ring-white/15 hover:bg-white/15" />
          </li>
        ))}
      </ul>
      <div className="hidden md:block">
        <LiquidCarousel
          label="Single series"
          tone="dark"
          sizes={tileSizes}
          items={products.map((p) => ({
            key: p.slug,
            label: p.title,
            full: <SingleSeriesLink product={p} className="size-full" />,
            compact: p.logos[0] ? <LogoPlate src={p.logos[0].src} alt="" size="xs" className="h-9 w-14" /> : null,
            compactFar: p.logos[0] ? <LogoPlate src={p.logos[0].src} alt="" size="xs" className="h-7 w-10" /> : null,
          }))}
        />
      </div>
    </>
  );
}
