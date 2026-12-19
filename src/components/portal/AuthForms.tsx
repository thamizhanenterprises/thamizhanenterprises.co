"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { requestPasswordReset, signIn, signUp } from "@/app/actions/auth";
import { Field, Notice, SubmitButton, inputClass } from "@/components/ui/form";

function PasswordInput(props: { name: string; autoComplete: string; placeholder?: string; minLength?: number }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input {...props} type={show ? "text" : "password"} required className={`${inputClass} pr-11`} />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        className="absolute inset-y-0 right-0 grid w-11 place-items-center text-ink-400 hover:text-white"
        aria-label={show ? "Hide password" : "Show password"}
      >
        {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </div>
  );
}

export function LoginForm() {
  const params = useSearchParams();
  const [state, action, pending] = useActionState(signIn, undefined);
  const linkError = params.get("error") === "link";

  return (
    <form action={action} className="grid gap-4">
      <input type="hidden" name="next" value={params.get("next") ?? "/portal"} />
      {linkError && <Notice tone="error">That link has expired or was already used. Try again.</Notice>}
      <Field label="Email">
        <input name="email" type="email" required autoComplete="email" defaultValue={state?.values?.email} className={inputClass} placeholder="you@thamizhan.in" />
      </Field>
      <Field
        label="Password"
        hint={
          <Link href="/forgot" className="text-signal hover:underline">
            Forgot?
          </Link>
        }
      >
        <PasswordInput name="password" autoComplete="current-password" placeholder="••••••••" />
      </Field>
      {state?.error && <Notice tone="error">{state.error}</Notice>}
      <SubmitButton pending={pending} className="mt-2">
        {pending ? "Entering…" : "Enter system"}
      </SubmitButton>
      <p className="text-center text-sm text-ink-400">
        New to the team?{" "}
        <Link href="/signup" className="font-medium text-signal hover:underline">
          Create an account
        </Link>
      </p>
    </form>
  );
}

export function SignupForm() {
  const [state, action, pending] = useActionState(signUp, undefined);
  if (state?.ok) return <Notice tone="success">{state.message}</Notice>;

  return (
    <form action={action} className="grid gap-4">
      <Field label="Full name">
        <input name="full_name" required autoComplete="name" defaultValue={state?.values?.full_name} className={inputClass} placeholder="Your name" />
      </Field>
      <Field label="Email">
        <input name="email" type="email" required autoComplete="email" defaultValue={state?.values?.email} className={inputClass} placeholder="you@thamizhan.in" />
      </Field>
      <Field label="Password">
        <PasswordInput name="password" autoComplete="new-password" placeholder="At least 8 characters" minLength={8} />
      </Field>
      {state?.error && <Notice tone="error">{state.error}</Notice>}
      <SubmitButton pending={pending} className="mt-2">
        {pending ? "Creating…" : "Create account"}
      </SubmitButton>
      <p className="text-center text-sm text-ink-400">
        Already on the team?{" "}
        <Link href="/login" className="font-medium text-signal hover:underline">
          Sign in
        </Link>
      </p>
    </form>
  );
}

export function ForgotForm() {
  const [state, action, pending] = useActionState(requestPasswordReset, undefined);
  if (state?.ok) return <Notice tone="success">{state.message}</Notice>;
  return (
    <form action={action} className="grid gap-4">
      <Field label="Email">
        <input name="email" type="email" required autoComplete="email" className={inputClass} placeholder="you@thamizhan.in" />
      </Field>
      {state?.error && <Notice tone="error">{state.error}</Notice>}
      <SubmitButton pending={pending}>{pending ? "Sending…" : "Send reset link"}</SubmitButton>
      <Link href="/login" className="text-center text-sm text-signal hover:underline">
        Back to sign in
      </Link>
    </form>
  );
}
