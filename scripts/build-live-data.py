#!/usr/bin/env python3
"""
Build the static data for the Live tracker (public/live/tn-live.json).

Inputs (all free / open):
  --datameet DIR   clone of https://github.com/datameet/railways  (stations, trains, schedules; ~2016)
  --osm FILE       Tamil Nadu railway pack exported from OpenStreetMap via Overpass
                   (tracks + stations; format written by the export snippet in README "Live tracker")

What it does:
  1. Picks every train with >= 2 stops in Tamil Nadu / Puducherry.
  2. Places stations using OSM coordinates (by station code), falling back to datameet.
  3. Routes each stop-to-stop hop along real OSM track (Dijkstra on the track graph),
     falling back to a straight line when the track can't be matched.
  4. Writes one compact JSON the map loads once and animates entirely in the browser.

Usage:
  python3 scripts/build-live-data.py --datameet ../datameet --osm tn-rail-osm.txt --out public/live/tn-live.json
"""
import argparse, collections, heapq, json, math, sys

TN_STATES = {"Tamil Nadu", "Puducherry"}
SNAP_STATION_M = 1500      # max distance from a station to the track graph
JOIN_ENDPOINT_M = 150      # join track ends that OSM simplification left disconnected
DETOUR_LIMIT = 2.2         # reject a routed path longer than this x straight-line (bad match)


def hav(a, b):
    lon1, lat1, lon2, lat2 = map(math.radians, (a[0], a[1], b[0], b[1]))
    d = math.sin((lat2 - lat1) / 2) ** 2 + math.cos(lat1) * math.cos(lat2) * math.sin((lon2 - lon1) / 2) ** 2
    return 6371000 * 2 * math.asin(math.sqrt(d))


def parse_time(s):
    if not s or s == "None":
        return None
    h, m, *_ = s.split(":")
    return int(h) * 60 + int(m)


# ---------------------------------------------------------------- OSM pack
def load_osm(path):
    text = open(path, encoding="utf-8").read()
    ways_part, _, st_part = text.partition("\n#STATIONS\n")
    ways = []
    for w in ways_part.split(";"):
        if not w:
            continue
        gauge = "1676"
        if w.startswith("g"):
            g, _, w = w.partition(":")
            gauge = g[1:]
        nums = list(map(int, w.split(",")))
        x = y = 0
        pts = []
        for i in range(0, len(nums), 2):
            x += nums[i]
            y += nums[i + 1]
            pts.append((x / 1e5, y / 1e5))
        ways.append((gauge, pts))
    stations = {}
    for line in st_part.splitlines():
        code, name, kind, x, y = line.split("|")
        if code:
            for c in code.replace(",", ";").split(";"):
                c = c.strip().upper()
                if c and c not in stations:
                    stations[c] = (float(x), float(y), name)
    return ways, stations


class Grid:
    """Spatial hash for nearest-vertex lookups."""

    def __init__(self, cell=0.01):
        self.cell = cell
        self.b = collections.defaultdict(list)

    def key(self, p):
        return (int(p[0] / self.cell), int(p[1] / self.cell))

    def add(self, p, v):
        self.b[self.key(p)].append((p, v))

    def near(self, p, rings=1):
        kx, ky = self.key(p)
        for dx in range(-rings, rings + 1):
            for dy in range(-rings, rings + 1):
                yield from self.b.get((kx + dx, ky + dy), ())


def build_graph(ways):
    vid = {}
    coords = []
    adj = collections.defaultdict(list)

    def v(p):
        if p not in vid:
            vid[p] = len(coords)
            coords.append(p)
        return vid[p]

    ends = []
    for gauge, pts in ways:
        if gauge not in ("1676", ""):  # broad gauge only (passenger network)
            continue
        ids = [v(p) for p in pts]
        for a, b in zip(ids, ids[1:]):
            d = hav(coords[a], coords[b])
            adj[a].append((b, d))
            adj[b].append((a, d))
        ends += [ids[0], ids[-1]]

    grid = Grid(0.005)
    for i, p in enumerate(coords):
        grid.add(p, i)
    joined = 0
    for e in ends:
        best = None
        for p, j in grid.near(coords[e]):
            if j == e or any(n == j for n, _ in adj[e]):
                continue
            d = hav(coords[e], p)
            if d < JOIN_ENDPOINT_M and (best is None or d < best[0]):
                best = (d, j)
        if best:
            adj[e].append((best[1], best[0]))
            adj[best[1]].append((e, best[0]))
            joined += 1
    return coords, adj, grid, joined


