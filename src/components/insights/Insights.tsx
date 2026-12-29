"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { ArrowDown, ArrowUp, Droplet } from "lucide-react";
import { cn } from "@/lib/format";

/*
 * Building blocks for the insight dashboards (student and admin), in the
 * "liquid glass insights" style: glass cards, a pill tab bar, stat tiles with a
 * change chip, a thick ring, gradient bars, a radar and stacked capsule bars.
 * Colours are the site's blues; green and red only mean good and bad.
 */

export const IX = {
  ink: "#0e1f2a",
  muted: "rgba(14,31,42,.64)",
  faint: "rgba(14,31,42,.46)",
  grid: "rgba(14,31,42,.08)",
  blue: "#0172c3",
  bright: "#2b93de",
  light: "#7cc6ff",
  deep: "#0a5fae",
  navy: "#021e4e",
  sky: "#72a6cb",
  good: "#0b7d66",
  bad: "#b8401f",
  green: "#10b981",
  red: "#ef4444",
  amber: "#f2a600",
  slate: "#b8c7d6",
};

/** Moves the card's light to the mouse (see .ix-spot in globals.css). */
export function spotlight(e: MouseEvent<HTMLElement>) {
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
  e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
}

const reducedMotion = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/**
 * Counts the first number in a text up from 0 ("₹18,432" → "₹0" … "₹18,432"), keeping the
 * prefix, suffix, decimals and comma grouping. Shows the final text straight away when the
 * device asks for reduced motion.
 */
export function useCountUp(text: string, ms = 1100) {
  const m = /-?[\d,]*\.?\d+/.exec(text);
  const target = m ? Number(m[0].replace(/,/g, "")) : NaN;
  const [shown, setShown] = useState(() => {
    if (!m || !Number.isFinite(target) || reducedMotion()) return text;
    const decimals = (m[0].split(".")[1] ?? "").length;
    return text.slice(0, m.index) + (0).toFixed(decimals) + text.slice(m.index + m[0].length);
  });
  useEffect(() => {
    if (!m || !Number.isFinite(target) || reducedMotion()) {
      const id = requestAnimationFrame(() => setShown(text));
      return () => cancelAnimationFrame(id);
    }
    const decimals = (m[0].split(".")[1] ?? "").length;
    const grouped = m[0].includes(",");
    const fmt = (v: number) =>
      grouped ? v.toLocaleString("en-IN", { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) : v.toFixed(decimals);
    const start = performance.now();
    let id = 0;
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / ms);
      const eased = 1 - (1 - t) ** 3;
      setShown(text.slice(0, m.index) + fmt(target * eased) + text.slice(m.index + m[0].length));
      if (t < 1) id = requestAnimationFrame(step);
    };
    id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- restart only when the text changes
  }, [text, ms]);
  return shown;
}

/* ------------------------------------------------------------------ */
/* Frame                                                               */
/* ------------------------------------------------------------------ */

export function IxCard({
  title,
  sub,
  aside,
  className,
  children,
}: {
  title?: ReactNode;
  sub?: ReactNode;
  aside?: ReactNode;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <section className={cn("ix-glass ix-spot ix-card flex min-w-0 flex-col", className)} onMouseMove={spotlight}>
      {(title || aside) && (
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            {title && <h2 className="text-[17px] font-bold text-[#0e1f2a]">{title}</h2>}
            {sub && <p className="ix-muted mt-1 text-[13px]">{sub}</p>}
          </div>
          {aside}
        </div>
      )}
      {children}
    </section>
  );
}

