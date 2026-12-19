"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import type { ActionState } from "@/lib/types";

const NOT_CONFIGURED: ActionState = {
  error: "Supabase isn't connected yet. Add your keys to .env.local (see README).",
};

/** Only allow redirects back into this site. */
function safeNext(raw: FormDataEntryValue | null) {
  const v = String(raw ?? "");
  return v.startsWith("/") && !v.startsWith("//") ? v : "/portal";
}

async function origin() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "https";
  return process.env.NEXT_PUBLIC_SITE_URL ?? `${proto}://${host}`;
}

export async function signIn(_prev: ActionState, form: FormData): Promise<ActionState> {
  const email = String(form.get("email") ?? "").trim();
  const values = { email };
  if (!isSupabaseConfigured) return { ...NOT_CONFIGURED, values };
  const password = String(form.get("password") ?? "");
  if (!email || !password) return { error: "Enter your email and password.", values };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    return {
      error: error.message.toLowerCase().includes("confirm")
        ? "Please confirm your email first — check your inbox."
        : "Wrong email or password.",
      values,
    };
  }
  redirect(safeNext(form.get("next")));
}

export async function signUp(_prev: ActionState, form: FormData): Promise<ActionState> {
  const fullName = String(form.get("full_name") ?? "").trim();
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  const values = { full_name: fullName, email };
  if (!isSupabaseConfigured) return { ...NOT_CONFIGURED, values };

  if (!fullName || !email) return { error: "Enter your name and email.", values };
  if (password.length < 8) return { error: "Use at least 8 characters for your password.", values };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName },
      emailRedirectTo: `${await origin()}/auth/callback?next=/portal`,
    },
  });
  if (error) return { error: error.message, values };

  // Email confirmation on: no session yet.
  if (!data.session) {
    return { ok: true, message: `Check ${email} for a confirmation link, then sign in.` };
  }
  redirect("/portal");
}

export async function requestPasswordReset(_prev: ActionState, form: FormData): Promise<ActionState> {
  if (!isSupabaseConfigured) return NOT_CONFIGURED;
  const email = String(form.get("email") ?? "").trim();
  if (!email) return { error: "Enter your email." };

  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${await origin()}/auth/callback?next=/portal/account`,
  });
  // Same answer whether or not the account exists.
  return { ok: true, message: "If that email has an account, a reset link is on its way." };
}

export async function signOut() {
  if (isSupabaseConfigured) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  redirect("/login");
}
