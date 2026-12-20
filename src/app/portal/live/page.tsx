import { Suspense } from "react";
import type { Metadata } from "next";
import { Gate, PageHeader, Skeleton } from "@/components/portal/Gate";
import { LiveMap } from "@/components/portal/LiveMap";
import { LiveTabs } from "@/components/portal/LiveTabs";
import { getTypicalDelays } from "@/lib/data";

export const metadata: Metadata = { title: "Live tracker" };

export default function LivePage() {
  return (
    <>
      <PageHeader
        title="Live tracker"
        description="Every train through Tamil Nadu, placed in real time from timetables and your team's delay history."
      />
      <LiveTabs />
      <Suspense fallback={<Skeleton className="h-[calc(100dvh-13rem)] min-h-[560px]" />}>
        <Gate>{() => <Live />}</Gate>
      </Suspense>
    </>
  );
}

async function Live() {
  const { map, trains } = await getTypicalDelays();
  return <LiveMap delays={trains ? map : null} delayTrains={trains} />;
}
