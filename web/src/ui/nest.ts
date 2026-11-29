import { type Role, type Colony, type Game, CELL, cellOf, centreX, centreY, R } from "../colony/index.ts";

// The nest as the player sees it, pure, for the Learn drawer's Nest tab and
// the field's chamber labels. This is the whole map's view, read from the
// chamber table: an ant senses none of it except the role of the chamber it
// stands in (docs/vision.md, the sense table), and the drawer says so.

/**
 * What the nest card says of colony `k` when the game has frozen it (owner, 2026-11-24, ja-qpv.4.5: the page says it is asleep), else null.
 * The numbers on the card are as they were when it froze: a sleeping colony is not stepped.
 */
export function asleepNote(game: Pick<Game, "isFrozen" | "colonies">, k: number): string | null {
  if (!game.isFrozen(k)) return null;
  // A colony that has died out is frozen for good (ja-ko75): it is not waiting for the fungus.
  if (game.colonies[k]?.extinct)
    return "Extinct: no ant, no brood and no queen are left, so the game no longer steps this colony. Its numbers are as they were at the end.";
  return "Asleep: the game has paused this colony while the fungus is elsewhere. Its numbers are as they were when it froze.";
}

export interface ChamberView {
  id: number;
  role: Role;
  /** rows below the ground line (the entrance's row), to its floor */
  depth: number;
  cells: number;
  floor: number;
  brood: number;
  food: number;
  /** ants of its colony in it now */
  ants: number;
  /** its centre, in world units */
  x: number;
  y: number;
  queen: boolean;
  /** a host senses it now: the numbers above are the present. False under the fog for a chamber only remembered: the numbers are not shown (ants are never remembered) */
  live: boolean;
}

export interface NestView {
  chambers: ChamberView[];
  queen: "alive" | "dead" | null;
  /** eggs, larvae, pupae */
  brood: [number, number, number];
  /** the dead on the midden */
  midden: number;
  /** ants inside the nest, and outside */
  inside: number;
  outside: number;
}

/** What each role is for, in a few words (COLONY_LEGEND's glosses). */
export const ROLE_TEXT: Record<Role, string> = {
  royal: "the queen's: she lays her eggs here",
  brood: "where larvae are fed and pupae lie",
  store: "food kept, below the queen",
  reception: "where foragers bring food in, above the queen",
  midden: "refuse",
  none: "not given a use yet",
};

/** The row a world y lies on. */
const rowOf = (y: number) => Math.round(y / R - 0.5);

/** The fog's state of a cell (layer, grid column, grid row): 0 never sensed, 1 remembered, 2 sensed now (fog/knowledge.ts UNKNOWN, REMEMBERED, LIVE). */
export type SensedCell = (layer: number, gx: number, gy: number) => number;

/** The most the fog says of any cell in the chamber's box: 0 a chamber the fungus has never been near, 2 one a host is sensing now. */
function chamberState(ch: { x0: number; x1: number; y0: number; y1: number }, layer: number, sensed: SensedCell): number {
  let best = 0;
  for (let y = ch.y0; y <= ch.y1; y++)
    for (let x = ch.x0; x <= ch.x1; x++) {
      const s = sensed(layer, x, y);
      if (s > best) best = s;
      if (best >= 2) return best;
    }
  return best;
}

/**
 * Colony col's nest, or null on a map without chambers (the top-down maps). Under the fog (`sensed` given) the chamber table lists only the chambers the
 * fungus has sensed (PRD §94, ja-77si.5): the table is read from the whole map, and a chamber no host has been near is not the player's to see. The colony's own
 * numbers (queen, brood, ants inside) are as before.
 */
export function nestView(col: Colony, sensed: SensedCell | null = null): NestView | null {
  const chambers = col.map.chambers;
  if (!chambers) return null;
  const k = col.params.nest;
  const ground = col.nest.entrance ? rowOf(col.nest.entrance.y) : 0;
  const ants = new Map<number, number>();
  for (let i = 0; i < col.n; i++) {
    // Only ants on the nest's layer (one world: the curtain; an ant on the plane over a chamber is not in it).
    if (!col.alive[i] || col.layer[i] !== col.home) continue;
    cellOf(col.x[i], col.y[i]);
    const id = chambers.at(CELL[0], CELL[1]);
    if (id >= 0) ants.set(id, (ants.get(id) ?? 0) + 1);
  }
  let queenIn = -1;
  if (col.queen) {
    cellOf(col.queen.x, col.queen.y);
    queenIn = chambers.at(CELL[0], CELL[1]);
  }
  const list: ChamberView[] = [];
  for (const ch of chambers.list) {
    if (ch.colony !== k || ch.cells === 0) continue;
    const state = sensed ? chamberState(ch, col.home, sensed) : 2;
    if (state === 0) continue;
    const cx = ch.sumX / ch.cells;
    const cy = ch.sumY / ch.cells;
    list.push({
      id: ch.id,
      role: ch.role,
      depth: ch.floorRow - ground,
      cells: ch.cells,
      floor: ch.floor,
      brood: ch.brood,
      food: ch.food,
      ants: ants.get(ch.id) ?? 0,
      x: centreX(Math.round(cx), Math.round(cy)),
      y: centreY(cy),
      queen: ch.id === queenIn,
      live: state >= 2,
    });
  }
  list.sort((a, b) => a.depth - b.depth || a.x - b.x);
  let midden = 0;
  for (const n of col.midden.values()) midden += n;
  return {
    chambers: list,
    queen: col.queen ? (col.queen.alive ? "alive" : "dead") : null,
    brood: col.brood.counts(),
    midden,
    inside: col.inNest,
    outside: col.outside,
  };
}
