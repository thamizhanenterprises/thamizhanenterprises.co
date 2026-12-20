"use client";

import { useState } from "react";

/**
 * Stylised schematic of Tamil Nadu's main lines with trains moving on them.
 * Hover (or tap / focus) a line in the legend or on the map to highlight it;
 * hover a station to see which lines serve it. Colours come from theme tokens
 * (--series-1/2/3), so they adapt to light and dark mode.
 */

// lx/ly = label offset, a = text anchor
const stations = [
  { id: "MAS", name: "Chennai", x: 452, y: 62, major: true, lx: 12, ly: 4, a: "start" },
  { id: "AJJ", name: "Arakkonam", x: 382, y: 70, lx: 0, ly: -12, a: "middle" },
  { id: "KPD", name: "Katpadi", x: 312, y: 86, lx: 0, ly: 22, a: "middle" },
  { id: "JTJ", name: "Jolarpettai", x: 238, y: 116, lx: -12, ly: 4, a: "end" },
  { id: "SA", name: "Salem", x: 204, y: 204, major: true, lx: -12, ly: 4, a: "end" },
  { id: "ED", name: "Erode", x: 142, y: 244, lx: 0, ly: -12, a: "middle" },
  { id: "CBE", name: "Coimbatore", x: 62, y: 262, major: true, lx: 0, ly: 24, a: "middle" },
  { id: "VM", name: "Villupuram", x: 412, y: 184, lx: 12, ly: 4, a: "start" },
  { id: "TPJ", name: "Trichy", x: 314, y: 276, major: true, lx: 12, ly: 4, a: "start" },
  { id: "MDU", name: "Madurai", x: 262, y: 364, major: true, lx: 12, ly: 4, a: "start" },
  { id: "TEN", name: "Tirunelveli", x: 226, y: 430, lx: 12, ly: 4, a: "start" },
] as const;

type StationId = (typeof stations)[number]["id"];
const at = (id: StationId) => stations.find((s) => s.id === id)!;
const path = (ids: StationId[]) => ids.map((id, i) => `${i ? "L" : "M"}${at(id).x} ${at(id).y}`).join(" ");

const lines = [
  { id: "west", name: "Western main line", via: "Chennai → Coimbatore", stops: ["MAS", "AJJ", "KPD", "JTJ", "SA", "ED", "CBE"] as StationId[], color: "var(--series-1)", dur: "11s" },
  { id: "south", name: "Southern main line", via: "Chennai → Tirunelveli", stops: ["MAS", "VM", "TPJ", "MDU", "TEN"] as StationId[], color: "var(--series-2)", dur: "9s" },
  { id: "link", name: "Salem – Trichy link", via: "Cross-country", stops: ["SA", "TPJ"] as StationId[], color: "var(--series-3)", dur: "5s" },
];

