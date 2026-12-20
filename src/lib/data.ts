import "server-only";
import { createClient } from "./supabase/server";
import type { ContactMessage, Dashboard, DelayRecord, Profile, RouteStop } from "./types";

const round = (n: number, d = 1) => Math.round(n * 10 ** d) / 10 ** d;

/* ------------------------------------------------------------------ */
/* Dashboard                                                           */
/* ------------------------------------------------------------------ */

export async function getDashboard(): Promise<{ data: Dashboard | null; error?: string }> {
  const supabase = await createClient();

  // Fast path: aggregate in Postgres (function created by the migration).
  const rpc = await supabase.rpc("delay_dashboard");
  if (!rpc.error && rpc.data) return { data: rpc.data as Dashboard };

  // Fallback: aggregate up to 20k rows in JS so the page still works before the migration.
  const { data, error } = await supabase
    .from("Delay_format")
    .select("trip_id, Date, train_no, station, arr_delay, dep_delay, peak_hour, holiday_flag, weather")
    .order("Date", { ascending: false })
    .limit(20000);

  if (error) return { data: null, error: error.message };
  return { data: computeDashboard((data ?? []) as DelayRecord[]) };
}

export function computeDashboard(rows: Pick<
  DelayRecord,
  "trip_id" | "Date" | "train_no" | "station" | "arr_delay" | "dep_delay" | "peak_hour" | "holiday_flag" | "weather"
>[]): Dashboard {
  const delay = (r: (typeof rows)[number]) => r.arr_delay ?? r.dep_delay ?? 0;
  const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

  const group = <K extends string | number>(key: (r: (typeof rows)[number]) => K | null) => {
    const m = new Map<K, number[]>();
    for (const r of rows) {
      const k = key(r);
      if (k === null || k === undefined || k === "") continue;
      if (!m.has(k)) m.set(k, []);
      m.get(k)!.push(delay(r));
    }
    return [...m.entries()].map(([k, v]) => ({ key: k, avg_delay: round(avg(v)), records: v.length }));
  };

  const arr = rows.map((r) => r.arr_delay).filter((x): x is number => x !== null);
  const dep = rows.map((r) => r.dep_delay).filter((x): x is number => x !== null);
  const all = rows.map(delay);

  const bucketDefs: [string, (d: number) => boolean][] = [
    ["Early", (d) => d < 0],
    ["On time", (d) => d >= 0 && d <= 5],
    ["5–15 min", (d) => d > 5 && d <= 15],
    ["15–30 min", (d) => d > 15 && d <= 30],
    ["30–60 min", (d) => d > 30 && d <= 60],
    ["60+ min", (d) => d > 60],
  ];

  return {
    total_records: rows.length,
    trains: new Set(rows.map((r) => r.train_no)).size,
    stations: new Set(rows.map((r) => r.station).filter(Boolean)).size,
    trips: new Set(rows.map((r) => `${r.train_no}|${r.Date}`)).size,
    avg_arr_delay: round(avg(arr)),
    avg_dep_delay: round(avg(dep)),
    on_time_pct: all.length ? round((all.filter((d) => d <= 5).length / all.length) * 100) : 0,
    by_day: group((r) => r.Date)
      .map((g) => ({ date: String(g.key), avg_delay: g.avg_delay, records: g.records }))
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-30),
    by_station: group((r) => r.station)
      .map((g) => ({ station: String(g.key), avg_delay: g.avg_delay, records: g.records }))
      .sort((a, b) => b.avg_delay - a.avg_delay)
      .slice(0, 10),
    by_weather: group((r) => r.weather)
      .map((g) => ({ weather: String(g.key), avg_delay: g.avg_delay, records: g.records }))
      .sort((a, b) => b.avg_delay - a.avg_delay),
    by_train: group((r) => r.train_no)
      .map((g) => ({ train_no: Number(g.key), avg_delay: g.avg_delay, records: g.records }))
      .sort((a, b) => b.avg_delay - a.avg_delay)
      .slice(0, 8),
    buckets: bucketDefs.map(([label, test]) => ({ label, count: all.filter(test).length })),
    peak: {
      peak_avg: round(avg(rows.filter((r) => r.peak_hour).map(delay))),
      offpeak_avg: round(avg(rows.filter((r) => r.peak_hour === false).map(delay))),
    },
    holiday: {
      holiday_avg: round(avg(rows.filter((r) => r.holiday_flag).map(delay))),
      workday_avg: round(avg(rows.filter((r) => r.holiday_flag === false).map(delay))),
    },
  };
}

/* ------------------------------------------------------------------ */
/* Routes                                                              */
/* ------------------------------------------------------------------ */

export type TrainSummary = { train_no: number; name: string; stops: number; from: string; to: string; km: number };

