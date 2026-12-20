"use client";

import { Moon, Sun } from "lucide-react";

/**
 * Switches light ↔ dark and remembers the choice for this visitor.
 * The icon is picked by CSS (dark: variant), so server and client HTML match.
 */
export function ThemeToggle({ className = "" }: { className?: string }) {
  function toggle() {
    const root = document.documentElement;
    const dark = !root.classList.contains("dark");
    root.classList.add("theme-switching");
    root.classList.toggle("dark", dark);
    try {
      localStorage.setItem("theme", dark ? "dark" : "light");
    } catch {
      /* private mode: the choice just isn't remembered */
    }
    window.setTimeout(() => root.classList.remove("theme-switching"), 300);
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="Switch between light and dark mode"
      title="Light / dark mode"
      className={`relative grid size-9 place-items-center rounded-lg border border-white/10 text-ink-300 transition hover:border-white/25 hover:text-white ${className}`}
    >
      <Sun className="hidden size-[18px] dark:block" />
      <Moon className="size-[18px] dark:hidden" />
    </button>
  );
}
