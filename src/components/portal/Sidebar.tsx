"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { LayoutDashboard, Radar, Route, Table2, Upload, Users, Inbox, UserCircle, LogOut, Menu, X } from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { signOut } from "@/app/actions/auth";
import type { Role } from "@/lib/types";

const RANK: Record<Role, number> = { pending: 0, member: 1, editor: 2, admin: 3 };

const items = [
  { href: "/portal", label: "Dashboard", icon: LayoutDashboard, min: "member" as Role },
  { href: "/portal/live", label: "Live tracker", icon: Radar, min: "member" as Role },
  { href: "/portal/routes", label: "Route explorer", icon: Route, min: "member" as Role },
  { href: "/portal/delays", label: "Delay records", icon: Table2, min: "member" as Role },
  { href: "/portal/import", label: "Import data", icon: Upload, min: "editor" as Role },
  { href: "/portal/team", label: "Team", icon: Users, min: "admin" as Role },
  { href: "/portal/inbox", label: "Inbox", icon: Inbox, min: "admin" as Role },
];

export type SidebarUser = { fullName: string; email: string; role: Role };

export function Sidebar({ user }: { user: SidebarUser | null }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const role = user?.role ?? "pending";

  const nav = (
    <nav className="flex flex-1 flex-col gap-1">
      {items
        .filter((i) => RANK[role] >= RANK[i.min])
        .map(({ href, label, icon: Icon }) => {
          const active = href === "/portal" ? path === href : path.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              onClick={() => setOpen(false)}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors ${
                active ? "bg-white/[0.07] text-white shadow-[inset_2px_0_0_var(--series-1)]" : "text-ink-300 hover:bg-white/[0.04] hover:text-white"
              }`}
            >
              <Icon className="size-[18px]" />
              {label}
            </Link>
          );
        })}
    </nav>
  );

  const footer = user && (
    <div className="mt-6 border-t border-white/[0.06] pt-4">
      <Link
        href="/portal/account"
        onClick={() => setOpen(false)}
        className={`flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-white/[0.04] ${
          path.startsWith("/portal/account") ? "bg-white/[0.04]" : ""
        }`}
      >
        <UserCircle className="size-[18px] text-ink-300" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm text-white">{user.fullName}</span>
          <span className="block truncate font-mono text-[10px] tracking-wider text-ink-400 uppercase">{user.role}</span>
        </span>
      </Link>
      <form action={signOut}>
        <button className="mt-1 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-ink-400 hover:bg-white/[0.04] hover:text-white">
          <LogOut className="size-[18px]" /> Sign out
        </button>
      </form>
    </div>
  );

  return (
    <>
      {/* mobile top bar */}
      <div className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-white/[0.06] bg-ink-950/85 px-4 backdrop-blur-xl lg:hidden">
        <Logo href="/portal" />
        <div className="flex items-center gap-1">
        <ThemeToggle />
        <button onClick={() => setOpen((o) => !o)} aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} className="p-2">
          {open ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
        </div>
      </div>
      {open && (
        <div className="fixed inset-x-0 top-14 bottom-0 z-40 flex flex-col overflow-y-auto bg-ink-950 p-4 lg:hidden">
          {nav}
          {footer}
        </div>
      )}

      {/* desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-white/[0.06] bg-ink-900/50 p-4 lg:flex">
        <div className="mb-8 flex items-center justify-between gap-2 px-2 pt-2">
          <Logo href="/portal" className="h-7 w-auto" />
          <ThemeToggle />
        </div>
        {nav}
        {footer}
      </aside>
    </>
  );
}
