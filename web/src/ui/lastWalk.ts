import { LAST_WALK, PLANE, type Game, type Site, SITES, TAKEN } from "../colony/index.ts";
import { persisted } from "./storage.ts";

// The Last walk button on the followed ant's card (docs/last-walk.md, PRD §98; ja-xolq.1.7). Pure: what the button says and whether it
// can be pressed, from the game, so `node --test` covers it; the card draws it and the page presses it (Game.takeHost).

/** What the card shows for ant `i` of colony `k`. Nothing before the upgrade is kept (the player cannot see ahead). */
export interface LastWalkState {
  show: boolean;
  label: string;
  /** why it cannot be taken now; null when it can be, or when it is already on its walk */
  why: string | null;
  /** greyed and said so to assistive tech (aria-disabled): it stays pressable, so a press says why in a notice (touch and keyboard have no tooltip) */
  disabled: boolean;
  /** the button's tooltip: the reason, or what the walk does, or that the host is on it */
  hint: string;
  /** how far the host is from its own nest, and whether it is the farthest host outside (PRD §98.7, Assay C); null while it is underground or has no nest to measure from */
  home: string | null;
}

const WHAT =
  "The fungus takes this host: it wanders off, holds still and dies, and the fungus grows out of it where it lies. It costs the ant.";
const HIDDEN: LastWalkState = { show: false, label: "", why: null, disabled: true, hint: "", home: null };

/**
 * How far ant `i` of colony `k` is from its own colony's hole, in cells, and where that puts it among the colony's hosts that could be taken (outside, carrying
 * enough of the player's strain, not on a walk). The verb carries the fungus as far out as the host is when it dies (Assay C, PRD §98.7: the host farthest from its
 * nest wakes 3 times the colonies the one with the most fungus does), so this is the line that helps the player choose. A picture only; null underground.
 */
export function homeLine(game: Game, k: number, i: number): string | null {
  const c = game.colonies[k];
  const nest = c?.layers?.[PLANE]?.nest;
  if (!c || !nest || !c.alive[i] || c.layer[i] !== PLANE) return null;
  const away = (j: number) => Math.hypot(c.x[j]! - nest.x, c.y[j]! - nest.y);
  const d = away(i);
  const strain = game.fungus.evolution?.strain;
  const takeable = (j: number) =>
    c.alive[j] && c.layer[j] === PLANE && c.taken[j] === TAKEN.none && c.load[j]! >= LAST_WALK.load && c.strain[j] === strain;
  let line = `${Math.round(d)} cells from its nest`;
  if (!takeable(i)) return line;
  let farther = 0;
  let n = 0;
  for (let j = 0; j < c.n; j++)
    if (takeable(j)) {
      n++;
      if (away(j) > d) farther++;
    }
  line +=
    farther === 0 ? ` · the farthest of ${n} host${n === 1 ? "" : "s"} outside` : ` · ${farther} of ${n} hosts outside are farther out`;
  return line;
}

export function lastWalkState(game: Game, k: number, i: number): LastWalkState {
  if (!game.lastWalkKept) return HIDDEN;
  const c = game.colonies[k];
  if (!c) return HIDDEN;
  const home = homeLine(game, k, i);
  if (c.alive[i] && c.taken[i] !== TAKEN.none)
    return { show: true, label: "On its last walk", why: null, disabled: true, hint: "This host is on its last walk.", home };
  const why = game.whyNotTake(k, i);
  return { show: true, label: "Take for its last walk", why, disabled: why !== null, hint: why ?? WHAT, home };
}

/** What each place is called on the card, and what the host does to get there (docs/last-walk.md "The site"); the order they are listed in. */
export const SITE_TEXT: Record<Site, { label: string; hint: string }> = {
  trail: {
    label: "to a trail",
    hint: "It walks up the food and home trails it smells and holds where they are strongest, where foragers pass its spores.",
  },
  mound: {
    label: "to the nest's mound",
    hint: "It walks towards where its own sense of the way home says its hole is, and holds when it feels its colony's mound underfoot.",
  },
  rock: { label: "to rock", hint: "It walks the way it faces until it touches rock, and holds against it." },
  away: {
    label: "away from trails",
    hint: "It walks down the trails it smells, out of the network, and holds where it smells none, as a sick ant leaves its colony.",
  },
  ahead: { label: "straight on", hint: "It walks the way it faces." },
};
export const SITE_ORDER: readonly Site[] = ["trail", "mound", "rock", "away", "ahead"];

const SITE_KEY = "jev-ants:last-walk-site";

/** The place the player chose last time in this browser; to a trail where none was (or storage is missing or holds something else). */
export function loadSite(): Site {
  const v = persisted(SITE_KEY).get();
  return SITES.find((s) => s === v) ?? "trail";
}

export function saveSite(site: Site): void {
  persisted(SITE_KEY).set(site);
}

/** The notice after a press: what was refused and why, or what will happen. */
export function lastWalkNotice(i: number, why: string | null, site: Site = "ahead"): { text: string; kind: "info" | "good" } {
  return why === null
    ? {
        text: `Ant #${i} is on its last walk, ${SITE_TEXT[site].label}: it wanders off, holds still and dies, and the fungus grows out of it where it lies.`,
        kind: "good",
      }
    : { text: `Ant #${i} can't be taken: ${why}.`, kind: "info" };
}
