import Link from "next/link";
import { Suspense } from "react";
import type { Metadata } from "next";
import { Route as RouteIcon, Upload } from "lucide-react";
import { Gate, PageHeader, Skeleton, StateCard } from "@/components/portal/Gate";
import { TrainList } from "@/components/portal/TrainList";
import { getRoute, getTrains } from "@/lib/data";

export const metadata: Metadata = { title: "Route explorer" };

export default function RoutesPage({ searchParams }: PageProps<"/portal/routes">) {
  return (
    <>
      <PageHeader title="Route explorer" description="Pick a train to see every stop, its timings and how late it usually runs." />
      <Suspense fallback={<RoutesSkeleton />}>
        <Gate>{() => <Routes searchParams={searchParams} />}</Gate>
      </Suspense>
    </>
  );
}

async function Routes({ searchParams }: { searchParams: PageProps<"/portal/routes">["searchParams"] }) {
  const sp = await searchParams;
  const { data: trains, error } = await getTrains();
  if (error) return <StateCard icon={<RouteIcon className="size-6 text-danger" />} title="Couldn't load routes">{error}</StateCard>;
  if (!trains.length) {
    return (
      <StateCard icon={<Upload className="size-6 text-signal" />} title="No routes yet">
        Import a routes CSV on the{" "}
        <Link className="text-signal hover:underline" href="/portal/import">
          Import data
        </Link>{" "}
        page to start exploring.
      </StateCard>
    );
  }

  const raw = Number(Array.isArray(sp.train) ? sp.train[0] : sp.train);
  const selected = trains.find((t) => t.train_no === raw)?.train_no ?? trains[0].train_no;

  return (
    <div className="grid gap-4 lg:grid-cols-[19rem_1fr]">
      <TrainList trains={trains} selected={selected} />
      <Suspense key={selected} fallback={<Skeleton className="h-[32rem]" />}>
        <RouteTimeline trainNo={selected} />
      </Suspense>
    </div>
  );
}

function delayTone(d: number | null) {
  if (d === null) return { cls: "border-white/10 text-ink-400", label: "no data" };
  if (d <= 5) return { cls: "border-go/30 bg-go/10 text-go", label: "on time" };
  if (d <= 15) return { cls: "border-amber/30 bg-amber/10 text-amber", label: "minor" };
  return { cls: "border-danger/30 bg-danger/10 text-danger", label: "late" };
}

const hhmm = (t: string | null) => (t ? t.slice(0, 5) : "—");

async function RouteTimeline({ trainNo }: { trainNo: number }) {
  const { stops, error } = await getRoute(trainNo);
  if (error) return <StateCard icon={<RouteIcon className="size-6 text-danger" />} title="Couldn't load this route">{error}</StateCard>;
  if (!stops.length) return null;

  const first = stops[0];
  const last = stops[stops.length - 1];
  const withDelay = stops.filter((s) => s.avg_arr_delay !== null);
  const worst = withDelay.reduce<(typeof stops)[number] | null>((w, s) => (!w || (s.avg_arr_delay ?? 0) > (w.avg_arr_delay ?? 0) ? s : w), null);

  return (
    <div className="panel p-5 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/[0.06] pb-5">
        <div>
          <p className="font-mono text-xs text-series-1">#{trainNo}</p>
          <h2 className="mt-1 text-xl font-semibold text-white">{first.Train_name}</h2>
          <p className="mt-1 text-sm text-ink-400">
            {first.station_code} → {last.station_code} · {stops.length} stops · {Math.round(last.distance_frm_source ?? 0)} km
          </p>
        </div>
        {worst && (
          <div className="rounded-xl border border-white/10 bg-white/[0.02] px-4 py-3 text-right">
            <p className="text-[11px] text-ink-400">Worst stop</p>
            <p className="font-mono text-sm text-white">
              {worst.station_code} <span className="text-danger">+{worst.avg_arr_delay} min</span>
            </p>
          </div>
        )}
      </div>

      <ol className="relative mt-6">
        {stops.map((s, i) => {
          const tone = delayTone(s.avg_arr_delay);
          const end = i === 0 || i === stops.length - 1;
          return (
            <li key={s.id} className="relative grid grid-cols-[1.75rem_1fr_auto] gap-x-4 pb-6 last:pb-0">
              {i < stops.length - 1 && <span className="absolute top-4 bottom-0 left-[13px] w-px bg-gradient-to-b from-series-1/70 to-series-1/20" />}
              <span className="relative z-10 mt-1 grid size-7 place-items-center">
                <span className={`rounded-full border-2 border-series-1 bg-ink-950 ${end ? "size-4" : "size-3"}`} />
              </span>
              <div className="min-w-0">
                <p className="flex items-baseline gap-2">
                  <span className="font-mono text-sm font-semibold text-white">{s.station_code ?? "—"}</span>
                  <span className="font-mono text-[11px] text-ink-400">{Math.round(s.distance_frm_source ?? 0)} km</span>
                </p>
                <p className="mt-0.5 font-mono text-xs text-ink-300">
                  arr {hhmm(s.sched_arr)} · dep {hhmm(s.sched_dep)}
                </p>
              </div>
              <span
                className={`self-start rounded-full border px-2.5 py-1 font-mono text-[11px] whitespace-nowrap ${tone.cls}`}
                title={s.samples ? `${s.samples} recorded arrivals` : "No delay records for this stop"}
              >
                {s.avg_arr_delay === null ? tone.label : `${s.avg_arr_delay > 0 ? "+" : ""}${s.avg_arr_delay} min · ${tone.label}`}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function RoutesSkeleton() {
  return (
    <div className="grid gap-4 lg:grid-cols-[19rem_1fr]">
      <Skeleton className="h-[32rem]" />
      <Skeleton className="h-[32rem]" />
    </div>
  );
}
