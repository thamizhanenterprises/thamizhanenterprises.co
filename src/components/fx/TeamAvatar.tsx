import { createAvatar } from "@dicebear/core";
import * as openPeeps from "@dicebear/open-peeps";

/**
 * Hand-drawn Open Peeps portrait (Pablo Stanley, CC0), generated from the person's name
 * at build time. Drawn in ink so it follows light/dark mode via currentColor.
 */
export type AvatarLook = {
  head?: string; // e.g. "short5" — see @dicebear/open-peeps schema for options
  accessories?: string; // e.g. "glasses"
  face?: string; // e.g. "calm"
  facialHair?: string | null; // null = clean-shaven
};

export function TeamAvatar({ seed, muted = false, look }: { seed: string; muted?: boolean; look?: AvatarLook }) {
  const svg = createAvatar(openPeeps, {
    seed,
    size: 96,
    skinColor: ["ffffff"],
    clothingColor: ["ffffff"],
    headContrastColor: ["0a0a0a"],
    backgroundColor: ["transparent"],
    ...(look?.head && { head: [look.head as never] }),
    ...(look?.accessories && { accessories: [look.accessories as never], accessoriesProbability: 100 }),
    ...(look?.face && { face: [look.face as never] }),
    ...(look?.facialHair === null && { facialHairProbability: 0 }),
    ...(look?.facialHair && { facialHair: [look.facialHair as never], facialHairProbability: 100 }),
    ...(look && { maskProbability: 0 }),
  }).toString();

  return (
    <span
      aria-hidden
      className={`peep block size-16 shrink-0 overflow-hidden rounded-xl border border-white/10 bg-ink-850 ${muted ? "opacity-50 grayscale" : ""}`}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
