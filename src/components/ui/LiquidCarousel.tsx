"use client";

import { type PointerEvent, useCallback, useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { cn } from "@/lib/format";

/**
 * Carousel in fixed slots: a large card in the middle and smaller glass pills on
 * each side, joined by liquid bridges. Every few seconds the cards slide one slot
 * from right to left; the pill under it fills up while a card waits.
 *
 * The glass shapes are drawn on one layer with a "goo" filter, so a moving card
 * melts into the bridges like liquid. Card contents sit on top, unfiltered.
 */

export interface CarouselItem {
  key: string;
  /** Name read out to screen readers and used on the side buttons. */
  label: string;
  /** Content shown in the middle slot (at the middle slot's full size). */
  full: React.ReactNode;
  /** Small content shown in the near side slots. */
  compact: React.ReactNode;
  /** Smaller content for the outermost slots (defaults to `compact`). */
  compactFar?: React.ReactNode;
}

interface Size {
  w: number;
  h: number;
}

export interface CarouselSizes {
  center: Size;
  near: Size;
  far: Size;
  gap: number;
  /** Height of the liquid bridge between two boxes. */
  bridge: number;
  /** Corner radius of the glass boxes. */
  radius: number;
}

interface Slot {
  x: number;
  y: number;
  w: number;
  h: number;
  visible: boolean;
  /** 0 = middle, 1 = near, 2 = far, 3 = hidden. */
  depth: number;
}

const INTERVAL_MS = 4500;
/** After a finger leaves the carousel, wait this long before it moves again. */
const TOUCH_RESUME_MS = 4000;
const MOVE = "880ms cubic-bezier(0.65, 0, 0.25, 1)";
/** Light glass: white at the top, fading to a pale sky tint (white mixed with the logo sky) at the bottom. */
const glassFill = "bg-[linear-gradient(180deg,#fff_0%,#fff_45%,#e0ebf4_100%)]";

function useReducedMotion() {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  );
}

/** Slot geometry for offsets -3..3 (0 is the middle) inside a box `width` wide. */
function layout(width: number, s: CarouselSizes): Map<number, Slot> {
  const H = s.center.h;
  let cw = s.center.w;
  let near = { ...s.near };
  let gap = s.gap;
  let showFar = true;

  // Narrow screens: drop the far slots, then thin the near ones to slivers, then narrow the middle.
  if (cw + 2 * (s.near.w + s.far.w + 2 * gap) > width) showFar = false;
  if (!showFar && cw + 2 * (near.w + gap) > width) {
    const sliver = 20;
    near = { w: Math.max(sliver, (width - cw - 2 * gap) / 2), h: near.h };
    if (near.w <= sliver) {
      gap = Math.min(gap, 10);
      cw = Math.min(cw, width - 2 * (sliver + gap));
    }
  }

  const cx = (width - cw) / 2;
  const slots = new Map<number, Slot>();
  const mid = (h: number) => (H - h) / 2;
  slots.set(0, { x: cx, y: 0, w: cw, h: H, visible: true, depth: 0 });

  for (const dir of [-1, 1] as const) {
    const nearX = dir > 0 ? cx + cw + gap : cx - gap - near.w;
    slots.set(dir, { x: nearX, y: mid(near.h), w: near.w, h: near.h, visible: true, depth: 1 });

    const farX = dir > 0 ? nearX + near.w + gap : nearX - gap - s.far.w;
    slots.set(2 * dir, {
      x: showFar ? farX : dir > 0 ? nearX + near.w : nearX,
      y: mid(showFar ? s.far.h : s.far.h * 0.6),
      w: showFar ? s.far.w : 0,
      h: showFar ? s.far.h : s.far.h * 0.6,
      visible: showFar,
      depth: showFar ? 2 : 3,
    });

    const edge = slots.get(2 * dir)!;
    const hiddenH = s.far.h * 0.5;
    slots.set(3 * dir, {
      x: dir > 0 ? edge.x + edge.w : edge.x,
      y: mid(hiddenH),
      w: 0,
      h: hiddenH,
      visible: false,
      depth: 3,
    });
  }
  return slots;
}

function relativeOffset(i: number, active: number, n: number) {
  let rel = (((i - active) % n) + n) % n;
  if (rel > n / 2) rel -= n;
  return Math.max(-3, Math.min(3, rel));
}