def nearest_vertex(grid, coords, p):
    best = None
    for rings in (1, 2, 3):
        for q, j in grid.near(p, rings):
            d = hav(p, q)
            if best is None or d < best[0]:
                best = (d, j)
        if best and best[0] < SNAP_STATION_M:
            return best
    return best


def dijkstra(adj, coords, s, t, limit):
    dist = {s: 0.0}
    prev = {}
    pq = [(0.0, s)]
    goal = coords[t]
    while pq:
        d, u = heapq.heappop(pq)
        if u == t:
            break
        if d > dist.get(u, 1e18) or d > limit:
            continue
        for w, wd in adj[u]:
            nd = d + wd
            if nd < dist.get(w, 1e18):
                dist[w] = nd
                prev[w] = u
                heapq.heappush(pq, (nd, w))
    if t not in dist:
        return None
    path = [t]
    while path[-1] != s:
        path.append(prev[path[-1]])
    return [coords[i] for i in reversed(path)], dist[t]


# ---------------------------------------------------------------- main
def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--datameet", required=True)
    ap.add_argument("--osm")
    ap.add_argument("--out", required=True)
    a = ap.parse_args()

    dm_st = json.load(open(f"{a.datameet}/stations.json"))["features"]
    dm_coord = {f["properties"]["code"]: (f["geometry"] or {}).get("coordinates") for f in dm_st}
    dm_name = {f["properties"]["code"]: f["properties"]["name"] for f in dm_st}
    dm_state = {f["properties"]["code"]: f["properties"].get("state") for f in dm_st}
    # Many TN stations have no state in the 2016 data, so also use location:
    # inside the Tamil Nadu bounding box and not tagged as a neighbouring state.
    NEIGHBOURS = {"Kerala", "Karnataka", "Andhra Pradesh", "Telangana"}

    def in_tn(code):
        st_ = dm_state.get(code)
        if st_ in TN_STATES:
            return True
        c = dm_coord.get(code)
        return bool(c) and st_ not in NEIGHBOURS and 8.0 <= c[1] <= 13.6 and 76.2 <= c[0] <= 80.4

    tn_codes = {c for c in dm_coord if in_tn(c)}

    trains_meta = {f["properties"]["number"]: f["properties"] for f in json.load(open(f"{a.datameet}/trains.json"))["features"]}
    rows_by = collections.defaultdict(list)
    for r in json.load(open(f"{a.datameet}/schedules.json")):
        rows_by[r["train_number"]].append(r)

    osm_st = {}
    graph = None
    if a.osm:
        ways, osm_st = load_osm(a.osm)
        coords, adj, grid, joined = build_graph(ways)
        graph = (coords, adj, grid)
        print(f"track graph: {len(coords)} vertices, {sum(len(x) for x in adj.values()) // 2} edges, joined {joined} gaps", file=sys.stderr)
        # OSM stations inside the box also count as Tamil Nadu area for selection
    def station_xy(code):
        if code in osm_st:
            return osm_st[code][0], osm_st[code][1]
        c = dm_coord.get(code)
        return (c[0], c[1]) if c else None

    selected = [t for t, rows in rows_by.items() if sum(1 for r in rows if r["station_code"] in tn_codes) >= 2]

    st_index, stations = {}, []

    def sidx(code):
        if code not in st_index:
            xy = station_xy(code)
            st_index[code] = len(stations)
            name = (osm_st.get(code, (0, 0, ""))[2] or dm_name.get(code) or code).title()
            stations.append([code, name, round(xy[0], 5), round(xy[1], 5), 1 if code in tn_codes else 0])
        return st_index[code]

    seg_index, segments = {}, []
    routed = straight = 0
    why = collections.Counter()

    def segment(c1, c2):
        nonlocal routed, straight
        key = (c1, c2)
        if key in seg_index:
            return seg_index[key]
        rk = (c2, c1)
        if rk in seg_index:  # reuse reversed geometry
            seg_index[key] = ~seg_index[rk]
            return seg_index[key]
        p1, p2 = station_xy(c1), station_xy(c2)
        line = [p1, p2]
        if graph:
            coords, adj, grid = graph
            s1, s2 = nearest_vertex(grid, coords, p1), nearest_vertex(grid, coords, p2)
            straight_m = hav(p1, p2)
            if s1 and s2 and s1[0] < SNAP_STATION_M and s2[0] < SNAP_STATION_M:
                res = dijkstra(adj, coords, s1[1], s2[1], straight_m * DETOUR_LIMIT + 3000)
                if res and res[1] <= straight_m * DETOUR_LIMIT + 3000:
                    line = [p1] + res[0] + [p2]
                    routed += 1
                else:
                    straight += 1
                    why["no path" if not res else "detour"] += 1
            else:
                straight += 1
                why["snap " + ("both" if not (s1 and s1[0] < SNAP_STATION_M) and not (s2 and s2[0] < SNAP_STATION_M) else "one") + (" osmcode" if (c1 in osm_st or c2 in osm_st) else "")] += 1
        else:
            straight += 1
        flat = []
        for x, y in line:
            flat += [round(x, 4), round(y, 4)]
        seg_index[key] = len(segments)
        segments.append(flat)
        return seg_index[key]

    out_trains = []
    for t in sorted(selected):
        rows = sorted(rows_by[t], key=lambda r: r["id"])
        stops, last_min, day_off = [], None, 0
        for r in rows:
            code = r["station_code"]
            if not station_xy(code):
                continue
            arr, dep = parse_time(r["arrival"]), parse_time(r["departure"])
            base = ((r["day"] or 1) - 1) * 1440
            arr = None if arr is None else arr + base
            dep = None if dep is None else dep + base
            a_ = arr if arr is not None else dep
            d_ = dep if dep is not None else arr
            if a_ is None:
                continue
            # A big backwards jump is a midnight the "day" column missed: move to the next day.
            # A small one is a typo in the source data and gets cleaned up below.
            if last_min is not None and last_min - a_ > 360:
                bump = ((last_min - a_) // 1440 + 1) * 1440
                a_ += bump
                d_ += bump
            if d_ < a_:  # arrives before midnight, leaves after
                d_ += ((a_ - d_) // 1440 + 1) * 1440
            last_min = d_
            stops.append([code, a_, d_])
        # Drop stops whose times run backwards (a spike or a dip in the source timetable).
        dropped = 0
        while True:
            bad = next((i for i in range(1, len(stops)) if stops[i][1] < stops[i - 1][2]), None)
            if bad is None:
                break
            if bad >= 2 and stops[bad][1] >= stops[bad - 2][2]:
                stops.pop(bad - 1)  # previous stop was a spike
            else:
                stops.pop(bad)  # this stop is a dip
            dropped += 1
        if dropped > max(3, len(stops) // 4):
            continue  # timetable too broken to trust
        if len(stops) < 2:
            continue
        # Keep only the part of the journey in and around the Tamil Nadu box
        # (plus one stop either side, so trains glide in from the edge).
        ends = [(dm_name.get(stops[0][0]) or stops[0][0]).title(), (dm_name.get(stops[-1][0]) or stops[-1][0]).title()]

        def in_box(code):
            xy = station_xy(code)
            return 75.9 <= xy[0] <= 80.6 and 7.9 <= xy[1] <= 13.7

        inside = [i for i, st_ in enumerate(stops) if in_box(st_[0])]
        if len(inside) < 2:
            continue
        stops = stops[max(0, inside[0] - 1): inside[-1] + 2]
        enc = []
        for i, (code, a_, d_) in enumerate(stops):
            seg = segment(code, stops[i + 1][0]) if i + 1 < len(stops) else None
            enc.append([sidx(code), a_, d_] + ([seg] if seg is not None else []))
        meta = trains_meta.get(t, {})
        name = (rows[0].get("train_name") or meta.get("name") or t).strip()
        out_trains.append({"n": t, "m": name, "t": meta.get("type", ""), "e": ends, "s": enc})

    print("straight because:", dict(why), file=sys.stderr)
    out = {
        "v": 1,
        "source": "Stations & timetables: datameet/railways (~2016, open data). Track & station positions: © OpenStreetMap contributors (ODbL).",
        "stations": stations,  # [code, name, lon, lat, inTN]
        "segments": segments,  # flat [lon,lat,...]; a negative index in a stop (~i) means segment i reversed
        "trains": out_trains,  # s: [stationIdx, arrMin, depMin, segToNext?] minutes from day-1 00:00 IST
    }
    json.dump(out, open(a.out, "w"), separators=(",", ":"))
    pts = sum(len(s) // 2 for s in segments)
    print(f"trains {len(out_trains)}, stations {len(stations)}, segments {len(segments)} ({routed} on track, {straight} straight), points {pts}", file=sys.stderr)


if __name__ == "__main__":
    main()
