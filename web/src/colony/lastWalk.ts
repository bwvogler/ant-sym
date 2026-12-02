// Last walk (docs/last-walk.md, PRD §99, ja-xolq.1): the fungus takes one dying host at the end of its life. The host stops its task, wanders
// from the nest, walks on for a short time, holds still and dies, and the game's onDie roots the fungus where it falls (a host that dies
// outside on the plane is a new start there, game.ts). This is the fungus's body effector, not a policy: the vision lets the fungus act on
// "the body of a host near the end", never on an ant's choices before it. Real *Ophiocordyceps* and *Pandora* hosts do this; no paper shows
// *Metarhizium* doing it (last-walk.md §2), so the whole verb is design.
//
// A taken ant leaves the tick's stage pipeline (perceive, decide, steer, move, arrive) for `takenStep`: it lays no trail, takes up no food
// or soil and answers no policy, so the game with nobody taken is the game as it was, bit for bit (no ant is taken until Game.takeHost, and
// the two new per-ant arrays start at 0).

import type { Colony } from "./colony.ts";
import { gauss } from "./grid.ts";
import { believePlane } from "./homing.ts";
import { CELL, cellOf, centreX, centreY, nx, ny } from "./hex.ts";
import type { Pheromones } from "./pheromone.ts";
import type { AntStep } from "./step.ts";
import { OPEN, rockAt } from "./world.ts";
import { PLANE } from "./vocab.ts";

/** The phases of a taken host (`Colony.taken`; 0 is not taken). */
export const TAKEN = { none: 0, loosen: 1, walk: 2, grip: 3 } as const;

/**
 * Where a taken host goes, by what it senses (docs/last-walk.md, "The site"; owner D1, 2026-11-28: the kinds first). No kind reads a
 * coordinate of its target: each steers on a sense the host already has.
 * - ahead: the way it faces (the first build's walk).
 * - trail: up the trails it smells (food and home levels at its cell and the six round it); it holds where none is stronger and one is felt.
 * - mound: towards where its own vector says its hole is, and it holds when it feels its colony's mound underfoot (the nest's margin).
 * - rock: the way it faces, until it touches rock (or the edge); it holds there.
 * - away: down the trails it smells, out of the network; it holds where none is felt.
 */
export const SITE = { ahead: 0, trail: 1, mound: 2, rock: 3, away: 4 } as const;
export type Site = keyof typeof SITE;
export const SITES = Object.keys(SITE) as Site[];

/**
 * The walk's numbers. All design (docs/last-walk.md "What was not found": no paper gives them for any ant). Seconds are game time; the
 * ants walk 7 cells a second (ColonyParams.speed), so the reach, pace × walk, is about 56 cells of path at most, a good deal less in a
 * straight line once rock and turns are counted.
 */
export const LAST_WALK = {
  /** the least load a host carries to be taken: half the range (real manipulation comes late in an infection, last-walk.md §1) */
  load: 0.5,
  /** the host wanders at random for this long (it has left its task) */
  loosen: 4,
  /** the share of its pace it wanders at */
  loosenPace: 0.5,
  /** how fast it turns while wandering (radians, a gaussian's spread per step) */
  loosenTurn: 0.5,
  /** it then walks on for this long, towards the site when it has one, else the way it faces */
  walk: 8,
  /** it holds still this long, then dies */
  hold: 4,
  /** a trail is felt at this much of food and home together at a cell (design: under walking ants 90 s into a game it is 0 at the median for food and 0.55 for home, 90th percentile 0.56 and 2.5) */
  trailFelt: 0.25,
  /** at least this long after one host is taken before the next: the first build takes one at a time (last-walk.md D3) */
  cooldown: 20,
} as const;

/** Why ant i of `col` cannot be taken now, or null when it can (the fungus's own checks, the lever and the cooldown, are Game.takeHost's). */
export function whyNotTaken(col: Colony, i: number, strain: number | undefined): string | null {
  if (i < 0 || i >= col.n || !col.alive[i]) return "that ant is gone";
  if (col.taken[i]) return "that host is already on its last walk";
  if (col.layer[i] !== PLANE) return "that host is underground: the walk is outside";
  if (strain === undefined || col.strain[i] !== strain) return "that ant does not carry the fungus you play";
  if (col.load[i]! < LAST_WALK.load) return "that host does not carry enough of the fungus yet";
  return null;
}

/** Take ant i: it begins to loosen. The caller has checked `whyNotTaken`. */
export function takeAnt(col: Colony, i: number, site: Site = "ahead"): void {
  col.taken[i] = TAKEN.loosen;
  col.takenT[i] = LAST_WALK.loosen;
  col.takenKind[i] = SITE[site];
}