export function LiquidCarousel({
  items,
  sizes,
  label,
  tone = "light",
  className,
}: {
  items: CarouselItem[];
  sizes: CarouselSizes;
  /** Accessible name of the carousel, e.g. "Individual test series". */
  label: string;
  tone?: "light" | "dark";
  className?: string;
}) {
  const n = items.length;
  const filterId = `goo-${useId().replace(/:/g, "")}`;
  const boxRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [active, setActive] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  // Phones have no hover: touching the carousel holds it still, like a mouse resting on it.
  const [touched, setTouched] = useState(false);
  const touchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reducedMotion = useReducedMotion();
  const paused = hovered || focused || touched || reducedMotion;

  useEffect(
    () => () => {
      if (touchTimer.current) clearTimeout(touchTimer.current);
    },
    [],
  );
  const touchStart = (e: PointerEvent) => {
    if (e.pointerType === "mouse") return;
    if (touchTimer.current) clearTimeout(touchTimer.current);
    setTouched(true);
  };
  const touchEnd = (e: PointerEvent) => {
    if (e.pointerType === "mouse") return;
    if (touchTimer.current) clearTimeout(touchTimer.current);
    touchTimer.current = setTimeout(() => setTouched(false), TOUCH_RESUME_MS);
  };

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const go = useCallback(
    (i: number) => {
      // The card under the mouse moves away, so it no longer holds the carousel.
      setHovered(false);
      setActive(((i % n) + n) % n);
    },
    [n],
  );

  // Moves on with a timer (the progress pill only shows it): the pill's CSS animation can start late while the
  // glass effect repaints, which used to hold the carousel still for seconds. A pause keeps the time left.
  const remaining = useRef(INTERVAL_MS);
  useEffect(() => {
    remaining.current = INTERVAL_MS;
  }, [active]);
  useEffect(() => {
    if (paused || n < 2) return;
    const started = performance.now();
    const timer = setTimeout(() => go(active + 1), remaining.current);
    return () => {
      clearTimeout(timer);
      remaining.current = Math.max(0, remaining.current - (performance.now() - started));
    };
  }, [active, paused, go, n]);
  const slots = layout(width || sizes.center.w + 2 * (sizes.near.w + sizes.far.w + 2 * sizes.gap), sizes);
  const dark = tone === "dark";
  const middle = slots.get(0)!;

  // Bridges sit in the gaps between visible neighbouring slots and do not move.
  const bridges: { x: number; w: number }[] = [];
  for (const [a, b] of [
    [-2, -1],
    [-1, 0],
    [0, 1],
    [1, 2],
  ] as const) {
    const left = slots.get(a)!;
    const right = slots.get(b)!;
    if (!left.visible || !right.visible) continue;
    const start = left.x + left.w;
    bridges.push({ x: start - 10, w: right.x - start + 20 });
  }

  // No movement until the real width is known, so the first layout does not slide in from a too-wide guess.
  const move = (props: string[]) => (reducedMotion || !width ? "none" : props.map((p) => `${p} ${MOVE}`).join(", "));

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      className={cn("relative overflow-x-clip", className)}
      onPointerDown={touchStart}
      onPointerUp={touchEnd}
      onPointerCancel={touchEnd}
      // Only keyboard focus holds it; a mouse click on a dot must not stop it for good.
      onFocus={(e) => e.target.matches(":focus-visible") && setFocused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false);
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") go(active + 1);
        if (e.key === "ArrowLeft") go(active - 1);
      }}
    >
      <svg width="0" height="0" className="absolute" aria-hidden focusable="false">
        <defs>
          <filter id={filterId} x="-20%" y="-20%" width="140%" height="160%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="9" result="blur" />
            <feColorMatrix in="blur" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -10" result="goo" />
            {dark ? (
              <feDropShadow in="goo" dx="0" dy="10" stdDeviation="12" floodColor="#021e4e" floodOpacity="0.5" />
            ) : (
              <>
                {/* Thin steel rim around the liquid shape, so white glass stays visible on a white page */}
                <feMorphology in="goo" operator="dilate" radius="1.5" result="edge" />
                <feFlood floodColor="#164f88" floodOpacity="0.3" />
                <feComposite in2="edge" operator="in" result="rim" />
                <feDropShadow in="rim" dx="0" dy="22" stdDeviation="20" floodColor="#021e4e" floodOpacity="0.3" result="body" />
                <feMerge>
                  <feMergeNode in="body" />
                  <feMergeNode in="goo" />
                </feMerge>
              </>
            )}
          </filter>
        </defs>
      </svg>

      <div ref={boxRef} className="relative w-full" style={{ height: sizes.center.h }}>
        {/* Glass layer: one filtered drawing of every box and bridge */}
        <div
          className={cn(
            "pointer-events-none absolute inset-0",
            dark && "opacity-[0.13]",
          )}
          style={{ filter: `url(#${filterId})` }}
          aria-hidden
        >
          {bridges.map((b) => (
            <div
              key={b.x}
              className={cn("absolute", dark ? "bg-white" : glassFill)}
              style={{
                left: b.x,
                width: b.w,
                top: (sizes.center.h - sizes.bridge) / 2,
                height: sizes.bridge,
                borderRadius: sizes.bridge / 2,
              }}
            />
          ))}
          {items.map((item, i) => {
            const s = slots.get(relativeOffset(i, active, n))!;
            return (
              <div
                key={item.key}
                className={cn("absolute", dark ? "bg-white" : glassFill)}
                style={{
                  left: s.x,
                  top: s.y,
                  width: s.w,
                  height: s.h,
                  borderRadius: Math.min(sizes.radius, s.w / 2),
                  transition: move(["left", "top", "width", "height", "border-radius"]),
                }}
              />
            );
          })}
        </div>

        {/* Contents */}
        {items.map((item, i) => {
          const s = slots.get(relativeOffset(i, active, n))!;
          const isMiddle = s.depth === 0;
          return (
            <div
              key={item.key}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${n}: ${item.label}`}
              aria-hidden={!isMiddle}
              inert={!isMiddle}
              // A mouse resting on the middle card holds the carousel still, so it can be read and clicked.
              onPointerEnter={(e) => isMiddle && e.pointerType === "mouse" && setHovered(true)}
              onPointerLeave={(e) => e.pointerType === "mouse" && setHovered(false)}
              className={cn(
                "absolute overflow-hidden",
                dark ? "shadow-[inset_0_1px_0_rgb(255_255_255/0.18)]" : "shadow-[inset_0_1px_0_rgb(255_255_255/0.95)]",
              )}
              style={{
                left: s.x,
                top: s.y,
                width: s.w,
                height: s.h,
                borderRadius: Math.min(sizes.radius, s.w / 2),
                opacity: s.visible ? 1 : 0,
                zIndex: 3 - s.depth,
                transition: move(["left", "top", "width", "height", "border-radius", "opacity"]),
              }}
            >
              {/* Gloss on the top of the glass */}
              <div
                className={cn(
                  "pointer-events-none absolute inset-x-0 top-0 h-1/2",
                  dark
                    ? "bg-gradient-to-b from-white/[0.08] to-transparent"
                    : "bg-gradient-to-b from-white/70 to-transparent",
                )}
                aria-hidden
              />
              {/* Full card, kept at the middle slot's size and faded in only in the middle */}
              <div
                className="absolute top-0 left-1/2 -translate-x-1/2"
                style={{
                  width: middle.w,
                  height: sizes.center.h,
                  opacity: isMiddle ? 1 : 0,
                  transition: reducedMotion ? "none" : `opacity ${isMiddle ? "480ms 300ms" : "240ms"} ease`,
                }}
              >
                {item.full}
              </div>
              {/* Small content for the side slots. Never takes clicks: it lies over the middle card (only faded
                  out there), and side slots are opened by the buttons below. */}
              <div
                className="pointer-events-none absolute inset-0 flex items-center justify-center"
                style={{
                  opacity: isMiddle || !s.visible || s.w < 56 ? 0 : 1,
                  transition: reducedMotion ? "none" : `opacity ${isMiddle ? "200ms" : "380ms 320ms"} ease`,
                }}
                aria-hidden
              >
                {s.depth === 2 ? (item.compactFar ?? item.compact) : item.compact}
              </div>
            </div>
          );
        })}

        {/* Side slots are buttons that bring their card to the middle */}
        {items.map((item, i) => {
          const off = relativeOffset(i, active, n);
          const s = slots.get(off)!;
          if (off === 0 || !s.visible) return null;
          return (
            <button
              key={item.key}
              type="button"
              tabIndex={-1}
              onClick={() => go(i)}
              className="absolute z-10 cursor-pointer rounded-full"
              style={{ left: s.x, top: s.y, width: s.w, height: s.h }}
              aria-label={`Show ${item.label}`}
            />
          );
        })}
      </div>

      {/* Progress: the current pill fills up, then the cards move on */}
      <div className="mt-8 flex items-center justify-center gap-3">
        <div className="flex items-center gap-1.5">
          {items.map((item, i) => {
            const current = i === active;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => go(i)}
                aria-label={`Show ${item.label}`}
                aria-current={current ? "true" : undefined}
                className={cn(
                  "relative h-2.5 cursor-pointer overflow-hidden rounded-full transition-[width,background-color] duration-500",
                  current ? "w-14" : "w-2.5",
                  dark ? "bg-white/20 hover:bg-white/35" : "bg-steel/15 hover:bg-steel/30",
                  current && (dark ? "bg-white/15" : "bg-steel/10"),
                )}
              >
                {current && (
                  <span
                    key={active}
                    className={cn(
                      "absolute inset-y-0 left-0 w-full origin-left rounded-full",
                      dark ? "bg-gradient-to-r from-sky to-white" : "bg-gradient-to-r from-brand to-brand-bright",
                      "shadow-[inset_0_1px_0_rgb(255_255_255/0.5)]",
                    )}
                    style={{
                      animation: reducedMotion ? "none" : `carousel-fill ${INTERVAL_MS}ms linear forwards`,
                      animationPlayState: paused ? "paused" : "running",
                      transform: reducedMotion ? "scaleX(1)" : undefined,
                    }}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
