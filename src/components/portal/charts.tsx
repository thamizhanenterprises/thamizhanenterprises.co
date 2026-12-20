"use client";

import { useState } from "react";

/**
 * Small dependency-free SVG charts for the dashboard.
 * Single-series, one hue (cyan) for magnitude, thin marks, recessive grid,
 * hover tooltips on every mark.
 */

// Delay buckets in order: Early, On time, 5–15, 15–30, 30–60, 60+.
// Status colours, always shown with their text label underneath.
const BUCKET_COLORS = ["bg-go/60", "bg-go", "bg-amber", "bg-serious", "bg-danger", "bg-danger/70"];

const fmt = (n: number) => (Math.abs(n) >= 100 ? Math.round(n).toString() : n.toFixed(1));

/* ------------------------------------------------------------- */
/* Line / area chart over time with crosshair tooltip             */
/* ------------------------------------------------------------- */
export function TrendChart({
  data,
  unit = "min",
}: {
  data: { label: string; value: number; sub?: string }[];
  unit?: string;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 640;
  const H = 220;
  const P = { t: 16, r: 12, b: 26, l: 36 };
  const iw = W - P.l - P.r;
  const ih = H - P.t - P.b;

  if (!data.length) return <Empty />;

  const max = Math.max(5, ...data.map((d) => d.value));
  const min = Math.min(0, ...data.map((d) => d.value));
  const x = (i: number) => P.l + (data.length === 1 ? iw / 2 : (i / (data.length - 1)) * iw);
  const y = (v: number) => P.t + ih - ((v - min) / (max - min)) * ih;
  const ticks = niceTicks(min, max, 4);

  const line = data.map((d, i) => `${i ? "L" : "M"}${x(i)} ${y(d.value)}`).join(" ");
  const area = `${line} L${x(data.length - 1)} ${y(min)} L${x(0)} ${y(min)} Z`;
  const h = hover !== null ? data[hover] : null;

  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full"
        role="img"
        aria-label="Average delay per day"
        onMouseLeave={() => setHover(null)}
        onMouseMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          const px = ((e.clientX - r.left) / r.width) * W;
          const i = Math.round(((px - P.l) / iw) * (data.length - 1));
          setHover(Math.max(0, Math.min(data.length - 1, i)));
        }}
      >
        <defs>
          <linearGradient id="trend-fill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" style={{ stopColor: "var(--series-1)" }} stopOpacity=".32" />
            <stop offset="1" style={{ stopColor: "var(--series-1)" }} stopOpacity="0" />
          </linearGradient>
        </defs>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={P.l} x2={W - P.r} y1={y(t)} y2={y(t)} stroke="white" strokeOpacity={t === 0 ? 0.18 : 0.06} />
            <text x={P.l - 8} y={y(t) + 3.5} textAnchor="end" fontSize="10" className="fill-ink-400 font-mono">
              {t}
            </text>
          </g>
        ))}
        <path d={area} fill="url(#trend-fill)" />
        <path d={line} fill="none" style={{ stroke: "var(--series-1)" }} strokeWidth="2.25" strokeLinejoin="round" strokeLinecap="round" />
        {[0, Math.floor((data.length - 1) / 2), data.length - 1]
          .filter((v, i, a) => a.indexOf(v) === i)
          .map((i) => (
            <text key={i} x={x(i)} y={H - 8} textAnchor={i === 0 ? "start" : i === data.length - 1 ? "end" : "middle"} fontSize="10" className="fill-ink-400 font-mono">
              {data[i].label}
            </text>
          ))}
        {h && hover !== null && (
          <g>
            <line x1={x(hover)} x2={x(hover)} y1={P.t} y2={P.t + ih} stroke="white" strokeOpacity=".25" strokeDasharray="3 3" />
            <circle cx={x(hover)} cy={y(h.value)} r="5" style={{ fill: "var(--series-1)", stroke: "var(--bg)" }} strokeWidth="2.5" />
          </g>
        )}
      </svg>
      {h && hover !== null && (
        <Tooltip leftPct={(x(hover) / W) * 100}>
          <span className="text-ink-400">{h.label}</span>
          <span className="font-semibold text-white">
            {fmt(h.value)} {unit}
          </span>
          {h.sub && <span className="text-ink-400">{h.sub}</span>}
        </Tooltip>
      )}
    </div>
  );
}

