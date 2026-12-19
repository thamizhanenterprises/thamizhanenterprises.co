// Shapes of the existing tables in the Thamizhan_enterprises Supabase project.
// Column names are kept exactly as they are in the database.

export type RouteStop = {
  id: number;
  Train_name: string;
  train_no: number | null;
  stop_seq: number;
  sched_arr: string | null; // "HH:MM:SS"
  sched_dep: string | null;
  station_code: string | null;
  distance_frm_source: number | null;
};

export type DelayRecord = {
  trip_id: string;
  Date: string; // "YYYY-MM-DD"
  train_no: number;
  stop_seq: number;
  station: string | null;
  distance_from_src: number | null;
  sched_arr: string | null;
  actual_arr: string | null;
  sched_dep: string | null;
  actual_dep: string | null;
  peak_hour: boolean | null;
  holiday_flag: boolean | null;
  weather: string | null;
  dep_delay: number | null; // generated (minutes)
  arr_delay: number | null; // generated (minutes)
};

export const ROLES = ["pending", "member", "editor", "admin"] as const;
export type Role = (typeof ROLES)[number];

export type Profile = {
  id: string;
  full_name: string | null;
  email: string | null;
  role: Role;
  created_at: string;
};

export type ContactMessage = {
  id: number;
  name: string;
  email: string;
  subject: string | null;
  message: string;
  created_at: string;
  handled: boolean;
};

export type Dashboard = {
  total_records: number;
  trains: number;
  stations: number;
  trips: number;
  avg_arr_delay: number;
  avg_dep_delay: number;
  on_time_pct: number; // arrival within 5 min
  by_day: { date: string; avg_delay: number; records: number }[];
  by_station: { station: string; avg_delay: number; records: number }[];
  by_weather: { weather: string; avg_delay: number; records: number }[];
  by_train: { train_no: number; avg_delay: number; records: number }[];
  buckets: { label: string; count: number }[];
  peak: { peak_avg: number; offpeak_avg: number };
  holiday: { holiday_avg: number; workday_avg: number };
};

/** `values` echoes what the user typed so forms keep it after an error (React resets forms after actions). */
export type ActionState = { ok?: boolean; error?: string; message?: string; values?: Record<string, string> } | undefined;
