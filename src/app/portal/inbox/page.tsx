import { Suspense } from "react";
import type { Metadata } from "next";
import { Inbox as InboxIcon, Mail } from "lucide-react";
import { Gate, PageHeader, Skeleton, StateCard } from "@/components/portal/Gate";
import { HandledToggle } from "@/components/portal/TeamControls";
import { getMessages } from "@/lib/data";

export const metadata: Metadata = { title: "Inbox" };

export default function InboxPage() {
  return (
    <>
      <PageHeader title="Inbox" description="Messages sent through the contact form on the public site." />
      <Suspense fallback={<Skeleton className="h-96" />}>
        <Gate min="admin">{() => <Inbox />}</Gate>
      </Suspense>
    </>
  );
}

async function Inbox() {
  const { data, error } = await getMessages();
  if (error) return <StateCard icon={<InboxIcon className="size-6 text-danger" />} title="Couldn't load messages">{error}</StateCard>;
  if (!data.length) return <StateCard icon={<InboxIcon className="size-6 text-signal" />} title="No messages yet">When someone uses the contact form, it shows up here.</StateCard>;

  return (
    <ul className="grid gap-3">
      {data.map((m) => (
        <li key={m.id} className={`panel p-5 ${m.handled ? "opacity-60" : ""}`}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="font-medium text-white">
                {m.subject || "No subject"}
                {!m.handled && <span className="ml-2 inline-block size-2 rounded-full bg-signal align-middle" aria-label="New" />}
              </p>
              <p className="mt-0.5 text-xs text-ink-400">
                {m.name} ·{" "}
                <a href={`mailto:${m.email}?subject=${encodeURIComponent("Re: " + (m.subject || "Thamizhan Enterprises"))}`} className="text-signal hover:underline">
                  {m.email}
                </a>{" "}
                · {new Date(m.created_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <a href={`mailto:${m.email}`} className="grid size-8 place-items-center rounded-lg border border-white/10 hover:bg-white/5" aria-label={`Reply to ${m.name}`}>
                <Mail className="size-4" />
              </a>
              <HandledToggle id={m.id} handled={m.handled} />
            </div>
          </div>
          <p className="mt-3 text-sm leading-relaxed whitespace-pre-wrap text-ink-300">{m.message}</p>
        </li>
      ))}
    </ul>
  );
}
