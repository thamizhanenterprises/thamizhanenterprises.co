"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { GeoJSONSource, Map as MLMap, MapLayerMouseEvent } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { Crosshair, Info, Pause, Play, Radio, Search, X } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { computeTrains, delayClass, fmtMin, istMinutes, type DelayMap, type LiveData, type TrainState } from "@/lib/live/engine";
import { ago, useLiveData, useLiveRides } from "@/lib/live/hooks";
import type { LiveRide } from "@/app/actions/live";

/** A train on the map: the timetable estimate, replaced by teammates' GPS when someone is riding it. */
type MapTrain = TrainState & { ride?: LiveRide };
type Cls = ReturnType<typeof delayClass> | "live";
const cls = (t: MapTrain): Cls => (t.ride ? "live" : delayClass(t.delay));

/** Where a GPS fix sits on a train's route: at a stop (within 400 m) or between the nearest stop and the next. */
function nearStop(data: LiveData | null, trainIdx: number, r: { lat: number; lon: number }) {
  if (!data) return { status: "running" as const, stopIdx: 0, nextIdx: 0, progress: 0 };
  const stops = data.trains[trainIdx].s;
  const kx = Math.cos((r.lat * Math.PI) / 180) * 111.32; // km per degree of longitude here
  const dist = (i: number) => {
    const st = data.stations[stops[i][0]];
    return Math.hypot((st[2] - r.lon) * kx, (st[3] - r.lat) * 110.57);
  };
  let i = 0;
  for (let j = 1; j < stops.length; j++) if (dist(j) < dist(i)) i = j;
  // between i and whichever neighbour is closer
  if (dist(i) < 0.4) return { status: "halt" as const, stopIdx: i, nextIdx: Math.min(i + 1, stops.length - 1), progress: i / Math.max(1, stops.length - 1) };
  const prevCloser = i > 0 && (i === stops.length - 1 || dist(i - 1) < dist(i + 1));
  const a = prevCloser ? i - 1 : i;
  return { status: "running" as const, stopIdx: a, nextIdx: Math.min(a + 1, stops.length - 1), progress: (a + 0.5) / Math.max(1, stops.length - 1) };
}

