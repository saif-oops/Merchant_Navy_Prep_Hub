"use client";

import { useId, useState } from "react";

export interface ScorePoint {
  id: string;
  title: string;
  date: string;
  percent: number;
}

/** Percentage in each of the latest tests as glass capsules, with a dashed line at the student's average. */
export function ScoreBars({ points }: { points: ScorePoint[] }) {
  const id = useId().replace(/:/g, "");
  const [active, setActive] = useState<number | null>(null);
  const shown = active ?? points.length - 1;
  const left = 46;
  const right = 640;
  const top = 20;
  const bottom = 232;
  const h = bottom - top;
  const slot = (right - left) / Math.max(points.length, 1);
  const w = Math.min(38, slot * 0.55);
  const cx = (i: number) => left + slot * i + slot / 2;
  const y = (p: number) => bottom - (Math.max(0, Math.min(100, p)) / 100) * h;
  const avg = points.reduce((t, p) => t + p.percent, 0) / Math.max(points.length, 1);
  const p = points[shown];
  const tipW = 150;
  const tipX = cx(shown) + (shown >= points.length / 2 ? -w / 2 - 10 - tipW : w / 2 + 10);
  const tipY = Math.max(top, Math.min(y(p.percent) - 8, bottom - 62));
  const short = (t: string) => (t.length > 22 ? `${t.slice(0, 21)}…` : t);

  return (
    <svg viewBox="0 0 660 270" width="100%" role="img" aria-label={`Score in your last ${points.length} tests: ${points.map((x) => `${x.title} ${Math.round(x.percent)}%`).join(", ")}`} className="block overflow-visible">
      <defs>
        <linearGradient id={`${id}b`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7cc6ff" />
          <stop offset=".5" stopColor="#1f8ee0" />
          <stop offset="1" stopColor="#164f88" />
        </linearGradient>
        <linearGradient id={`${id}h`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#b9f0d8" />
          <stop offset=".45" stopColor="#10b981" />
          <stop offset="1" stopColor="#047857" />
        </linearGradient>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity=".55" />
          <stop offset=".45" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      {[0, 25, 50, 75, 100].map((t) => (
        <g key={t}>
          <text x={36} y={y(t) + 4} textAnchor="end" fontSize={11} fill="#46648a">
            {t}%
          </text>
          <line x1={left} x2={right} y1={y(t)} y2={y(t)} stroke="#164f88" strokeOpacity={t === 0 ? 0.2 : 0.1} strokeDasharray={t === 0 ? undefined : "4 6"} />
        </g>
      ))}
      {points.map((pt, i) => {
        const on = i === shown;
        const yy = y(pt.percent);
        return (
          <g key={pt.id} onMouseEnter={() => setActive(i)} onMouseLeave={() => setActive(null)}>
            <rect x={cx(i) - w / 2 - 3} y={top} width={w + 6} height={h} rx={(w + 6) / 2} fill="#fff" fillOpacity={on ? 0.5 : 0.3} stroke="#fff" strokeOpacity={0.9} />
            <rect x={cx(i) - w / 2} y={yy} width={w} height={Math.max(bottom - 3 - yy, 6)} rx={w / 2} fill={`url(#${id}${on ? "h" : "b"})`} />
            <rect x={cx(i) - w / 2} y={yy} width={w} height={Math.max(bottom - 3 - yy, 6)} rx={w / 2} fill={`url(#${id}s)`} />
            <text x={cx(i)} y={254} textAnchor="middle" fontSize={12} fontWeight={600} fill={on ? "#021e4e" : "#33506f"}>
              #{i + 1}
            </text>
          </g>
        );
      })}
      {points.length > 1 && (
        <g pointerEvents="none">
          <line x1={left} x2={right} y1={y(avg)} y2={y(avg)} stroke="#f59e0b" strokeWidth={2} strokeDasharray="6 5" />
          <text x={left + 6} y={y(avg) - 6} fontSize={11} fontWeight={600} fill="#b45309">
            Your average {Math.round(avg)}%
          </text>
        </g>
      )}
      <g pointerEvents="none">
        <rect x={tipX} y={tipY} width={tipW} height={56} rx={14} fill="#021e4e" fillOpacity={0.9} />
        <text x={tipX + 12} y={tipY + 18} fontSize={11} fill="#9fc6ea">
          {short(p.title)}
        </text>
        <text x={tipX + 12} y={tipY + 38} fontSize={17} fontWeight={700} fill="#fff" fontFamily="var(--font-grotesk)">
          {Math.round(p.percent * 10) / 10}%
        </text>
        <text x={tipX + 12} y={tipY + 50} fontSize={10} fill="#7ee6d6">
          {p.date}
        </text>
      </g>
    </svg>
  );
}
