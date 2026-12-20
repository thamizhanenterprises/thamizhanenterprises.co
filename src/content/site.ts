// All the public-site text lives here, so the team can edit copy without touching components.

export const site = {
  name: "Thamizhan Enterprises",
  short: "Thamizhan",
  email: "thamizhanenterprises.co@gmail.com",
  github: "https://github.com/thamizhanenterprises",
  location: "Chennai, Tamil Nadu",
};

export const nav = [
  { href: "#work", label: "Work" },
  { href: "#how", label: "How it works" },
  { href: "#team", label: "Team" },
  { href: "#contact", label: "Contact" },
];

// Numbers count up when scrolled into view. `from` lets "54 → 0" count down.
export const stats = [
  { prefix: "54 → ", from: 54, to: 0, suffix: "", label: "track conflicts removed in the block-planner demo" },
  { prefix: "<", from: 0, to: 150, suffix: " ms", label: "to solve a 7-day maintenance plan" },
  { prefix: "", from: 0, to: 4, suffix: "", label: "routing algorithms in the route engine" },
  { prefix: "", from: 0, to: 252, suffix: "", label: "automated tests guarding the planner" },
];

export type Project = {
  tag: string;
  title: string;
  summary: string;
  points: string[];
  status: "Live" | "Prototype" | "In progress";
  accent: "signal" | "amber" | "go";
  visual: "planner" | "route" | "portal";
};

export const projects: Project[] = [
  {
    tag: "Optimisation",
    title: "Railway Block Planner",
    summary:
      "Plans maintenance blocks around live timetables, freight forecasts and safety buffers, then lets a CP-SAT solver pick the best possession plan.",
    points: [
      "Goods-train forecaster and conflict detector",
      "Exact optimiser with track, crew and equipment limits",
      "Weekly and monthly planning horizons",
    ],
    status: "Prototype",
    accent: "signal",
    visual: "planner",
  },
  {
    tag: "Data + routing",
    title: "Railway Data Collector & Route Engine",
    summary:
      "Builds a clean graph of Tamil Nadu's rail network from OpenStreetMap, then routes across it with BFS, DFS, Dijkstra and A*.",
    points: [
      "Station and track extraction with validation",
      "Spatial index and connectivity checks",
      "Timetables, platform assignment and delay manager",
    ],
    status: "In progress",
    accent: "go",
    visual: "route",
  },
  {
    tag: "Analytics",
    title: "Delay Intelligence Portal",
    summary:
      "The team's own dashboard: train routes, stop-by-stop delay history, and the patterns behind them — weather, peak hours and holidays.",
    points: [
      "Live delay dashboard and route explorer",
      "CSV import for routes and delay logs",
      "Role-based access for the whole team",
    ],
    status: "Live",
    accent: "amber",
    visual: "portal",
  },
];

export const pipeline = [
  { step: "01", title: "Collect", body: "Pull stations, tracks, timetables and delay logs from open and official sources." },
  { step: "02", title: "Clean", body: "Validate, normalise and merge everything into one trusted railway dataset." },
  { step: "03", title: "Model", body: "Turn it into a graph and a timetable the computer can actually reason about." },
  { step: "04", title: "Decide", body: "Forecast, detect conflicts and optimise — then show it on a dashboard people use." },
];

export type Member = {
  name: string;
  role: string;
  initials: string;
  github?: string;
  open?: boolean;
  /** Open Peeps portrait options (head = hair style, accessories = glasses…). */
  avatar?: { head?: string; accessories?: string; face?: string; facialHair?: string | null };
};

// Add your teammates here. `open: true` shows a "join us" card.
export const team: Member[] = [
  { name: "Lakshman L", role: "Operational Overseer · Engineering", initials: "LL", github: "https://github.com/Lakshman241007",
    // Korean-style textured fringe + round glasses
    avatar: { head: "short5", accessories: "glasses", face: "calm", facialHair: null } },
  { name: "Your seat", role: "We're looking for builders who love trains and data", initials: "+", open: true },
];
