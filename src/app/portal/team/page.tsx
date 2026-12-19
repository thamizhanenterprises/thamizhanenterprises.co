import { Suspense } from "react";
import type { Metadata } from "next";
import { Users } from "lucide-react";
import { Gate, PageHeader, Skeleton, StateCard } from "@/components/portal/Gate";
import { ApproveButton, RoleSelect } from "@/components/portal/TeamControls";
import { getProfiles } from "@/lib/data";
import type { CurrentUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Team" };

const ROLE_HELP = [
  ["member", "Sees the dashboard, routes and delay records"],
  ["editor", "Member + can import and replace data"],
  ["admin", "Editor + manages the team and reads the inbox"],
];

export default function TeamPage() {
  return (
    <>
      <PageHeader title="Team" description="Approve new sign-ups and decide who can do what." />
      <Suspense fallback={<Skeleton className="h-96" />}>
        <Gate min="admin">{(me) => <Team me={me} />}</Gate>
      </Suspense>
    </>
  );
}

async function Team({ me }: { me: CurrentUser }) {
  const { data, error } = await getProfiles();
  if (error) return <StateCard icon={<Users className="size-6 text-danger" />} title="Couldn't load the team">{error}</StateCard>;

  const pending = data.filter((p) => p.role === "pending");
  const members = data.filter((p) => p.role !== "pending");
  const date = (s: string) => new Date(s).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

  return (
    <div className="grid gap-6">
      {pending.length > 0 && (
        <section className="panel border-amber/25 p-5">
          <h2 className="text-sm font-semibold text-amber">Waiting for approval · {pending.length}</h2>
          <ul className="mt-4 divide-y divide-white/[0.05]">
            {pending.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div>
                  <p className="text-sm font-medium text-white">{p.full_name ?? "—"}</p>
                  <p className="text-xs text-ink-400">{p.email} · signed up {date(p.created_at)}</p>
                </div>
                <div className="flex items-center gap-2">
                  <ApproveButton userId={p.id} />
                  <RoleSelect userId={p.id} role={p.role} self={false} />
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="panel overflow-x-auto">
        <table className="w-full min-w-[560px] text-left text-sm">
          <thead className="border-b border-white/[0.06] font-mono text-[10px] tracking-wider text-ink-400 uppercase">
            <tr>
              <th className="px-5 py-3 font-medium">Member</th>
              <th className="px-5 py-3 font-medium">Joined</th>
              <th className="px-5 py-3 font-medium">Role</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.04]">
            {members.map((p) => (
              <tr key={p.id}>
                <td className="px-5 py-3">
                  <p className="font-medium text-white">
                    {p.full_name ?? "—"} {p.id === me.id && <span className="ml-1 text-xs text-ink-400">(you)</span>}
                  </p>
                  <p className="text-xs text-ink-400">{p.email}</p>
                </td>
                <td className="px-5 py-3 text-xs text-ink-300">{date(p.created_at)}</td>
                <td className="px-5 py-3">
                  <RoleSelect userId={p.id} role={p.role} self={p.id === me.id} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="grid gap-3 sm:grid-cols-3">
        {ROLE_HELP.map(([r, d]) => (
          <div key={r} className="rounded-xl border border-white/[0.06] p-4">
            <p className="font-mono text-xs tracking-wider text-signal uppercase">{r}</p>
            <p className="mt-1 text-xs text-ink-400">{d}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
