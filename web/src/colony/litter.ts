import { cellKey } from "./hex.ts";
import { hash01, ROCK, rockAt, type WorldMap } from "./world.ts";

// Litter (docs/energy.md §7, PRD §93, ja-a2no.10): the mass a cell's litter can give a hypha lying on it, for a hungry fungus
// (FungusParams.hungry and .litter). A pure hash of the seed and the cell, like the alga films (lichen.ts): nothing stored, no
// random number drawn, so the endless plane needs no chunk of its own. Litter lies in patches; between them the ground is poor;
// the landing sits on a rich disc. The biology gives no litter carbon per area for this fungus (docs/energy.md §1), so every
// number here is design, tuned against P1 and the late-spread bar.

/**
 * Design numbers:
 * - `block`: patches are blocks of this many cells across; `patchOdds`: the share of blocks that are rich;
 * - `rich`: the mass a rich cell holds, times a hashed 0.5 to 1.5; `poor`: what a cell between the patches holds;
 * - `landingRadius`, `landing`: the disc round the landing (cells), and what each of its cells holds (the 4a reserve, built);
 * - `rate`: the mass a hypha cell draws from its cell's litter each second;
 * - `start`: free mass the logistic term may pay out in all when the litter is on (it pays while it is positive, in most games all of it in the first two minutes), a spore's own reserve for its first growth
 *   (conidia carry reserves to germinate); it keeps a landing on poor ground from stalling with all its mass already hypha.
 */
export const LITTER = { block: 6, patchOdds: 0.15, rich: 1.5, poor: 0.02, landingRadius: 5, landing: 0.9, rate: 0.05, start: 30 };

const SALT = 93;

/** The cell (x, y) is within `r` columns and rows of `at` (a square window, as the lichen's keep-out is). */
const near = (at: readonly [number, number], x: number, y: number, r: number): boolean =>
  Math.max(Math.abs(x - at[0]), Math.abs(y - at[1])) <= r;

/**
 * The mass the litter on cell (x, y) can give a hypha lying there, before any is taken: 0 on rock, `LITTER.landing` within
 * `LITTER.landingRadius` of `landing`, `LITTER.rich` × (0.5 to 1.5) in a rich patch, else `LITTER.poor`. Pure in the seed.
 */
export function litterAt(map: WorldMap, x: number, y: number, landing: readonly [number, number] | null): number {
  if (rockAt(map, x, y) === ROCK) return 0;
  if (landing && near(landing, x, y, LITTER.landingRadius)) return LITTER.landing;
  const B = LITTER.block;
  if (hash01(map.seed, SALT, Math.floor(x / B), Math.floor(y / B)) >= LITTER.patchOdds) return LITTER.poor;
  return LITTER.rich * (0.5 + hash01(map.seed, SALT + 1, x, y));
}

/**
 * One fungus's litter drawn down on one map: the mass taken from each cell so far. `draw` takes what the hypha cells lying
 * on litter can give in `dt` seconds, never more than a cell holds, and returns it.
 */
export class Litter {
  /** mass taken from each cell (hex.ts cellKey), only the cells hyphae have lain on */
  readonly taken = new Map<number, number>();

  /** The mass the hypha cells `cells` take from their cells' litter in `dt` seconds (each at most LITTER.rate × dt, none past what it holds). */
  draw(map: WorldMap, cells: Iterable<[number, number]>, landing: readonly [number, number] | null, dt: number): number {
    let got = 0;
    for (const [x, y] of cells) {
      const k = cellKey(x, y);
      const used = this.taken.get(k) ?? 0;
      const left = litterAt(map, x, y, landing) - used;
      if (left <= 0) continue;
      const take = Math.min(left, LITTER.rate * dt);
      this.taken.set(k, used + take);
      got += take;
    }
    return got;
  }

  save(): [number, number][] {
    return [...this.taken];
  }

  static load(r: readonly (readonly [number, number])[]): Litter {
    const l = new Litter();
    for (const [k, v] of r) l.taken.set(k, v);
    return l;
  }
}
