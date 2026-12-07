import { INFECTED, MODES, type Colony, type Fungus } from "../colony/index.ts";
import { colonyName } from "./names.ts";

// What the map says over each nest and next to the followed ant (PRD §69.2, ja-mvo9.2): pure, so `node --test` covers
// the words; ColonyField draws them. A picture only: no ant senses it.

/** A colony's badge over its hole: its name, how far the fungus is into it, and its queen. */
export interface NestBadge {
  name: string;
  /** the share of its living ants carrying the fungus, or null while none does */
  infected: number | null;
  /** its queen: clean, carrying the fungus, bitten by her own nurses while her odour is shifted (PRD §97), or dead; null for a colony without one */
  queen: "clean" | "infected" | "bitten" | "lost" | null;
}

export function nestBadge(c: Colony, k: number, fungus: Fungus): NestBadge {
  const { infected, living } = fungus.census(c);
  const q = c.queen;
  return {
    name: colonyName(k),
    infected: infected > 0 && living > 0 ? infected / living : null,
    queen:
      q === null
        ? null
        : !q.alive
          ? "lost"
          : (q.harm ?? 0) > 0 && (q.shift ?? 0) > 0
            ? "bitten"
            : q.load >= INFECTED
              ? "infected"
              : "clean",
  };
}

/** The badge's parts in order, each with what it means (for the canvas: drawn in one pill, coloured by `tone`). */
export function badgeParts(b: NestBadge): { text: string; tone: "ink" | "spore" | "warn" | "dim" }[] {
  const parts: { text: string; tone: "ink" | "spore" | "warn" | "dim" }[] = [{ text: b.name, tone: "ink" }];
  if (b.infected !== null) parts.push({ text: `${Math.max(1, Math.round(100 * b.infected))}%`, tone: "spore" });
  if (b.queen === "bitten") parts.push({ text: "♛ bitten", tone: "warn" });
  else if (b.queen === "infected") parts.push({ text: "♛", tone: "spore" });
  else if (b.queen === "clean") parts.push({ text: "♛", tone: "dim" });
  else if (b.queen === "lost") parts.push({ text: "no queen", tone: "warn" });
  return parts;
}

/**
 * The badge's parts as the field draws them under the fog (`fogged`): a remembered hole (`live` false) shows its colony's name only (docs/fog-of-war.md
 * §4.4), and so does a live hole of a colony with no host in it, whose queen no host has seen (PRD §94, ja-77si.1). Without the fog, every part.
 */
export function shownParts(b: NestBadge, fogged: boolean, live: boolean): ReturnType<typeof badgeParts> {
  const parts = badgeParts(b);
  return fogged && (!live || b.infected === null) ? parts.slice(0, 1) : parts;
}

/** The followed ant's tag: its number and what it is doing. */
export function antTag(c: Colony, i: number): string {
  return `#${i} · ${MODES[c.mode[i]] ?? "?"}`;
}