export function RailMap() {
  const [active, setActive] = useState<string | null>(null);
  const [station, setStation] = useState<StationId | null>(null);

  const dim = (id: string) => (active && active !== id ? 0.18 : 1);
  const hovered = station ? at(station) : null;
  const servedBy = station ? lines.filter((l) => l.stops.includes(station)) : [];

  return (
    <div className="relative">
      <svg
        viewBox="0 0 520 470"
        className="h-auto w-full select-none"
        role="img"
        aria-label="Interactive map of Tamil Nadu rail lines"
        onMouseLeave={() => {
          setActive(null);
          setStation(null);
        }}
      >
        <defs>
          <filter id="train-glow" x="-100%" y="-100%" width="300%" height="300%">
            <feGaussianBlur stdDeviation="3" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          {lines.map((l) => (
            <path key={l.id} id={`rail-${l.id}`} d={path(l.stops)} />
          ))}
        </defs>

        {lines.map((l) => {
          const d = path(l.stops);
          const on = active === l.id;
          return (
            <g key={l.id} style={{ opacity: dim(l.id), transition: "opacity .25s ease" }}>
              {/* glow bed */}
              <path d={d} fill="none" style={{ stroke: l.color }} strokeOpacity={on ? 0.28 : 0.14} strokeWidth={on ? 14 : 10} strokeLinejoin="round" strokeLinecap="round" />
              {/* rail */}
              <path d={d} fill="none" style={{ stroke: l.color }} strokeWidth={on ? 2.6 : 1.8} strokeLinejoin="round" />
              {/* moving sleepers */}
              <path d={d} fill="none" style={{ stroke: "var(--bg)" }} strokeOpacity=".7" strokeWidth="1.8" strokeDasharray="2 18" strokeLinejoin="round" className="animate-dash" />
              {/* wide invisible hit area */}
              <path
                d={d}
                fill="none"
                stroke="transparent"
                strokeWidth="22"
                strokeLinejoin="round"
                className="cursor-pointer"
                onMouseEnter={() => setActive(l.id)}
                onClick={() => setActive(on ? null : l.id)}
              />
            </g>
          );
        })}

        {/* trains: there and back on each line */}
        {lines.map((l, i) => (
          <g key={`t-${l.id}`} filter="url(#train-glow)" style={{ opacity: dim(l.id), transition: "opacity .25s ease" }}>
            <circle r="5" style={{ fill: l.color }} className="pointer-events-none">
              <animateMotion dur={l.dur} repeatCount="indefinite" keyPoints="0;1;0" keyTimes="0;0.5;1" calcMode="linear" begin={`${i * 0.8}s`}>
                <mpath href={`#rail-${l.id}`} />
              </animateMotion>
            </circle>
          </g>
        ))}

        {/* stations */}
        {stations.map((s) => {
          const major = "major" in s;
          const lit = station === s.id || (active !== null && lines.find((l) => l.id === active)?.stops.includes(s.id));
          return (
            <g
              key={s.id}
              className="cursor-pointer"
              onMouseEnter={() => setStation(s.id)}
              onMouseLeave={() => setStation(null)}
              style={{ opacity: active && !lit ? 0.35 : 1, transition: "opacity .25s ease" }}
            >
              <circle cx={s.x} cy={s.y} r="14" fill="transparent" />
              <circle
                cx={s.x}
                cy={s.y}
                r={station === s.id ? (major ? 8 : 6) : major ? 6 : 4}
                className="fill-ink-950 stroke-white"
                strokeWidth={major ? 2 : 1.4}
                style={{ transition: "r .2s ease" }}
              />
              <text
                x={s.x + s.lx}
                y={s.y + s.ly}
                textAnchor={s.a}
                className={`font-mono ${lit ? "fill-white" : "fill-ink-300"} stroke-ink-950`}
                fontSize={major ? 12 : 10.5}
                fontWeight={lit ? 600 : 400}
                paintOrder="stroke"
                strokeWidth="4"
              >
                {s.name}
              </text>
            </g>
          );
        })}
      </svg>

      {/* station tooltip */}
      {hovered && (
        <div
          className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-lg border border-white/10 bg-ink-950/95 px-3 py-2 text-xs shadow-xl backdrop-blur"
          style={{ left: `${(hovered.x / 520) * 100}%`, top: `calc(${(hovered.y / 470) * 100}% - 14px)` }}
        >
          <p className="font-semibold text-white">
            {hovered.name} <span className="font-mono text-ink-400">{hovered.id}</span>
          </p>
          <div className="mt-1 flex flex-col gap-0.5">
            {servedBy.map((l) => (
              <span key={l.id} className="flex items-center gap-1.5 whitespace-nowrap text-ink-300">
                <span className="size-2 rounded-full" style={{ background: l.color }} />
                {l.name}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* legend: also the keyboard / touch way to highlight a line */}
      <ul className="mt-3 flex flex-wrap gap-2" aria-label="Rail lines">
        {lines.map((l) => {
          const on = active === l.id;
          return (
            <li key={l.id}>
              <button
                type="button"
                onMouseEnter={() => setActive(l.id)}
                onMouseLeave={() => setActive(null)}
                onFocus={() => setActive(l.id)}
                onBlur={() => setActive(null)}
                onClick={() => setActive(on ? null : l.id)}
                aria-pressed={on}
                className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs transition ${
                  on ? "border-white/30 bg-white/[0.06] text-white" : "border-white/10 text-ink-300 hover:text-white"
                }`}
              >
                <span className="h-0.5 w-4 rounded-full" style={{ background: l.color }} />
                {l.name}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
