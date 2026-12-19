"use server";

import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import type { ActionState } from "@/lib/types";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function sendContactMessage(_prev: ActionState, form: FormData): Promise<ActionState> {
  // Honeypot: bots fill every field, people never see this one.
  if (String(form.get("company") ?? "")) return { ok: true, message: "Thanks! We'll be in touch." };

  const name = String(form.get("name") ?? "").trim();
  const email = String(form.get("email") ?? "").trim();
  const subject = String(form.get("subject") ?? "").trim();
  const message = String(form.get("message") ?? "").trim();

  const values = { name, email, subject, message };
  if (!name || !email || !message) return { error: "Please fill in your name, email and message.", values };
  if (!EMAIL.test(email)) return { error: "That email address doesn't look right.", values };
  if (name.length > 120 || subject.length > 200 || message.length > 5000)
    return { error: "That's a bit long — please shorten your message.", values };

  if (!isSupabaseConfigured) return { error: "The contact form isn't connected yet. Please email us directly.", values };

  const supabase = await createClient();
  const { error } = await supabase
    .from("contact_messages")
    .insert({ name, email, subject: subject || null, message });

  if (error) return { error: "Couldn't send right now. Please email us directly.", values };
  return { ok: true, message: "Message sent. We usually reply within a day or two." };
}
