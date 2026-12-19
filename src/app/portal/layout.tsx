import { Suspense } from "react";
import type { Metadata } from "next";
import { Sidebar } from "@/components/portal/Sidebar";
import { getCurrentUser } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const metadata: Metadata = {
  title: { default: "Portal", template: "%s · Thamizhan Portal" },
  robots: { index: false },
};

async function SidebarWithUser() {
  if (!isSupabaseConfigured) return <Sidebar user={null} />;
  const u = await getCurrentUser();
  return <Sidebar user={{ fullName: u.fullName, email: u.email, role: u.role }} />;
}

export default function PortalLayout({ children }: LayoutProps<"/portal">) {
  return (
    <div className="min-h-dvh lg:flex">
      <Suspense fallback={<Sidebar user={null} />}>
        <SidebarWithUser />
      </Suspense>
      <main className="min-w-0 flex-1 px-4 py-8 sm:px-8 lg:px-10 lg:py-10">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  );
}
