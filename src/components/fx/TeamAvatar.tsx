import { createAvatar } from "@dicebear/core";
import * as openPeeps from "@dicebear/open-peeps";

/**
 * Hand-drawn Open Peeps portrait (Pablo Stanley, CC0), generated from the person's name
 * at build time. Drawn in ink so it follows light/dark mode via currentColor.
 */
export function TeamAvatar({ seed, muted = false }: { seed: string; muted?: boolean }) {
  const svg = createAvatar(openPeeps, {
    seed,
    size: 96,
    skinColor: ["ffffff"],
    clothingColor: ["ffffff"],
    headContrastColor: ["0a0a0a"],
    backgroundColor: ["transparent"],
  }).toString();

  return (
    <span
      aria-hidden
      className={`peep block size-16 shrink-0 overflow-hidden rounded-xl border border-white/10 bg-ink-850 ${muted ? "opacity-50 grayscale" : ""}`}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
