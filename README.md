# Thamizhan Enterprises — website + team portal

The new Thamizhan Enterprises site: a fast public landing page and a sign-in team portal for railway delay data.

**Stack:** Next.js 16 (App Router, Cache Components) · Tailwind CSS 4 · Supabase (Auth + Postgres) · deploys on Vercel.

## What's inside

**Public site (`/`)**
- Black and white brand with the official logo; animated starfield and a live Tamil Nadu rail map in the hero
- Work, How it works, Team and Contact sections
- Contact form → saved in Supabase, read in the portal Inbox (has spam protection)
- Fully static, so it loads instantly; animations pause when off-screen and respect "reduce motion"

**Team portal (`/portal`)**
| Page | Who | What |
|---|---|---|
| Live tracker | member+ | Map of every train through Tamil Nadu right now: search, follow a train, its route and stops, next stop and ETA, Live or fast-forward replay |
| Station boards | member+ | Departure board for any station: trains due in the next 2–8 h with expected times from typical delays |
| Ride mode | member+ | On a train? Share your phone's GPS; that train shows as **Live GPS** on the map and boards for the whole team |
| Dashboard | member+ | Avg delay, on-time %, daily trend, delay histogram, station hotspots, worst trains, peak / holiday / weather effects |
| Route explorer | member+ | Search trains, see every stop with timings and average delay |
| Delay records | member+ | Filter by train, station, weather, date range, min delay · pagination · CSV export |
| Import data | editor+ | Drag-and-drop CSV for routes or delays, preview + row-level errors before saving |
| Team | admin | Approve sign-ups, set roles |
| Inbox | admin | Contact-form messages |
| Account | everyone | Change name and password |

Sign-up, sign-in and password reset all use **Supabase Auth**.

## 1. Set up Supabase (once)

Use the existing **Thamizhan_enterprises** project, or a new one in the team account.

1. **Run the migrations, in order:** Supabase → SQL Editor → paste and run `supabase/migrations/20261218000000_railway_tables.sql` (creates `Route_data` / `Delay_format` on a fresh project; skipped if they exist), then `supabase/migrations/20261219000000_team_portal.sql`, then `supabase/migrations/20261220000000_ride_mode.sql`.
   It's safe to run more than once. It:
   - adds `profiles` (roles: pending → member → editor → admin) and `contact_messages`
   - adds row-level security so only approved members can read data and only editors can change it
   - **fixes `arr_delay` / `dep_delay` across midnight.** The old formula gave −1433 min for a train due 23:58 that arrived 00:05; it now gives +7.
   - adds indexes and a fast `delay_dashboard()` function
   - locks the old `Employee_details` table, which stored passwords in plain text
2. **Auth → URL Configuration:** set *Site URL* to your live address (e.g. `https://thamizhan.vercel.app`), and add `https://YOUR-DOMAIN/auth/callback` and `http://localhost:3000/auth/callback` to *Redirect URLs*.
3. **The first person to sign up becomes admin.** Everyone after that starts as *pending* until an admin approves them on the Team page.

> Old logins in `Employee_details` don't carry over. Teammates sign up again with their email (that table was empty anyway). When you're happy, you can drop it; the line is at the end of the migration, commented out.

## 2. Run locally

```bash
npm install
cp .env.example .env.local   # fill in your Supabase URL + publishable key
npm run dev                  # http://localhost:3000
```

Sample data to try the portal: `public/samples/routes_sample.csv` and `delays_sample.csv` (6 real TN trains with real station codes, 30 days of synthetic delays). Import them on **Portal → Import data**.

## 3. Deploy to Vercel

1. Push this folder to a new GitHub repo (e.g. `thamizhanenterprises/website`).
2. Vercel → *Add New Project* → import the repo. The framework is detected automatically.
3. Add the three env vars from `.env.example` (set `NEXT_PUBLIC_SITE_URL` to your Vercel URL).
4. Deploy. Then update Supabase *Site URL* / *Redirect URLs* to match (step 1.2).

## Brand

