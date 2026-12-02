import Image from "next/image";
import { cn } from "@/lib/format";
import type { PlannedBook } from "@/lib/types";

/**
 * Photo of the printed book (background removed) resting on a soft ground shadow.
 * With `floating`, the book drifts up and down while the ground shadow stays put,
 * shrinking and fading as the book rises, in step with it.
 */
export function BookCover({
  book,
  className,
  sizes = "(min-width: 1024px) 420px, 70vw",
  priority,
  decorative,
  floating,
}: {
  book: PlannedBook;
  className?: string;
  sizes?: string;
  priority?: boolean;
  /** True when the title is already written next to it. */
  decorative?: boolean;
  floating?: boolean;
}) {
  return (
    <div className={cn("relative", className)}>
      {/* Ground shadow under the book's base, which slopes up slightly to the right like the photo */}
      <div
        className={cn(
          "absolute inset-x-[4%] -bottom-[2.5%] h-[6%] -rotate-[2.5deg]",
          floating && "animate-float-shadow",
        )}
        aria-hidden
      >
        <div className="size-full rounded-[50%] bg-navy/35 blur-[14px]" />
      </div>
      <div className={cn("relative z-10", floating && "animate-float")}>
        <Image
          src={book.cover.src}
          width={book.cover.width}
          height={book.cover.height}
          alt={decorative ? "" : book.cover.alt}
          sizes={sizes}
          priority={priority}
          className="h-auto w-full drop-shadow-[0_14px_18px_rgb(2_30_78/0.28)]"
        />
      </div>
    </div>
  );
}
