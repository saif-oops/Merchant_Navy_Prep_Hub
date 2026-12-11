"use client";

import { useId, useState } from "react";

const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
const short = (n: number) => (n >= 100000 ? `₹${+(n / 100000).toFixed(1)}L` : n >= 1000 ? `₹${+(n / 1000).toFixed(1)}k` : `₹${Math.round(n)}`);

/** Smallest of 1, 2, 2.5, 5 × 10^k that is at least n (and at least min). */
function niceMax(n: number, min: number): number {
  const v = Math.max(n, min);
  const p = 10 ** Math.floor(Math.log10(v));
  return [1, 2, 2.5, 5, 10].map((m) => m * p).find((x) => x >= v) ?? v;
}

/** Smooth path through points (horizontal tangents), as in the KPI cards and the students line. */
function smooth(pts: [number, number][]): string {
  if (!pts.length) return "";
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1];
    const [x1, y1] = pts[i];
    const mx = (x0 + x1) / 2;
    d += ` C${mx.toFixed(1)} ${y0.toFixed(1)} ${mx.toFixed(1)} ${y1.toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}`;
  }
  return d;
}

/** Small area line for a KPI card: one value per day, last 7 days. */
export function Sparkline({ values, color }: { values: number[]; color: string }) {
  const max = Math.max(...values);
  const min = Math.min(...values);
  const step = 94 / Math.max(1, values.length - 1);
  const pts = values.map((v, i) => [2 + i * step, max === min ? 26 : 38 - ((v - min) / (max - min)) * 32] as [number, number]);
  const line = smooth(pts);
  const end = pts[pts.length - 1];
  return (
    <svg width="96" height="44" viewBox="0 0 96 44" aria-hidden className="shrink-0 overflow-visible">
      <path d={`${line} L96 44 L2 44 Z`} fill={color} opacity={0.18} />
      <path d={line} fill="none" stroke={color} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={end[0]} cy={end[1]} r={4} fill="#fff" stroke={color} strokeWidth={2.4} />
    </svg>
  );
}

export interface MonthPoint {
  key: string;
  label: string;
  earningsInr: number;
  students: number;
}

/** Earnings as glass capsules and new students as a smooth line, last 6 months. Hover a month for its numbers. */
export function MonthsChart({ months }: { months: MonthPoint[] }) {
  const id = useId().replace(/:/g, "");
  const best = months.reduce((b, m, i) => (m.earningsInr > months[b].earningsInr ? i : b), months.length - 1);
  const [active, setActive] = useState<number | null>(null);
  const shown = active ?? best;

  const left = 50;
  const right = 640;
  const top = 20;
  const bottom = 240;
  const h = bottom - top;
  const slot = (right - left) / months.length;
  const cx = (i: number) => left + slot * i + slot / 2;
  // Three equal steps of a round size (₹500, ₹1k, ₹2.5k, ₹5k…), so every axis label is a round number.
  const stepE = niceMax(Math.max(...months.map((m) => m.earningsInr)) / 3, 500);
  const maxE = stepE * 3;
  const maxS = niceMax(Math.max(...months.map((m) => m.students)), 10);
  const yE = (v: number) => bottom - (v / maxE) * h;
  const yS = (v: number) => bottom - (v / maxS) * h * 0.85;
  const linePts = months.map((m, i) => [cx(i), yS(m.students)] as [number, number]);
  const line = smooth(linePts);
  const m = months[shown];
  const tipW = 118;
  const tipX = shown >= months.length / 2 ? cx(shown) - 26 - tipW : cx(shown) + 26;
  const tipY = Math.max(top, Math.min(yE(m.earningsInr) - 10, bottom - 70));

  return (
    <svg viewBox="0 0 660 284" width="100%" role="img" aria-label="Earnings and new students per month for the last six months" className="block overflow-visible">
      <defs>
        <linearGradient id={`${id}b`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7cc6ff" />
          <stop offset=".5" stopColor="#1f8ee0" />
          <stop offset="1" stopColor="#164f88" />
        </linearGradient>
        <linearGradient id={`${id}h`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#b9e3ff" />
          <stop offset=".45" stopColor="#2b93de" />
          <stop offset="1" stopColor="#0a4f9a" />
        </linearGradient>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity=".55" />
          <stop offset=".45" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${id}a`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#14b8a6" stopOpacity=".3" />
          <stop offset="1" stopColor="#14b8a6" stopOpacity="0" />
        </linearGradient>
        <filter id={`${id}g`} x="-50%" y="-20%" width="200%" height="140%">
          <feDropShadow dx="0" dy="8" stdDeviation="8" floodColor="#0172c3" floodOpacity=".45" />
        </filter>
      </defs>
      {[0, 1, 2, 3].map((k) => {
        const v = stepE * k;
        const y = yE(v);
        return (
          <g key={k}>
            <text x={40} y={y + 4} textAnchor="end" fontSize={11} fill="#46648a">
              {short(v)}
            </text>
            <line x1={left} x2={right} y1={y} y2={y} stroke="#164f88" strokeOpacity={k === 0 ? 0.2 : 0.12} strokeDasharray={k === 0 ? undefined : "4 6"} />
          </g>
        );
      })}
      {months.map((mo, i) => {
        const x = cx(i);
        const y = yE(mo.earningsInr);
        const isOn = i === shown;
        return (
          <g key={mo.key} onMouseEnter={() => setActive(i)} onMouseLeave={() => setActive(null)} className="cursor-default">
            <rect x={x - 19} y={top} width={38} height={h} rx={19} fill="#fff" fillOpacity={isOn ? 0.5 : 0.3} stroke="#fff" strokeOpacity={0.9} />
            {mo.earningsInr > 0 && (
              <>
                <rect x={x - 16} y={y} width={32} height={Math.max(bottom - 3 - y, 6)} rx={16} fill={`url(#${id}${isOn ? "h" : "b"})`} filter={isOn ? `url(#${id}g)` : undefined} />
                <rect x={x - 16} y={y} width={32} height={Math.max(bottom - 3 - y, 6)} rx={16} fill={`url(#${id}s)`} />
              </>
            )}
            <text x={x} y={264} textAnchor="middle" fontSize={12} fontWeight={600} fill={isOn ? "#021e4e" : "#33506f"}>
              {mo.label}
            </text>
          </g>
        );
      })}
      <path d={`${line} L${cx(months.length - 1)} ${bottom} L${cx(0)} ${bottom} Z`} fill={`url(#${id}a)`} pointerEvents="none" />
      <path d={line} fill="none" stroke="#14b8a6" strokeWidth={3} strokeLinecap="round" pointerEvents="none" />
      {linePts.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={i === shown ? 6.5 : 5} fill="#fff" stroke="#14b8a6" strokeWidth={2.6} pointerEvents="none" />
      ))}
      <g pointerEvents="none">
        <rect x={tipX} y={tipY} width={tipW} height={58} rx={14} fill="#021e4e" fillOpacity={0.9} />
        <text x={tipX + 14} y={tipY + 18} fontSize={11} fill="#9fc6ea">
          {m.label} {m.key.slice(0, 4)}
        </text>
        <text x={tipX + 14} y={tipY + 37} fontSize={16} fontWeight={700} fill="#fff" fontFamily="var(--font-grotesk)">
          {inr(m.earningsInr)}
        </text>
        <text x={tipX + 14} y={tipY + 51} fontSize={10.5} fill="#7ee6d6">
          {m.students} new student{m.students === 1 ? "" : "s"}
        </text>
      </g>
    </svg>
  );
}

