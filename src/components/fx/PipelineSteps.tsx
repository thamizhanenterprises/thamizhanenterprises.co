"use client";

import { useRef, useState } from "react";
import { LazyMotion, domAnimation, m, useMotionValueEvent, useReducedMotion, useScroll, useSpring } from "motion/react";

type Step = { step: string; title: string; body: string };

/**
 * "How it works" steps with a scroll-linked progress rail: the line fills as you scroll
 * and each station lights up when the train reaches it.
 */
export function PipelineSteps({ steps }: { steps: Step[] }) {
  const ref = useRef<HTMLOListElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 85%", "end 55%"] });
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 24, mass: 0.4 });
  const [reached, setReached] = useState(reduce ? steps.length : 0);

  useMotionValueEvent(scrollYProgress, "change", (v) => {
    if (reduce) return;
    const n = Math.min(steps.length, Math.floor(v * (steps.length - 1) + 1.0001));
    setReached(n);
  });

  return (
    <LazyMotion features={domAnimation} strict>
      <ol ref={ref} className="relative mt-16 grid gap-10 md:grid-cols-4 md:gap-6">
        {/* rail */}
        {/* from the centre of step 1 to the centre of step 4 (4 cols, gap-6) */}
        <div className="absolute top-5 left-5 hidden h-px bg-white/10 md:block" style={{ right: "calc(25% - 38px)" }} aria-hidden />
        <m.div
          className="absolute top-5 left-5 hidden h-[2px] -translate-y-px origin-left bg-series-1 md:block"
          style={{ right: "calc(25% - 38px)", scaleX: reduce ? 1 : progress }}
          aria-hidden
        />
        {steps.map((p, i) => {
          const on = i < reached;
          return (
            <li key={p.step} data-reveal style={{ "--reveal-delay": `${i * 110}ms` } as React.CSSProperties} className="relative">
              <span
                className={`relative z-10 grid size-10 place-items-center rounded-full border font-mono text-xs transition-colors duration-500 ${
                  on ? "border-series-1 bg-series-1 text-black" : "border-white/20 bg-ink-950 text-ink-400"
                }`}
              >
                {p.step}
              </span>
              <h3 className="mt-5 font-display text-lg font-bold">{p.title}</h3>
              <p className={`mt-2 text-sm leading-relaxed transition-colors duration-500 ${on ? "text-ink-300" : "text-ink-400"}`}>{p.body}</p>
            </li>
          );
        })}
      </ol>
    </LazyMotion>
  );
}