export async function getTrains(): Promise<{ data: TrainSummary[]; error?: string }> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("Route_data")
    .select("train_no, Train_name, stop_seq, station_code, distance_frm_source")
    .order("train_no")
    .order("stop_seq")
    .limit(20000);
  if (error) return { data: [], error: error.message };

  const map = new Map<number, TrainSummary>();
  for (const r of (data ?? []) as RouteStop[]) {
    if (r.train_no === null) continue;
    const t = map.get(r.train_no);
    if (!t) {
      map.set(r.train_no, {
        train_no: r.train_no,
        name: r.Train_name,
        stops: 1,
        from: r.station_code ?? "—",
        to: r.station_code ?? "—",
        km: r.distance_frm_source ?? 0,
      });
    } else {
      t.stops++;
      t.to = r.station_code ?? t.to;
      t.km = Math.max(t.km, r.distance_frm_source ?? 0);
    }
  }
  return { data: [...map.values()] };
}

export type RouteDetail = {
  stops: (RouteStop & { avg_arr_delay: number | null; samples: number })[];
  error?: string;
};

export async function getRoute(trainNo: number): Promise<RouteDetail> {
  const supabase = await createClient();
  const [stops, delays] = await Promise.all([
    supabase.from("Route_data").select("*").eq("train_no", trainNo).order("stop_seq"),
    supabase.from("Delay_format").select("stop_seq, arr_delay, dep_delay").eq("train_no", trainNo).limit(10000),
  ]);
  if (stops.error) return { stops: [], error: stops.error.message };

  const agg = new Map<number, number[]>();
  for (const d of delays.data ?? []) {
    const v = d.arr_delay ?? d.dep_delay;
    if (v === null) continue;
    if (!agg.has(d.stop_seq)) agg.set(d.stop_seq, []);
    agg.get(d.stop_seq)!.push(v);
  }

  return {
    stops: ((stops.data ?? []) as RouteStop[]).map((s) => {
      const v = agg.get(s.stop_seq) ?? [];
      return {
        ...s,
        avg_arr_delay: v.length ? round(v.reduce((a, b) => a + b, 0) / v.length) : null,
        samples: v.length,
      };
    }),
  };
}

/* ------------------------------------------------------------------ */
/* Delay records                                                       */
/* ------------------------------------------------------------------ */

export type DelayFilters = {
  train?: string;
  station?: string;
  weather?: string;
  from?: string;
  to?: string;
  minDelay?: string;
  page?: number;
};

export const PAGE_SIZE = 25;

export async function getDelays(f: DelayFilters, opts: { all?: boolean } = {}) {
  const supabase = await createClient();
  let q = supabase.from("Delay_format").select("*", { count: opts.all ? undefined : "exact" });

  if (f.train && /^\d+$/.test(f.train)) q = q.eq("train_no", Number(f.train));
  if (f.station) q = q.ilike("station", `%${f.station}%`);
  if (f.weather) q = q.eq("weather", f.weather);
  if (f.from) q = q.gte("Date", f.from);
  if (f.to) q = q.lte("Date", f.to);
  if (f.minDelay && /^-?\d+$/.test(f.minDelay)) q = q.gte("arr_delay", Number(f.minDelay));

  q = q.order("Date", { ascending: false }).order("train_no").order("stop_seq");

  if (opts.all) {
    q = q.limit(50000);
  } else {
    const page = Math.max(1, f.page ?? 1);
    q = q.range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  }

  const { data, error, count } = await q;
  return { rows: (data ?? []) as DelayRecord[], count: count ?? 0, error: error?.message };
}

export async function getWeatherOptions(): Promise<string[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("Delay_format").select("weather").limit(5000);
  return [...new Set((data ?? []).map((d) => d.weather).filter(Boolean) as string[])].sort();
}

/* ------------------------------------------------------------------ */
/* Team + inbox                                                        */
/* ------------------------------------------------------------------ */

export async function getProfiles() {
  const supabase = await createClient();
  const { data, error } = await supabase.from("profiles").select("*").order("created_at");
  return { data: (data ?? []) as Profile[], error: error?.message };
}

export async function getMessages() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("contact_messages")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(200);
  return { data: (data ?? []) as ContactMessage[], error: error?.message };
}

/* ------------------------------------------------------------------ */
/* Live tracker: typical delays from the team's records                */
/* ------------------------------------------------------------------ */

/** Average arrival delay per train and station code ("*" = the train's overall average). */
export async function getTypicalDelays(): Promise<{ map: Record<string, Record<string, number>>; trains: number }> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("Delay_format")
    .select("train_no, station, arr_delay, dep_delay")
    .order("Date", { ascending: false })
    .limit(20000);

  const acc = new Map<string, Map<string, number[]>>();
  for (const r of data ?? []) {
    const v = r.arr_delay ?? r.dep_delay;
    if (v === null || v === undefined) continue;
    const t = String(r.train_no);
    if (!acc.has(t)) acc.set(t, new Map());
    const m = acc.get(t)!;
    for (const key of [r.station ? String(r.station).toUpperCase() : null, "*"]) {
      if (!key) continue;
      if (!m.has(key)) m.set(key, []);
      m.get(key)!.push(v);
    }
  }
  const map: Record<string, Record<string, number>> = {};
  for (const [t, m] of acc) {
    map[t] = {};
    for (const [k, vs] of m) map[t][k] = Math.round((vs.reduce((a, b) => a + b, 0) / vs.length) * 10) / 10;
  }
  return { map, trains: acc.size };
}
