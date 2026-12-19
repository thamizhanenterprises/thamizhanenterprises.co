"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";
import { validateRows, SPECS, type ImportKind } from "@/lib/csv";

export type ImportResult = { ok: boolean; inserted?: number; error?: string };

const MAX_ROWS = 2000;

/** Removes existing stops for these trains so a routes import can replace them cleanly. */
export async function clearTrains(trainNos: number[]): Promise<ImportResult> {
  if (!(await requireRole("editor"))) return { ok: false, error: "Only editors and admins can import data." };
  const ids = [...new Set(trainNos.filter((n) => Number.isInteger(n)))];
  if (!ids.length) return { ok: true };

  const supabase = await createClient();
  for (let i = 0; i < ids.length; i += 500) {
    const { error } = await supabase.from("Route_data").delete().in("train_no", ids.slice(i, i + 500));
    if (error) return { ok: false, error: error.message };
  }
  return { ok: true };
}

/** Imports one chunk of rows. The client sends chunks so we stay under the request size limit. */
export async function importChunk(kind: ImportKind, rows: string[][]): Promise<ImportResult> {
  if (kind !== "routes" && kind !== "delays") return { ok: false, error: "Unknown import type." };
  if (!(await requireRole("editor"))) return { ok: false, error: "Only editors and admins can import data." };
  if (!Array.isArray(rows) || rows.length > MAX_ROWS) return { ok: false, error: `Send at most ${MAX_ROWS} rows at a time.` };

  // Rows arrive already mapped to the canonical column order; validate again on the server.
  const header = SPECS[kind].map((s) => s.key);
  const { clean, errors } = validateRows(kind, header, rows);
  if (errors.length) return { ok: false, error: `Row problem: ${errors[0].message}` };

  const supabase = await createClient();
  const { error } =
    kind === "routes"
      ? await supabase.from("Route_data").insert(clean)
      : await supabase.from("Delay_format").upsert(clean, { onConflict: "trip_id" });

  if (error) return { ok: false, error: error.message };
  return { ok: true, inserted: clean.length };
}

export async function finishImport() {
  revalidatePath("/portal", "layout");
}
