/** Small SVG charts for the performance report. Plain SVG, so they also print to PDF. */

export interface DonutSlice {
  label: string;
  value: number;
  color: string;
  /** Text drawn on the slice, e.g. "55 min". */
  caption?: string;
}

/** Subject colours: logo blues first, then the warm accents used in the report design. */
export const SUBJECT_COLORS = ["#0A4FA3", "#2B93DE", "#7C3AED", "#F97316", "#F59E0B", "#16A34A", "#0EA5A4", "#DB2777", "#64748B"];
export const UNUSED_COLOR = "#A3A9B5";

function arc(cx: number, cy: number, r: number, start: number, end: number) {
  const p = (a: number) => [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  const [x1, y1] = p(start);
  const [x2, y2] = p(end);
  const large = end - start > Math.PI ? 1 : 0;
  return `M ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2}`;
}

function donutParts(slices: DonutSlice[], total: number) {
  const out: (DonutSlice & { start: number; end: number; mid: number; sweep: number })[] = [];
  let angle = -Math.PI / 2;
  for (const s of slices) {
    if (s.value <= 0) continue;
    const sweep = (s.value / total) * Math.PI * 2;
    const start = angle;
    angle += sweep;
    out.push({ ...s, start, end: angle, mid: start + sweep / 2, sweep });
  }
  return out;
}

export function Donut({ slices, centerTop, centerBottom, size = 260 }: { slices: DonutSlice[]; centerTop: string; centerBottom: string; size?: number }) {
  const total = slices.reduce((t, s) => t + s.value, 0) || 1;
  const c = size / 2;
  const r = size * 0.36;
  const stroke = size * 0.22;
  const parts = donutParts(slices, total);
  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="h-auto w-full max-w-[260px]" role="img" aria-label={`${centerTop} ${centerBottom}`}>
      {parts.length === 1 ? (
        <circle cx={c} cy={c} r={r} fill="none" stroke={parts[0].color} strokeWidth={stroke} />
      ) : (
        parts.map((p) => (
          <path key={p.label} d={arc(c, c, r, p.start, p.end - 0.004)} fill="none" stroke={p.color} strokeWidth={stroke} />
        ))
      )}
      {parts
        .filter((p) => p.sweep > 0.32 && p.caption)
        .map((p) => (
          <text
            key={`t-${p.label}`}
            x={c + r * Math.cos(p.mid)}
            y={c + r * Math.sin(p.mid)}
            textAnchor="middle"
            dominantBaseline="middle"
            fill="#fff"
            fontSize={size * 0.05}
            fontWeight={700}
          >
            {p.caption}
          </text>
        ))}
      <circle cx={c} cy={c} r={r - stroke / 2 - 2} fill="#fff" />
      <text x={c} y={c - size * 0.02} textAnchor="middle" fill="#021E4E" fontSize={size * 0.1} fontWeight={700} fontFamily="var(--font-display)">
        {centerTop}
      </text>
      <text x={c} y={c + size * 0.08} textAnchor="middle" fill="#46648A" fontSize={size * 0.05}>
        {centerBottom}
      </text>
    </svg>
  );
}

export interface LinePoint {
  label: string;
  value: number | null;
  /** Text above the point, e.g. "78.5%". */
  caption?: string;
}

