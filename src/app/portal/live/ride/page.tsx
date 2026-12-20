import { Suspense } from "react";
import type { Metadata } from "next";
import { Gate, PageHeader, Skeleton } from "@/components/portal/Gate";
import { LiveTabs } from "@/components/portal/LiveTabs";
import { RideMode } from "@/components/portal/RideMode";

export const metadata: Metadata = { title: "Ride mode" };

export default function RidePage() {
  return (
    <>
      <PageHeader title="Live tracker" description="On a train? Share your phone's GPS so the whole team sees where it really is." />
      <LiveTabs />
      <Suspense fallback={<Skeleton className="h-96" />}>
        <Gate>{() => <RideMode />}</Gate>
      </Suspense>
    </>
  );
}
