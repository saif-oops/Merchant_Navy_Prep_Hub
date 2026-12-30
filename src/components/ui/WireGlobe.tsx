"use client";

import { useEffect, useId, useRef, useState } from "react";
import { geoGraticule10, geoOrthographic, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import type { FeatureCollection } from "geojson";
import { cn } from "@/lib/format";

/**
 * Wireframe Earth drawn with d3-geo, turning slowly on its axis.
 * The country map ships with the site (world-atlas), so there is no outside request and the
 * security policy stays strict. It only animates while on screen, and stays still for visitors
 * who prefer reduced motion.
 *
 * tone "light": white sea and blue countries, for light pages.
 * tone "dark":  brand-blue sea and white lines, for navy panels.
 */

type WorldTopology = Topology<{ countries: GeometryCollection }>;

/** India first, so the globe opens over home waters. [longitude, latitude] rotation. */
const START: [number, number] = [-78, -18];

const TONES = {
  light: {
    sea: ["#ffffff", "#eff4f8", "#cfe0ee"],
    rim: { stroke: "#164f88", opacity: 0.35 },
    grid: { stroke: "#72a6cb", opacity: 0.35 },
    land: { fill: "#0172c3", fillOpacity: 0.12, stroke: "#0172c3", opacity: 0.75 },
  },
  dark: {
    sea: ["#2b93de", "#0172c3", "#021e4e"],
    rim: { stroke: "#ffffff", opacity: 0.4 },
    grid: { stroke: "#ffffff", opacity: 0.22 },
    land: { fill: "#ffffff", fillOpacity: 0.14, stroke: "#ffffff", opacity: 0.7 },
  },
} as const;

/** Load the map once for every globe on the page (its own chunk, fetched on first use). */
let landPromise: Promise<FeatureCollection> | null = null;
function loadLand() {
  landPromise ??= import("world-atlas/countries-110m.json").then((mod) => {
    const world = (mod.default ?? mod) as unknown as WorldTopology;
    return feature(world, world.objects.countries) as FeatureCollection;
  });
  return landPromise;
}

export function WireGlobe({
  className,
  tone = "light",
  speed = 0.12,
  interactive = true,
}: {
  className?: string;
  tone?: keyof typeof TONES;
  /** Degrees per frame. */
  speed?: number;
  /** Drag to turn it by hand. Turn off when the globe sits behind text. */
  interactive?: boolean;
}) {
  const t = TONES[tone];
  const gradientId = `wg-sea-${useId().replace(/:/g, "")}`;
  const boxRef = useRef<HTMLDivElement>(null);
  const landRef = useRef<SVGPathElement>(null);
  const gridRef = useRef<SVGPathElement>(null);
  const rimRef = useRef<SVGPathElement>(null);
  const [land, setLand] = useState<FeatureCollection | null>(null);

  useEffect(() => {
    let alive = true;
    loadLand().then((l) => alive && setLand(l));
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    const box = boxRef.current;
    if (!box || !land) return;

    const projection = geoOrthographic().precision(0.3).clipAngle(90);
    const path = geoPath(projection);
    const grid = geoGraticule10();
    let rotation: [number, number] = [...START];
    let size = 0;
    let frame = 0;
    let visible = false;
    let dragging: { x: number; y: number; from: [number, number] } | null = null;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const draw = () => {
      if (!size) return;
      projection.scale(size / 2 - 2).translate([size / 2, size / 2]).rotate(rotation);
      landRef.current?.setAttribute("d", path(land) ?? "");
      gridRef.current?.setAttribute("d", path(grid) ?? "");
      rimRef.current?.setAttribute("d", path({ type: "Sphere" }) ?? "");
    };
    const tick = () => {
      if (!dragging) rotation = [(rotation[0] + speed) % 360, rotation[1]];
      draw();
      frame = requestAnimationFrame(tick);
    };
    const start = () => {
      if (!still && visible && !frame) frame = requestAnimationFrame(tick);
    };
    const stop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
    };

    const resize = new ResizeObserver(([entry]) => {
      size = Math.round(entry.contentRect.width);
      box.querySelector("svg")?.setAttribute("viewBox", `0 0 ${size} ${size}`);
      draw();
    });
    resize.observe(box);

    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
      else stop();
    });
    seen.observe(box);

    const down = (e: PointerEvent) => {
      dragging = { x: e.clientX, y: e.clientY, from: rotation };
      box.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (!dragging) return;
      const k = 0.35;
      rotation = [
        dragging.from[0] + (e.clientX - dragging.x) * k,
        Math.max(-60, Math.min(60, dragging.from[1] - (e.clientY - dragging.y) * k)),
      ];
      if (!frame) draw();
    };
    const up = () => {
      dragging = null;
    };
    if (interactive) {
      box.addEventListener("pointerdown", down);
      box.addEventListener("pointermove", move);
      box.addEventListener("pointerup", up);
      box.addEventListener("pointercancel", up);
    }

    draw();
    return () => {
      stop();
      resize.disconnect();
      seen.disconnect();
      box.removeEventListener("pointerdown", down);
      box.removeEventListener("pointermove", move);
      box.removeEventListener("pointerup", up);
      box.removeEventListener("pointercancel", up);
    };
  }, [land, speed, interactive]);

  return (
    <div
      ref={boxRef}
      className={cn(
        "relative aspect-square select-none",
        interactive ? "cursor-grab touch-none active:cursor-grabbing" : "pointer-events-none",
        className,
      )}
      aria-hidden
    >
      <svg className="absolute inset-0 size-full overflow-visible" focusable="false">
        <defs>
          <radialGradient id={gradientId} cx="38%" cy="32%" r="75%">
            <stop offset="0%" stopColor={t.sea[0]} />
            <stop offset="55%" stopColor={t.sea[1]} />
            <stop offset="100%" stopColor={t.sea[2]} />
          </radialGradient>
        </defs>
        <path ref={rimRef} fill={`url(#${gradientId})`} stroke={t.rim.stroke} strokeOpacity={t.rim.opacity} strokeWidth={1.25} />
        <path ref={gridRef} fill="none" stroke={t.grid.stroke} strokeOpacity={t.grid.opacity} strokeWidth={0.6} />
        <path
          ref={landRef}
          fill={t.land.fill}
          fillOpacity={t.land.fillOpacity}
          stroke={t.land.stroke}
          strokeOpacity={t.land.opacity}
          strokeWidth={0.6}
        />
      </svg>
    </div>
  );
}
