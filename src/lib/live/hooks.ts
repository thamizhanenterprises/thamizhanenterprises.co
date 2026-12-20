"use client";

import { useEffect, useState } from "react";
import { getLiveRides, type LiveRide } from "@/app/actions/live";
import { istMinutes, type LiveData } from "./engine";

let cached: Promise<LiveData> | null = null;

/** Loads /live/tn-live.json once per page session. */
export function useLiveData() {
  const [data, setData] = useState<LiveData | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    cached ??= fetch("/live/tn-live.json").then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))));
    cached.then(setData).catch((e: Error) => {
      cached = null;
      setError(`Couldn't load the network data (${e.message}).`);
    });
  }, []);
  return { data, error };
}

/** Shared GPS from teammates in ride mode, refreshed every 15 s while the tab is visible. */
export function useLiveRides(intervalMs = 15000) {
  const [rides, setRides] = useState<LiveRide[]>([]);
  useEffect(() => {
    let alive = true;
    const load = () => {
      if (document.visibilityState !== "visible") return;
      getLiveRides()
        .then((r) => alive && setRides(r))
        .catch(() => {});
    };
    load();
    const id = window.setInterval(load, intervalMs);
    document.addEventListener("visibilitychange", load);
    return () => {
      alive = false;
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", load);
    };
  }, [intervalMs]);
  return rides;
}

/** Current minute of the day in IST, ticking every `ms`. */
export function useClock(ms = 1000) {
  const [now, setNow] = useState(() => istMinutes());
  useEffect(() => {
    const id = window.setInterval(() => setNow(istMinutes()), ms);
    return () => window.clearInterval(id);
  }, [ms]);
  return now;
}

/** "just now", "40 s ago", "3 min ago" */
export function ago(iso: string, nowMs = Date.now()) {
  const s = Math.max(0, Math.round((nowMs - new Date(iso).getTime()) / 1000));
  if (s < 10) return "just now";
  if (s < 60) return `${s} s ago`;
  return `${Math.round(s / 60)} min ago`;
}
