"use client";

import { useRef, type ReactNode } from "react";

/**
 * Card with a soft spotlight that follows the cursor (Magic UI "Magic Card" pattern).
 * The glow uses the card's data colour at low strength; borders brighten near the cursor.
 */
export function SpotlightCard({
  children,
  color = "var(--series-1)",
  className = "",
}: {
  children: ReactNode;
  color?: string;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  return (
    <div
      ref={ref}
      onPointerMove={(e) => {
        const el = ref.current;
        if (!el) return;
        const r = el.getBoundingClientRect();
        el.style.setProperty("--mx", `${e.clientX - r.left}px`);
        el.style.setProperty("--my", `${e.clientY - r.top}px`);
      }}
      style={{ "--spot": color } as React.CSSProperties}
      className={`spotlight-card group relative overflow-hidden ${className}`}
    >
      {children}
    </div>
  );
}
