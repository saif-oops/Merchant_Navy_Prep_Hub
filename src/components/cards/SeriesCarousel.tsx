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
  center: { w: 440, h: 500 },
  near: { w: 116, h: 360 },
  far: { w: 84, h: 230 },
  gap: 20,
  bridge: 46,
  radius: 32,
};

/** Individual test series cards in the liquid-glass carousel. */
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
    <LiquidCarousel
      label={label}
      className={className}
      sizes={cardSizes}
      items={products.map((p) => ({
        key: p.slug,
        label: p.title,
        full: <SeriesCard product={p} bare />,
        compact: <SidePill product={p} />,
        compactFar: <SidePill product={p} far />,
      }))}
    />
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

/** The single series tiles on the navy packages panel, as a liquid-glass carousel. */
export function SingleSeriesTiles({ products }: { products: ProductView[] }) {
  return (
    <LiquidCarousel
      label="Single series"
      tone="dark"
      sizes={tileSizes}
      items={products.map((p) => ({
        key: p.slug,
        label: p.title,
        full: (
          <Link
            href={`/test-series/${p.slug}`}
            className="group flex size-full items-center justify-between gap-3 px-5"
          >
            <span className="flex items-center gap-3">
              {p.logos[0] && <LogoPlate src={p.logos[0].src} alt={p.logos[0].alt} size="xs" className="h-10 w-14" />}
              <span>
                <span className="block font-semibold text-white">{shortName(p)}</span>
                <span className="text-xs text-ice/70">{p.testsCount} tests</span>
              </span>
            </span>
            <span className="flex items-center gap-2 font-display text-lg font-semibold text-white">
              {formatInr(p.priceInr)}
              <ArrowUpRight
                className="size-4 text-sky transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                aria-hidden
              />
            </span>
          </Link>
        ),
        compact: p.logos[0] ? <LogoPlate src={p.logos[0].src} alt="" size="xs" className="h-9 w-14" /> : null,
        compactFar: p.logos[0] ? <LogoPlate src={p.logos[0].src} alt="" size="xs" className="h-7 w-10" /> : null,
      }))}
    />
  );
}
