import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "./supabase/server";
import type { Role } from "./types";

export type CurrentUser = {
  id: string;
  email: string;
  fullName: string;
  role: Role;
};

const RANK: Record<Role, number> = { pending: 0, member: 1, editor: 2, admin: 3 };

export function hasRole(user: CurrentUser, min: Role) {
  return RANK[user.role] >= RANK[min];
}

/** Reads and verifies the session once per request. Redirects to /login when signed out. */
export const getCurrentUser = cache(async (): Promise<CurrentUser> => {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, role")
    .eq("id", data.user.id)
    .maybeSingle();

  return {
    id: data.user.id,
    email: data.user.email ?? "",
    fullName:
      profile?.full_name ??
      (data.user.user_metadata?.full_name as string | undefined) ??
      data.user.email?.split("@")[0] ??
      "Member",
    role: (profile?.role as Role | undefined) ?? "pending",
  };
});

/** Use inside Server Actions: returns the user if they have at least `min` role, otherwise null. */
export async function requireRole(min: Role) {
  const user = await getCurrentUser();
  return hasRole(user, min) ? user : null;
}
