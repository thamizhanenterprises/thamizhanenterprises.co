import Link from "next/link";
import Form from "next/form";
import { Suspense } from "react";
import type { Metadata } from "next";
import { ChevronLeft, ChevronRight, Download, Filter, Table2, X } from "lucide-react";
import { Gate, PageHeader, Skeleton, StateCard } from "@/components/portal/Gate";
import { PAGE_SIZE, getDelays, getWeatherOptions, type DelayFilters } from "@/lib/data";

export const metadata: Metadata = { title: "Delay records" };

type SP = Awaited<PageProps<"/portal/delays">["searchParams"]>;
const one = (v: SP[string]) => (Array.isArray(v) ? v[0] : v) ?? "";
const KEYS = ["train", "station", "weather", "from", "to", "minDelay"] as const;

export default function DelaysPage({ searchParams }: PageProps<"/portal/delays">) {
  return (
    <>
      <PageHeader title="Delay records" description="Every logged stop: scheduled vs actual times, conditions and delay." />
      <Suspense fallback={<Skeleton className="h-[36rem]" />}>
        <Gate>{() => <Delays searchParams={searchParams} />}</Gate>
      </Suspense>
    </>
  );
}

async function Delays({ searchParams }: { searchParams: PageProps<"/portal/delays">["searchParams"] }) {
  const sp = await searchParams;
  const filters: DelayFilters = Object.fromEntries(KEYS.map((k) => [k, one(sp[k])]));
  filters.page = Math.max(1, Number(one(sp.page)) || 1);

  const [{ rows, count, error }, weathers] = await Promise.all([getDelays(filters), getWeatherOptions()]);
  if (error) return <StateCard icon={<Table2 className="size-6 text-danger" />} title="Couldn't load records">{error}</StateCard>;

  const pages = Math.max(1, Math.ceil(count / PAGE_SIZE));
  const active = KEYS.filter((k) => filters[k]);
  const qs = (patch: Record<string, string | number>) => {
    const p = new URLSearchParams();
    for (const k of KEYS) if (filters[k]) p.set(k, String(filters[k]));
    for (const [k, v] of Object.entries(patch)) p.set(k, String(v));
    return p.toString();
  };

  const input =
    "w-full rounded-lg border border-white/10 bg-ink-900/70 px-3 py-2 text-sm placeholder:text-ink-400 focus:border-signal/60 focus:outline-none";

  return (
    <>
      <Form action="/portal/delays" className="panel mb-4 grid grid-cols-2 gap-3 p-4 md:grid-cols-4 xl:grid-cols-7">
        <input name="train" defaultValue={filters.train} inputMode="numeric" placeholder="Train no" className={input} aria-label="Train number" />
        <input name="station" defaultValue={filters.station} placeholder="Station" className={input} aria-label="Station" />
        <select name="weather" defaultValue={filters.weather} className={input} aria-label="Weather">
          <option value="">Any weather</option>
          {weathers.map((w) => (
            <option key={w}>{w}</option>
          ))}
        </select>
        <input name="from" type="date" defaultValue={filters.from} className={input} aria-label="From date" />
        <input name="to" type="date" defaultValue={filters.to} className={input} aria-label="To date" />
        <input name="minDelay" defaultValue={filters.minDelay} inputMode="numeric" placeholder="Min delay (min)" className={input} aria-label="Minimum arrival delay" />
        <div className="col-span-2 flex gap-2 md:col-span-4 xl:col-span-1">
          <button className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-signal px-3 py-2 text-sm font-semibold text-ink-950 hover:bg-signal-soft">
            <Filter className="size-4" /> Filter
          </button>
          {active.length > 0 && (
            <Link href="/portal/delays" className="grid place-items-center rounded-lg border border-white/10 px-2.5 hover:bg-white/5" aria-label="Clear filters">
              <X className="size-4" />
            </Link>
          )}
        </div>
      </Form>

      <div className="mb-3 flex items-center justify-between text-xs text-ink-400">
        <span>
          <b className="text-ink-100">{count.toLocaleString()}</b> records{active.length > 0 && " match your filters"}
        </span>
        <a href={`/portal/delays/export?${qs({})}`} className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-ink-100 hover:bg-white/5">
          <Download className="size-3.5" /> Export CSV
        </a>
      </div>

      <div className="panel overflow-x-auto">
        <table className="w-full min-w-[860px] text-left text-sm">
          <thead className="border-b border-white/[0.06] font-mono text-[10px] tracking-wider text-ink-400 uppercase">
            <tr>
              {["Date", "Train", "Stop", "Station", "Sched arr", "Actual arr", "Arr delay", "Dep delay", "Conditions"].map((h) => (
                <th key={h} className="px-4 py-3 font-medium whitespace-nowrap">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.04]">
            {rows.map((r) => (
              <tr key={r.trip_id} className="transition-colors hover:bg-white/[0.02]">
                <td className="px-4 py-3 font-mono text-xs whitespace-nowrap text-ink-300">{r.Date}</td>
                <td className="px-4 py-3">
                  <Link href={`/portal/routes?train=${r.train_no}`} className="font-mono text-xs text-series-1 hover:underline">
                    #{r.train_no}
                  </Link>
                </td>
                <td className="px-4 py-3 font-mono text-xs text-ink-400">{r.stop_seq}</td>
                <td className="px-4 py-3 font-medium text-white">{r.station ?? "—"}</td>
                <td className="px-4 py-3 font-mono text-xs text-ink-300">{r.sched_arr?.slice(0, 5) ?? "—"}</td>
                <td className="px-4 py-3 font-mono text-xs text-ink-300">{r.actual_arr?.slice(0, 5) ?? "—"}</td>
                <td className="px-4 py-3"><DelayBadge v={r.arr_delay} /></td>
                <td className="px-4 py-3"><DelayBadge v={r.dep_delay} /></td>
                <td className="px-4 py-3 text-xs whitespace-nowrap text-ink-400">
                  {[r.weather, r.peak_hour && "Peak", r.holiday_flag && "Holiday"].filter(Boolean).join(" · ") || "—"}
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={9} className="px-4 py-16 text-center text-ink-400">
                  No records{active.length ? " match these filters" : " yet"}.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {pages > 1 && (
        <nav className="mt-4 flex items-center justify-between text-sm" aria-label="Pagination">
          <span className="text-ink-400">
            Page {filters.page} of {pages}
          </span>
          <div className="flex gap-2">
            <PageLink disabled={filters.page <= 1} href={`/portal/delays?${qs({ page: filters.page - 1 })}`}>
              <ChevronLeft className="size-4" /> Prev
            </PageLink>
            <PageLink disabled={filters.page >= pages} href={`/portal/delays?${qs({ page: filters.page + 1 })}`}>
              Next <ChevronRight className="size-4" />
            </PageLink>
          </div>
        </nav>
      )}
    </>
  );
}

function PageLink({ href, disabled, children }: { href: string; disabled: boolean; children: React.ReactNode }) {
  const cls = "inline-flex items-center gap-1 rounded-lg border border-white/10 px-3 py-1.5";
  return disabled ? (
    <span className={`${cls} opacity-40`}>{children}</span>
  ) : (
    <Link href={href} className={`${cls} hover:bg-white/5`}>
      {children}
    </Link>
  );
}

function DelayBadge({ v }: { v: number | null }) {
  if (v === null) return <span className="text-ink-400">—</span>;
  const cls = v <= 5 ? "text-go" : v <= 15 ? "text-amber" : "text-danger";
  return (
    <span className={`font-mono text-xs font-semibold tabular-nums ${cls}`}>
      {v > 0 ? "+" : ""}
      {v} min
    </span>
  );
}
