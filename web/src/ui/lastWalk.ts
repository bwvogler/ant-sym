import { type Game, TAKEN } from "../colony/index.ts";

// The Last walk button on the followed ant's card (docs/last-walk.md, PRD §94; ja-xolq.1.7). Pure: what the button says and whether it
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
}

const WHAT =
  "The fungus takes this host: it wanders off, holds still and dies, and the fungus grows out of it where it lies. It costs the ant.";
const HIDDEN: LastWalkState = { show: false, label: "", why: null, disabled: true, hint: "" };

export function lastWalkState(game: Game, k: number, i: number): LastWalkState {
  if (!game.lastWalkKept) return HIDDEN;
  const c = game.colonies[k];
  if (!c) return HIDDEN;
  if (c.alive[i] && c.taken[i] !== TAKEN.none)
    return { show: true, label: "On its last walk", why: null, disabled: true, hint: "This host is on its last walk." };
  const why = game.whyNotTake(k, i);
  return { show: true, label: "Take for its last walk", why, disabled: why !== null, hint: why ?? WHAT };
}

/** The notice after a press: what was refused and why, or what will happen. */
export function lastWalkNotice(i: number, why: string | null): { text: string; kind: "info" | "good" } {
  return why === null
    ? {
        text: `Ant #${i} is on its last walk: it wanders off, holds still and dies, and the fungus grows out of it where it lies.`,
        kind: "good",
      }
    : { text: `Ant #${i} can't be taken: ${why}.`, kind: "info" };
}
