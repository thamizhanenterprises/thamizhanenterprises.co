"use server";

import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";

export type LiveRide = {
  train_no: string;
  lat: number;
  lon: number;
  speed_kmh: number | null;
  heading: number | null;
  accuracy_m: number | null;
  riders: number;
  seen_at: string;
};

/** Latest shared GPS position of each train someone is riding (last 10 min). No user ids. */
export async function getLiveRides(): Promise<LiveRide[]> {
  if (!(await requireRole("member"))) return [];
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("live_rides");
  if (error) return [];
  return (data ?? []) as LiveRide[];
}

export type PingResult = { ok: true; stored: boolean } | { ok: false; error: string };

/** Ride mode: send one position from the phone. */
export async function sendRidePing(p: {
  train: string;
  lat: number;
  lon: number;
  accuracy?: number | null;
  speed?: number | null;
  heading?: number | null;
}): Promise<PingResult> {
  if (!(await requireRole("member"))) return { ok: false, error: "Only approved members can share their location." };
  const train = String(p.train ?? "").trim();
  if (!/^\d{4,6}$/.test(train)) return { ok: false, error: "Pick a train number first." };
  const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);
  const lat = num(p.lat);
  const lon = num(p.lon);
  if (lat === null || lon === null || Math.abs(lat) > 90 || Math.abs(lon) > 180) return { ok: false, error: "Bad position." };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("ride_ping", {
    p_train_no: train,
    p_lat: lat,
    p_lon: lon,
    p_accuracy: num(p.accuracy),
    p_speed: num(p.speed),
    p_heading: num(p.heading),
  });
  if (error) return { ok: false, error: error.message };
  return { ok: true, stored: Boolean(data) };
}
