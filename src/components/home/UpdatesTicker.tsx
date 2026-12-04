"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUpRight, Megaphone } from "lucide-react";
import { IconTile } from "@/components/cards/cards";
import { cn } from "@/lib/format";
import type { Update } from "@/lib/types";

const INTERVAL_MS = 4500;
const SLIDE_MS = 900;

/**
 * Bento tile that shows the latest updates one at a time. Every few seconds the
 * current update slides up slowly and the next one comes in from below; after the
 * last one it carries on to the first without jumping back. It pauses while the
 * pointer or keyboard focus is on it, and does not slide for reduced motion.
 */
export function UpdatesTicker({ updates, className }: { updates: Pick<Update, "slug" | "title" | "category">[]; className?: string }) {
  const [index, setIndex] = useState(0);
  const [animate, setAnimate] = useState(true);
  const [paused, setPaused] = useState(false);
  const count = updates.length;

  useEffect(() => {
    if (paused || count < 2) return;
    const id = window.setInterval(() => {
      // With reduced motion there is no slide, so no transitionend to reset after the copy of the first
      // update: step straight through the real updates instead (the list would otherwise go blank).
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        setAnimate(false);
        setIndex((i) => (i + 1) % count);
        return;
      }
      setAnimate(true);
      setIndex((i) => i + 1);
    }, INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [paused, count]);

  // The track ends with a copy of the first update; once it has slid in, snap back to the real first one unseen.
  const onTransitionEnd = () => {
    if (index >= count) {
      setAnimate(false);
      setIndex(0);
    }
  };

  if (count === 0) return null;
  const track = count > 1 ? [...updates, updates[0]] : updates;
  const active = index % count;

  return (
    <div
      className={cn("flex flex-col justify-between gap-6", className)}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="flex items-center justify-between">
        <IconTile icon={<Megaphone className="size-5" />} />
        <span className="flex items-center gap-1.5 text-xs font-semibold text-brand">
          <span className="relative flex size-2">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-brand-bright opacity-60 motion-reduce:hidden" />
            <span className="relative inline-flex size-2 rounded-full bg-brand" />
          </span>
          Latest updates
        </span>
      </div>

      <div>
        <div className="relative h-[7.5rem] overflow-hidden" aria-live={paused ? "polite" : "off"}>
          <ul
            className={cn("h-full", animate && "transition-transform ease-[cubic-bezier(0.65,0,0.35,1)] motion-reduce:transition-none")}
            style={{ transform: `translateY(-${index * 100}%)`, transitionDuration: `${SLIDE_MS}ms` }}
            onTransitionEnd={onTransitionEnd}
          >
            {track.map((u, i) => (
              <li key={`${u.slug}-${i}`} className="h-full" aria-hidden={i % count !== active || i === count}>
                <Link
                  href={`/updates/${u.slug}`}
                  tabIndex={i === active ? 0 : -1}
                  className="group flex h-full flex-col justify-end"
                >
                  <span className="text-xs font-semibold tracking-wide text-steel uppercase">{u.category}</span>
                  <span className="mt-1 line-clamp-3 font-display text-lg leading-snug font-semibold text-ink group-hover:text-brand">
                    {u.title}
                    <ArrowUpRight className="ml-1 inline size-4 text-brand" aria-hidden />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {count > 1 && (
          <div className="mt-4 flex items-center gap-1.5" aria-hidden>
            {updates.map((u, i) => (
              <span
                key={u.slug}
                className={cn("h-1.5 rounded-full transition-all duration-500", i === active ? "w-5 bg-brand" : "w-1.5 bg-sky/50")}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
