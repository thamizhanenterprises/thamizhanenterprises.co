"use client";

import { useActionState } from "react";
import { Send, CheckCircle2, Loader2 } from "lucide-react";
import { sendContactMessage } from "@/app/actions/contact";

const input =
  "w-full rounded-xl border border-white/10 bg-ink-900/70 px-4 py-3 text-sm text-ink-100 placeholder:text-ink-400 transition focus:border-signal/60 focus:bg-ink-900 focus:outline-none";

export function ContactForm() {
  const [state, action, pending] = useActionState(sendContactMessage, undefined);

  if (state?.ok) {
    return (
      <div className="panel flex min-h-80 flex-col items-center justify-center gap-3 p-8 text-center">
        <CheckCircle2 className="size-10 text-go" />
        <p className="text-lg font-semibold">{state.message}</p>
      </div>
    );
  }

  return (
    <form action={action} className="panel grid gap-3 p-6 sm:p-7">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1.5 text-xs text-ink-400">
          Name
          <input name="name" defaultValue={state?.values?.name} required maxLength={120} autoComplete="name" className={input} placeholder="Your name" />
        </label>
        <label className="grid gap-1.5 text-xs text-ink-400">
          Email
          <input name="email" defaultValue={state?.values?.email} type="email" required autoComplete="email" className={input} placeholder="you@example.com" />
        </label>
      </div>
      <label className="grid gap-1.5 text-xs text-ink-400">
        Subject
        <input name="subject" defaultValue={state?.values?.subject} maxLength={200} className={input} placeholder="Collaboration, data, hiring…" />
      </label>
      <label className="grid gap-1.5 text-xs text-ink-400">
        Message
        <textarea name="message" defaultValue={state?.values?.message} required rows={5} maxLength={5000} className={`${input} resize-y`} placeholder="Tell us what you're working on" />
      </label>
      {/* honeypot */}
      <input name="company" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />

      {state?.error && <p className="text-sm text-danger" role="alert">{state.error}</p>}

      <button
        disabled={pending}
        className="mt-1 inline-flex h-12 items-center justify-center gap-2 rounded-full bg-signal px-6 text-sm font-semibold text-ink-950 transition hover:bg-signal-soft disabled:opacity-60"
      >
        {pending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
        {pending ? "Sending…" : "Send message"}
      </button>
    </form>
  );
}
