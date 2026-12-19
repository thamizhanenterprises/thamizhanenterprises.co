import Link from "next/link";
import { Suspense } from "react";
import type { Metadata } from "next";
import { ArrowRight, Clock, Gauge, TrainFront, MapPinned, Upload } from "lucide-react";
import { Gate, PageHeader, Skeleton, StateCard } from "@/components/portal/Gate";
import { Compare, Histogram, RankBars, TrendChart } from "@/components/portal/charts";
import { getDashboard } from "@/lib/data";
import { hasRole, type CurrentUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Dashboard" };

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <Gate>{(user) => <Dashboard user={user} />}</Gate>
    </Suspense>
  );
}

async function Dashboard({ user }: { user: CurrentUser }) {
  const { data, error } = await getDashboard();
  const first = user.fullName.split(" ")[0];

  if (error) {
    return (
      <StateCard icon={<Gauge className="size-6 text-danger" />} title="Couldn't load the dashboard">
        {error}
      </StateCard>
    );
  }

  if (!data || data.total_records === 0) {
    return (
      <>
        <PageHeader title={`Vanakkam, ${first}`} description="Your delay intelligence dashboard." />
        <div className="panel flex flex-col items-center p-10 text-center">
          <span className="grid size-14 place-items-center rounded-2xl bg-signal/10">
            <Upload className="size-6 text-signal" />
          </span>
          <h2 className="mt-5 text-lg font-semibold">No delay data yet</h2>
          <p className="mt-2 max-w-md text-sm text-ink-300">
            Import train routes and delay logs as CSV and this page fills up with trends, hotspots and patterns.
          </p>
          {hasRole(user, "editor") ? (
            <Link href="/portal/import" className="mt-6 inline-flex items-center gap-2 rounded-xl bg-signal px-4 py-2.5 text-sm font-semibold text-ink-950 hover:bg-signal-soft">
              Import data <ArrowRight className="size-4" />
            </Link>
          ) : (
            <p className="mt-6 text-xs text-ink-400">Ask an editor or admin to import data.</p>
          )}
        </div>
      </>
    );
  }

  const kpis = [
    { label: "Avg arrival delay", value: `${data.avg_arr_delay}`, unit: "min", icon: Clock, tone: data.avg_arr_delay > 15 ? "text-amber" : "text-signal" },
    { label: "On time (≤ 5 min)", value: `${data.on_time_pct}`, unit: "%", icon: Gauge, tone: data.on_time_pct >= 70 ? "text-go" : "text-amber" },
    { label: "Trains tracked", value: data.trains.toLocaleString(), unit: `${data.trips.toLocaleString()} trips`, icon: TrainFront, tone: "text-signal" },
    { label: "Stations", value: data.stations.toLocaleString(), unit: `${data.total_records.toLocaleString()} stop records`, icon: MapPinned, tone: "text-signal" },
  ];

  return (
    <>
      <PageHeader
        title={`Vanakkam, ${first}`}
        description="How the network is running, from every stop we've logged."
        actions={
          <Link href="/portal/delays" className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-3.5 py-2 text-sm hover:bg-white/5">
            All records <ArrowRight className="size-4" />
          </Link>
        }
      />

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {kpis.map(({ label, value, unit, icon: Icon, tone }) => (
          <div key={label} className="panel p-5">
            <div className="flex items-center justify-between text-xs text-ink-400">
              {label}
              <Icon className={`size-4 ${tone}`} />
            </div>
            <p className="mt-3 font-display text-3xl font-bold text-white tabular-nums">{value}</p>
            <p className="mt-1 text-xs text-ink-400">{unit}</p>
          </div>
        ))}
      </section>

      <section className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card title="Average delay by day" sub="Last 30 days with data · minutes" className="lg:col-span-2">
          <TrendChart
            data={data.by_day.map((d) => ({
              label: new Date(d.date + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
              value: d.avg_delay,
              sub: `${d.records} stops`,
            }))}
          />
        </Card>
        <Card title="How late are stops?" sub="Share of stop records by arrival delay">
          <Histogram data={data.buckets} />
        </Card>
      </section>

      <section className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card title="Delay hotspots" sub="Stations with the highest average delay">
          <RankBars data={data.by_station.map((s) => ({ label: s.station, value: s.avg_delay, sub: `${s.records} records` }))} />
        </Card>
        <Card title="Most delayed trains" sub="Average delay across all stops">
          <RankBars
            data={data.by_train.map((t) => ({ label: `#${t.train_no}`, value: t.avg_delay, sub: `${t.records} records` }))}
          />
          <Link href="/portal/routes" className="mt-4 inline-flex items-center gap-1 text-xs text-signal hover:underline">
            Explore routes <ArrowRight className="size-3" />
          </Link>
        </Card>
        <Card title="What drives delay?" sub="Average delay by condition">
          <div className="grid gap-6">
            <Compare a={{ label: "Peak hours", value: data.peak.peak_avg }} b={{ label: "Off-peak", value: data.peak.offpeak_avg }} />
            <Compare a={{ label: "Holidays", value: data.holiday.holiday_avg }} b={{ label: "Working days", value: data.holiday.workday_avg }} />
            {data.by_weather.length > 0 && (
              <div className="border-t border-white/[0.06] pt-5">
                <p className="mb-3 text-xs text-ink-400">By weather</p>
                <RankBars data={data.by_weather.map((w) => ({ label: w.weather, value: w.avg_delay, sub: `${w.records} records` }))} />
              </div>
            )}
          </div>
        </Card>
      </section>
    </>
  );
}

function Card({ title, sub, className = "", children }: { title: string; sub?: string; className?: string; children: React.ReactNode }) {
  return (
    <div className={`panel p-5 sm:p-6 ${className}`}>
      <h2 className="text-sm font-semibold text-white">{title}</h2>
      {sub && <p className="mt-0.5 mb-5 text-xs text-ink-400">{sub}</p>}
      {children}
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <>
      <Skeleton className="mb-8 h-12 w-72" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-28" />
        ))}
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Skeleton className="h-72 lg:col-span-2" />
        <Skeleton className="h-72" />
      </div>
    </>
  );
}