/* ------------------------------------------------------------- */
/* Horizontal ranked bars                                         */
/* ------------------------------------------------------------- */
export function RankBars({
  data,
  unit = "min",
}: {
  data: { label: string; value: number; sub?: string }[];
  unit?: string;
}) {
  const [hover, setHover] = useState<number | null>(null);
  if (!data.length) return <Empty />;
  const max = Math.max(1, ...data.map((d) => Math.abs(d.value)));

  return (
    <ul className="grid gap-2.5">
      {data.map((d, i) => (
        <li
          key={d.label}
          className="group grid grid-cols-[5rem_1fr_4.75rem] items-center gap-3 text-sm"
          onMouseEnter={() => setHover(i)}
          onMouseLeave={() => setHover(null)}
        >
          <span className="truncate font-mono text-xs text-ink-300" title={d.label}>
            {d.label}
          </span>
          <span className="relative h-2.5 rounded-full bg-white/[0.04]">
            <span
              className={`absolute inset-y-0 left-0 rounded-full transition-colors ${hover === i ? "bg-accent" : "bg-accent/75"}`}
              style={{ width: `${Math.max(2, (Math.abs(d.value) / max) * 100)}%` }}
            />
          </span>
          <span className="text-right font-mono text-xs whitespace-nowrap text-ink-100 tabular-nums">
            {fmt(d.value)}
            <span className="text-ink-400"> {unit}</span>
          </span>
          {hover === i && d.sub && <span className="col-span-3 -mt-1 text-[11px] text-ink-400">{d.sub}</span>}
        </li>
      ))}
    </ul>
  );
}

/* ------------------------------------------------------------- */
/* Vertical histogram                                             */
/* ------------------------------------------------------------- */
export function Histogram({ data }: { data: { label: string; count: number }[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const total = data.reduce((a, b) => a + b.count, 0);
  if (!total) return <Empty />;
  const max = Math.max(...data.map((d) => d.count));

  return (
    <div className="relative">
      <div className="flex h-44 items-end gap-[2px]">
        {data.map((d, i) => (
          <div
            key={d.label}
            className="relative flex h-full flex-1 cursor-default items-end"
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(null)}
          >
            <div
              className={`w-full rounded-t-[4px] transition-opacity ${BUCKET_COLORS[i] ?? "bg-accent"} ${hover === null || hover === i ? "opacity-100" : "opacity-45"}`}
              style={{ height: `${Math.max(1.5, (d.count / max) * 100)}%` }}
            />
            {hover === i && (
              <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 -translate-x-1/2 rounded-lg border border-white/10 bg-ink-850 px-2.5 py-1.5 text-xs whitespace-nowrap shadow-xl">
                <span className="font-semibold text-white">{d.count.toLocaleString()}</span>{" "}
                <span className="text-ink-400">stops · {((d.count / total) * 100).toFixed(1)}%</span>
              </div>
            )}
          </div>
        ))}
      </div>
      <div className="mt-2 flex gap-[2px] border-t border-white/10 pt-2">
        {data.map((d) => (
          <span key={d.label} className="flex-1 text-center font-mono text-[10px] leading-tight text-ink-400">
            {d.label}
          </span>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------- */
/* Two-value comparison (e.g. peak vs off-peak)                   */
/* ------------------------------------------------------------- */
export function Compare({ a, b, unit = "min" }: { a: { label: string; value: number }; b: { label: string; value: number }; unit?: string }) {
  const max = Math.max(1, a.value, b.value);
  return (
    <div className="grid gap-3">
      {[a, b].map((r, i) => (
        <div key={r.label}>
          <div className="mb-1.5 flex items-baseline justify-between text-xs">
            <span className="text-ink-300">{r.label}</span>
            <span className="font-mono text-ink-100 tabular-nums">
              {fmt(r.value)} <span className="text-ink-400">{unit}</span>
            </span>
          </div>
          <div className="h-2 rounded-full bg-white/[0.04]">
            <div className={`h-full rounded-full ${i === 0 ? "bg-accent" : "bg-ink-400/60"}`} style={{ width: `${Math.max(2, (r.value / max) * 100)}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}

function Tooltip({ leftPct, children }: { leftPct: number; children: React.ReactNode }) {
  return (
    <div
      className="pointer-events-none absolute top-1 z-10 flex -translate-x-1/2 flex-col rounded-lg border border-white/10 bg-ink-850/95 px-3 py-2 text-xs shadow-xl backdrop-blur"
      style={{ left: `clamp(60px, ${leftPct}%, calc(100% - 60px))` }}
    >
      {children}
    </div>
  );
}

function Empty() {
  return <p className="grid h-40 place-items-center text-sm text-ink-400">No data yet</p>;
}

function niceTicks(min: number, max: number, count: number) {
  const span = max - min || 1;
  const step0 = span / count;
  const mag = 10 ** Math.floor(Math.log10(step0));
  const step = [1, 2, 5, 10].map((m) => m * mag).find((s) => s >= step0) ?? step0;
  const out: number[] = [];
  for (let v = Math.ceil(min / step) * step; v <= max + 1e-9; v += step) out.push(Math.round(v * 100) / 100);
  return out;
}