function escapeHtml(v: string) {
  return v.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

// Free, key-less vector tiles from OpenFreeMap (OpenStreetMap data); B&W styles per theme.
const STYLE = {
  light: "https://tiles.openfreemap.org/styles/positron",
  dark: "https://tiles.openfreemap.org/styles/dark",
};
const TN_BOUNDS: [[number, number], [number, number]] = [[76.1, 8.0], [80.4, 13.6]];

const TYPE_LABEL: Record<string, string> = {
  Exp: "Express", SF: "Superfast", Pass: "Passenger", MEMU: "MEMU", DEMU: "DEMU", EMU: "EMU",
  Raj: "Rajdhani", Shtb: "Shatabdi", JShtb: "Jan Shatabdi", Drnt: "Duronto", GR: "Garib Rath", Hyd: "Humsafar",
};
const typeGroup = (t: string) => (["Pass", "MEMU", "DEMU", "EMU"].includes(t) ? "local" : "express");

function readTheme(): "light" | "dark" {
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}
function cssVar(name: string) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

export function LiveMap({ delays, delayTrains }: { delays: DelayMap | null; delayTrains: number }) {
  const box = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MLMap | null>(null);
  const { data, error } = useLiveData();
  const rides = useLiveRides();
  const params = useSearchParams();
  const [ready, setReady] = useState(false);

  // time: live (null) or a chosen minute of the day, with optional fast-forward
  const [offsetMin, setOffsetMin] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [clock, setClock] = useState(() => istMinutes());
  const now = offsetMin ?? clock;

  const [query, setQuery] = useState("");
  const [group, setGroup] = useState<"all" | "express" | "local">("all");
  const [selected, setSelected] = useState<string | null>(null); // `${number}-${dayOffset}`
  const [follow, setFollow] = useState(false);

  /* ---------------- clock ---------------- */
  useEffect(() => {
    const id = window.setInterval(() => {
      setClock(istMinutes());
      if (playing) setOffsetMin((m) => (((m ?? istMinutes()) + 1) % 1440)); // 1 sim-minute per tick = 60× speed
    }, 1000);
    return () => window.clearInterval(id);
  }, [playing]);

  /* ---------------- positions ---------------- */
  const estimated = useMemo(() => (data ? computeTrains(data, now, delays) : []), [data, now, delays]);
  // Live GPS from ride mode wins over the estimate (only when watching live, not replaying).
  const trains = useMemo<MapTrain[]>(() => {
    if (offsetMin !== null || rides.length === 0) return estimated;
    const out: MapTrain[] = [...estimated];
    for (const r of rides) {
      let best = -1;
      let bestD = Infinity;
      out.forEach((t, i) => {
        if (t.number !== r.train_no) return;
        const d = (t.lon - r.lon) ** 2 + (t.lat - r.lat) ** 2;
        if (d < bestD) [best, bestD] = [i, d];
      });
      if (best >= 0) {
        out[best] = { ...out[best], ...nearStop(data, out[best].idx, r), lon: r.lon, lat: r.lat, ride: r };
      } else {
        // a train that isn't in the timetable data, or isn't expected to be running now
        const idx = data?.trains.findIndex((t) => t.n === r.train_no) ?? -1;
        if (idx >= 0 && data) {
          const t = data.trains[idx];
          out.push({ idx, number: t.n, name: t.m, type: t.t, delay: null, dayOffset: 0, bearing: 0, ...nearStop(data, idx, r), lon: r.lon, lat: r.lat, ride: r });
        }
      }
    }
    return out;
  }, [estimated, rides, offsetMin, data]);
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return trains.filter((t) => {
      if (group !== "all" && typeGroup(t.type) !== group) return false;
      if (!q) return true;
      return t.number.includes(q) || t.name.toLowerCase().includes(q);
    });
  }, [trains, query, group]);
  const sel = useMemo(() => trains.find((t) => `${t.number}-${t.dayOffset}` === selected) ?? null, [trains, selected]);

  // deep links from station boards / ride mode: ?train=12635 selects it, ?st=MDU zooms to a station
  const linked = useRef(false);
  useEffect(() => {
    if (linked.current || !ready || !data || trains.length === 0) return;
    linked.current = true;
    const n = params.get("train");
    const st = params.get("st")?.toUpperCase();
    if (n) {
      const t = trains.find((x) => x.number === n);
      if (t) {
        setSelected(`${t.number}-${t.dayOffset}`);
        setFollow(true);
      } else setQuery(n);
    } else if (st) {
      const s = data.stations.find((x) => x[0] === st);
      if (s) mapRef.current?.flyTo({ center: [s[2], s[3]], zoom: 12, duration: 800 });
    }
  }, [ready, data, trains, params]);

  const inTN = useMemo(
    () => visible.filter((t) => t.lon >= TN_BOUNDS[0][0] && t.lon <= TN_BOUNDS[1][0] && t.lat >= TN_BOUNDS[0][1] && t.lat <= TN_BOUNDS[1][1]),
    [visible],
  );

  /* ---------------- map setup ---------------- */
  const addLayers = useCallback(
    (map: MLMap) => {
      if (!data || map.getSource("network")) return;
      const fg = cssVar("--fg") || "#000";
      const muted = cssVar("--ink-400") || "#888";
      const bg = cssVar("--bg") || "#fff";

      map.addSource("network", {
        type: "geojson",
        data: {
          type: "FeatureCollection",
          features: data.segments.map((seg) => {
            const coords: number[][] = [];
            for (let i = 0; i < seg.length; i += 2) coords.push([seg[i], seg[i + 1]]);
            return { type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: coords } };
          }),
        },
      });
      map.addLayer({ id: "network", type: "line", source: "network", paint: { "line-color": fg, "line-opacity": 0.22, "line-width": ["interpolate", ["linear"], ["zoom"], 6, 0.8, 11, 2] } });

      map.addSource("stations", {
        type: "geojson",
        data: {
          type: "FeatureCollection",
          features: data.stations
            .filter((s) => s[4] === 1)
            .map((s) => ({ type: "Feature", properties: { code: s[0], name: s[1] }, geometry: { type: "Point", coordinates: [s[2], s[3]] } })),
        },
      });
      map.addLayer({
        id: "stations", type: "circle", source: "stations", minzoom: 8,
        paint: { "circle-radius": ["interpolate", ["linear"], ["zoom"], 8, 1.5, 12, 4], "circle-color": bg, "circle-stroke-color": muted, "circle-stroke-width": 1 },
      });
      map.addLayer({
        id: "station-labels", type: "symbol", source: "stations", minzoom: 10,
        layout: { "text-field": ["get", "name"], "text-size": 11, "text-offset": [0, 1.1], "text-anchor": "top", "text-font": ["Noto Sans Regular"] },
        paint: { "text-color": muted, "text-halo-color": bg, "text-halo-width": 1.5 },
      });

      map.addSource("route", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      map.addLayer({ id: "route", type: "line", source: "route", paint: { "line-color": cssVar("--series-1"), "line-width": 3.5, "line-opacity": 0.9 }, layout: { "line-cap": "round", "line-join": "round" } });

      map.addSource("trains", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      const color = ["match", ["get", "c"], "ok", cssVar("--status-good"), "minor", cssVar("--status-warning"), "late", cssVar("--status-critical"), "live", cssVar("--status-good"), cssVar("--series-1")] as unknown as string;
      map.addLayer({
        id: "trains-halo", type: "circle", source: "trains",
        paint: {
          "circle-radius": ["interpolate", ["linear"], ["zoom"], 6, ["case", ["==", ["get", "c"], "live"], 11, 6], 12, ["case", ["==", ["get", "c"], "live"], 24, 14]],
          "circle-color": color,
          "circle-opacity": ["case", ["==", ["get", "c"], "live"], 0.3, 0.18],
        },
      });
      map.addLayer({
        id: "trains", type: "circle", source: "trains",
        paint: {
          "circle-radius": ["interpolate", ["linear"], ["zoom"], 6, ["case", ["==", ["get", "g"], "local"], 2.6, 3.6], 12, ["case", ["==", ["get", "g"], "local"], 6, 8]],
          "circle-color": color,
          "circle-stroke-color": ["case", ["==", ["get", "c"], "live"], fg, bg] as unknown as string,
          "circle-stroke-width": ["case", ["==", ["get", "h"], 1], 2.5, 1.2],
        },
      });
      map.addLayer({
        id: "train-labels", type: "symbol", source: "trains", minzoom: 9.5,
        layout: { "text-field": ["get", "n"], "text-size": 10, "text-offset": [0, -1.3], "text-font": ["Noto Sans Regular"], "text-allow-overlap": false },
        paint: { "text-color": fg, "text-halo-color": bg, "text-halo-width": 1.5 },
      });
      setReady(true);
    },
    [data],
  );

  useEffect(() => {
    if (!box.current || !data || mapRef.current) return;
    let cancelled = false;
    (async () => {
      const maplibre = await import("maplibre-gl");
      if (cancelled || !box.current) return;
      maplibre.setWorkerUrl("/maplibre/maplibre-gl-worker.mjs");
      const map = new maplibre.Map({
        container: box.current,
        style: STYLE[readTheme()],
        bounds: TN_BOUNDS,
        fitBoundsOptions: { padding: 20 },
        attributionControl: { compact: true, customAttribution: "Trains: datameet/railways · Tracks: © OpenStreetMap" },
        dragRotate: false,
      });
      map.addControl(new maplibre.NavigationControl({ showCompass: false }), "bottom-right");
      // If the basemap can't load (offline, blocked network), fall back to a plain
      // background so the network and trains still show.
      let styleLoaded = false;
      map.on("error", (e) => {
        if (styleLoaded || !String(e.error?.message ?? "").includes("styles/")) return;
        styleLoaded = true;
        map.setStyle({
          version: 8,
          glyphs: "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf",
          sources: {},
          layers: [{ id: "bg", type: "background", paint: { "background-color": cssVar("--bg") || "#000" } }],
        });
      });
      map.on("style.load", () => {
        styleLoaded = true;
        setReady(false);
        addLayers(map);
      });
      const pick = (e: MapLayerMouseEvent) => {
        const f = e.features?.[0];
        if (f) {
          setSelected(String(f.properties?.id));
          setFollow(true);
        }
      };
      map.on("click", "trains", pick);
      // station click: small popup with a link to its departure board
      map.on("click", "stations", (e) => {
        if (map.queryRenderedFeatures(e.point, { layers: ["trains"] }).length) return;
        const f = e.features?.[0];
        const code = String(f?.properties?.code ?? "");
        const name = String(f?.properties?.name ?? "");
        if (!code) return;
        new maplibre.Popup({ closeButton: false, offset: 8, className: "station-pop" })
          .setLngLat(e.lngLat)
          .setHTML(
            `<p style="font:600 13px/1.3 inherit">${escapeHtml(name)} <span style="opacity:.6;font-family:monospace">${escapeHtml(code)}</span></p>` +
              `<a href="/portal/live/stations?st=${encodeURIComponent(code)}" style="display:inline-block;margin-top:6px;font-size:12px;text-decoration:underline">Departure board →</a>`,
          )
          .addTo(map);
      });
      map.on("mouseenter", "stations", () => (map.getCanvas().style.cursor = "pointer"));
      map.on("mouseleave", "stations", () => (map.getCanvas().style.cursor = ""));
      map.on("mouseenter", "trains", () => (map.getCanvas().style.cursor = "pointer"));
      map.on("mouseleave", "trains", () => (map.getCanvas().style.cursor = ""));
      map.on("dragstart", () => setFollow(false));
      mapRef.current = map;
    })();
    return () => {
      cancelled = true;
    };
  }, [data, addLayers]);

  // follow the site theme (light/dark)
  useEffect(() => {
    const mo = new MutationObserver(() => mapRef.current?.setStyle(STYLE[readTheme()]));
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => mo.disconnect();
  }, []);

  useEffect(() => () => mapRef.current?.remove(), []);

  /* ---------------- push positions ---------------- */
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    (map.getSource("trains") as GeoJSONSource | undefined)?.setData({
      type: "FeatureCollection",
      features: visible.map((t) => ({
        type: "Feature",
        properties: { id: `${t.number}-${t.dayOffset}`, n: t.ride ? `${t.number} · LIVE` : t.number, c: cls(t), g: typeGroup(t.type), h: `${t.number}-${t.dayOffset}` === selected ? 1 : 0 },
        geometry: { type: "Point", coordinates: [t.lon, t.lat] },
      })),
    });
  }, [visible, ready, selected]);

  // selected train's route + follow
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready || !data) return;
    const src = map.getSource("route") as GeoJSONSource | undefined;
    if (!sel) {
      src?.setData({ type: "FeatureCollection", features: [] });
      return;
    }
    const t = data.trains[sel.idx];
    const coords: number[][] = [];
    for (const stop of t.s) {
      const seg = stop[3];
      if (seg === undefined) continue;
      const raw = data.segments[seg < 0 ? ~seg : seg];
      const pts: number[][] = [];
      for (let i = 0; i < raw.length; i += 2) pts.push([raw[i], raw[i + 1]]);
      if (seg < 0) pts.reverse();
      coords.push(...pts);
    }
    src?.setData({ type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: coords } });
    if (follow) {
      // keep the train clear of the info panel (right side on desktop, bottom sheet on phones)
      const el = map.getContainer();
      const narrow = el.clientWidth < 640;
      const padding = narrow ? { top: 0, left: 0, right: 0, bottom: el.clientHeight * 0.6 } : { top: 0, left: 0, bottom: 0, right: 370 };
      map.easeTo({ center: [sel.lon, sel.lat], zoom: Math.max(map.getZoom(), 9), duration: 600, padding });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sel?.number, sel?.dayOffset, ready, data, follow, sel?.lon, sel?.lat]);

  /* ---------------- UI ---------------- */
  const counts = useMemo(() => {
    const c = { ok: 0, minor: 0, late: 0, sched: 0, live: 0 };
    inTN.forEach((t) => c[cls(t)]++);
    return c;
  }, [inTN]);

  return (
    <div className="relative h-[calc(100dvh-13rem)] min-h-[560px] overflow-hidden rounded-xl border border-white/10 bg-ink-900">
      <div ref={box} className="h-full w-full" />

      {!data && !error && (
        <div className="absolute inset-0 grid place-items-center text-sm text-ink-400">Loading the Tamil Nadu network…</div>
      )}
      {error && <div className="absolute inset-0 grid place-items-center p-6 text-center text-sm text-danger">{error}</div>}

      {/* top-left: search + stats */}
      <div className="pointer-events-none absolute top-3 left-3 flex w-[min(22rem,calc(100%-1.5rem))] flex-col gap-2">
        <div className="pointer-events-auto flex items-center gap-2 rounded-lg border border-white/10 bg-ink-950/90 px-3 shadow-lg backdrop-blur">
          <Search className="size-4 text-ink-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Train number or name"
            className="h-10 flex-1 bg-transparent text-sm outline-none placeholder:text-ink-400"
            aria-label="Search trains"
          />
          {query && (
            <button onClick={() => setQuery("")} aria-label="Clear search" className="text-ink-400 hover:text-white">
              <X className="size-4" />
            </button>
          )}
        </div>
        {query.trim() && (
          <ul className="pointer-events-auto max-h-64 overflow-y-auto rounded-lg border border-white/10 bg-ink-950/95 py-1 shadow-lg backdrop-blur">
            {visible.length === 0 && <li className="px-3 py-2 text-sm text-ink-400">No train running right now matches “{query}”.</li>}
            {visible.slice(0, 8).map((t) => (
              <li key={`${t.number}-${t.dayOffset}`}>
                <button
                  onClick={() => {
                    setSelected(`${t.number}-${t.dayOffset}`);
                    setFollow(true);
                  }}
                  className="flex w-full items-center gap-3 px-3 py-2 text-left text-sm hover:bg-white/[0.06]"
                >
                  <span className={`size-2 shrink-0 rounded-full ${{ sched: "bg-series-1", ok: "bg-go", minor: "bg-amber", late: "bg-danger", live: "bg-go ring-2 ring-white" }[cls(t)]}`} />
                  <span className="font-mono text-xs text-ink-300">{t.number}</span>
                  <span className="min-w-0 flex-1 truncate">{t.name}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className={`pointer-events-auto rounded-lg border border-white/10 bg-ink-950/90 p-3 shadow-lg backdrop-blur ${query.trim() ? "hidden sm:block" : ""}`}>
          <div className="flex items-baseline justify-between">
            <p className="font-display text-2xl font-bold tabular-nums">{inTN.length}</p>
            <p className="font-mono text-[10px] tracking-wider text-ink-400 uppercase">trains in Tamil Nadu now</p>
          </div>
          <div className="mt-2 grid grid-cols-3 gap-1 rounded-md bg-white/[0.04] p-0.5 text-xs">
            {(["all", "express", "local"] as const).map((g) => (
              <button key={g} onClick={() => setGroup(g)} className={`rounded px-2 py-1 capitalize transition ${group === g ? "bg-signal text-ink-950" : "text-ink-300 hover:text-white"}`}>
                {g === "local" ? "Local" : g === "express" ? "Express" : "All"}
              </button>
            ))}
          </div>
          <ul className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1 font-mono text-[11px] text-ink-300">
            <li className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-series-1" /> Timetable · {counts.sched}</li>
            <li className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-go" /> On time · {counts.ok}</li>
            <li className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-amber" /> Minor delay · {counts.minor}</li>
            <li className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-danger" /> Late · {counts.late}</li>
            <li className="col-span-2 flex items-center gap-1.5 text-go"><Radio className="size-3" /> Live GPS from teammates · {counts.live}</li>
          </ul>
        </div>
      </div>

      {/* bottom: time control */}
      <div className="absolute right-14 bottom-3 left-3 flex flex-wrap items-center gap-3 rounded-lg border border-white/10 bg-ink-950/90 px-3 py-2 shadow-lg backdrop-blur sm:right-auto sm:w-[30rem]">
        <button
          onClick={() => {
            setOffsetMin(null);
            setPlaying(false);
          }}
          className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 font-mono text-[11px] uppercase ${offsetMin === null ? "bg-go/15 text-go" : "border border-white/10 text-ink-300 hover:text-white"}`}
        >
          <Radio className="size-3.5" /> Live
        </button>
        <button
          onClick={() => {
            if (offsetMin === null) setOffsetMin(clock);
            setPlaying((p) => !p);
          }}
          aria-label={playing ? "Pause replay" : "Fast-forward (60×)"}
          title="Fast-forward at 60× speed"
          className="grid size-7 place-items-center rounded-full border border-white/10 text-ink-300 hover:text-white"
        >
          {playing ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
        </button>
        <input
          type="range"
          min={0}
          max={1439}
          value={Math.floor(now)}
          onChange={(e) => {
            setOffsetMin(Number(e.target.value));
            setPlaying(false);
          }}
          className="min-w-32 flex-1 accent-current"
          aria-label="Time of day"
        />
        <span className="font-mono text-sm tabular-nums">{fmtMin(now)} <span className="text-[10px] text-ink-400">IST</span></span>
      </div>

      {/* right: selected train */}
      {sel && data && <TrainPanel data={data} t={sel} now={now} follow={follow} onFollow={() => setFollow((f) => !f)} onClose={() => setSelected(null)} />}

      {/* data honesty note */}
      {!sel && (
        <div className="absolute top-3 right-3 hidden max-w-xs rounded-lg border border-white/10 bg-ink-950/90 p-3 text-xs text-ink-300 shadow-lg backdrop-blur md:block">
          <p className="flex items-center gap-1.5 font-semibold text-white"><Info className="size-3.5" /> Estimated positions</p>
          <p className="mt-1 leading-relaxed">
            Trains are placed from open timetables (2016) and assumed to run daily
            {delayTrains > 0 ? `, shifted by typical delays from your team's records for ${delayTrains} trains` : ""}. Click a train for its route, or a station for its departure board. Trains a teammate is riding show their real GPS.
          </p>
        </div>
      )}
    </div>
  );
}

function TrainPanel({ data, t, now, follow, onFollow, onClose }: { data: LiveData; t: MapTrain; now: number; follow: boolean; onFollow: () => void; onClose: () => void }) {
  const train = data.trains[t.idx];
  const at = data.stations[train.s[t.stopIdx][0]];
  const next = data.stations[train.s[t.nextIdx][0]];
  const nextArr = train.s[t.nextIdx][1] + (t.delay ?? 0);
  const first = data.stations[train.s[0][0]];
  const last = data.stations[train.s[train.s.length - 1][0]];
  const cls = delayClass(t.delay);
  const badge = {
    sched: ["Timetable estimate", "bg-series-1/15 text-series-1"],
    ok: ["Usually on time", "bg-go/15 text-go"],
    minor: [`Usually ${Math.round(t.delay ?? 0)} min late`, "bg-amber/15 text-amber"],
    late: [`Usually ${Math.round(t.delay ?? 0)} min late`, "bg-danger/15 text-danger"],
  }[cls];
  const eta = nextArr - (now + 1440 * t.dayOffset);
  const listRef = useRef<HTMLOListElement>(null);

  useEffect(() => {
    listRef.current?.querySelector("[data-current]")?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [t.stopIdx]);

  return (
    <aside className="absolute inset-x-3 bottom-3 flex h-[58%] flex-col sm:inset-x-auto sm:top-3 sm:right-3 sm:bottom-auto sm:h-auto sm:max-h-[calc(100%-7.5rem)] sm:w-[22rem] overflow-hidden rounded-xl border border-white/10 bg-ink-950/95 shadow-2xl backdrop-blur">
      <div className="border-b border-white/10 p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="font-mono text-xs text-series-1">#{t.number} · {TYPE_LABEL[t.type] ?? t.type}</p>
            <h2 className="mt-1 truncate font-display text-lg font-bold" title={t.name}>{t.name}</h2>
            <p className="text-xs text-ink-400">{train.e?.[0] ?? first[1]} → {train.e?.[1] ?? last[1]}</p>
          </div>
          <button onClick={onClose} aria-label="Close" className="grid size-8 shrink-0 place-items-center rounded-lg border border-white/10 text-ink-300 hover:text-white">
            <X className="size-4" />
          </button>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {t.ride && (
            <span className="flex items-center gap-1 rounded-full bg-go/15 px-2.5 py-1 font-mono text-[11px] text-go" title="Shared by a teammate in ride mode">
              <Radio className="size-3" /> Live GPS · {ago(t.ride.seen_at)}
              {t.ride.speed_kmh !== null ? ` · ${Math.round(t.ride.speed_kmh)} km/h` : ""}
            </span>
          )}
          <span className={`rounded-full px-2.5 py-1 font-mono text-[11px] ${badge[1]}`}>{badge[0]}</span>
          <button onClick={onFollow} className={`flex items-center gap-1 rounded-full border px-2.5 py-1 font-mono text-[11px] ${follow ? "border-series-1/50 text-series-1" : "border-white/10 text-ink-300"}`}>
            <Crosshair className="size-3" /> {follow ? "Following" : "Follow"}
          </button>
        </div>
        <div className="mt-4 rounded-lg bg-white/[0.04] p-3 text-sm">
          {t.status === "halt" ? (
            <p>At <b className="text-white">{at[1]}</b> <span className="font-mono text-xs text-ink-400">{at[0]}</span></p>
          ) : (
            <p>Between <b className="text-white">{at[1]}</b> and <b className="text-white">{next[1]}</b></p>
          )}
          {t.nextIdx !== t.stopIdx && (
            <p className="mt-1 text-xs text-ink-400">
              Next: {next[1]} at <span className="font-mono text-ink-100">{fmtMin(nextArr)}</span>
              {eta >= 1 && eta < 600 ? ` · in ${Math.round(eta)} min` : eta >= 0 && eta < 1 ? " · arriving" : ""}
            </p>
          )}
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">
            <div className="h-full rounded-full bg-series-1" style={{ width: `${Math.round(t.progress * 100)}%` }} />
          </div>
        </div>
      </div>
      <ol ref={listRef} className="flex-1 overflow-y-auto px-4 py-3">
        {train.s.map(([si, arr, dep], i) => {
          const s = data.stations[si];
          const passed = i < t.stopIdx || (i === t.stopIdx && t.status === "running");
          const here = i === t.stopIdx && t.status === "halt";
          const halt = dep - arr >= 1 || i === 0 || i === train.s.length - 1;
          return (
            <li key={i} data-current={i === t.stopIdx ? "" : undefined} className={`relative grid grid-cols-[1rem_1fr_auto] gap-x-3 pb-2.5 ${passed ? "opacity-45" : ""}`}>
              {i < train.s.length - 1 && <span className={`absolute top-3 bottom-0 left-[7px] w-px ${passed ? "bg-series-1" : "bg-white/15"}`} />}
              <span className={`relative z-10 mt-1 size-[15px] rounded-full border-2 ${here ? "border-series-1 bg-series-1" : passed ? "border-series-1 bg-ink-950" : "border-white/30 bg-ink-950"} ${halt ? "" : "scale-50"}`} />
              <span className={`min-w-0 truncate text-sm ${halt ? "text-white" : "text-ink-400"}`}>
                {s[1]} <span className="font-mono text-[10px] text-ink-400">{s[0]}</span>
              </span>
              <span className="font-mono text-[11px] text-ink-300 tabular-nums">{fmtMin(i === 0 ? dep : arr)}</span>
            </li>
          );
        })}
      </ol>
    </aside>
  );
}
