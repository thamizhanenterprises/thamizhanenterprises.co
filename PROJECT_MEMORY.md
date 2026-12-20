# Thamizhan Enterprises — Project Memory

_Last updated: 19 Dec 2026 (after the black & white rebrand)._ Give this file to the next chat so it can pick up where we left off._

## What this is
A rebuild of the old Thamizhan Enterprises website. The old one was a Flask login page on Railway: https://thamizhan-enterprises-production.up.railway.app.
The new site is a fast public landing page plus a sign-in **team portal** for railway delay data.

- **Stack:** Next.js 16.5 (App Router, Cache Components on, `proxy.ts` instead of middleware), Tailwind CSS 4, Supabase (Auth + Postgres), lucide-react. Fonts are self-hosted in `src/fonts`.
- **Look (rebranded 19 Dec):** **black & white only**. Status green/amber/red appears only for delay data in the portal. Official logo traced to SVG in `public/brand/` (`thamizhan-logo.svg` lockup, `thamizhan-mark.svg` symbol, white + `-black` versions; favicon is `src/app/icon.svg`).
- **Fonts:** **Sailors** (headings, uppercase) + **Proxima Nova Condensed** (body). Both are paid and not in the repo yet. Free stand-ins in use: Saira (for Sailors) and Barlow Semi Condensed (for Proxima Nova Condensed), self-hosted in `src/fonts`. To switch, add licensed `.woff2` files to `public/fonts/` and uncomment `src/app/brand-fonts.css`.
- **Team:** railway tech in Tamil Nadu. Related repos under Lakshman241007: `railway-block-planner` (CP-SAT maintenance planner) and `RI-data-Collector` (OSM rail graph + route engine).

## Accounts & places
| Thing | Where |
|---|---|
| Local folder | `C:\Users\laksh\OneDrive\Desktop\PROJECTS\Group-Projects\kiki\thamizhanenterprises.co` |
| GitHub repo | `thamizhanenterprises/thamizhanenterprises.co` (branch `main`, SSH remote). Lakshman241007 has access. |
| Git commit identity | `thamizhanenterprises <thamizhanenterprises.co@gmail.com>` |
| Team email | thamizhanenterprises.co@gmail.com |
| Vercel | account/team **thamizhanenterprises** (`team_rJbEpRnhNJC0FJ199M6ux5Yc`), project `thamizhanenterprises.co` (`prj_YZeg3eZDAgNJlUkCA9wThDe1N8uY`). Connected in Claude as the second Vercel connector ("web-test"). |
| Live URL | https://thamizhanenterprisesco.vercel.app |
| Supabase (live) | project `ahvhmskcdnjjneqnietl` ("thamizhanenterprises's Project", eu-west-1, org `usfyzneoxceoiteeegub`). Connected in Claude as the 2nd Supabase connector ("thamizhan"). Both migrations applied on 20 Dec. |
| Supabase (old) | project `Thamizhan_enterprises` (`mrnlzmpnfxbxiyppqgwv`) in org "Adengapa Moonu Peru" (personal lakshmanmukesh7 account) |
| Claude's default connectors | GitHub + Vercel + Supabase = personal **Lakshman241007 / lakshmanmukesh7@gmail.com**. The user chose not to switch them. |