/** The food and home trails together at cell (x, y) of the bound layer: what an antenna on it smells. */
const trailAt = (ph: Pheromones, x: number, y: number): number => ph.fields.food.get(x, y) + ph.fields.home.get(x, y);

/** Hold still where it is: the walk is over (the host arrived, or touched rock). */
function grip(col: Colony, i: number): void {
  col.taken[i] = TAKEN.grip;
  col.takenT[i] = LAST_WALK.hold;
}

/**
 * The walk's heading for ant i by its site, and whether it has arrived (then it holds at once). Reads only what the host senses: trail
 * levels at its own cell and the six beside it, its own vector's belief of where its hole is (believePlane) and the mound underfoot
 * (onOwnMound); rock is met by touch, in the step. A trail it cannot feel leaves the heading as it was.
 */
function steerBySite(col: Colony, i: number, s: AntStep, h: number): { h: number; arrived: boolean } {
  const kind = col.takenKind[i];
  const x = col.x[i]!;
  const y = col.y[i]!;
  if (kind === SITE.trail || kind === SITE.away) {
    const cx = col.cellX[i]!;
    const cy = col.cellY[i]!;
    const here = trailAt(s.ph, cx, cy);
    const up = kind === SITE.trail;
    let best = here;
    let bx = 0;
    let by = 0;
    let found = false;
    for (let d = 0; d < 6; d++) {
      const ax = nx(cx, cy, d);
      const ay = ny(cy, d);
      const l = trailAt(s.ph, ax, ay);
      if (up ? l > best : l < best) {
        best = l;
        bx = ax;
        by = ay;
        found = true;
      }
    }
    if (found) return { h: Math.atan2(centreY(by) - y, centreX(bx, by) - x), arrived: false };
    // No neighbour is better: a trail it is on (trail), or ground with none (away), is where it holds; elsewhere it walks on.
    return { h, arrived: up ? here >= LAST_WALK.trailFelt : here < LAST_WALK.trailFelt / 4 };
  }
  if (kind === SITE.mound) {
    const nest = (col.layers[PLANE] ?? col.layers[col.home])!.nest;
    const d = Math.hypot(x - nest.x, y - nest.y);
    if (col.onOwnMound(x, y, d)) return { h, arrived: true };
    const b = believePlane(col, i, nest);
    return { h: Math.atan2(b.y - y, b.x - x), arrived: false };
  }
  return { h, arrived: false };
}

/**
 * One tick of a taken host (called by Colony.tick in place of the stages, on the layer already bound for ant i): count the phase down, step
 * the wander or the walk across open ground (rock turns it aside), or hold still, and die when the hold is over (which roots the fungus
 * where it lies: Game's onDie).
 */
export function takenStep(col: Colony, i: number, s: AntStep): void {
  const dt = s.dt;
  col.takenT[i] = col.takenT[i]! - dt;
  let phase = col.taken[i]!;
  if (col.takenT[i]! <= 0) {
    if (phase === TAKEN.loosen) {
      phase = TAKEN.walk;
      col.takenT[i] = LAST_WALK.walk;
    } else if (phase === TAKEN.walk) {
      phase = TAKEN.grip;
      col.takenT[i] = LAST_WALK.hold;
    } else {
      col.taken[i] = 0;
      col.takenT[i] = 0;
      col.kill(i, false);
      return;
    }
    col.taken[i] = phase;
  }
  if (phase === TAKEN.grip) return;
  let h = col.heading[i]!;
  let speed = s.p.speed;
  if (phase === TAKEN.loosen) {
    h += gauss(s.rng) * LAST_WALK.loosenTurn;
    speed *= LAST_WALK.loosenPace;
  } else {
    const by = steerBySite(col, i, s, h);
    if (by.arrived) return grip(col, i);
    h = by.h;
  }
  // The step, as Move and dig takes it on open ground: rounded to Float32 as stored, and rock or the edge turns the ant aside.
  const nx = Math.fround(col.x[i]! + Math.cos(h) * speed * dt);
  const ny = Math.fround(col.y[i]! + Math.sin(h) * speed * dt);
  cellOf(nx, ny);
  const lx = CELL[0]!;
  const ly = CELL[1]!;
  if (rockAt(s.map, lx, ly) === OPEN) {
    col.x[i] = nx;
    col.y[i] = ny;
    col.cellX[i] = lx;
    col.cellY[i] = ly;
    col.cellAtX[i] = nx;
    col.cellAtY[i] = ny;
  } else if (phase === TAKEN.walk && col.takenKind[i] === SITE.rock) {
    // Touched rock (or the edge): it holds here, against it.
    return grip(col, i);
  } else h += Math.PI / 2 + s.rng() * Math.PI;
  col.heading[i] = h;
}
