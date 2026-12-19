"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser, requireRole } from "@/lib/auth";
import { ROLES, type ActionState, type Role } from "@/lib/types";

export async function setRole(userId: string, role: Role): Promise<ActionState> {
  if (!(await requireRole("admin"))) return { error: "Only admins can change roles." };
  if (!ROLES.includes(role)) return { error: "Unknown role." };

  const supabase = await createClient();
  // set_member_role re-checks admin rights inside the database.
  const { error } = await supabase.rpc("set_member_role", { target: userId, new_role: role });
  if (error) return { error: error.message };
  revalidatePath("/portal/team");
  return { ok: true };
}

export async function markHandled(id: number, handled: boolean): Promise<ActionState> {
  if (!(await requireRole("admin"))) return { error: "Only admins can do that." };
  const supabase = await createClient();
  const { error } = await supabase.from("contact_messages").update({ handled }).eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/portal/inbox");
  return { ok: true };
}

export async function updateName(_prev: ActionState, form: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  const name = String(form.get("full_name") ?? "").trim();
  if (!name || name.length > 120) return { error: "Enter a name (up to 120 characters)." };

  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update({ full_name: name }).eq("id", user.id);
  if (error) return { error: error.message };
  await supabase.auth.updateUser({ data: { full_name: name } });
  revalidatePath("/portal", "layout");
  return { ok: true, message: "Name updated." };
}

export async function updatePassword(_prev: ActionState, form: FormData): Promise<ActionState> {
  await getCurrentUser();
  const password = String(form.get("password") ?? "");
  const confirm = String(form.get("confirm") ?? "");
  if (password.length < 8) return { error: "Use at least 8 characters." };
  if (password !== confirm) return { error: "The two passwords don't match." };

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: error.message };
  return { ok: true, message: "Password changed." };
}
