---
version: 1
name: Thamizhan Enterprises
description: >
  Railway-intelligence brand from Tamil Nadu. A stark black/white duet in both light and dark
  mode, industrial uppercase display type, mono for technical labels, and colour used ONLY to
  carry data (rail lines, charts, delay status).
based_on:
  - "Vercel DESIGN.md (awesome-design-md, MIT): B&W light/dark duet, hairlines, stacked soft shadows, mono eyebrows, pill CTAs, polarity-flipped dark band"
  - "SpaceX DESIGN.md (awesome-design-md, MIT): uppercase display with positive tracking on black, no decorative accents"

colors:                       # light / dark (CSS vars in src/app/globals.css)
  canvas:        ["#ffffff", "#000000"]   # --bg
  ink:           ["#0a0a0a", "#ffffff"]   # --fg  (Tailwind `white` = ink, `black` = canvas)
  surface-soft:  ["#fafafa", "#0a0a0a"]   # ink-900
  surface-2:     ["#f4f4f5", "#111111"]   # ink-850
  hairline:      ["#ececec", "#171717"]   # ink-800 / border-white/10
  hairline-strong: ["#cfcfcf", "#3a3a3a"] # ink-600
  mute:          ["#6b6b6b", "#8c8c8c"]   # ink-400
  body:          ["#474747", "#b8b8b8"]   # ink-300
  # Data only — validated categorical set (dataviz palette, CVD-checked both modes)
  series-1 (blue):   ["#257de0", "#338ced"]
  series-2 (orange): ["#f47230", "#e76624"]
  series-3 (teal):   ["#00b894", "#00a888"]
  # Status — delay data only, always paired with a text label
  good:     ["#0b8a24", "#22c55e"]
  warning:  ["#b87a00", "#fbb315"]
  serious:  ["#d0612b", "#f18a59"]
  critical: ["#d33435", "#f05f60"]

typography:
  display:  "Sailors (licensed) → Saira fallback · UPPERCASE · weight 700 · tracking +0.02em · leading 1.02"
  body:     "Proxima Nova Condensed (licensed) → Barlow Semi Condensed fallback · 16–18px · leading 1.6"
  eyebrow:  "mono · 11–12px · UPPERCASE · tracking 0.2em · mute colour"
  data:     "mono · tabular-nums for every number in tables, tickers and charts"

rounded:      # from Vercel scale
  sm: 6px     # nav-scale buttons, inputs
  md: 8px     # small cards, chips
  lg: 12px    # panels, marketing cards
  pill: 9999px  # marketing CTAs only

spacing: [4, 8, 12, 16, 24, 32, 48, 64, 96, 128]   # section padding 96–128px desktop

elevation:
  light: "stacked: 0 1px 2px rgb(0 0 0/.04), 0 8px 24px -12px rgb(0 0 0/.08) + 1px hairline ring"
  dark:  "no drop shadows; depth = hairline ring + 3.5%→1% ink gradient fill"

motion:       # Motion (motion.dev) + CSS
  entrance: "fade + 22px rise, 0.6–0.7s, ease [0.2,0.7,0.2,1], stagger 70–110ms"
  numbers:  "count up once when scrolled into view (Magic UI Number Ticker pattern)"
  hover:    "cursor spotlight on cards (Magic UI Magic Card pattern), 150–250ms colour fades"
  ambient:  "starfield, moving trains, departure-board marquee — all pause off-screen"
  rule:     "prefers-reduced-motion → no movement, content shown immediately"
---

# Thamizhan Enterprises — design rules

## Do
- Keep **chrome strictly black & white** in both themes. Ink is the CTA colour: primary buttons are ink-filled pills; secondary are hairline pills.
- Use **colour only when it carries data**: rail lines, chart marks, delay status, data links. Every coloured mark has a text label or legend beside it.
- Set display type **UPPERCASE** (Sailors is caps-only). Body copy stays sentence case.
- Put technical eyebrows, station codes, train numbers, times and all numbers in **mono, tabular**.
- Build depth from **hairlines** (`border-white/10`) and the stacked light-mode shadow, never a single heavy drop shadow.
- Use **one polarity-flipped band** per page (the "How it works" band is always dark, even in light mode).
- Real art only: the rail map is the hero art; team avatars are **Open Peeps** (CC0) line drawings, ink-coloured.

## Don't
- Don't add brand accent colours, gradients or glows to chrome. No purple-blue gradients, no emoji, no stock photos.
- Don't use the data palette decoratively (e.g. a blue heading). Hover tints on cards may borrow a series colour at ≤12% only.
- Don't mix pill CTAs and square CTAs in the same block.
- Don't animate layout-critical text in a way that hides it from reduced-motion users or no-JS visitors.
- Don't exceed three colours on one chart/map without folding to "Other" (palette is validated for 3 all-pairs).
