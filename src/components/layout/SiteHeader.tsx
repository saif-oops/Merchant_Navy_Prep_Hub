import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { mainNav, site } from "@/lib/site";
import { HeaderNav, HeaderNavStatic } from "./HeaderNav";

/** The logo shown as it was designed, on a light background, at its own aspect ratio (900 × 253). */
export function Logo({ height = 44 }: { height?: number }) {
  return (
    <Image
      src="/brand/logo.png"
      alt={site.name}
      width={Math.round((height * 900) / 253)}
      height={height}
      sizes={`${Math.round((height * 900) / 253)}px`}
      priority
      className="block h-auto drop-shadow-[0_6px_14px_rgb(2_30_78/0.12)]"
      style={{ height, width: "auto" }}
    />
  );
}

export function SiteHeader() {
  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-50">
      {site.mode === "preview" && (
        <div className="pointer-events-auto bg-navy px-4 py-1.5 text-center text-xs text-ice">
          Preview build — not for public release. Dates, exam patterns and articles are sample content.
        </div>
      )}
      <div className="px-3 pt-3 sm:px-6 sm:pt-4 lg:px-8">
        <div className="glass pointer-events-auto relative mx-auto flex max-w-[1240px] items-center justify-between gap-3 rounded-full py-2 pr-2 pl-4 sm:pl-5">
          <Link href="/" aria-label={`${site.name} home`} className="shrink-0">
            <Logo />
          </Link>
          <Suspense fallback={<HeaderNavStatic items={mainNav} />}>
            <HeaderNav items={mainNav} />
          </Suspense>
        </div>
      </div>
    </header>
  );
}