## Current status
- ✅ Code is committed and pushed to GitHub (`f5ca967`, "Thamizhan Enterprises website v2").
- ✅ Vercel: fixed the 404. The project had been created as framework "Other", so I set it to **nextjs** and Node to **24.x**, then redeployed. The public site is live.
- ✅ Vercel env vars set: `NEXT_PUBLIC_SUPABASE_URL` (ahvhmskcdnjjneqnietl) and `NEXT_PUBLIC_SITE_URL` (https://thamizhanenterprisesco.vercel.app).
- ✅ Vercel has `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (sb_publishable_…). Redeployed.
- ✅ Migrations `20261218000000_railway_tables` + `20261219000000_team_portal` + `20261220000000_ride_mode` applied to the live project.
- ⏳ **TODO 3:** In Supabase Auth → URL Configuration, set Site URL to the Vercel URL and add `https://thamizhanenterprisesco.vercel.app/auth/callback` (and `http://localhost:3000/auth/callback`) to Redirect URLs.
- ⏳ **TODO 5:** Buy web licences for Sailors + Proxima Nova Condensed (or use Adobe Fonts) and drop them in. See `src/app/brand-fonts.css`.
- ⏳ **TODO 4:** The first person to sign up becomes admin. Add teammates to `src/content/site.ts` (`team` array).

## Design system
`DESIGN.md` (project root) is the source of truth. It's based on Vercel's DESIGN.md (B&W light/dark duet, hairlines, stacked shadows, mono eyebrows, pill CTAs, one polarity-flipped dark band) and SpaceX's (uppercase display), both from awesome-design-md (MIT). Effects live in `src/components/fx/`: HeroHeadline (Motion word reveal), NumberTicker, DepartureBoard marquee, SpotlightCard, PipelineSteps (scroll-linked rail), ProjectVisuals (planner timeline / route graph / delay bars), TeamAvatar (Open Peeps via DiceBear, CC0). The hero map panel has a CSS border beam. Motion lib: `motion` (motion.dev).

## Features built
**Public `/`:** hero with an animated TN rail map (SVG) and starfield canvas, stats, 3 project cards, "How it works", team, and a contact form (saves to `contact_messages`, honeypot spam check). All copy lives in `src/content/site.ts`.

**Portal `/portal` (Supabase Auth; roles pending → member → editor → admin):**
- Dashboard: KPIs, daily trend, histogram, station hotspots, worst trains, peak/holiday/weather effects. Uses the `delay_dashboard()` RPC, with a JS fallback.
- Route explorer (`/portal/routes?train=`), delay records with filters, pagination and CSV export (`/portal/delays/export`)
- CSV import (editor+), chunked server actions with validation shared in `src/lib/csv.ts`
- Team (admin): approve sign-ups and set roles via the `set_member_role` RPC. Inbox (admin). Account (name and password).
- Login, signup, forgot-password and `/auth/callback`.

**Live tracker `/portal/live` (member+):** MapLibre GL map (OpenFreeMap positron/dark, follows the theme) of ~877 trains with ≥2 stops in TN. Positions are estimated in the browser each second by `src/lib/live/engine.ts` from `public/live/tn-live.json` (datameet/railways timetables, ~2016, all trains treated as daily; trains trimmed to the TN box ±1 stop; ~30% of in-box hops follow real OSM track, the rest straight lines). Typical delay per train/station from `Delay_format` (`getTypicalDelays()` in `src/lib/data.ts`) shifts the estimate and colours the dot. Search, follow, stop list, next stop/ETA, Live + time slider + 60× fast-forward. No paid feeds, no NTES/IRCTC scraping (their terms forbid it).
- Rebuild data: `python3 scripts/build-live-data.py --datameet <datameet/railways clone> --osm tn-rail-osm.txt --out public/live/tn-live.json`. The OSM pack was exported from overpass-api.de in the browser (CSP blocks it from other pages); a copy is in the user's Downloads.
- `scripts/copy-maplibre-worker.mjs` runs on predev/prebuild and copies the MapLibre worker into `public/maplibre/` (gitignored); the map calls `setWorkerUrl` with it.
- **Phase 2 (done):** tabs Map / Station boards (`/portal/live/stations?st=MDU`, `stationCalls()` in the engine) / Ride mode (`/portal/live/ride`). Ride mode: phone `watchPosition` → server action `sendRidePing` → RPC `ride_ping` (members, ≥5 s apart, accuracy ≤500 m, deletes >24 h). Map and boards poll `live_rides()` every 15 s (no Realtime needed); a ride replaces the estimate of the nearest running instance of that train and snaps the panel to the nearest stop. Table `ride_pings` has RLS on and no grants (only the two security-definer functions touch it; the advisor INFO/WARN about that is expected). Deep links: `/portal/live?train=12635`, `/portal/live?st=TPJ`; clicking a station on the map opens a popup linking to its board.
- If the basemap can't load, the map falls back to a plain background (tracks and trains still show).

## Database (existing tables kept as-is)
- `Route_data` (Train_name, train_no, stop_seq, sched_arr, sched_dep, station_code, distance_frm_source)
- `Delay_format` (trip_id PK, Date, train_no, stop_seq, station, …, peak_hour, holiday_flag, weather, generated arr_delay/dep_delay)
- `Employee_details`: the old login table with **plain-text passwords**. The migration locks it; it can be dropped later.
- The migration adds `profiles`, `contact_messages`, RLS, indexes, `private.current_role_rank()`, `delay_dashboard()` and `set_member_role()`, and **fixes the delay columns across midnight** (the old formula gave −1433 min for 23:58→00:05). It's idempotent and was tested on Postgres 16 with real GoTrue + PostgREST.

## Gotchas learned
- Next 16 + Cache Components: anything reading cookies must sit inside `<Suspense>`. `createClient()` calls `await connection()` because supabase-js reads `Date.now()`.
- React 19 resets forms after server actions, so actions return `values` and inputs use `defaultValue={state?.values?.x}`.
- Google Fonts can't be fetched in Claude's sandbox, so fonts are self-hosted with `next/font/local`.
- New Supabase projects don't auto-grant table privileges to `anon`/`authenticated`; the portal migration has explicit GRANTs (section 6).
- Claude's sandbox and the device shell can't reach overpass-api.de or tile servers; use the built-in browser for those.
- When restarting `next start` locally, kill `next-server` too, or old chunks return 500.

## Ideas for next features
Live tracker phase 3: live delay worked out from ride-mode GPS vs timetable, delay prediction, more trains on real track, fresher timetables · Block Planner results inside the portal · delay prediction · email digests · per-station pages · custom domain.
