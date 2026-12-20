"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { MapPin, Radio, Search, X } from "lucide-react";
import { delayClass, fmtMin, stationCalls, type DelayMap, type StationCall } from "@/lib/live/engine";
import { ago, useClock, useLiveData, useLiveRides } from "@/lib/live/hooks";

const WINDOWS = [
  { label: "Next 2 h", after: 120 },
  { label: "Next 4 h", after: 240 },
  { label: "Next 8 h", after: 480 },
];
const POPULAR = ["MS", "MAS", "TBM", "CGL", "VM", "TPJ", "MDU", "CBE", "SA", "ED", "TEN", "NCJ", "KPD", "JTJ", "RMM"];

export function StationBoard({ delays }: { delays: DelayMap | null }) {
  const { data, error } = useLiveData();
  const rides = useLiveRides();
  const now = useClock(15000);
  const router = useRouter();
  const params = useSearchParams();
  const code = (params.get("st") ?? "").toUpperCase();
  const [query, setQuery] = useState("");
  const [after, setAfter] = useState(240);
  const [showGone, setShowGone] = useState(false);

  // stations that at least one train calls at
  const served = useMemo(() => {
    if (!data) return [];
    const count = new Map<number, number>();
    data.trains.forEach((t) => t.s.forEach(([st]) => count.set(st, (count.get(st) ?? 0) + 1)));
    return [...count.entries()]
      .map(([idx, n]) => ({ idx, code: data.stations[idx][0], name: data.stations[idx][1], inTN: data.stations[idx][4] === 1, n }))
      .sort((a, b) => b.n - a.n);
  }, [data]);

  const station = useMemo(() => served.find((s) => s.code === code) ?? null, [served, code]);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return served
      .filter((s) => s.code.toLowerCase().startsWith(q) || s.name.toLowerCase().includes(q))
      .sort((a, b) => Number(b.code.toLowerCase() === q) - Number(a.code.toLowerCase() === q) || b.n - a.n)
      .slice(0, 8);
  }, [served, query]);

  const calls = useMemo(
    () => (data && station ? stationCalls(data, station.idx, now, delays, showGone ? 60 : 2, after) : []),
    [data, station, now, delays, after, showGone],
  );
  const rideBy = useMemo(() => new Map(rides.map((r) => [r.train_no, r])), [rides]);

  const pick = (c: string) => {
    setQuery("");
    router.replace(`/portal/live/stations?st=${encodeURIComponent(c)}`, { scroll: false });
  };

  if (error) return <p className="panel p-6 text-sm text-danger">{error}</p>;

  return (
    <div className="grid gap-4">
      {/* station picker */}
      <div className="relative">
        <div className="panel flex items-center gap-2 px-3">
          <Search className="size-4 text-ink-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && matches[0] && pick(matches[0].code)}
            placeholder={station ? `Change station (now ${station.name})` : "Station name or code, e.g. Madurai or MDU"}
            className="h-11 flex-1 bg-transparent text-sm outline-none placeholder:text-ink-400"
            aria-label="Find a station"
          />
          {query && (
            <button onClick={() => setQuery("")} aria-label="Clear" className="text-ink-400 hover:text-white">
              <X className="size-4" />
            </button>
          )}
        </div>
        {matches.length > 0 && (
          <ul className="panel absolute inset-x-0 top-full z-20 mt-1 py-1 shadow-xl">
            {matches.map((s) => (
              <li key={s.code}>
                <button onClick={() => pick(s.code)} className="flex w-full items-center gap-3 px-3 py-2 text-left text-sm hover:bg-white/[0.06]">
                  <span className="w-12 font-mono text-xs text-series-1">{s.code}</span>
                  <span className="flex-1 truncate">{s.name}</span>
                  <span className="font-mono text-[11px] text-ink-400">{s.n} trains</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {!station && (
        <div className="panel p-5">
          <p className="text-sm text-ink-300">{data ? "Pick a station, or start with a busy one:" : "Loading stations…"}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {POPULAR.filter((c) => served.some((s) => s.code === c)).map((c) => (
              <button key={c} onClick={() => pick(c)} className="rounded-full border border-white/10 px-3 py-1 font-mono text-xs text-ink-200 hover:border-white/30 hover:text-white">
                {c} · {served.find((s) => s.code === c)?.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {station && (
        <section className="panel overflow-hidden" aria-label={`Departure board for ${station.name}`}>
          <header className="flex flex-wrap items-end justify-between gap-3 border-b border-white/10 p-4 sm:p-5">
            <div>
              <p className="font-mono text-xs text-series-1">{station.code}</p>
              <h2 className="font-display text-xl font-bold sm:text-2xl">{station.name}</h2>
              <p className="mt-1 text-xs text-ink-400">
                {fmtMin(now)} IST · {calls.filter((c) => c.status !== "gone").length} trains due or at the platform
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex rounded-md bg-white/[0.04] p-0.5 text-xs">
                {WINDOWS.map((w) => (
                  <button key={w.after} onClick={() => setAfter(w.after)} className={`rounded px-2.5 py-1 ${after === w.after ? "bg-signal text-ink-950" : "text-ink-300 hover:text-white"}`}>
                    {w.label}
                  </button>
                ))}
              </div>
              <label className="flex items-center gap-1.5 text-xs text-ink-300">
                <input type="checkbox" checked={showGone} onChange={(e) => setShowGone(e.target.checked)} className="accent-current" />
                Show departed
              </label>
              <Link href={`/portal/live?st=${station.code}`} className="flex items-center gap-1 rounded-md border border-white/10 px-2.5 py-1 text-xs text-ink-300 hover:text-white">
                <MapPin className="size-3.5" /> Map
              </Link>
            </div>
          </header>

          {calls.length === 0 ? (
            <p className="p-6 text-sm text-ink-400">No trains due in this window. Try a longer window.</p>
          ) : (
            <>
              {/* desktop table */}
              <table className="hidden w-full text-sm md:table">
                <thead className="font-mono text-[10px] tracking-wider text-ink-400 uppercase">
                  <tr className="border-b border-white/10">
                    <th className="px-5 py-2 text-left font-normal">Train</th>
                    <th className="px-3 py-2 text-left font-normal">From → To</th>
                    <th className="px-3 py-2 text-right font-normal">Arr</th>
                    <th className="px-3 py-2 text-right font-normal">Dep</th>
                    <th className="px-3 py-2 text-left font-normal">Expected</th>
                    <th className="px-5 py-2 text-right font-normal">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {calls.map((c) => (
                    <Row key={`${c.number}-${c.dayOffset}`} c={c} live={rideBy.get(c.number)?.seen_at} />
                  ))}
                </tbody>
              </table>
              {/* phone list */}
              <ul className="divide-y divide-white/10 md:hidden">
                {calls.map((c) => (
                  <Card key={`${c.number}-${c.dayOffset}`} c={c} live={rideBy.get(c.number)?.seen_at} />
                ))}
              </ul>
            </>
          )}
          <p className="border-t border-white/10 px-5 py-3 text-[11px] leading-relaxed text-ink-400">
            Times come from open timetables (about 2016) and are shifted by each train&apos;s typical delay from your team&apos;s records.
            Trains marked <span className="text-go">Live GPS</span> have a teammate sharing their position in ride mode.
          </p>
        </section>
      )}
    </div>
  );
}

function expected(c: StationCall) {
  const t = c.dep ?? c.arr;
  if (t === null) return "—";
  return fmtMin(t + (c.delay ?? 0));
}

function StatusText({ c }: { c: StationCall }) {
  if (c.status === "gone") return <span className="text-ink-400">Departed</span>;
  if (c.status === "at") return <span className="font-semibold text-go">At platform</span>;
  if (c.inMin < 1) return <span className="font-semibold text-go">Arriving</span>;
  if (c.inMin < 60) return <span className="text-white">in {Math.round(c.inMin)} min</span>;
  return <span className="text-ink-300">in {Math.floor(c.inMin / 60)} h {Math.round(c.inMin % 60)} min</span>;
}

function DelayText({ c }: { c: StationCall }) {
  const cls = delayClass(c.delay);
  if (cls === "sched") return <span className="text-ink-400">Timetable</span>;
  const d = Math.round(c.delay ?? 0);
  const color = cls === "late" ? "text-danger" : cls === "minor" ? "text-amber" : "text-go";
  return <span className={color}>{d > 0 ? `+${d} min usual` : "Usually on time"}</span>;
}

function LiveBadge({ seen }: { seen?: string }) {
  if (!seen) return null;
  return (
    <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-go/15 px-1.5 py-0.5 font-mono text-[10px] text-go" title={`Last GPS ${ago(seen)}`}>
      <Radio className="size-3" /> Live GPS
    </span>
  );
}

function Row({ c, live }: { c: StationCall; live?: string }) {
  return (
    <tr className={`border-b border-white/5 last:border-0 ${c.status === "gone" ? "opacity-45" : ""}`}>
      <td className="px-5 py-2.5">
        <Link href={`/portal/live?train=${c.number}`} className="group">
          <span className="font-mono text-xs text-series-1">{c.number}</span>
          <span className="ml-2 text-white group-hover:underline">{c.name}</span>
        </Link>
        <LiveBadge seen={live} />
      </td>
      <td className="max-w-[16rem] truncate px-3 py-2.5 text-ink-300">
        {c.from} → {c.to}
      </td>
      <td className="px-3 py-2.5 text-right font-mono tabular-nums text-ink-300">{c.arr === null ? "Starts" : fmtMin(c.arr)}</td>
      <td className="px-3 py-2.5 text-right font-mono tabular-nums text-ink-300">{c.dep === null ? "Ends" : fmtMin(c.dep)}</td>
      <td className="px-3 py-2.5">
        <span className="font-mono tabular-nums text-white">{expected(c)}</span>
        <span className="ml-2 text-xs">
          <DelayText c={c} />
        </span>
      </td>
      <td className="px-5 py-2.5 text-right">
        <StatusText c={c} />
      </td>
    </tr>
  );
}

function Card({ c, live }: { c: StationCall; live?: string }) {
  return (
    <li className={`flex items-start gap-3 px-4 py-3 ${c.status === "gone" ? "opacity-45" : ""}`}>
      <div className="w-14 shrink-0 pt-0.5 text-right font-mono tabular-nums">
        <p className="text-base text-white">{expected(c)}</p>
        <p className="text-[10px] text-ink-400">{c.dep === null ? `arr ${c.arr === null ? "" : fmtMin(c.arr)}` : `sch ${fmtMin(c.dep)}`}</p>
      </div>
      <div className="min-w-0 flex-1">
        <Link href={`/portal/live?train=${c.number}`} className="block truncate text-sm text-white">
          <span className="font-mono text-xs text-series-1">{c.number}</span> {c.name}
        </Link>
        <p className="truncate text-xs text-ink-400">
          {c.from} → {c.to}
        </p>
        <p className="mt-0.5 text-xs">
          <DelayText c={c} />
          <LiveBadge seen={live} />
        </p>
      </div>
      <div className="shrink-0 pt-0.5 text-right text-xs">
        <StatusText c={c} />
      </div>
    </li>
  );
}
