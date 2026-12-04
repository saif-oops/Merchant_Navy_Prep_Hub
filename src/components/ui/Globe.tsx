import { cn } from "@/lib/format";

/**
 * Decorative globe that spins on one fixed axis, like the Earth, without moving from its place.
 * Pure SVG + CSS: the meridians narrow and widen (scaleX) one after another, which reads as rotation.
 * The spin stops for visitors who prefer reduced motion. `--globe-turn` sets the time for one full turn.
 */

const SPIN_CSS = `
.globe-meridian {
  transform-box: view-box;
  transform-origin: 0 0;
  animation: globe-spin var(--globe-turn, 24s) cubic-bezier(0.37, 0, 0.63, 1) infinite;
}
@keyframes globe-spin {
  0% { transform: scaleX(1); }
  50% { transform: scaleX(-1); }
  100% { transform: scaleX(1); }
}
@media (prefers-reduced-motion: reduce) {
  .globe-meridian { animation: none; }
}`;

/** Latitude lines: [y offset from the centre, half-width] on a radius-100 sphere. */
const LATITUDES = [-75, -50, -25, 0, 25, 50, 75].map((y) => [y, Math.sqrt(100 * 100 - y * y)] as const);
/** Six meridians cover the full turn (each ellipse shows a front and a back line). */
const MERIDIANS = 6;

const palettes = {
  /** Brand blue sphere, for light text on navy panels. */
  light: { from: "#2b93de", mid: "#0172c3", to: "#021e4e", line: "rgb(255 255 255 / 0.38)", glow: "rgb(255 255 255 / 0.85)" },
  /** Deep navy sphere, for light pages (behind photos). */
  dark: { from: "#164f88", mid: "#021e4e", to: "#01143a", line: "rgb(114 166 203 / 0.45)", glow: "rgb(114 166 203 / 0.55)" },
} as const;

export function Globe({ tone = "light", className, id }: { tone?: keyof typeof palettes; className?: string; id: string }) {
  const p = palettes[tone];
  return (
    <svg viewBox="-104 -104 208 208" className={cn("globe", className)} aria-hidden focusable="false">
      <style>{SPIN_CSS}</style>
      <defs>
        <radialGradient id={`${id}-body`} cx="35%" cy="30%" r="80%">
          <stop offset="0%" stopColor={p.from} />
          <stop offset="45%" stopColor={p.mid} />
          <stop offset="100%" stopColor={p.to} />
        </radialGradient>
        <radialGradient id={`${id}-shine`} cx="32%" cy="26%" r="35%">
          <stop offset="0%" stopColor={p.glow} />
          <stop offset="100%" stopColor={p.glow} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}-shade`} cx="40%" cy="38%" r="62%">
          <stop offset="70%" stopColor="#01143a" stopOpacity="0" />
          <stop offset="100%" stopColor="#01143a" stopOpacity="0.55" />
        </radialGradient>
        <clipPath id={`${id}-clip`}>
          <circle r="100" />
        </clipPath>
      </defs>

      <circle r="100" fill={`url(#${id}-body)`} />
      <g clipPath={`url(#${id}-clip)`} fill="none" stroke={p.line} strokeWidth="1.1">
        {LATITUDES.map(([y, half]) => (
          <ellipse key={y} cx="0" cy={y} rx={half} ry={half * 0.16} />
        ))}
        {Array.from({ length: MERIDIANS }, (_, i) => (
          <ellipse
            key={i}
            className="globe-meridian"
            rx="100"
            ry="100"
            style={{ animationDelay: `calc(var(--globe-turn, 24s) * ${-i / (MERIDIANS * 2)})` }}
          />
        ))}
      </g>
      <circle r="100" fill={`url(#${id}-shade)`} />
      <circle r="100" fill={`url(#${id}-shine)`} />
      <circle r="99.5" fill="none" stroke={p.line} strokeWidth="1" />
    </svg>
  );
}
