import type { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getDelays } from "@/lib/data";

const COLS = [
  "trip_id", "Date", "train_no", "stop_seq", "station", "distance_from_src",
  "sched_arr", "actual_arr", "sched_dep", "actual_dep",
  "peak_hour", "holiday_flag", "weather", "arr_delay", "dep_delay",
] as const;

const esc = (v: unknown) => {
  if (v === null || v === undefined) return "";
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** Downloads the filtered delay records as CSV. RLS decides what the caller can see. */
export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return new Response("Unauthorized", { status: 401 });

  const p = request.nextUrl.searchParams;
  const { rows, error } = await getDelays(
    {
      train: p.get("train") ?? "",
      station: p.get("station") ?? "",
      weather: p.get("weather") ?? "",
      from: p.get("from") ?? "",
      to: p.get("to") ?? "",
      minDelay: p.get("minDelay") ?? "",
    },
    { all: true },
  );
  if (error) return new Response(error, { status: 500 });

  const csv = [COLS.join(","), ...rows.map((r) => COLS.map((c) => esc(r[c])).join(","))].join("\n");
  const stamp = new Date().toISOString().slice(0, 10);

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="thamizhan-delays-${stamp}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
