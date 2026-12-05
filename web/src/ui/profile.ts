import { loadSeen } from "./codex.ts";
import { type KeyStore, persisted } from "./storage.ts";
import { tutorialDone } from "./tutorial.ts";

// The player's profile and the eras (docs/campaign.md, ja-xolq.10): what a browser has earned across games, as a view. An era is a stage of the world the player has
// reached; it opens what the page shows and offers and never changes how an ant behaves, so nothing here touches the colony, the saves or a golden master.
//
// The profile is three things: the Codex's seen set and the tutorial's done flag (both kept where they always were, under their own keys, so no one's notebook moves),
// and the furthest era, a new record under `jev-ants:profile` (versioned). `loadProfile` reads them as one object. Every read and write goes through `persisted`, so blocked
// storage costs the profile its memory past the page, nothing more.

export const ERAS = [
  { n: 1, id: "spores", name: "Spores", opens: "the start: the fungus, its spores, the colony's first jobs" },
  { n: 2, id: "host", name: "The host", opens: "the first host: a host, food trails, the nest below, what the fungus senses" },
  { n: 3, id: "colony", name: "The colony", opens: "a quarter of the colony infected: spread, grooming, resistance" },
  { n: 4, id: "queen", name: "The queen", opens: "the queen infected: the queen, brood, new queens, daughter colonies" },
  { n: 5, id: "wild", name: "The wild", opens: "the first wild colony woken: strangers, the wild (nothing else opens it: PRD §102.6)" },
] as const;

export type Era = (typeof ERAS)[number]["n"];
export type EraInfo = (typeof ERAS)[number];

/**
 * The era a chapter step belongs to. An era opens on a milestone (docs/campaign.md) and a chapter is the goal the player is working toward, so the era is the one the *last
 * finished* chapter opened: chapters 1 land and 2 host (landed, waiting for the first host) are the first era; 3 spread (a host exists, a quarter is the goal) is the second;
 * 4 queen (a quarter is infected, the queen is the goal) is the third; 5 newQueen, 6 daughter and 7 open (the queen is infected) are the fourth. The fifth era's trigger is not
 * the chapters but a wake (`eraOf`), so this map never gives 5.
 */
export function eraOfStep(step: number): Era {
  return step <= 2 ? 1 : step === 3 ? 2 : step === 4 ? 3 : 4;
}

/**
 * The era a game is in: its chapter's (`eraOfStep`), or the fifth once a wild colony has woken in it (owner, 2026-12-04, PRD §102.6: the wake alone opens Era 5, no time
 * fallback, so a seed that wakes none stays in the fourth). A wake before the queen is infected still opens the fifth: the era is the furthest milestone, in any order.
 */
export function eraOf(step: number, woken: number): Era {
  return woken > 0 ? 5 : eraOfStep(step);
}

/** The era the aim's own words open in (docs/campaign.md, ja-xolq.9; owner, 2026-12-04: Era 4, The queen). The presets are the aim until then. */
export const WORDS_ERA: Era = 4;

/** Whether the player may type the aim's words at this era, or in the Lab (it sees all, as for the tree and the map). */
export const wordsOpen = (era: Era, lab = false): boolean => lab || era >= WORDS_ERA;

/** What the aim's box says while its words are closed. */
export const WORDS_CLOSED = `Your own words open in era ${WORDS_ERA}, ${ERAS[WORDS_ERA - 1]!.name}: until then the aim is a preset.`;

export function eraInfo(n: Era): EraInfo {
  return ERAS[n - 1] as EraInfo;
}

export const PROFILE_KEY = "jev-ants:profile";
const PROFILE_VERSION = 1;

/** What a browser has earned: the Codex's notebook, whether the tutorial was done, and the furthest era any game reached. */
export interface Profile {
  seen: ReadonlySet<string>;
  tutorialDone: boolean;
  era: Era;
}

/** The furthest era the record holds (1 where none, or where it is of another version or unreadable). */
function recordedEra(storage: () => KeyStore | null): Era {
  try {
    const v = JSON.parse(persisted(PROFILE_KEY, { store: storage }).get() ?? "null") as { version?: unknown; era?: unknown } | null;
    if (v && v.version === PROFILE_VERSION && typeof v.era === "number" && Number.isInteger(v.era) && v.era >= 1 && v.era <= ERAS.length)
      return v.era as Era;
  } catch {
    // unreadable: as none
  }
  return 1;
}

export function loadProfile(storage: () => KeyStore | null): Profile {
  return { seen: loadSeen(storage), tutorialDone: tutorialDone(storage()), era: recordedEra(storage) };
}

/** Keep `era` if it is further than the record's; the furthest era after, which is the record's when it was already further. Never goes back (a new game, a fallen colony and a load keep it). */
export function raiseEra(storage: () => KeyStore | null, era: Era): Era {
  const held = recordedEra(storage);
  if (era <= held) return held;
  persisted(PROFILE_KEY, { store: storage }).set(JSON.stringify({ version: PROFILE_VERSION, era }));
  return era;
}

/** What the next era opens with, for the chip's tooltip (so a long wait for the fifth is a goal, not a mystery); empty in the last era. */
export function nextEraLine(n: Era): string {
  const next = (ERAS as readonly EraInfo[])[n];
  return next ? ` Next, era ${next.n} (${next.name}) opens with ${next.opens}.` : "";
}
