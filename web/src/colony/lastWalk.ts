// Last walk (docs/last-walk.md, PRD §94, ja-xolq.1): the fungus takes one dying host at the end of its life. The host stops its task, wanders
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
import { CELL, cellOf } from "./hex.ts";
import type { AntStep } from "./step.ts";
import { OPEN, rockAt } from "./world.ts";
import { PLANE } from "./vocab.ts";

/** The phases of a taken host (`Colony.taken`; 0 is not taken). */
export const TAKEN = { none: 0, loosen: 1, walk: 2, grip: 3 } as const;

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
export function takeAnt(col: Colony, i: number): void {
  col.taken[i] = TAKEN.loosen;
  col.takenT[i] = LAST_WALK.loosen;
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
  } else h += Math.PI / 2 + s.rng() * Math.PI;
  col.heading[i] = h;
}
