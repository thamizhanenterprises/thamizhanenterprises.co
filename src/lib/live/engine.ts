// Live tracker engine: places every train from its timetable (+ typical delay) at a given moment.
// Runs entirely in the browser, so it costs nothing per visitor.

export type LiveData = {
  v: number;
  source: string;
  stations: [code: string, name: string, lon: number, lat: number, inTN: 0 | 1][];
  segments: number[][]; // flat [lon,lat,lon,lat,…]
  trains: { n: string; m: string; t: string; e?: [from: string, to: string]; s: [st: number, arr: number, dep: number, seg?: number][] }[];
};

/** Typical delay in minutes, per train number → station code (from the team's Delay_format history). */
export type DelayMap = Record<string, Record<string, number>>;

export type TrainState = {
  idx: number; // index into data.trains
  number: string;
  name: string;
  type: string;
  lon: number;
  lat: number;
  bearing: number;
  status: "running" | "halt";
  stopIdx: number; // halt: this stop; running: the stop it left
  nextIdx: number;
  delay: number | null; // typical delay (min) used for the estimate, null = timetable only
  progress: number; // 0..1 along the whole journey
  dayOffset: number; // 0 = started today, 1 = yesterday…
};

const R = 6371000;
function hav(ax: number, ay: number, bx: number, by: number) {
  const toR = Math.PI / 180;
  const dLat = (by - ay) * toR;
  const dLon = (bx - ax) * toR;
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(ay * toR) * Math.cos(by * toR) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

type Poly = { pts: number[]; cum: number[]; len: number };
const polyCache = new Map<number, Poly>();

function poly(data: LiveData, segRef: number): Poly {
  const cached = polyCache.get(segRef);
  if (cached) return cached;
  const reversed = segRef < 0;
  const raw = data.segments[reversed ? ~segRef : segRef] ?? [];
  let pts = raw;
  if (reversed) {
    pts = [];
    for (let i = raw.length - 2; i >= 0; i -= 2) pts.push(raw[i], raw[i + 1]);
  }
  const cum = [0];
  for (let i = 2; i < pts.length; i += 2) cum.push(cum[cum.length - 1] + hav(pts[i - 2], pts[i - 1], pts[i], pts[i + 1]));
  const p = { pts, cum, len: cum[cum.length - 1] || 1 };
  polyCache.set(segRef, p);
  return p;
}

function along(p: Poly, f: number): [number, number, number] {
  const target = Math.max(0, Math.min(1, f)) * p.len;
  let i = 1;
  while (i < p.cum.length - 1 && p.cum[i] < target) i++;
  const a = p.cum[i - 1];
  const b = p.cum[i] ?? a;
  const t = b > a ? (target - a) / (b - a) : 0;
  const x1 = p.pts[(i - 1) * 2], y1 = p.pts[(i - 1) * 2 + 1];
  const x2 = p.pts[i * 2] ?? x1, y2 = p.pts[i * 2 + 1] ?? y1;
  const bearing = (Math.atan2(x2 - x1, y2 - y1) * 180) / Math.PI;
  return [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, bearing];
}

/** Minutes since 00:00 IST today (can include fractions). */
export function istMinutes(date = new Date()) {
  const utcMin = date.getUTCHours() * 60 + date.getUTCMinutes() + date.getUTCSeconds() / 60 + date.getUTCMilliseconds() / 60000;
  return (utcMin + 330) % 1440;
}

/** Typical delay for a train at a given stop index (falls back to the train's overall average). */
export function delayAt(data: LiveData, delays: DelayMap | null, t: LiveData["trains"][number], stopIdx: number) {
  const d = delays?.[t.n];
  if (!d) return null;
  const code = data.stations[t.s[stopIdx]?.[0]]?.[0];
  if (code && d[code] !== undefined) return d[code];
  return d["*"] ?? null;
}

/**
 * Where is every train at `nowMin` (minutes since 00:00 IST today)?
 * Open timetables have no running days, so every train is treated as daily; a long-distance
 * train can therefore be on the track twice (today's run and yesterday's), like in real life.
 */
export function computeTrains(data: LiveData, nowMin: number, delays: DelayMap | null): TrainState[] {
  const out: TrainState[] = [];
  data.trains.forEach((t, idx) => {
    const s = t.s;
    const start = s[0][2];
    const end = s[s.length - 1][1];
    const hasDelay = Boolean(delays?.[t.n]);
    const d0 = delayAt(data, delays, t, 0) ?? 0;
    const dEnd = delayAt(data, delays, t, s.length - 1) ?? d0;
    const maxDays = Math.ceil(end / 1440) + 1;

    for (let k = 0; k < maxDays; k++) {
      const clock = nowMin + 1440 * k;
      if (clock < start + d0 || clock > end + dEnd) continue;

      // find the stop / hop, using delay-shifted times
      let i = 0;
      while (i < s.length - 1 && s[i + 1][1] + (delayAt(data, delays, t, i + 1) ?? d0) <= clock) i++;
      const dHere = delayAt(data, delays, t, i) ?? d0;
      const tt = clock - dHere;
      const [st, , dep, seg] = s[i];
      const station = data.stations[st];
      const progress = Math.max(0, Math.min(1, (tt - start) / Math.max(1, end - start)));
      const base = { idx, number: t.n, name: t.m, type: t.t, delay: hasDelay ? dHere : null, progress, dayOffset: k };

      if (i === s.length - 1 || tt < dep || seg === undefined) {
        out.push({ ...base, lon: station[2], lat: station[3], bearing: 0, status: "halt", stopIdx: i, nextIdx: Math.min(i + 1, s.length - 1) });
      } else {
        const f = (tt - dep) / Math.max(0.5, s[i + 1][1] - dep);
        const [lon, lat, bearing] = along(poly(data, seg), f);
        out.push({ ...base, lon, lat, bearing, status: "running", stopIdx: i, nextIdx: i + 1 });
      }
    }
  });
  return out;
}

export function fmtMin(min: number) {
  const m = ((Math.round(min) % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}

export function delayClass(d: number | null) {
  if (d === null) return "sched";
  if (d <= 5) return "ok";
  if (d <= 15) return "minor";
  return "late";
}

/* ------------------------------------------------------------------ */
/* Station boards                                                      */
/* ------------------------------------------------------------------ */

export type StationCall = {
  trainIdx: number;
  number: string;
  name: string;
  type: string;
  from: string;
  to: string;
  /** scheduled arrival / departure, minutes of the day (null at origin / terminus) */
  arr: number | null;
  dep: number | null;
  /** typical delay in minutes, null when there is no team data for this train */
  delay: number | null;
  /** minutes from now until the expected departure (or arrival at the terminus); negative = already gone */
  inMin: number;
  status: "due" | "at" | "gone";
  dayOffset: number;
};

/**
 * Every train that calls at a station between `before` minutes ago and `after` minutes ahead,
 * using the timetable shifted by typical delay. Trains that only pass through the TN box
 * edge (trimmed journeys) still show the real origin and destination names.
 */
export function stationCalls(
  data: LiveData,
  stationIdx: number,
  nowMin: number,
  delays: DelayMap | null,
  before = 20,
  after = 240,
): StationCall[] {
  const out: StationCall[] = [];
  data.trains.forEach((t, trainIdx) => {
    const i = t.s.findIndex((stop) => stop[0] === stationIdx);
    if (i < 0) return;
    const [, arrAbs, depAbs] = t.s[i];
    // origin / terminus of the (possibly trimmed) journey: one of the times is meaningless
    const first = i === 0 && arrAbs === depAbs;
    const last = i === t.s.length - 1;
    const d = delayAt(data, delays, t, i);
    const dd = d ?? 0;
    const end = t.s[t.s.length - 1][1];
    const maxDays = Math.ceil(end / 1440) + 1;
    for (let k = 0; k < maxDays; k++) {
      const clock = nowMin + 1440 * k;
      const expArr = arrAbs + dd;
      const expDep = (last ? arrAbs : depAbs) + dd;
      const inMin = expDep - clock;
      const arrIn = expArr - clock;
      if (inMin < -before || arrIn > after) continue;
      out.push({
        trainIdx,
        number: t.n,
        name: t.m,
        type: t.t,
        from: t.e?.[0] ?? data.stations[t.s[0][0]][1],
        to: t.e?.[1] ?? data.stations[t.s[t.s.length - 1][0]][1],
        arr: first ? null : ((arrAbs % 1440) + 1440) % 1440,
        dep: last ? null : ((depAbs % 1440) + 1440) % 1440,
        delay: d,
        inMin,
        status: inMin < 0 ? "gone" : arrIn <= 0 ? "at" : "due",
        dayOffset: k,
      });
    }
  });
  return out.sort((a, b) => a.inMin - b.inMin);
}
