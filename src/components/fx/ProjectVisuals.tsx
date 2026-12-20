/**
 * Small schematic visuals for the project cards. They show what each system does,
 * using the data palette only where it means something.
 */

/** Block planner: three track sections over a day; trains (grey) and maintenance blocks (blue) never overlap. */
export function PlannerVisual() {
  const lanes = [
    { label: "MAS–AJJ", trains: [[4, 14], [30, 40], [62, 70], [86, 94]], blocks: [[16, 28]] },
    { label: "AJJ–KPD", trains: [[8, 16], [36, 46], [70, 80]], blocks: [[48, 66]] },
    { label: "KPD–JTJ", trains: [[2, 10], [22, 30], [50, 58], [82, 92]], blocks: [[60, 79]] },
  ];
  return (
    <figure className="mt-6" aria-label="Maintenance blocks scheduled between trains on three track sections">
      <div className="mb-2 flex justify-between font-mono text-[10px] text-ink-400">
        <span>00:00</span>
        <span>12:00</span>
        <span>24:00</span>
      </div>
      <div className="grid gap-2">
        {lanes.map((l, li) => (
          <div key={l.label} className="grid grid-cols-[4.2rem_1fr] items-center gap-3">
            <span className="font-mono text-[10px] text-ink-400">{l.label}</span>
            <div className="relative h-5 rounded-[4px] bg-white/[0.04]">
              {l.trains.map(([a, b], i) => (
                <span key={`t${i}`} className="absolute inset-y-1 rounded-[3px] bg-ink-400/50" style={{ left: `${a}%`, width: `${b - a}%` }} />
              ))}
              {l.blocks.map(([a, b], i) => (
                <span
                  key={`b${i}`}
                  className="plan-block absolute inset-y-0.5 rounded-[3px] bg-series-1"
                  style={{ left: `${a}%`, width: `${b - a}%`, animationDelay: `${li * 0.25}s` }}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
      <figcaption className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[10px] text-ink-400">
        <span className="flex items-center gap-1.5"><span className="h-2 w-3 rounded-[2px] bg-ink-400/50" /> Trains</span>
        <span className="flex items-center gap-1.5"><span className="h-2 w-3 rounded-[2px] bg-series-1" /> Maintenance block</span>
        <span className="ml-auto flex items-center gap-1.5 text-go"><span className="size-1.5 rounded-full bg-go" /> 0 conflicts</span>
      </figcaption>
    </figure>
  );
}

/** Route engine: a small station graph with the shortest path highlighted. */
export function RouteVisual() {
  const n = {
    A: [20, 70], B: [70, 30], C: [80, 105], D: [140, 60], E: [150, 120], F: [210, 85],
  } as const;
  const edges: [keyof typeof n, keyof typeof n][] = [["A", "B"], ["A", "C"], ["B", "D"], ["C", "D"], ["C", "E"], ["D", "F"], ["E", "F"]];
  const path: (keyof typeof n)[] = ["A", "C", "D", "F"];
  const d = path.map((k, i) => `${i ? "L" : "M"}${n[k][0]} ${n[k][1]}`).join(" ");
  return (
    <figure className="mt-6" aria-label="Station graph with the shortest route highlighted">
      <svg viewBox="0 0 230 140" className="h-auto w-full">
        {edges.map(([a, b]) => (
          <line key={a + b} x1={n[a][0]} y1={n[a][1]} x2={n[b][0]} y2={n[b][1]} className="stroke-ink-600" strokeWidth="1.5" />
        ))}
        <path d={d} fill="none" style={{ stroke: "var(--series-3)" }} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" className="route-draw" pathLength={1} />
        {(Object.keys(n) as (keyof typeof n)[]).map((k) => {
          const on = path.includes(k);
          return (
            <g key={k}>
              <circle cx={n[k][0]} cy={n[k][1]} r={on ? 6 : 4.5} className="fill-ink-950" style={{ stroke: on ? "var(--series-3)" : "var(--ink-400)" }} strokeWidth="2" />
            </g>
          );
        })}
      </svg>
      <figcaption className="mt-1 flex justify-between font-mono text-[10px] text-ink-400">
        <span>Dijkstra · A*</span>
        <span className="text-series-3">shortest: 4 hops</span>
      </figcaption>
    </figure>
  );
}

/** Delay portal: a week of average delay, bars coloured by status band. */
export function PortalVisual() {
  const days = [
    { d: "Mon", v: 4 }, { d: "Tue", v: 9 }, { d: "Wed", v: 3 }, { d: "Thu", v: 18 },
    { d: "Fri", v: 12 }, { d: "Sat", v: 6 }, { d: "Sun", v: 2 },
  ];
  const max = 20;
  const cls = (v: number) => (v <= 5 ? "bg-go" : v <= 15 ? "bg-amber" : "bg-danger");
  return (
    <figure className="mt-6" aria-label="Average delay per day for one week, coloured by status">
      <div className="flex h-28 items-end gap-2">
        {days.map((x, i) => (
          <div key={x.d} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
            <span className="font-mono text-[10px] text-ink-400 tabular-nums">{x.v}′</span>
            <div className={`bar-grow w-full rounded-t-[4px] ${cls(x.v)}`} style={{ height: `${(x.v / max) * 100}%`, animationDelay: `${i * 60}ms` }} />
          </div>
        ))}
      </div>
      <div className="mt-2 flex gap-2 border-t border-white/10 pt-2">
        {days.map((x) => (
          <span key={x.d} className="flex-1 text-center font-mono text-[10px] text-ink-400">{x.d}</span>
        ))}
      </div>
      <figcaption className="mt-3 flex flex-wrap gap-x-4 gap-y-1 font-mono text-[10px] text-ink-400">
        <span className="flex items-center gap-1.5"><span className="size-1.5 rounded-full bg-go" /> On time ≤5′</span>
        <span className="flex items-center gap-1.5"><span className="size-1.5 rounded-full bg-amber" /> Minor ≤15′</span>
        <span className="flex items-center gap-1.5"><span className="size-1.5 rounded-full bg-danger" /> Late</span>
      </figcaption>
    </figure>
  );
}
