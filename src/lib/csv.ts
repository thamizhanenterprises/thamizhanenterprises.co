// CSV parsing + row validation, shared by the import page (preview) and the
// server action (which re-validates everything it receives).

export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  const s = text.replace(/^\uFEFF/, "");

  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (quoted) {
      if (c === '"') {
        if (s[i + 1] === '"') {
          cell += '"';
          i++;
        } else quoted = false;
      } else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") {
      row.push(cell);
      cell = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && s[i + 1] === "\n") i++;
      row.push(cell);
      if (row.some((x) => x.trim() !== "")) rows.push(row);
      row = [];
      cell = "";
    } else cell += c;
  }
  row.push(cell);
  if (row.some((x) => x.trim() !== "")) rows.push(row);
  return rows;
}

export type ImportKind = "routes" | "delays";

type FieldSpec = { key: string; aliases: string[]; type: "text" | "int" | "num" | "time" | "date" | "bool"; required?: boolean };

export const SPECS: Record<ImportKind, FieldSpec[]> = {
  routes: [
    { key: "Train_name", aliases: ["train_name", "trainname", "name"], type: "text", required: true },
    { key: "train_no", aliases: ["train_no", "trainno", "train_number", "train"], type: "int", required: true },
    { key: "stop_seq", aliases: ["stop_seq", "seq", "stop", "sequence"], type: "int", required: true },
    { key: "station_code", aliases: ["station_code", "station", "code"], type: "text" },
    { key: "sched_arr", aliases: ["sched_arr", "arrival", "arr"], type: "time" },
    { key: "sched_dep", aliases: ["sched_dep", "departure", "dep"], type: "time" },
    { key: "distance_frm_source", aliases: ["distance_frm_source", "distance_from_source", "distance", "km"], type: "num" },
  ],
  delays: [
    { key: "trip_id", aliases: ["trip_id", "tripid", "id"], type: "text" },
    { key: "Date", aliases: ["date", "day"], type: "date", required: true },
    { key: "train_no", aliases: ["train_no", "trainno", "train_number", "train"], type: "int", required: true },
    { key: "stop_seq", aliases: ["stop_seq", "seq", "stop", "sequence"], type: "int", required: true },
    { key: "station", aliases: ["station", "station_code", "code"], type: "text" },
    { key: "distance_from_src", aliases: ["distance_from_src", "distance_frm_source", "distance", "km"], type: "int" },
    { key: "sched_arr", aliases: ["sched_arr"], type: "time" },
    { key: "actual_arr", aliases: ["actual_arr"], type: "time" },
    { key: "sched_dep", aliases: ["sched_dep"], type: "time" },
    { key: "actual_dep", aliases: ["actual_dep"], type: "time" },
    { key: "peak_hour", aliases: ["peak_hour", "peak"], type: "bool" },
    { key: "holiday_flag", aliases: ["holiday_flag", "holiday"], type: "bool" },
    { key: "weather", aliases: ["weather"], type: "text" },
  ],
};

export type CleanRow = Record<string, string | number | boolean | null>;
export type RowError = { line: number; message: string };

const norm = (h: string) => h.trim().toLowerCase().replace(/[\s-]+/g, "_");

function convert(raw: string, spec: FieldSpec): { ok: true; value: CleanRow[string] } | { ok: false; msg: string } {
  const v = raw.trim();
  if (v === "") return spec.required ? { ok: false, msg: `${spec.key} is required` } : { ok: true, value: null };
  switch (spec.type) {
    case "text":
      return v.length > 200 ? { ok: false, msg: `${spec.key} is too long` } : { ok: true, value: v };
    case "int":
      return /^-?\d+$/.test(v) ? { ok: true, value: Number(v) } : { ok: false, msg: `${spec.key} must be a whole number` };
    case "num":
      return Number.isFinite(Number(v)) ? { ok: true, value: Number(v) } : { ok: false, msg: `${spec.key} must be a number` };
    case "time": {
      const m = v.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
      if (!m || +m[1] > 23 || +m[2] > 59 || (m[3] && +m[3] > 59)) return { ok: false, msg: `${spec.key} must be HH:MM` };
      return { ok: true, value: `${m[1].padStart(2, "0")}:${m[2]}:${m[3] ?? "00"}` };
    }
    case "date": {
      let m = v.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
      if (m) return { ok: true, value: `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}` };
      m = v.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/); // DD/MM/YYYY (Indian format)
      if (m) return { ok: true, value: `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}` };
      return { ok: false, msg: `${spec.key} must be YYYY-MM-DD or DD/MM/YYYY` };
    }
    case "bool": {
      const b = v.toLowerCase();
      if (["true", "1", "yes", "y", "t"].includes(b)) return { ok: true, value: true };
      if (["false", "0", "no", "n", "f"].includes(b)) return { ok: true, value: false };
      return { ok: false, msg: `${spec.key} must be yes/no` };
    }
  }
}

/** Map header names → spec fields. Returns missing required columns too. */
export function mapHeaders(kind: ImportKind, header: string[]) {
  const h = header.map(norm);
  const map: Record<string, number> = {};
  for (const spec of SPECS[kind]) {
    const idx = h.findIndex((x) => x === norm(spec.key) || spec.aliases.includes(x));
    if (idx >= 0) map[spec.key] = idx;
  }
  const missing = SPECS[kind].filter((s) => s.required && !(s.key in map)).map((s) => s.key);
  return { map, missing };
}

/** Validate already-split rows (no header). `firstLine` is used for error messages. */
export function validateRows(kind: ImportKind, header: string[], rows: string[][], firstLine = 2) {
  const { map, missing } = mapHeaders(kind, header);
  const clean: CleanRow[] = [];
  const errors: RowError[] = [];
  if (missing.length) {
    errors.push({ line: 1, message: `Missing column${missing.length > 1 ? "s" : ""}: ${missing.join(", ")}` });
    return { clean, errors };
  }

  rows.forEach((r, i) => {
    const out: CleanRow = {};
    const msgs: string[] = [];
    for (const spec of SPECS[kind]) {
      const idx = map[spec.key];
      const res = convert(idx === undefined ? "" : (r[idx] ?? ""), spec);
      if (res.ok) out[spec.key] = res.value;
      else msgs.push(res.msg);
    }
    if (kind === "delays" && !out.trip_id && !msgs.length) {
      out.trip_id = `${out.train_no}-${out.Date}-${out.stop_seq}`;
    }
    if (msgs.length) errors.push({ line: firstLine + i, message: msgs.join("; ") });
    else clean.push(out);
  });
  return { clean, errors };
}