- **Themes:** light and dark mode, black and white. Each visitor's device setting is used by default; the sun/moon button switches and remembers the choice. All colours are tokens in `src/app/globals.css` (`:root` = light, `.dark` = dark).
- **Colour is for data only:** blue for charts and links; blue, orange and teal for the three rail-map lines (a colourblind-safe palette, with labels in the legend); green, amber and red for delay status (always with a text label). The rail map is interactive: hover a line or legend item to highlight it, and hover a station to see its lines.
- **Logo:** `public/brand/`. `thamizhan-logo.svg` is the horizontal lockup and `thamizhan-mark.svg` is the "T" symbol. Both are white, with `-black` versions alongside, and are vector traces of the official PNGs (also included). The browser tab icon is `src/app/icon.svg`.
- **Fonts:** **Sailors** for headings (uppercase) and **Proxima Nova Condensed** for body text. Both are paid fonts, so they aren't in the repo. Until you add licensed web fonts, the site uses free look-alikes: Saira and Barlow Semi Condensed. To switch, put the `.woff2` files in `public/fonts/` and uncomment the block in `src/app/brand-fonts.css`; the file explains the exact filenames.

## Editing content

- Public-site text (projects, stats, team, contact email) lives in **`src/content/site.ts`**. Add teammates to the `team` array there.

## CSV formats

**Routes:** `Train_name*, train_no*, stop_seq*, station_code, sched_arr, sched_dep, distance_frm_source`
**Delays:** `Date*, train_no*, stop_seq*, trip_id, station, distance_from_src, sched_arr, actual_arr, sched_dep, actual_dep, peak_hour, holiday_flag, weather`

Column names are matched loosely (case and spaces don't matter, and common aliases work). Times can be `HH:MM` or `HH:MM:SS`. Dates can be `YYYY-MM-DD` or `DD/MM/YYYY`. Yes/no columns accept yes/no, true/false or 1/0. Delay records with an existing `trip_id` are updated rather than duplicated; if `trip_id` is missing it's generated as `train-date-stop`.

## Live tracker

Positions are **estimates**, worked out in the browser every second from open timetables, so it costs nothing to run:

- **Timetables & stations:** [datameet/railways](https://github.com/datameet/railways) (open data, about 2016; every train is treated as daily)
- **Tracks & station positions:** © OpenStreetMap contributors (ODbL), so trains move along the real line
- **Basemap:** [OpenFreeMap](https://openfreemap.org) (free, no key), light or dark to match the theme
- **Ride mode:** members on a train share GPS every 15 s (`ride_ping()`); everyone else reads the latest fix per train from the last 10 min (`live_rides()`), which replaces the estimate. No user ids leave the database and pings are deleted after 24 h.
- **Delays:** each train's average delay from your own `Delay_format` records shifts its estimate; trains are coloured by how late they usually are

Rebuild the data file (`public/live/tn-live.json`) after updating either source:

```bash
python3 scripts/build-live-data.py --datameet path/to/datameet/railways --osm tn-rail-osm.txt --out public/live/tn-live.json
```

`tn-rail-osm.txt` is a packed Overpass export of `railway=rail` ways and stations in the Tamil Nadu box. Without `--osm`, stops are joined with straight lines.

## Project map

```
src/
  app/
    page.tsx               public landing page
    (auth)/login|signup|forgot
    auth/callback          email-link handler
    portal/                live, dashboard, routes, delays (+ /export), import, team, inbox, account
    actions/               server actions (auth, contact, import, team)
  components/site|portal|ui
  content/site.ts          editable site copy
  lib/
    supabase/              server client, proxy session refresh, env
    auth.ts                current user + role checks
    data.ts                all database reads
    csv.ts                 CSV parser + validation (shared by browser and server)
    live/engine.ts         live tracker: train positions from timetable + typical delay
  proxy.ts                 refreshes sessions, guards /portal
supabase/migrations/       SQL to run once
scripts/                   build-live-data.py (tracker data), copy-maplibre-worker.mjs (runs before dev/build)
public/live/tn-live.json   tracker data (trains, stations, track shapes)
```

## Ideas for next features

Live tracker: station boards, crowd-sourced GPS ("ride mode") · Block Planner results inside the portal · delay prediction · scheduled email digests · per-station pages.
