import type { ChapterView } from "../colony/index.ts";

// The goal line never goes back (PRD §94, ja-77si.1). The game's chapter (colony/chapters.ts) is a reading of the game now: with no host in the
// landing colony it is "wait for an ant" again, though the player passed that long ago (its first hosts groomed clean). The page holds the furthest
// chapter each game has reached, says that one, and tells the player when the last host is gone. Pure apart from the one map, so `node --test` covers it.

/** The chapter the goal line says, and whether the fungus has lost every host since it got there. */
export interface HeldGoal {
  chapter: ChapterView;
  lostHost: boolean;
}

/** The goal line's chapter: `now`, unless an earlier reading of this game (`best`) was further on. */
export function heldGoal(now: ChapterView, best: ChapterView | null): HeldGoal {
  if (!best || now.step >= best.step) return { chapter: now, lostHost: false };
  return { chapter: { ...best, progress: 0 }, lostHost: now.chapter === "host" };
}

/** The furthest chapter each game (by its loop or Game object) has reached; a new game or a load is a new key, so it starts afresh. */
export class FurthestChapter {
  readonly #best = new WeakMap<object, ChapterView>();

  /** What the goal line says of `now` for game `key`, after taking `now` into account. */
  see(key: object, now: ChapterView): HeldGoal {
    const best = this.#best.get(key) ?? null;
    const held = heldGoal(now, best);
    if (!best || now.step > best.step) this.#best.set(key, now);
    return held;
  }

  /** The furthest step game `key` has reached (0: none read yet). */
  step(key: object): number {
    return this.#best.get(key)?.step ?? 0;
  }
}

/**
 * What the goal line says of a reading for game `key`. A `carried` reading (the game before's stats, shown by a new game's loop until its own first
 * frame: GameLoop.carried) is said as it is and not remembered, so a new game or a load starts afresh (review of #457, B1).
 */
export function readGoal(f: FurthestChapter, key: object, now: ChapterView, carried: boolean): HeldGoal {
  return carried ? heldGoal(now, null) : f.see(key, now);
}

/** The furthest step the chapter notices have seen, and for which game. */
export interface SeenStep {
  key: object;
  step: number;
}

/**
 * Whether a reading of game `key` at furthest step `step` floats a chapter notice, and what has been seen after it. Only a step past this game's
 * furthest does; a game's first own reading is its baseline (no notice); a carried reading changes nothing.
 */
export function chapterToast(
  seen: SeenStep | null,
  key: object,
  step: number,
  carried: boolean,
): { toast: boolean; seen: SeenStep | null } {
  if (carried) return { toast: false, seen };
  return { toast: seen?.key === key && step > seen.step, seen: { key, step } };
}

/** The line's words for a held chapter: its number, its goal, its progress, and the lost host. */
export function goalWords({ chapter: c, lostHost }: HeldGoal): string {
  const n = c.step < 7 ? `${c.step}. ` : "";
  const progress = c.progress > 0 && c.progress < 1 ? ` (${Math.round(100 * c.progress)}%)` : "";
  const lost = lostHost ? " No host now: wait for an ant." : "";
  return `${n}${c.goal}${progress}${lost}`;
}
