// The mutation tree under the fog (PRD §96, ja-77si.14): in play the drawer shows only the levels the fungus holds and the
// level it can keep now. A locked level has no box, no name and no curve, so the tree never reads off what comes later.
// The Lab and the dev hook see the whole tree (§94 D1).

import { unmet } from "../colony/index.ts";

/** Levels by upgrade id, as the stats carry them. */
export type Levels = Readonly<Record<string, number>>;

/** Whether level `k` (1 or more) of upgrade `id` is shown: one the fungus holds, or its next when every need is met. */
export function shown(levels: Levels, id: string, k: number): boolean {
  const level = levels[id] ?? 0;
  return k <= level || (k === level + 1 && unmet(levels, id).length === 0);
}

/** How far up an upgrade's steps its tooltip may read: the held level, and the next one when it can be kept now. */
export function revealedTo(levels: Levels, id: string, last: number): number {
  const level = levels[id] ?? 0;
  return Math.min(last, shown(levels, id, level + 1) ? level + 1 : level);
}
