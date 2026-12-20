"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Map, Navigation, TrainFront } from "lucide-react";

const TABS = [
  { href: "/portal/live", label: "Map", icon: Map },
  { href: "/portal/live/stations", label: "Station boards", icon: TrainFront },
  { href: "/portal/live/ride", label: "Ride mode", icon: Navigation },
];

export function LiveTabs() {
  const path = usePathname();
  return (
    <nav aria-label="Live tracker" className="mb-4 flex gap-1 overflow-x-auto rounded-lg border border-white/10 p-1 sm:w-fit">
      {TABS.map(({ href, label, icon: Icon }) => {
        const active = path === href;
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`flex shrink-0 items-center gap-2 rounded-md px-3 py-1.5 text-sm transition ${
              active ? "bg-white/10 text-white" : "text-ink-300 hover:text-white"
            }`}
          >
            <Icon className="size-4" /> {label}
          </Link>
        );
      })}
    </nav>
  );
}
