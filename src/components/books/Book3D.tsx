import Image from "next/image";
import { cn } from "@/lib/format";
import type { PlannedBook } from "@/lib/types";

const covers: Record<PlannedBook["tone"], string> = {
  brand: "bg-[linear-gradient(180deg,rgb(255_255_255/0.25)_0%,transparent_40%),linear-gradient(150deg,#2b93de_0%,#0172c3_45%,#164f88_100%)]",
  navy: "bg-[linear-gradient(180deg,rgb(255_255_255/0.14)_0%,transparent_40%),linear-gradient(150deg,#164f88_0%,#021e4e_55%,#01143a_100%)]",
  steel: "bg-[linear-gradient(180deg,rgb(255_255_255/0.22)_0%,transparent_40%),linear-gradient(150deg,#72a6cb_0%,#164f88_60%,#021e4e_100%)]",
};

/**
 * A printed book drawn in CSS: glossy cover in logo colours, a darker spine on
 * the left, page edges on the right and a soft shadow. Purely decorative.
 */
export function Book3D({
  book,
  className,
  tilt = -24,
}: {
  book: PlannedBook;
  className?: string;
  /** Rotation around the vertical axis, in degrees. */
  tilt?: number;
}) {
  return (
    <div className={cn("[perspective:1200px]", className)} aria-hidden>
      <div
        className="relative aspect-[3/4] w-full [transform-style:preserve-3d]"
        style={{ transform: `rotateY(${tilt}deg) rotateX(6deg)` }}
      >
        {/* Page block on the right edge */}
        <div
          className="absolute top-[1.5%] right-[-5%] bottom-[1.5%] w-[7%] rounded-r-sm bg-[repeating-linear-gradient(90deg,#ffffff_0px,#ffffff_1px,#dbe6f1_2px,#ffffff_3px)] shadow-[inset_-2px_0_4px_rgb(2_30_78/0.15)]"
          style={{ transform: "translateZ(-6px)" }}
        />
        {/* Cover */}
        <div
          className={cn(
            "absolute inset-0 overflow-hidden rounded-l-[4px] rounded-r-[10px] text-white shadow-[0_30px_50px_-20px_rgb(2_30_78/0.7),inset_0_1px_0_rgb(255_255_255/0.4)]",
            covers[book.tone],
          )}
        >
          {/* Spine */}
          <div className="absolute inset-y-0 left-0 w-[9%] bg-gradient-to-r from-black/35 via-black/10 to-white/10" />
          {/* Gloss streak */}
          <div className="absolute -top-1/4 -left-1/4 h-[150%] w-1/3 rotate-[20deg] bg-white/12 blur-md" />

          <div className="relative flex h-full flex-col justify-between p-[9%] pl-[16%]">
            <div className="flex items-center gap-2">
              <span className="relative aspect-square w-[24%] min-w-5 shrink-0 overflow-hidden rounded-full bg-white ring-2 ring-white/70">
                <Image src="/brand/badge.png" alt="" fill sizes="48px" className="object-cover" />
              </span>
              <span className="text-[0.55em] leading-tight font-semibold text-white/85">Merchant Navy Prep Hub</span>
            </div>
            <div>
              <p className="font-display text-[1.25em] leading-[1.05] font-bold">{book.cover.line}</p>
              <p className="mt-1 font-display text-[0.85em] font-medium text-white/85">{book.cover.sub}</p>
            </div>
            <div className="h-1 w-1/3 rounded-full bg-white/50" />
          </div>
        </div>
      </div>
    </div>
  );
}
