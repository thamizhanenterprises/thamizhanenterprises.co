import Link from "next/link";
import type { ReactNode } from "react";
import { Clock, Lock, PlugZap } from "lucide-react";
import { getCurrentUser, hasRole, type CurrentUser } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import type { Role } from "@/lib/types";

/**
 * Wrap every portal page's content. Checks Supabase is configured, the user
 * is signed in, and has at least `min` role. RLS enforces the same rules in
 * the database; this just shows a friendly screen instead of empty tables.
 */
export async function Gate({
  min = "member",
  children,
}: {
  min?: Role;
  children: (user: CurrentUser) => ReactNode;
}) {
  if (!isSupabaseConfigured) return <SetupNeeded />;
  const user = await getCurrentUser();

  if (user.role === "pending" && min !== "pending") {
    return (
      <StateCard icon={<Clock className="size-6 text-amber" />} title="Waiting for approval">
        Thanks for signing up, {user.fullName.split(" ")[0]}! An admin needs to approve your account before you can
        see team data. You&apos;ll get access as soon as they do — just refresh this page.
      </StateCard>
    );
  }
  if (!hasRole(user, min)) {
    return (
      <StateCard icon={<Lock className="size-6 text-danger" />} title="You don't have access to this page">
        This area needs the <b className="text-white">{min}</b> role. Ask an admin if you need it.{" "}
        <Link href="/portal" className="text-signal hover:underline">
          Back to dashboard
        </Link>
      </StateCard>
    );
  }
  return <>{children(user)}</>;
}

export function StateCard({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <div className="panel mx-auto mt-10 max-w-lg p-8 text-center">
      <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-white/5">{icon}</span>
      <h2 className="mt-5 text-lg font-semibold text-white">{title}</h2>
      <p className="mt-2 text-sm leading-relaxed text-ink-300">{children}</p>
    </div>
  );
}

function SetupNeeded() {
  return (
    <StateCard icon={<PlugZap className="size-6 text-signal" />} title="Connect Supabase to use the portal">
      Copy <code className="rounded bg-white/5 px-1.5 py-0.5 font-mono text-xs">.env.example</code> to{" "}
      <code className="rounded bg-white/5 px-1.5 py-0.5 font-mono text-xs">.env.local</code>, add your project URL and
      publishable key, run the SQL migration, and restart. The README walks through it.
    </StateCard>
  );
}

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight sm:text-[28px]">{title}</h1>
        {description && <p className="mt-1.5 text-sm text-ink-400">{description}</p>}
      </div>
      {actions && <div className="flex gap-2">{actions}</div>}
    </div>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-2xl bg-white/[0.04] ${className}`} />;
}
