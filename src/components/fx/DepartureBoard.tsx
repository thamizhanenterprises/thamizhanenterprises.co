/**
 * Departure-board marquee (Magic UI "Marquee" pattern, pure CSS).
 * Shows sample departures; status colour always sits next to its text label.
 * Pauses on hover and when the visitor prefers reduced motion.
 */
type Row = { no: string; name: string; from: string; to: string; time: string; status: "On time" | "Delayed" | "Boarding"; mins?: number };

const rows: Row[] = [
  { no: "12635", name: "Vaigai Exp", from: "MS", to: "MDU", time: "13:50", status: "On time" },
  { no: "12673", name: "Cheran Exp", from: "MAS", to: "CBE", time: "22:00", status: "Delayed", mins: 12 },
  { no: "12243", name: "Shatabdi", from: "MAS", to: "CBE", time: "07:15", status: "Boarding" },
  { no: "12605", name: "Pallavan Exp", from: "MS", to: "KKDI", time: "15:45", status: "On time" },
  { no: "12631", name: "Nellai Exp", from: "MS", to: "TEN", time: "20:10", status: "Delayed", mins: 6 },
  { no: "16127", name: "Guruvayur Exp", from: "MS", to: "GUV", time: "10:20", status: "On time" },
];

const tone = { "On time": "text-go", Delayed: "text-amber", Boarding: "text-series-1" } as const;
const dot = { "On time": "bg-go", Delayed: "bg-amber", Boarding: "bg-series-1" } as const;

function Item({ r }: { r: Row }) {
  return (
    <li className="flex shrink-0 items-center gap-3 px-6 font-mono text-xs whitespace-nowrap">
      <span className="text-ink-400">{r.time}</span>
      <span className="font-semibold text-white">{r.no}</span>
      <span className="text-ink-300 uppercase">{r.name}</span>
      <span className="text-ink-400">
        {r.from} → {r.to}
      </span>
      <span className={`flex items-center gap-1.5 ${tone[r.status]}`}>
        <span className={`size-1.5 rounded-full ${dot[r.status]}`} />
        {r.status}
        {r.mins ? ` +${r.mins}′` : ""}
      </span>
      <span className="ml-3 h-3 w-px bg-white/10" aria-hidden />
    </li>
  );
}

export function DepartureBoard() {
  return (
    <section aria-label="Sample departures" className="relative border-y border-white/[0.07] bg-ink-900/60">
      <div className="mx-auto flex max-w-6xl items-center">
        <p className="relative z-10 hidden shrink-0 items-center gap-2 border-r border-white/[0.07] bg-ink-900 py-3 pr-5 pl-5 font-mono text-[11px] tracking-[0.2em] text-ink-400 uppercase sm:flex">
          <span className="size-1.5 animate-pulse-dot rounded-full bg-go" />
          Departures
        </p>
        <div className="marquee-mask group relative flex-1 overflow-hidden py-3">
          <ul className="marquee-track flex w-max group-hover:[animation-play-state:paused]">
            {rows.map((r) => (
              <Item key={r.no} r={r} />
            ))}
            {rows.map((r) => (
              <Item key={`dup-${r.no}`} r={r} />
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
