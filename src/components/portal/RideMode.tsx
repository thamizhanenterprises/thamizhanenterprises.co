"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, Navigation, Search, ShieldCheck, Square, X } from "lucide-react";
import { sendRidePing } from "@/app/actions/live";
import { useLiveData } from "@/lib/live/hooks";

const SEND_EVERY_MS = 15000;
const KEY = "ride-train";

type Fix = { lat: number; lon: number; accuracy: number; speed: number | null; heading: number | null; at: number };
type WakeLock = { release: () => Promise<void> };

export function RideMode() {
  const { data } = useLiveData();
  const [train, setTrain] = useState<string>("");
  const [query, setQuery] = useState("");
  const [sharing, setSharing] = useState(false);
  const [fix, setFix] = useState<Fix | null>(null);
  const [sent, setSent] = useState(0);
  const [lastSent, setLastSent] = useState<number | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [, tick] = useState(0);

  const watchId = useRef<number | null>(null);
  const lastSendAt = useRef(0);
  const fixRef = useRef<Fix | null>(null);
  const wake = useRef<WakeLock | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(KEY);
      // read after mount so the server and first client render match
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (saved) setTrain(saved);
    } catch {}
  }, []);

  const trainName = useMemo(() => data?.trains.find((t) => t.n === train)?.m ?? null, [data, train]);
  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!data || !q) return [];
    return data.trains.filter((t) => t.n.startsWith(q) || t.m.toLowerCase().includes(q)).slice(0, 8);
  }, [data, query]);

  const choose = (n: string) => {
    setTrain(n);
    setQuery("");
    try {
      localStorage.setItem(KEY, n);
    } catch {}
  };

  async function push(f: Fix) {
    lastSendAt.current = Date.now();
    const res = await sendRidePing({
      train,
      lat: f.lat,
      lon: f.lon,
      accuracy: f.accuracy,
      speed: f.speed === null ? null : f.speed * 3.6,
      heading: f.heading,
    });
    if (!res.ok) {
      setProblem(res.error);
      return;
    }
    setProblem(f.accuracy > 500 ? "GPS signal is weak, so that position wasn't used. Try near a window." : null);
    if (res.stored) {
      setSent((n) => n + 1);
      setLastSent(Date.now());
    }
  }

  const pushRef = useRef(push);
  useEffect(() => {
    pushRef.current = push;
  });

  function start() {
    if (!/^\d{4,6}$/.test(train)) {
      setProblem("Choose the train you're on first.");
      return;
    }
    if (!("geolocation" in navigator)) {
      setProblem("This browser can't share location.");
      return;
    }
    setProblem(null);
    setSharing(true);
    watchId.current = navigator.geolocation.watchPosition(
      (p) => {
        const f: Fix = {
          lat: p.coords.latitude,
          lon: p.coords.longitude,
          accuracy: p.coords.accuracy,
          speed: p.coords.speed,
          heading: p.coords.heading,
          at: p.timestamp,
        };
        fixRef.current = f;
        setFix(f);
        if (Date.now() - lastSendAt.current >= SEND_EVERY_MS) void push(f);
      },
      (err) => {
        setProblem(
          err.code === err.PERMISSION_DENIED
            ? "Location permission is blocked. Allow location for this site in your browser settings, then try again."
            : "Can't get a GPS fix right now. Keep this page open; it will retry.",
        );
        if (err.code === err.PERMISSION_DENIED) stop();
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 30000 },
    );
    // keep the screen on so the phone doesn't stop sending (where supported)
    const nav = navigator as Navigator & { wakeLock?: { request: (t: "screen") => Promise<WakeLock> } };
    nav.wakeLock?.request("screen").then((l) => (wake.current = l)).catch(() => {});
  }

  function stop() {
    if (watchId.current !== null) navigator.geolocation.clearWatch(watchId.current);
    watchId.current = null;
    wake.current?.release().catch(() => {});
    wake.current = null;
    setSharing(false);
  }

  // resend the last fix every 15 s even if the phone reports no movement (e.g. halted at a station)
  useEffect(() => {
    if (!sharing) return;
    const id = window.setInterval(() => {
      tick((n) => n + 1);
      const f = fixRef.current;
      if (f && Date.now() - lastSendAt.current >= SEND_EVERY_MS) void pushRef.current(f);
    }, 5000);
    return () => window.clearInterval(id);
  }, [sharing]);

  // stop GPS and release the screen lock when leaving the page
  useEffect(
    () => () => {
      if (watchId.current !== null) navigator.geolocation.clearWatch(watchId.current);
      void wake.current?.release().catch(() => {});
    },
    [],
  );

  const secsAgo = lastSent ? Math.round((Date.now() - lastSent) / 1000) : null;

  return (
    <div className="mx-auto grid max-w-xl gap-4">
      <section className="panel p-5">
        <h2 className="font-display text-lg font-bold">1 · Which train are you on?</h2>
        {train && (
          <div className="mt-3 flex items-center justify-between gap-3 rounded-lg bg-white/[0.04] px-3 py-2.5">
            <p className="min-w-0 truncate text-sm">
              <span className="font-mono text-series-1">{train}</span> {trainName ?? <span className="text-ink-400">(not in the timetable, still fine)</span>}
            </p>
            {!sharing && (
              <button onClick={() => setTrain("")} className="text-xs text-ink-400 hover:text-white">
                Change
              </button>
            )}
          </div>
        )}
        {!train && (
          <div className="relative mt-3">
            <div className="flex items-center gap-2 rounded-lg border border-white/10 px-3">
              <Search className="size-4 text-ink-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key !== "Enter") return;
                  if (matches[0]) choose(matches[0].n);
                  else if (/^\d{5}$/.test(query.trim())) choose(query.trim());
                }}
                inputMode="search"
                placeholder="Train number or name, e.g. 12635 or Vaigai"
                className="h-11 flex-1 bg-transparent text-sm outline-none placeholder:text-ink-400"
                aria-label="Train you are on"
              />
              {query && (
                <button onClick={() => setQuery("")} aria-label="Clear" className="text-ink-400 hover:text-white">
                  <X className="size-4" />
                </button>
              )}
            </div>
            {(matches.length > 0 || /^\d{5}$/.test(query.trim())) && (
              <ul className="mt-1 rounded-lg border border-white/10 py-1">
                {matches.map((t) => (
                  <li key={t.n}>
                    <button onClick={() => choose(t.n)} className="flex w-full gap-3 px-3 py-2 text-left text-sm hover:bg-white/[0.06]">
                      <span className="font-mono text-xs text-series-1">{t.n}</span>
                      <span className="truncate">{t.m}</span>
                    </button>
                  </li>
                ))}
                {matches.length === 0 && (
                  <li>
                    <button onClick={() => choose(query.trim())} className="w-full px-3 py-2 text-left text-sm hover:bg-white/[0.06]">
                      Use train <span className="font-mono">{query.trim()}</span>
                    </button>
                  </li>
                )}
              </ul>
            )}
          </div>
        )}
      </section>

      <section className="panel p-5">
        <h2 className="font-display text-lg font-bold">2 · Share your position</h2>
        {!sharing ? (
          <button
            onClick={start}
            disabled={!train}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-signal py-3 text-sm font-semibold text-ink-950 transition hover:opacity-90 disabled:opacity-40"
          >
            <Navigation className="size-4" /> Start sharing
          </button>
        ) : (
          <>
            <div className="mt-4 flex items-center gap-3 rounded-lg bg-go/10 px-4 py-3">
              <span className="relative flex size-3">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-go opacity-60" />
                <span className="relative inline-flex size-3 rounded-full bg-go" />
              </span>
              <p className="text-sm">
                <b className="text-white">Sharing train {train}</b>
                <span className="block text-xs text-ink-300">
                  {sent === 0 ? "Waiting for the first GPS fix…" : `${sent} update${sent === 1 ? "" : "s"} sent · last ${secsAgo !== null && secsAgo < 5 ? "just now" : `${secsAgo} s ago`}`}
                </span>
              </p>
            </div>
            {fix && (
              <dl className="mt-3 grid grid-cols-3 gap-2 text-center font-mono text-xs">
                <div className="rounded-md bg-white/[0.04] p-2">
                  <dt className="text-[10px] text-ink-400 uppercase">Speed</dt>
                  <dd className="text-white">{fix.speed === null ? "—" : `${Math.round(fix.speed * 3.6)} km/h`}</dd>
                </div>
                <div className="rounded-md bg-white/[0.04] p-2">
                  <dt className="text-[10px] text-ink-400 uppercase">Accuracy</dt>
                  <dd className={fix.accuracy > 100 ? "text-amber" : "text-white"}>±{Math.round(fix.accuracy)} m</dd>
                </div>
                <div className="rounded-md bg-white/[0.04] p-2">
                  <dt className="text-[10px] text-ink-400 uppercase">Position</dt>
                  <dd className="text-white">
                    {fix.lat.toFixed(3)}, {fix.lon.toFixed(3)}
                  </dd>
                </div>
              </dl>
            )}
            <button onClick={stop} className="mt-4 flex w-full items-center justify-center gap-2 rounded-full border border-white/15 py-3 text-sm font-semibold text-white hover:bg-white/[0.06]">
              <Square className="size-4" /> Stop sharing
            </button>
            <p className="mt-3 text-xs text-ink-400">Keep this page open with the screen on. Sharing stops when you close it or get off.</p>
          </>
        )}
        {problem && (
          <p className="mt-3 flex items-start gap-2 rounded-lg bg-amber/10 px-3 py-2 text-xs text-amber">
            <AlertTriangle className="mt-0.5 size-3.5 shrink-0" /> {problem}
          </p>
        )}
        {!problem && sent > 0 && (
          <p className="mt-3 flex items-center gap-2 text-xs text-go">
            <CheckCircle2 className="size-3.5" /> Your train shows as <b>Live GPS</b> on the{" "}
            <Link href={`/portal/live?train=${train}`} className="underline">
              map
            </Link>
            .
          </p>
        )}
      </section>

      <section className="flex gap-3 rounded-xl border border-white/10 p-4 text-xs leading-relaxed text-ink-300">
        <ShieldCheck className="size-5 shrink-0 text-ink-400" />
        <p>
          Teammates see the <b className="text-white">train&apos;s</b> position, never who is sharing. Positions are sent every 15 seconds
          only while this page is open, and every update is deleted after 24 hours. Only approved team members can see or send them.
        </p>
      </section>
    </div>
  );
}
