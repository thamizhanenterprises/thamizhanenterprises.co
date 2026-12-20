"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import type { TrainSummary } from "@/lib/data";

export function TrainList({ trains, selected }: { trains: TrainSummary[]; selected?: number }) {
  const [q, setQ] = useState("");
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return trains;
    return trains.filter(
      (t) =>
        String(t.train_no).includes(s) ||
        t.name.toLowerCase().includes(s) ||
        t.from.toLowerCase().includes(s) ||
        t.to.toLowerCase().includes(s),
    );
  }, [q, trains]);

  return (
    <div className="panel flex max-h-[calc(100dvh-12rem)] flex-col overflow-hidden">
      <div className="border-b border-white/[0.06] p-3">
        <label className="relative block">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-400" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Train no, name or station"
            className="w-full rounded-lg border border-white/10 bg-ink-900/70 py-2.5 pr-3 pl-9 text-sm placeholder:text-ink-400 focus:border-signal/60 focus:outline-none"
            aria-label="Search trains"
          />
        </label>
        <p className="mt-2 px-1 font-mono text-[10px] tracking-wider text-ink-400 uppercase">
          {list.length} of {trains.length} trains
        </p>
      </div>
      <ul className="flex-1 overflow-y-auto p-2">
        {list.map((t) => {
          const active = t.train_no === selected;
          return (
            <li key={t.train_no}>
              <Link
                href={`/portal/routes?train=${t.train_no}`}
                scroll={false}
                className={`block rounded-xl px-3 py-2.5 transition-colors ${active ? "bg-series-1/10" : "hover:bg-white/[0.04]"}`}
              >
                <span className="flex items-center justify-between gap-2">
                  <span className={`font-mono text-xs ${active ? "text-series-1" : "text-ink-300"}`}>#{t.train_no}</span>
                  <span className="font-mono text-[10px] text-ink-400">{t.stops} stops</span>
                </span>
                <span className="mt-0.5 block truncate text-sm text-white">{t.name}</span>
                <span className="block truncate text-xs text-ink-400">
                  {t.from} → {t.to} · {Math.round(t.km)} km
                </span>
              </Link>
            </li>
          );
        })}
        {list.length === 0 && <li className="p-6 text-center text-sm text-ink-400">No trains match “{q}”.</li>}
      </ul>
    </div>
  );
}
