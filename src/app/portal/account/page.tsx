import { Suspense } from "react";
import type { Metadata } from "next";
import { Gate, PageHeader, Skeleton } from "@/components/portal/Gate";
import { NameForm, PasswordForm } from "@/components/portal/TeamControls";

export const metadata: Metadata = { title: "Account" };

export default function AccountPage() {
  return (
    <>
      <PageHeader title="Your account" description="Update your name and password." />
      <Suspense fallback={<Skeleton className="h-80" />}>
        <Gate min="pending">
          {(user) => (
            <div className="grid gap-4 lg:grid-cols-2">
              <section className="panel p-6">
                <h2 className="text-sm font-semibold text-white">Profile</h2>
                <p className="mt-0.5 mb-5 text-xs text-ink-400">
                  {user.email} · <span className="capitalize">{user.role}</span>
                </p>
                <NameForm name={user.fullName} />
              </section>
              <section className="panel p-6">
                <h2 className="text-sm font-semibold text-white">Password</h2>
                <p className="mt-0.5 mb-5 text-xs text-ink-400">At least 8 characters.</p>
                <PasswordForm />
              </section>
            </div>
          )}
        </Gate>
      </Suspense>
    </>
  );
}
