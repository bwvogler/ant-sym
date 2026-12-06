// Fever (ja-xolq.3, docs/fever.md, PRD §106): the player bends one host's senses for a few seconds. Pure, no DOM.
//
// A fever sets one perception lever of one host to its strongest level within the fungus's reach, scaled by
// the host's load as the policy's levers are (owner 2026-12-06), for FEVER.length seconds; every other lever stays the policy's. The ant still picks its mode
// from what it now perceives. The cooldown is longer than a fever, so at most one host is fevered at a time, and the game
// holds that one fever (Game.fever); nobody is fevered until the player casts one, so a game without Fever is main bit for bit.
//
// The biology (fever.md §1-§4): fungi do bend trail following and recognition, late and for good, over days; no paper shows
// a change within minutes or one that wears off. The seconds are design (D2); so are the trail and calm kinds (D1).

import type { Colony } from "./colony.ts";
import { compose, LEVERS, type LeverLevels } from "./levers.ts";

/** Fever's numbers. All design (fever.md "The mechanic"). Seconds are game time. */
export const FEVER = {
  /** how long one host stays fevered */
  length: 6,
  /** the load the host pays for it (D4) */
  cost: 0.1,
  /** the least load a host carries to be fevered: it stays infected after paying */
  load: 0.2,
  /** at least this long after one fever before the next; longer than `length`, so one host at a time */
  cooldown: 12,
} as const;

/** The kinds: each one end of a perception lever that exists (levers.ts). */
export const FEVER_KIND = {
  /** other colonies' ants smell like nestmates (Rickia on the perceiver, Csata 2017, 2023) */
  strangers: { lever: "strangers", level: 0 },
  /** trails fade and it leaves the route (Ophiocordyceps, Beauveria hosts forage worse: Hughes 2011, Trinh 2021) */
  lost: { lever: "food", level: 0 },
  /** it piles onto routes (design) */
  trail: { lever: "food", level: 4 },
  /** calm under alarm (design; contrary Bos 2012). Named hush, not calm: `calm` is the emission lever (Rickia's n-C23). */
  hush: { lever: "alarm", level: 0 },
} as const satisfies Record<string, { lever: string; level: number }>;

export type FeverKind = keyof typeof FEVER_KIND;
export const FEVER_KINDS = Object.keys(FEVER_KIND) as FeverKind[];

/** The fever in force: which host, which lever at which level (already held to the fungus's reach), and when it ends. */
export interface Fever {
  colony: Colony;
  i: number;
  kind: FeverKind;
  lever: string;
  level: number;
  until: number;
}

/** The kind's lever at its level, as a policy answer would give it (held to reach by the caller). */
export function feverLevels(kind: FeverKind): LeverLevels {
  const k = FEVER_KIND[kind];
  return { [k.lever]: k.level };
}

/** Whether held levels leave the kind's lever as it is: the fungus's reach on it is none, so a fever would bend nothing. */
export function feverInert(kind: FeverKind, held: LeverLevels): boolean {
  const k = FEVER_KIND[kind];
  const lever = LEVERS.find((v) => v.id === k.lever);
  return !lever || (held[k.lever] ?? lever.asIs) === lever.asIs;
}

/** Why ant i of `col` cannot be fevered now, or null when it can (the upgrade, the cooldown and the reach are Game.whyNotFever's). */
export function whyNotFevered(col: Colony, i: number, strain: number | undefined): string | null {
  if (i < 0 || i >= col.n || !col.alive[i]) return "that ant is gone";
  if (col.taken[i]) return "that host is on its last walk";
  if (strain === undefined || col.strain[i] !== strain) return "that ant does not carry the fungus you play";
  if (col.load[i]! < FEVER.load) return "that host does not carry enough of the fungus yet";
  return null;
}

/**
 * Lay the fever over host i's senses, scaled by its load as the policy's own levers are (owner 2026-12-06, ja-xolq.3.9): the fields its lever
 * owns, as Fungus.expressLevels would set them for that level at the host's load, so a fever is the strongest choice the policy could make for
 * this host. Called after the policy's levels are expressed, so every other lever stays the policy's.
 */
export function applyFever(c: Colony, i: number, f: Fever): void {
  const v = compose({ [f.lever]: f.level });
  const l = Math.min(1, Math.max(0, c.load[i]!));
  switch (f.lever) {
    case "food":
      c.gainFood[i] = 1 + (v.food - 1) * l;
      break;
    case "alarm":
      c.gainAlarm[i] = 1 + (v.alarm - 1) * l;
      break;
    case "strangers":
      c.tolerance[i] = c.params.tolerance + v.tolerance * l;
      break;
  }
}
