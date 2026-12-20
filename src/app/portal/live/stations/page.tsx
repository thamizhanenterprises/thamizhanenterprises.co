import { Suspense } from "react";
import type { Metadata } from "next";
import { Gate, PageHeader, Skeleton } from "@/components/portal/Gate";
import { LiveTabs } from "@/components/portal/LiveTabs";
import { StationBoard } from "@/components/portal/StationBoard";
import { getTypicalDelays } from "@/lib/data";

export const metadata: Metadata = { title: "Station boards" };

export default function StationsPage() {
  return (
    <>
      <PageHeader title="Live tracker" description="Departure boards for every station in Tamil Nadu, with your team's typical delays." />
      <LiveTabs />
      <Suspense fallback={<Skeleton className="h-96" />}>
        <Gate>{() => <Board />}</Gate>
      </Suspense>
    </>
  );
}

async function Board() {
  const { map, trains } = await getTypicalDelays();
  return <StationBoard delays={trains ? map : null} />;
}
