"use client";

import { useActionState, useTransition, useState } from "react";
import { Check, Loader2 } from "lucide-react";
import { markHandled, setRole, updateName, updatePassword } from "@/app/actions/team";
import { Field, Notice, SubmitButton, inputClass } from "@/components/ui/form";
import { ROLES, type Role } from "@/lib/types";

export function RoleSelect({ userId, role, self }: { userId: string; role: Role; self: boolean }) {
  const [pending, start] = useTransition();
  const [value, setValue] = useState(role);
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="flex items-center gap-2">
      <select
        value={value}
        disabled={pending || self}
        title={self ? "You can't change your own role" : undefined}
        onChange={(e) => {
          const next = e.target.value as Role;
          const prev = value;
          setValue(next);
          setError(null);
          start(async () => {
            const res = await setRole(userId, next);
            if (res?.error) {
              setValue(prev);
              setError(res.error);
            }
          });
        }}
        className="rounded-lg border border-white/10 bg-ink-900 px-2.5 py-1.5 text-sm capitalize focus:border-signal/60 focus:outline-none disabled:opacity-50"
        aria-label="Role"
      >
        {ROLES.map((r) => (
          <option key={r} value={r}>
            {r}
          </option>
        ))}
      </select>
      {pending && <Loader2 className="size-4 animate-spin text-ink-400" />}
      {error && <span className="text-xs text-danger">{error}</span>}
    </div>
  );
}

export function ApproveButton({ userId }: { userId: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      disabled={pending}
      onClick={() => start(async () => void (await setRole(userId, "member")))}
      className="inline-flex items-center gap-1.5 rounded-lg bg-go/15 px-3 py-1.5 text-xs font-semibold text-go hover:bg-go/25 disabled:opacity-50"
    >
      {pending ? <Loader2 className="size-3.5 animate-spin" /> : <Check className="size-3.5" />}
      Approve
    </button>
  );
}

export function HandledToggle({ id, handled }: { id: number; handled: boolean }) {
  const [pending, start] = useTransition();
  return (
    <button
      disabled={pending}
      onClick={() => start(async () => void (await markHandled(id, !handled)))}
      className={`rounded-lg border px-2.5 py-1 text-xs transition disabled:opacity-50 ${
        handled ? "border-white/10 text-ink-400 hover:text-white" : "border-signal/30 bg-signal/10 text-signal hover:bg-signal/20"
      }`}
    >
      {handled ? "Mark as new" : "Mark handled"}
    </button>
  );
}

export function NameForm({ name }: { name: string }) {
  const [state, action, pending] = useActionState(updateName, undefined);
  return (
    <form action={action} className="grid gap-4">
      <Field label="Full name">
        <input name="full_name" defaultValue={name} required maxLength={120} className={inputClass} />
      </Field>
      {state?.error && <Notice tone="error">{state.error}</Notice>}
      {state?.ok && <Notice tone="success">{state.message}</Notice>}
      <SubmitButton pending={pending} className="justify-self-start">Save name</SubmitButton>
    </form>
  );
}

export function PasswordForm() {
  const [state, action, pending] = useActionState(updatePassword, undefined);
  return (
    <form action={action} className="grid gap-4">
      <Field label="New password">
        <input name="password" type="password" minLength={8} required autoComplete="new-password" className={inputClass} />
      </Field>
      <Field label="Confirm new password">
        <input name="confirm" type="password" minLength={8} required autoComplete="new-password" className={inputClass} />
      </Field>
      {state?.error && <Notice tone="error">{state.error}</Notice>}
      {state?.ok && <Notice tone="success">{state.message}</Notice>}
      <SubmitButton pending={pending} className="justify-self-start">Change password</SubmitButton>
    </form>
  );
}