export const DONUT_COLORS = [
  { from: "#7cc6ff", to: "#0a5fae", dot: "#1f8ee0" },
  { from: "#c4b5fd", to: "#6d28d9", dot: "#8b5cf6" },
  { from: "#7ef0dc", to: "#0d9488", dot: "#14b8a6" },
  { from: "#ffd59e", to: "#ea580c", dot: "#f97316" },
  { from: "#cbd5e1", to: "#64748b", dot: "#94a3b8" },
];

/** Ring of rounded segments with a glass disc in the middle showing the total. */
export function Donut({ parts, total, caption }: { parts: { label: string; value: number }[]; total: number; caption: string }) {
  const id = useId().replace(/:/g, "");
  const r = 70;
  const c = 2 * Math.PI * r;
  const gap = parts.length > 1 ? 26 : 0;
  const lens = parts.map((p) => (total ? (p.value / total) * c : 0));
  const arcs = lens.map((len, i) => {
    const start = lens.slice(0, i).reduce((t, l) => t + l, 0);
    return { i, draw: Math.max(len - gap, 0.5), offset: -(start + gap / 2) };
  });
  return (
    <svg width="220" height="220" viewBox="0 0 200 200" role="img" aria-label={`${caption}: ${parts.map((p) => `${p.label} ${inr(p.value)}`).join(", ") || "none"}`}>
      <defs>
        {DONUT_COLORS.map((col, i) => (
          <linearGradient key={i} id={`${id}${i}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={col.from} />
            <stop offset="1" stopColor={col.to} />
          </linearGradient>
        ))}
        <radialGradient id={`${id}disc`} cx=".35" cy=".25" r=".9">
          <stop offset="0" stopColor="#fff" stopOpacity=".95" />
          <stop offset="1" stopColor="#fff" stopOpacity=".35" />
        </radialGradient>
        <filter id={`${id}sh`} x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="6" stdDeviation="6" floodColor="#021e4e" floodOpacity=".2" />
        </filter>
      </defs>
      <circle cx="100" cy="100" r={r} fill="none" stroke="#fff" strokeOpacity={0.55} strokeWidth={22} />
      {total > 0 && (
        <g transform="rotate(-90 100 100)" fill="none" strokeWidth={18} strokeLinecap="round" filter={`url(#${id}sh)`}>
          {arcs.map((a) => (
            <circle key={a.i} cx="100" cy="100" r={r} stroke={`url(#${id}${Math.min(a.i, DONUT_COLORS.length - 1)})`} strokeDasharray={`${a.draw} ${c - a.draw}`} strokeDashoffset={a.offset} />
          ))}
        </g>
      )}
      <circle cx="100" cy="100" r="54" fill={`url(#${id}disc)`} stroke="#fff" strokeWidth={1.5} filter={`url(#${id}sh)`} />
      <text x="100" y="90" textAnchor="middle" fontSize={11} fill="#46648a">
        Total
      </text>
      <text x="100" y="112" textAnchor="middle" fontSize={total >= 1000000 ? 17 : 21} fontWeight={700} fill="#021e4e" fontFamily="var(--font-grotesk)">
        {inr(total)}
      </text>
      <text x="100" y="128" textAnchor="middle" fontSize={10.5} fill="#46648a">
        {caption}
      </text>
    </svg>
  );
}
