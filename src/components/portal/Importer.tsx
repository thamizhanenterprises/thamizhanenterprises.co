"use client";

import { useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, FileSpreadsheet, Loader2, UploadCloud } from "lucide-react";
import { parseCsv, validateRows, SPECS, type CleanRow, type ImportKind, type RowError } from "@/lib/csv";
import { clearTrains, finishImport, importChunk } from "@/app/actions/import";

const CHUNK = 1000;

type Parsed = { file: string; clean: CleanRow[]; errors: RowError[]; total: number };

export function Importer() {
  const [kind, setKind] = useState<ImportKind>("delays");
  const [replace, setReplace] = useState(true);
  const [parsed, setParsed] = useState<Parsed | null>(null);
  const [drag, setDrag] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  async function readFile(file: File, k = kind) {
    setResult(null);
    if (file.size > 25 * 1024 * 1024) {
      setResult({ ok: false, text: "That file is over 25 MB. Split it into smaller files." });
      return;
    }
    const rows = parseCsv(await file.text());
    if (rows.length < 2) {
      setParsed({ file: file.name, clean: [], errors: [{ line: 1, message: "The file has no data rows." }], total: 0 });
      return;
    }
    const { clean, errors } = validateRows(k, rows[0], rows.slice(1));
    setParsed({ file: file.name, clean, errors, total: rows.length - 1 });
  }

  async function run() {
    if (!parsed?.clean.length) return;
    setResult(null);
    setProgress(0);
    const cols = SPECS[kind].map((s) => s.key);
    const asStrings = parsed.clean.map((r) => cols.map((c) => (r[c] === null || r[c] === undefined ? "" : String(r[c]))));

    try {
      if (kind === "routes" && replace) {
        const res = await clearTrains(parsed.clean.map((r) => Number(r.train_no)));
        if (!res.ok) throw new Error(res.error);
      }
      let done = 0;
      for (let i = 0; i < asStrings.length; i += CHUNK) {
        const res = await importChunk(kind, asStrings.slice(i, i + CHUNK));
        if (!res.ok) throw new Error(res.error);
        done += res.inserted ?? 0;
        setProgress(Math.round((done / asStrings.length) * 100));
      }
      await finishImport();
      setResult({ ok: true, text: `Imported ${done.toLocaleString()} ${kind === "routes" ? "route stops" : "delay records"}.` });
      setParsed(null);
    } catch (e) {
      setResult({ ok: false, text: e instanceof Error ? e.message : "Import failed." });
    } finally {
      setProgress(null);
    }
  }

  const busy = progress !== null;

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_20rem]">
      <div className="grid gap-4">
        {/* type picker */}
        <div className="panel grid grid-cols-2 gap-1 p-1">
          {(["delays", "routes"] as const).map((k) => (
            <button
              key={k}
              disabled={busy}
              onClick={() => {
                setKind(k);
                setParsed(null);
                setResult(null);
              }}
              className={`rounded-xl px-4 py-2.5 text-sm font-medium transition ${kind === k ? "bg-signal text-ink-950" : "text-ink-300 hover:bg-white/5"}`}
            >
              {k === "delays" ? "Delay records" : "Train routes"}
            </button>
          ))}
        </div>

        {/* drop zone */}
        <label
          onDragOver={(e) => {
            e.preventDefault();
            setDrag(true);
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDrag(false);
            const f = e.dataTransfer.files[0];
            if (f) readFile(f);
          }}
          className={`panel flex cursor-pointer flex-col items-center justify-center gap-3 border-dashed p-10 text-center transition ${
            drag ? "border-signal bg-signal/5" : "hover:border-white/20"
          }`}
        >
          <UploadCloud className={`size-9 ${drag ? "text-signal" : "text-ink-400"}`} />
          <span className="text-sm text-white">
            Drop a CSV here or <span className="text-signal underline">browse</span>
          </span>
          <span className="text-xs text-ink-400">Up to 25 MB · first row must be column names</span>
          <input
            ref={inputRef}
            type="file"
            accept=".csv,text/csv"
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) readFile(f);
              e.target.value = "";
            }}
          />
        </label>

        {parsed && (
          <div className="panel p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="flex items-center gap-2 text-sm">
                <FileSpreadsheet className="size-4 text-signal" />
                <span className="font-medium text-white">{parsed.file}</span>
              </p>
              <p className="font-mono text-xs text-ink-400">
                <span className="text-go">{parsed.clean.length.toLocaleString()} ready</span>
                {parsed.errors.length > 0 && <span className="text-danger"> · {parsed.errors.length.toLocaleString()} with problems</span>}
              </p>
            </div>

            {parsed.clean.length > 0 && (
              <div className="mt-4 overflow-x-auto rounded-xl border border-white/[0.06]">
                <table className="w-full text-left font-mono text-[11px]">
                  <thead className="bg-white/[0.03] text-ink-400">
                    <tr>
                      {SPECS[kind].map((s) => (
                        <th key={s.key} className="px-3 py-2 font-medium whitespace-nowrap">
                          {s.key}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.04] text-ink-300">
                    {parsed.clean.slice(0, 5).map((r, i) => (
                      <tr key={i}>
                        {SPECS[kind].map((s) => (
                          <td key={s.key} className="px-3 py-2 whitespace-nowrap">
                            {r[s.key] === null ? "—" : String(r[s.key])}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {parsed.errors.length > 0 && (
              <ul className="mt-4 max-h-40 space-y-1 overflow-y-auto rounded-xl border border-danger/20 bg-danger/5 p-3 text-xs text-danger">
                {parsed.errors.slice(0, 50).map((e) => (
                  <li key={e.line}>
                    <span className="font-mono">Line {e.line}:</span> {e.message}
                  </li>
                ))}
                {parsed.errors.length > 50 && <li>…and {parsed.errors.length - 50} more</li>}
              </ul>
            )}

            {kind === "routes" && parsed.clean.length > 0 && (
              <label className="mt-4 flex items-center gap-2 text-sm text-ink-300">
                <input type="checkbox" checked={replace} onChange={(e) => setReplace(e.target.checked)} className="size-4 accent-cyan-400" />
                Replace existing stops for these trains
              </label>
            )}

            <div className="mt-5 flex items-center gap-3">
              <button
                onClick={run}
                disabled={busy || !parsed.clean.length}
                className="inline-flex items-center gap-2 rounded-xl bg-signal px-4 py-2.5 text-sm font-semibold text-ink-950 hover:bg-signal-soft disabled:opacity-50"
              >
                {busy && <Loader2 className="size-4 animate-spin" />}
                {busy ? `Importing… ${progress}%` : `Import ${parsed.clean.length.toLocaleString()} rows`}
              </button>
              {!busy && (
                <button onClick={() => setParsed(null)} className="text-sm text-ink-400 hover:text-white">
                  Cancel
                </button>
              )}
            </div>
            {busy && (
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/5">
                <div className="h-full rounded-full bg-signal transition-all" style={{ width: `${progress}%` }} />
              </div>
            )}
          </div>
        )}

        {result && (
          <p
            role={result.ok ? "status" : "alert"}
            className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-sm ${
              result.ok ? "border-go/30 bg-go/10 text-go" : "border-danger/30 bg-danger/10 text-danger"
            }`}
          >
            {result.ok ? <CheckCircle2 className="size-4" /> : <AlertTriangle className="size-4" />}
            {result.text}
          </p>
        )}
      </div>

      {/* help */}
      <aside className="panel h-fit p-5 text-sm">
        <h2 className="font-semibold text-white">Expected columns</h2>
        <p className="mt-1 text-xs text-ink-400">Names are matched loosely — case and spaces don&apos;t matter.</p>
        <ul className="mt-4 space-y-1.5 font-mono text-xs">
          {SPECS[kind].map((s) => (
            <li key={s.key} className="flex justify-between gap-2">
              <span className={s.required ? "text-white" : "text-ink-300"}>
                {s.key}
                {s.required && <span className="text-signal">*</span>}
              </span>
              <span className="text-ink-400">{s.type}</span>
            </li>
          ))}
        </ul>
        {kind === "delays" && (
          <p className="mt-4 text-xs leading-relaxed text-ink-400">
            Arrival and departure delay are calculated by the database. Rows with an existing <code>trip_id</code> are updated.
          </p>
        )}
        <a
          href={kind === "delays" ? "/samples/delays_sample.csv" : "/samples/routes_sample.csv"}
          download
          className="mt-5 inline-flex items-center gap-1.5 text-xs text-signal hover:underline"
        >
          <FileSpreadsheet className="size-3.5" /> Download a sample file
        </a>
      </aside>
    </div>
  );
}
