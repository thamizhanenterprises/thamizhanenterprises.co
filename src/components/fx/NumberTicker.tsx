"use client";

import { useEffect, useRef, useState } from "react";
import { useInView, useReducedMotion } from "motion/react";

/**
 * Counts from `from` to `to` once, when scrolled into view (Magic UI "Number Ticker" pattern).
 * Server HTML shows the final value, so no-JS visitors and search engines see the real number.
 */
export function NumberTicker({
  from = 0,
  to,
  prefix = "",
  suffix = "",
  duration = 1.4,
  className = "",
}: {
  from?: number;
  to: number;
  prefix?: string;
  suffix?: string;
  duration?: number;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -10% 0px" });
  const reduce = useReducedMotion();
  const [value, setValue] = useState(to);
  const started = useRef(false);

  // Before it's seen, park the number at its start value (below the fold, so no visible jump).
  useEffect(() => {
    if (!reduce && !started.current) setValue(from);
  }, [from, reduce]);

  useEffect(() => {
    if (!inView || reduce || started.current) return;
    started.current = true;
    const t0 = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / (duration * 1000));
      const eased = 1 - Math.pow(1 - p, 3);
      setValue(Math.round(from + (to - from) * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, reduce, from, to, duration]);

  return (
    <span ref={ref} className={`tabular-nums ${className}`}>
      {prefix}
      {value.toLocaleString("en-IN")}
      {suffix && <span className="ml-0.5 font-sans text-[0.55em] font-semibold tracking-normal normal-case text-ink-400">{suffix.trim()}</span>}
    </span>
  );
}
