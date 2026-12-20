"use client";

import { LazyMotion, domAnimation, m, useReducedMotion } from "motion/react";

/**
 * Hero headline: words rise and un-blur one after another.
 * No-JS and reduced-motion visitors get the text immediately (see globals.css [data-word]).
 */
export function HeroHeadline({ solid, outline }: { solid: string; outline: string }) {
  const reduce = useReducedMotion();
  const words = [
    ...solid.split(" ").map((w) => ({ w, outline: false })),
    ...outline.split(" ").map((w) => ({ w, outline: true })),
  ];
  const solidCount = solid.split(" ").length;

  return (
    <LazyMotion features={domAnimation} strict>
      <h1 className="mt-6 font-display text-[2.4rem] leading-[1.02] font-bold sm:text-6xl lg:text-[3.6rem] xl:text-[4.25rem]">
        {words.map(({ w, outline: o }, i) => (
          <span key={i}>
            <m.span
              data-word
              className={`inline-block ${o ? "text-outline" : "text-glow text-white"}`}
              initial={reduce ? false : { opacity: 0, y: 18, filter: "blur(10px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              transition={{ duration: 0.7, delay: 0.08 + i * 0.07, ease: [0.2, 0.7, 0.2, 1] }}
            >
              {w}
            </m.span>
            {i === solidCount - 1 ? <br /> : i < words.length - 1 ? " " : null}
          </span>
        ))}
      </h1>
    </LazyMotion>
  );
}
