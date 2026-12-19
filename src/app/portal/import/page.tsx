import { Suspense } from "react";
import type { Metadata } from "next";
import { Gate, PageHeader, Skeleton } from "@/components/portal/Gate";
import { Importer } from "@/components/portal/Importer";

export const metadata: Metadata = { title: "Import data" };

export default function ImportPage() {
  return (
    <>
      <PageHeader title="Import data" description="Upload train routes or delay logs as CSV. You'll see a preview and any problems before anything is saved." />
      <Suspense fallback={<Skeleton className="h-96" />}>
        <Gate min="editor">{() => <Importer />}</Gate>
      </Suspense>
    </>
  );
}