/** Pill tab bar with a raised white pill on the chosen tab. Scrolls sideways on phones. */
export function IxTabs<K extends string>({
  items,
  value,
  onChange,
  label,
}: {
  items: { key: K; label: string; icon?: typeof ArrowUp }[];
  value: K;
  onChange: (k: K) => void;
  label: string;
}) {
  const rowRef = useRef<HTMLDivElement>(null);
  const pillRef = useRef<HTMLSpanElement>(null);
  // The white pill glides to the chosen tab: its position is set straight on the element.
  useLayoutEffect(() => {
    const place = () => {
      const btn = rowRef.current?.querySelector<HTMLElement>('[aria-current="page"]');
      const pill = pillRef.current;
      if (!btn || !pill) return;
      pill.style.transform = `translateX(${btn.offsetLeft}px)`;
      pill.style.width = `${btn.offsetWidth}px`;
      pill.style.opacity = "1";
    };
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [value, items.length]);
  return (
    <nav aria-label={label} className="ix-glass max-w-full overflow-x-auto rounded-full p-1 [scrollbar-width:none]">
      <div ref={rowRef} className="relative flex w-max gap-0.5">
        <span
          ref={pillRef}
          className="ix-pill pointer-events-none absolute inset-y-0 left-0 rounded-full opacity-0 transition-[transform,width] duration-500 ease-[cubic-bezier(.3,.8,.2,1)] motion-reduce:transition-none"
          aria-hidden
        />
        {items.map(({ key, label: l, icon: Icon }) => {
          const on = key === value;
          return (
            <button
              key={key}
              type="button"
              onClick={() => onChange(key)}
              aria-current={on ? "page" : undefined}
              className={cn(
                "relative z-[1] flex items-center gap-2 rounded-full px-[18px] py-2.5 text-sm font-semibold whitespace-nowrap transition-colors",
                on ? "text-[#0e1f2a]" : "ix-muted hover:text-[#0e1f2a]",
              )}
              data-testid={`ix-tab-${key}`}
            >
              {Icon && <Icon className="size-4" strokeWidth={1.9} aria-hidden />}
              {l}
            </button>
          );
        })}
      </div>
    </nav>
  );
}

/** Glass strength slider (0 = clear, 1 = heavy frost). The shell puts the value in --frost. */
export function IxFrost({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <label className="ix-glass hidden h-10 items-center gap-2.5 rounded-full pr-4 pl-3 sm:flex" title="Glass strength">
      <Droplet className="size-4 text-[#0172c3]" strokeWidth={2} aria-hidden />
      <span className="sr-only">Glass strength</span>
      <input
        type="range"
        min={0}
        max={1}
        step={0.05}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-1.5 w-20 cursor-pointer accent-[#0172c3]"
      />
    </label>
  );
}

/** Small segmented control (for example a period picker). */
export function IxSeg<K extends string>({
  items,
  value,
  onChange,
  label,
  className,
}: {
  items: { key: K; label: string }[];
  value: K;
  onChange: (k: K) => void;
  label: string;
  className?: string;
}) {
  return (
    <div role="group" aria-label={label} className={cn("ix-glass inline-flex items-stretch rounded-full p-1", className)}>
      {items.map((i) => (
        <button
          key={i.key}
          type="button"
          onClick={() => onChange(i.key)}
          aria-pressed={i.key === value}
          className={cn("flex items-center rounded-full px-4 py-2 text-[13px] font-semibold whitespace-nowrap", i.key === value ? "ix-pill text-[#0e1f2a]" : "ix-muted hover:text-[#0e1f2a]")}
        >
          {i.label}
        </button>
      ))}
    </div>
  );
}

/** "↑ 9%" chip in green or red, with optional "vs …" text after it. */
export function IxDelta({ pct, vs, invert = false, suffix = "%" }: { pct: number | null; vs?: string; invert?: boolean; suffix?: string }) {
  if (pct === null || !Number.isFinite(pct)) return vs ? <p className="ix-muted mt-2 text-xs">{vs}</p> : null;
  const up = pct >= 0;
  const good = invert ? !up : up;
  const Arrow = up ? ArrowUp : ArrowDown;
  const shown = Math.abs(Math.round(pct * 10) / 10).toLocaleString("en-IN");
  return (
    <p className="mt-2 flex flex-wrap items-center gap-2 text-xs">
      <span className="ix-chip" style={{ color: good ? IX.good : IX.bad }}>
        <Arrow className="size-3" strokeWidth={2.6} aria-hidden />
        {shown}
        {suffix}
      </span>
      {vs && <span className="ix-muted font-medium">{vs}</span>}
    </p>
  );
}

/** Stat tile: label, small icon in the corner, big number and a change chip. */
export function IxStat({
  label,
  value,
  icon: Icon,
  delta,
  note,
  testId,
}: {
  label: string;
  value: string;
  icon: typeof ArrowUp;
  delta?: { pct: number | null; vs?: string; invert?: boolean; suffix?: string };
  note?: string;
  testId?: string;
}) {
  const shown = useCountUp(value);
  return (
    <div className="ix-glass ix-spot flex min-w-0 flex-col rounded-[28px] px-5 py-[18px]" data-testid={testId} onMouseMove={spotlight}>
      <div className="flex items-start justify-between gap-3">
        <p className="ix-muted text-[13px] font-medium">{label}</p>
        <span className="ix-glass flex size-8 shrink-0 items-center justify-center rounded-[10px] text-[#0172c3]">
          <Icon className="size-4" strokeWidth={1.9} aria-hidden />
        </span>
      </div>
      <p className="mt-1.5 truncate text-[32px] leading-tight font-bold tracking-[-0.02em] text-[#0e1f2a] tabular-nums" aria-label={value}>
        {shown}
      </p>
      {delta ? <IxDelta {...delta} /> : note ? <p className="ix-muted mt-2 truncate text-xs">{note}</p> : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Ring                                                                */
/* ------------------------------------------------------------------ */

/** Thick ring with a ghost ring under it for depth, and the figure in the middle. */
export function IxRing({ fraction, center, centerSub, label }: { fraction: number; center: string; centerSub: string; label: string }) {
  const id = useId().replace(/:/g, "");
  const r = 50;
  const c = 2 * Math.PI * r;
  const f = Math.max(0, Math.min(1, fraction));
  const shownCenter = useCountUp(center);
  const len = Math.max(f * c - 0.01, 0.01);
  return (
    <svg viewBox="0 0 124 132" className="mx-auto w-[184px] max-w-full" role="img" aria-label={label}>
      <defs>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={IX.bright} />
          <stop offset="1" stopColor={IX.deep} />
        </linearGradient>
      </defs>
      <circle cx="62" cy="68" r={r} fill="none" strokeWidth="13" stroke={IX.blue} opacity=".1" />
      <circle cx="62" cy="62" r={r} fill="none" strokeWidth="13" stroke={IX.blue} opacity=".14" />
      {f > 0 && (
        <circle
          cx="62"
          cy="62"
          r={r}
          fill="none"
          strokeWidth="13"
          stroke={`url(#${id}g)`}
          strokeLinecap="round"
          strokeDasharray={`${c} ${c}`}
          strokeDashoffset={c - len}
          transform="rotate(-90 62 62)"
          className="ix-sweep"
          style={{ filter: "drop-shadow(0 4px 6px rgb(2 45 95 / .25))", ["--len" as string]: `${c}` }}
        />
      )}
      <circle cx="62" cy="62" r="38" fill="#fff" fillOpacity=".35" />
      <text x="62" y="64" textAnchor="middle" fontSize="20" fontWeight="700" fill={IX.ink} letterSpacing="-.5">
        {shownCenter}
      </text>
      <text x="62" y="79" textAnchor="middle" fontSize="8.5" fill={IX.muted}>
        {centerSub}
      </text>
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Bars                                                                */
/* ------------------------------------------------------------------ */

export interface IxBar {
  label: string;
  value: number;
  /** Lines shown in the hover tip. */
  tip: string[];
  /** Optional colour for this bar (for example green or red against a cut-off). */
  tone?: "good" | "bad";
}

/** Vertical gradient bars with rounded tops, gridlines, an optional dashed line, and a glass tip on hover. */
export function IxBars({
  bars,
  max,
  format,
  line,
  height = 210,
  label,
  everyNthLabel,
}: {
  bars: IxBar[];
  max?: number;
  format: (v: number) => string;
  line?: { value: number; label: string };
  height?: number;
  label: string;
  everyNthLabel?: number;
}) {
  const id = useId().replace(/:/g, "");
  const [hover, setHover] = useState<number | null>(null);
  const W = 640;
  const H = height;
  const left = 46;
  const right = 8;
  const top = 14;
  const bottom = 26;
  const top0 = Math.max(max ?? 0, line?.value ?? 0, ...bars.map((b) => b.value), 1);
  const step = niceStep(top0 / 4);
  const yMax = step * Math.ceil(top0 / step);
  const ticks = Array.from({ length: Math.round(yMax / step) + 1 }, (_, i) => i * step);
  const n = Math.max(bars.length, 1);
  const slot = (W - left - right) / n;
  const bw = Math.min(26, slot * 0.62);
  const x = (i: number) => left + slot * i + slot / 2;
  const y = (v: number) => top + (1 - v / yMax) * (H - top - bottom);
  const nth = everyNthLabel ?? Math.max(1, Math.ceil(n / 8));
  const h = hover !== null ? bars[hover] : null;

  return (
    <div className="relative mt-3" onMouseLeave={() => setHover(null)}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={label}>
        <defs>
          <linearGradient id={`${id}b`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={IX.bright} />
            <stop offset="1" stopColor={IX.bright} stopOpacity=".35" />
          </linearGradient>
          <linearGradient id={`${id}g`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={IX.green} />
            <stop offset="1" stopColor={IX.green} stopOpacity=".35" />
          </linearGradient>
          <linearGradient id={`${id}r`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={IX.red} />
            <stop offset="1" stopColor={IX.red} stopOpacity=".35" />
          </linearGradient>
          <linearGradient id={`${id}s`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#fff" stopOpacity=".45" />
            <stop offset=".5" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
        </defs>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={left} x2={W - right} y1={y(t)} y2={y(t)} stroke={IX.grid} shapeRendering="crispEdges" />
            <text x={left - 8} y={y(t) + 4} textAnchor="end" fontSize="11" fontWeight="500" fill={IX.faint}>
              {format(t)}
            </text>
          </g>
        ))}
        {line && (
          <g>
            <line x1={left} x2={W - right} y1={y(line.value)} y2={y(line.value)} stroke={IX.amber} strokeWidth="1.5" strokeDasharray="5 5" />
            <text x={W - right} y={y(line.value) - 6} textAnchor="end" fontSize="11" fontWeight="600" fill="#b45309">
              {line.label}
            </text>
          </g>
        )}
        {bars.map((b, i) => {
          const yy = y(b.value);
          const hh = Math.max(H - bottom - yy, 3);
          const fill = b.tone === "good" ? `url(#${id}g)` : b.tone === "bad" ? `url(#${id}r)` : `url(#${id}b)`;
          const dim = hover !== null && hover !== i;
          return (
            <g key={i} opacity={dim ? 0.38 : 1} style={{ transition: "opacity .25s" }}>
              <g className="ix-grow" style={{ ["--i" as string]: i }}>
                <rect x={x(i) - bw / 2} y={H - bottom - hh} width={bw} height={hh} rx={Math.min(bw / 2, 7)} fill={fill} />
                <rect x={x(i) - bw / 2} y={H - bottom - hh} width={bw} height={hh} rx={Math.min(bw / 2, 7)} fill={`url(#${id}s)`} />
              </g>
              <rect x={x(i) - slot / 2} y={top} width={slot} height={H - top - bottom} fill="transparent" onMouseEnter={() => setHover(i)} />
              {(i % nth === 0 || (i === n - 1 && (n - 1) % nth >= nth / 2)) && (
                <text x={x(i)} y={H - 8} textAnchor="middle" fontSize="11" fontWeight="500" fill={IX.faint}>
                  {b.label}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      {h && hover !== null && (
        <div
          className="ix-glass pointer-events-none absolute z-10 min-w-[150px] rounded-[14px] px-3 py-2.5 text-xs"
          style={{ left: `${(x(hover) / W) * 100}%`, top: 0, transform: `translateX(${x(hover) / W > 0.65 ? "-105%" : "8%"})`, background: "rgb(255 255 255 / .86)" }}
        >
          {h.tip.map((t, k) => (
            <p key={k} className={k === 0 ? "ix-muted mb-1 font-semibold" : "font-semibold text-[#0e1f2a]"}>
              {t}
            </p>
          ))}
        </div>
      )}
      <details className="ix-muted mt-3 text-[13px]">
        <summary className="cursor-pointer font-medium select-none hover:text-[#0e1f2a]">Show data table</summary>
        <div className="mt-2 max-h-64 overflow-auto rounded-xl bg-white/50 p-2">
          <table className="w-full text-left text-xs tabular-nums">
            <tbody>
              {bars.map((b, i) => (
                <tr key={i} className="border-b border-[rgba(14,31,42,.06)] last:border-0">
                  <th scope="row" className="py-1.5 pr-3 font-semibold text-[#0e1f2a]">
                    {b.tip[0] ?? b.label}
                  </th>
                  <td className="py-1.5">{b.tip.slice(1).join(" · ") || format(b.value)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}

function niceStep(raw: number) {
  if (raw <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(raw));
  for (const m of [1, 2, 2.5, 5, 10]) if (m * p >= raw) return m * p;
  return 10 * p;
}

/* ------------------------------------------------------------------ */
/* Radar                                                               */
/* ------------------------------------------------------------------ */

export interface IxRadarSeries {
  key: string;
  label: string;
  color: string;
  /** One value per axis, 0..max. */
  values: number[];
  /** How the value of axis i is shown under the chart (defaults to the rounded value). */
  display?: (i: number) => string;
}

/**
 * Radar (spider) chart. A tab per series; the chosen series is bold, the others faint.
 * Hover or tab to an axis: its label turns dark, a ring pulses on that point, and the
 * line under the chart shows that axis and its value.
 */
export function IxRadar({ axes, series, max = 100, label }: { axes: string[]; series: IxRadarSeries[]; max?: number; label: string }) {
  const [pick, setPick] = useState(series[0]?.key ?? "");
  const [fill, setFill] = useState(true);
  const [axis, setAxis] = useState(0);
  const chosen = series.find((s) => s.key === pick) ?? series[0];
  const W = 330;
  const H = 280;
  const cx = W / 2;
  const cy = 142;
  const R = 88;
  const n = Math.max(axes.length, 3);
  const ang = (i: number) => -Math.PI / 2 + (i * 2 * Math.PI) / n;
  const pt = (i: number, v: number) => {
    const r = (Math.max(0, Math.min(max, v)) / max) * R;
    return [cx + r * Math.cos(ang(i)), cy + r * Math.sin(ang(i))] as const;
  };
  const poly = (vals: number[]) => vals.map((v, i) => pt(i, v).map((q) => q.toFixed(1)).join(",")).join(" ");
  /** Pie wedge around axis i, out past the labels: the hover area for that axis. */
  const wedge = (i: number) => {
    const a0 = ang(i) - Math.PI / n;
    const a1 = ang(i) + Math.PI / n;
    const r = R * 1.45;
    return `M${cx},${cy} L${cx + r * Math.cos(a0)},${cy + r * Math.sin(a0)} A${r},${r} 0 0 1 ${cx + r * Math.cos(a1)},${cy + r * Math.sin(a1)} Z`;
  };

  if (!chosen || axes.length < 3) {
    return <p className="ix-muted mt-6 rounded-2xl bg-white/40 p-6 text-center text-sm">The radar appears once there are answers in at least three subjects.</p>;
  }
  const a = Math.min(axis, axes.length - 1);
  const [hx, hy] = pt(a, chosen.values[a] ?? 0);
  const shownValue = chosen.display ? chosen.display(a) : String(Math.round(chosen.values[a] ?? 0));

  return (
    <div className="mt-4 flex flex-1 flex-col">
      {series.length > 1 && (
        <div className="flex rounded-full bg-white/35 p-1 shadow-[inset_0_1px_1px_#fff]">
          {series.map((s) => (
            <button
              key={s.key}
              type="button"
              onClick={() => setPick(s.key)}
              aria-pressed={s.key === chosen.key}
              className={cn("flex-1 rounded-full px-3 py-2 text-[13px] font-semibold transition-colors", s.key === chosen.key ? "ix-pill text-[#0e1f2a]" : "ix-muted hover:text-[#0e1f2a]")}
            >
              {s.label}
            </button>
          ))}
        </div>
      )}
      <div className="mt-3 flex flex-wrap justify-center gap-4 text-xs">
        {series.map((s) => (
          <span key={s.key} className="ix-muted flex items-center gap-1.5">
            <span className="size-2 rounded-full" style={{ background: s.color }} aria-hidden />
            {s.label}
          </span>
        ))}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="mx-auto mt-1 h-auto w-full max-w-[380px] overflow-visible" role="img" aria-label={label}>
        {[0.25, 0.5, 0.75, 1].map((k) => (
          <polygon key={k} points={poly(axes.map(() => max * k))} fill={k === 1 ? IX.blue : "none"} fillOpacity=".04" stroke={IX.blue} strokeOpacity=".14" />
        ))}
        {axes.map((_, i) => {
          const [x1, y1] = pt(i, max);
          return <line key={i} x1={cx} y1={cy} x2={x1} y2={y1} stroke={IX.blue} strokeOpacity={i === a ? 0.3 : 0.12} />;
        })}
        <g className="ix-pop" style={{ transformOrigin: `${cx}px ${cy}px` }}>
          {series
            .filter((s) => s.key !== chosen.key)
            .map((s) => (
              <g key={s.key} opacity=".46">
                <polygon points={poly(s.values)} fill="none" stroke={s.color} strokeWidth="1.5" strokeLinejoin="round" />
                {s.values.map((v, i) => {
                  const [px, py] = pt(i, v);
                  return <circle key={i} cx={px} cy={py} r="2.2" fill={s.color} />;
                })}
              </g>
            ))}
          <polygon
            points={poly(chosen.values)}
            fill={chosen.color}
            fillOpacity={fill ? 0.18 : 0}
            stroke={chosen.color}
            strokeWidth="2.5"
            strokeLinejoin="round"
            style={{ transition: "fill-opacity .3s" }}
          />
          {chosen.values.map((v, i) => {
            const [px, py] = pt(i, v);
            return <circle key={i} cx={px} cy={py} r={i === a ? 5 : 4} fill={chosen.color} stroke="#fff" strokeWidth="2" />;
          })}
          {/* Pulsing ring on the axis being looked at */}
          <circle key={`${chosen.key}-${a}`} cx={hx} cy={hy} r="6" className="ix-pulse" fill="none" stroke={chosen.color} strokeWidth="2" />
          <circle cx={hx} cy={hy} r="8.5" fill="none" stroke={chosen.color} strokeWidth="2" />
        </g>
        {axes.map((name, i) => {
          const [lx, ly0] = pt(i, max * 1.14);
          const ly = ly0 < cy - 8 ? ly0 - 6 : ly0 > cy + 8 ? ly0 + 14 : ly0 + 4;
          const on = i === a;
          return (
            <g
              key={name}
              role="button"
              tabIndex={0}
              aria-label={`${chosen.label}, ${name}: ${chosen.display ? chosen.display(i) : Math.round(chosen.values[i] ?? 0)}`}
              onMouseEnter={() => setAxis(i)}
              onFocus={() => setAxis(i)}
              onClick={() => setAxis(i)}
              className="cursor-pointer outline-none [&:focus-visible_text]:underline"
            >
              <path d={wedge(i)} fill="transparent" />
              <text
                x={lx}
                y={ly}
                textAnchor={Math.abs(lx - cx) < 4 ? "middle" : lx > cx ? "start" : "end"}
                fontSize="11"
                fontWeight={on ? 700 : 500}
                fill={on ? IX.ink : IX.muted}
                style={{ transition: "fill .2s" }}
              >
                {name}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="mt-auto flex items-center justify-between border-t border-[rgba(14,31,42,.08)] pt-3 text-[13px]">
        <span className="ix-muted" aria-live="polite">
          {axes[a]} <b className="ml-1.5 text-[15px] text-[#0e1f2a]">{shownValue}</b>
        </span>
        <label className="ix-muted flex cursor-pointer items-center gap-2">
          <input type="checkbox" checked={fill} onChange={(e) => setFill(e.target.checked)} className="size-4 accent-[#0172c3]" />
          Fill area
        </label>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Stacked capsule bars                                                */
/* ------------------------------------------------------------------ */

/** Columns made of separate rounded capsules, one per part, with a summary of the chosen column below. */
export function IxStacked({
  columns,
  keys,
  label,
  format = (v) => v.toLocaleString("en-IN"),
  height = 270,
}: {
  columns: { label: string; sub?: string; parts: number[] }[];
  keys: { name: string; color: string; edge?: string }[];
  label: string;
  format?: (v: number) => string;
  height?: number;
}) {
  const [sel, setSel] = useState(columns.length - 1);
  const W = 560;
  const H = height;
  const left = 34;
  const right = 6;
  const top = 10;
  const bottom = 26;
  const totals = columns.map((c) => c.parts.reduce((t, v) => t + v, 0));
  const top0 = Math.max(...totals, 1);
  const step = niceStep(top0 / 2);
  const yMax = step * Math.ceil(top0 / step);
  const n = Math.max(columns.length, 1);
  const slot = (W - left - right) / n;
  const bw = Math.min(22, slot * 0.5);
  const x = (i: number) => left + slot * i + slot / 2;
  const scale = (v: number) => (v / yMax) * (H - top - bottom);
  const gap = 3;
  const chosen = columns[Math.min(sel, columns.length - 1)];

  return (
    <div className="mt-3 flex flex-1 flex-col">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={label}>
        {[0, yMax / 2, yMax].map((t) => (
          <g key={t}>
            <line x1={left} x2={W - right} y1={H - bottom - scale(t)} y2={H - bottom - scale(t)} stroke={IX.grid} shapeRendering="crispEdges" />
            <text x={left - 8} y={H - bottom - scale(t) + 4} textAnchor="end" fontSize="11" fontWeight="500" fill={IX.faint}>
              {format(t)}
            </text>
          </g>
        ))}
        {columns.map((c, i) => {
          const on = i === sel;
          // Height of each capsule, then where it starts: stacked upwards from the baseline.
          const heights = c.parts.map((v) => (v > 0 ? Math.max(scale(v) - gap, bw * 0.6) : 0));
          const tops = heights.map((_, k) => H - bottom - heights.slice(0, k + 1).reduce((t, hgt) => t + hgt + (hgt ? gap : 0), 0) + gap);
          return (
            <g key={i} style={{ cursor: "pointer" }} onMouseEnter={() => setSel(i)} onClick={() => setSel(i)}>
              <rect x={x(i) - slot / 2} y={top} width={slot} height={H - top - bottom} fill="transparent" />
              {c.parts.map((v, k) => {
                if (v <= 0) return null;
                const hh = heights[k];
                const yy = tops[k];
                return (
                  <g key={k} className="ix-grow" style={{ ["--i" as string]: i * 2 + k }}>
                    {/* Solid colour with a darker edge, so each capsule stands out from the glass */}
                    <rect x={x(i) - bw / 2} y={yy} width={bw} height={hh} rx={bw / 2} fill={keys[k].color} stroke={keys[k].edge ?? keys[k].color} strokeWidth="1.5" />
                    <rect x={x(i) - bw / 2 + 3} y={yy + 3} width={bw * 0.3} height={Math.max(hh - 6, 2)} rx={bw * 0.15} fill="#fff" fillOpacity=".22" />
                  </g>
                );
              })}
              <text x={x(i)} y={H - 8} textAnchor="middle" fontSize="11" fontWeight={on ? 700 : 500} fill={on ? IX.ink : IX.faint}>
                {c.label}
              </text>
            </g>
          );
        })}
      </svg>
      {/* The chart is a picture to screen readers (role="img"); this table carries the same numbers for them. */}
      <table className="sr-only">
        <caption>{label}</caption>
        <thead>
          <tr>
            <th scope="col">Column</th>
            {keys.map((k) => (
              <th key={k.name} scope="col">
                {k.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {columns.map((c, i) => (
            <tr key={i}>
              <th scope="row">{c.sub ? `${c.label} (${c.sub})` : c.label}</th>
              {keys.map((k, idx) => (
                <td key={k.name}>{format(c.parts[idx] ?? 0)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-2 flex flex-wrap justify-center gap-4 text-xs">
        {keys.map((k) => (
          <span key={k.name} className="ix-muted flex items-center gap-1.5">
            <span className="size-2.5 rounded-full" style={{ background: k.color }} aria-hidden />
            {k.name}
          </span>
        ))}
      </div>
      {chosen && (
        <div className="mt-auto grid grid-cols-[1.3fr_repeat(3,1fr)] gap-3 border-t border-[rgba(14,31,42,.08)] pt-3 text-[13px]" style={{ gridTemplateColumns: `1.3fr repeat(${keys.length}, 1fr)` }}>
          <div className="min-w-0">
            <p className="truncate font-bold text-[#0e1f2a]">{chosen.label}</p>
            {chosen.sub && <p className="ix-muted truncate text-xs">{chosen.sub}</p>}
          </div>
          {keys.map((k, idx) => (
            <div key={k.name} className="min-w-0">
              <p className="ix-muted truncate text-xs">{k.name}</p>
              <p className="font-bold text-[#0e1f2a] tabular-nums">{format(chosen.parts[idx] ?? 0)}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