/** Line chart with a soft fill; points with no value are skipped. */
export function LineChart({
  points,
  min,
  max,
  ticks,
  tickFormat,
  yTitle,
  xTitle,
  highlightLast,
  reference,
  color = "#0A4FA3",
}: {
  points: LinePoint[];
  min: number;
  max: number;
  ticks: number[];
  tickFormat: (n: number) => string;
  yTitle?: string;
  xTitle?: string;
  highlightLast?: boolean;
  /** Dashed horizontal line, e.g. the expected cutoff. */
  reference?: { value: number; label: string };
  /** Line and point colour; the fill and the last-point badge are tints of it. */
  color?: string;
}) {
  const areaId = `mnph-area-${color.replace(/[^a-z0-9]/gi, "")}`;
  const W = 560;
  const H = 260;
  const left = 72;
  const right = 44;
  const top = 34;
  const bottom = xTitle ? 56 : 38;
  const plotW = W - left - right;
  const plotH = H - top - bottom;
  const span = max - min || 1;
  const x = (i: number) => left + (points.length === 1 ? plotW / 2 : (i / (points.length - 1)) * plotW);
  const y = (v: number) => top + plotH - ((Math.min(max, Math.max(min, v)) - min) / span) * plotH;
  const known = points.map((p, i) => ({ ...p, i })).filter((p): p is typeof p & { value: number } => p.value !== null);
  const line = known.map((p) => `${x(p.i)},${y(p.value)}`).join(" ");
  const area = known.length > 1 ? `M ${x(known[0].i)},${top + plotH} L ${line.replaceAll(" ", " L ")} L ${x(known.at(-1)!.i)},${top + plotH} Z` : "";
  const lastIndex = known.at(-1)?.i;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={yTitle ?? "Chart"}>
      <defs>
        <linearGradient id={areaId} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.26" />
          <stop offset="100%" stopColor={color} stopOpacity="0.02" />
        </linearGradient>
      </defs>
      {ticks.map((t) => (
        <g key={t}>
          <line x1={left} x2={W - right} y1={y(t)} y2={y(t)} stroke="#DCE6F0" strokeWidth={1} />
          <text x={left - 8} y={y(t)} textAnchor="end" dominantBaseline="middle" fontSize={12} fill="#46648A">
            {tickFormat(t)}
          </text>
        </g>
      ))}
      <line x1={left} x2={left} y1={top} y2={top + plotH} stroke="#9FB4CA" />
      <line x1={left} x2={W - right} y1={top + plotH} y2={top + plotH} stroke="#9FB4CA" />
      {area && <path d={area} fill={`url(#${areaId})`} />}
      {reference && reference.value >= min && reference.value <= max && (
        <g>
          <line x1={left} x2={W - right} y1={y(reference.value)} y2={y(reference.value)} stroke="#D97706" strokeWidth={2} strokeDasharray="6 5" />
          <text x={W - right} y={y(reference.value) - 6} textAnchor="end" fontSize={11} fontWeight={600} fill="#B45309">
            {reference.label}
          </text>
        </g>
      )}
      {known.length > 1 && <polyline points={line} fill="none" stroke={color} strokeWidth={3} strokeLinejoin="round" />}
      {known.map((p) => (
        <g key={p.i}>
          <circle cx={x(p.i)} cy={y(p.value)} r={5.5} fill="#fff" stroke={color} strokeWidth={3} />
          {p.caption &&
            (highlightLast && p.i === lastIndex ? (
              <g>
                <rect x={x(p.i) - 34} y={y(p.value) - 34} width={68} height={22} rx={11} fill={color} />
                <text x={x(p.i)} y={y(p.value) - 19} textAnchor="middle" fontSize={13} fontWeight={700} fill="#fff">
                  {p.caption}
                </text>
              </g>
            ) : (
              <text x={x(p.i)} y={y(p.value) - 14} textAnchor="middle" fontSize={13} fontWeight={700} fill="#021E4E">
                {p.caption}
              </text>
            ))}
        </g>
      ))}
      {points.map((p, i) => (
        <text key={`x-${i}`} x={x(i)} y={top + plotH + 20} textAnchor="middle" fontSize={12} fill="#021E4E">
          {p.label}
        </text>
      ))}
      {xTitle && (
        <text x={left + plotW / 2} y={H - 8} textAnchor="middle" fontSize={12} fill="#46648A">
          {xTitle}
        </text>
      )}
      {yTitle && (
        <text x={16} y={top + plotH / 2} textAnchor="middle" fontSize={12} fill="#46648A" transform={`rotate(-90 16 ${top + plotH / 2})`}>
          {yTitle}
        </text>
      )}
    </svg>
  );
}
