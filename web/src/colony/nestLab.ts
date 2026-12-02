// The nest lab (docs/nest-lab.md, PRD §98): one growing colony and nothing else, so changes to digging and the nest can be
// measured fast and on many seeds. The plane is a disc of open ground fenced by rock round the colony's hole, with food
// piles inside the fence that grow back, so foraging is short and never runs dry and the colony grows as the game lets it.
// There is no rival, no fungus, no aphids and no founding: an alate that flies is lost (`autoFound` off and `loseFlights`).
// The curtain under the line is the one world's own ground (oneWorld.ts generateCurtain: its rock and soil, no buried food).
//
// It only builds a game and reads it (nestMetrics.ts): nothing here changes how an ant behaves, so the golden masters hold.

import type { ColonyParams } from "./colony.ts";
import { DEFAULT_COLONY } from "./params.ts";
import { Game, gameRng, type GameParams } from "./game.ts";
import { CELL, cellOf, centreX, centreY, nx, ny } from "./hex.ts";
import { CRUST, type OneWorld } from "./oneWorld.ts";
import { hash4, isSky, mulberry32, OPEN, openCell, rockAt, SOIL, type WorldMap } from "./world.ts";
import { Arena, discWorld, oneArena, type Probe } from "./harness.ts";
import { nestCast, nestProbe, nestSnapshot, type NestCast, type NestSnapshot } from "./nestMetrics.ts";

/** The lab's world: the plane's size in cells, the fence's radius and the food inside it (world units, food per cell). */
export interface NestLabWorld {
  w: number;
  h: number;
  /** radius of the open disc round the hole; rock beyond it (world units) */
  fence: number;
  /** food piles inside the fence */
  piles: number;
  /** each pile's radius (world units) and food per cell */
  pileR: number;
  perCell: number;
  /** no pile nearer the hole than this (world units): room for the mound */
  pileMin: number;
  /**
   * Keep the curtain's natural caves (oneWorld.ts groundCell's open pockets). Off in the lab: a cave joined to the nest
   * reads as nest that no ant dug, so the ground is soil and rock but for the founding shaft and royal chamber.
   */
  caves: boolean;
}

/**
 * 160 × 112 cells, a fence 40 out (the curtain's ±64 columns lie under the plane's width; a forager's trip is at most ~40
 * cells), and six piles of radius 4 at 20 a cell (about 1,000 units each): plenty for a colony of 600, and they grow back.
 */
export const NEST_LAB_WORLD: NestLabWorld = { w: 160, h: 112, fence: 40, piles: 6, pileR: 4, perCell: 20, pileMin: 14, caves: false };

/** How a lab run is set up. */
export interface NestLabSpec {
  seed: number;
  /** workers at the start (the owner's sizes: 200, 300, 600) */
  workers: number;
  /** sim minutes */
  minutes: number;
  /** a snapshot (metrics and a cast) every this many sim minutes */
  every?: number;
  /** the colony's params over the species' (a variant's `--set colony.*`) */
  colony?: Partial<ColonyParams>;
  /** the game's params (a variant's `--set game.*`), over the lab's */
  game?: Partial<GameParams>;
  /** the colony may grow to this many times its start (ColonyParams.maxAnts; the game's default cap is 1.5) */
  cap?: number;
  world?: Partial<NestLabWorld>;
}

export interface NestLabResult {
  seed: number;
  workers: number;
  minutes: number;
  ticks: number;
  msPerTick: number;
  /** a snapshot every `every` minutes and at the end */
  snapshots: NestSnapshot[];
  /** the last snapshot's numbers, flat */
  metrics: Record<string, number>;
  /** the nest at the end */
  cast: NestCast;
}

/** The game's params in the lab: no founding (a flown queen is lost: `loseFlights`), food that grows back over 5 minutes. */
export const NEST_LAB_GAME: Partial<GameParams> = { autoFound: false, regrow: 300 };

/** Seconds per step, as the page steps. */
const DT = 1 / 30;

/** The lab's plane: rock but for a disc of radius `fence` round the hole at the centre, with food piles inside it. */
export function nestLabArena(seed: number, o: Partial<NestLabWorld> = {}): WorldMap {
  const p = { ...NEST_LAB_WORLD, ...o };
  const a = new Arena(p.w, p.h, false);
  const hx = Math.floor(p.w / 2);
  const hy = Math.floor(p.h / 2);
  const cx = centreX(hx, hy);
  const cy = centreY(hy);
  discWorld(a.size, cx, cy, p.fence, (x, y) => {
    a.rock[y * p.w + x] = OPEN;
  });
  // The piles, at angles spread round the hole and distances drawn from the seed's own stream (not the game's).
  const rng = mulberry32(hash4(seed, 98, p.w, p.h));
  const ring = p.fence - p.pileR - 2;
  for (let k = 0; k < p.piles; k++) {
    const ang = ((k + rng() * 0.6) / p.piles) * 2 * Math.PI;
    const d = p.pileMin + rng() * Math.max(0, ring - p.pileMin);
    const px = cx + d * Math.cos(ang);
    const py = cy + d * Math.sin(ang);
    discWorld(a.size, px, py, p.pileR, (x, y) => {
      const i = y * p.w + x;
      if (a.rock[i] === OPEN) a.food[i] = p.perCell;
    });
  }
  return a.build([{ x: hx, y: hy, r: 2 }]);
}

/** The lab's one world: the fenced plane and the curtain under its one hole, with no food buried in the curtain. */
export function nestLabWorld(seed: number, o: Partial<NestLabWorld> = {}): OneWorld {
  const world = oneArena(nestLabArena(seed, o), seed);
  if (!(o.caves ?? NEST_LAB_WORLD.caves)) fillCaves(world.curtain);
  return world;
}

/**
 * Fill the curtain's natural caves with soil: every open cell below the ground but the founding nest's, which is its royal
 * chamber and the shortest open way from its hole down to it (the shaft digNest cut, or a cave the shaft ran through).
 */
export function fillCaves(curtain: WorldMap): void {
  const ch = curtain.chambers;
  const entrance = curtain.nest.entrance;
  if (!ch || !entrance) return;
  cellOf(entrance.x, entrance.y);
  const hx = CELL[0];
  const hy = CELL[1];
  const k = (x: number, y: number) => `${x},${y}`;
  const from = new Map<string, string | null>([[k(hx, hy), null]]);
  const queue: [number, number][] = [[hx, hy]];
  let end: string | null = null;
  for (let q = 0; q < queue.length && end === null; q++) {
    const [x, y] = queue[q]!;
    for (let d = 0; d < 6; d++) {
      const tx = nx(x, y, d);
      const ty = ny(y, d);
      if (from.has(k(tx, ty)) || rockAt(curtain, tx, ty) !== OPEN || isSky(curtain, tx, ty)) continue;
      from.set(k(tx, ty), k(x, y));
      if (ch.at(tx, ty) >= 0) {
        end = k(tx, ty);
        break;
      }
      queue.push([tx, ty]);
    }
  }
  const keep = new Set<string>();
  for (let at: string | null | undefined = end; at; at = from.get(at)) keep.add(at);
  keep.add(k(hx, hy));
  const open = openCell(curtain);
  for (let y = CRUST; y < curtain.size.h; y++)
    for (let x = curtain.x0; x < curtain.x0 + curtain.size.w; x++) {
      if (rockAt(curtain, x, y) !== OPEN || isSky(curtain, x, y) || ch.at(x, y) >= 0 || keep.has(k(x, y))) continue;
      curtain.rock.set(x, y, SOIL);
      ch.changed(x, y, open);
    }
}

/** The lab's game, before any tick. */
export function nestLabGame(spec: NestLabSpec): Game {
  const colony: Partial<ColonyParams> = {
    maxAnts: Math.round(spec.workers * (spec.cap ?? 3)),
    ...deepColony(spec.colony ?? {}),
  };
  return new Game(nestLabWorld(spec.seed, spec.world), { ...NEST_LAB_GAME, ...spec.game }, gameRng(spec.seed), [
    { antCount: spec.workers, colony },
  ]);
}

/**
 * Colony params over the defaults one level deep: `--set colony.backfill.hold=30` changes `hold` and keeps the rest of
 * `backfill` (the colony merges its params shallowly, so a bare `{backfill: {hold}}` would drop the other fields).
 */
export function deepColony(over: Partial<ColonyParams>): Partial<ColonyParams> {
  const out: Record<string, unknown> = { ...over };
  for (const [k, v] of Object.entries(over)) {
    const d = (DEFAULT_COLONY as unknown as Record<string, unknown>)[k];
    if (v && d && typeof v === "object" && typeof d === "object" && !Array.isArray(v)) out[k] = { ...d, ...v };
  }
  return out as Partial<ColonyParams>;
}

/** Every queen that flew and waits to be founded is lost: the lab keeps one colony. */
export function loseFlights(game: Game): void {
  for (const f of [...game.flights]) game.lose(f);
}

/** Run the lab: `spec.minutes` of the game, a snapshot every `spec.every` minutes (default 10) and at the end. */
export function runNestLab(spec: NestLabSpec, probes: Probe[] = []): NestLabResult {
  const game = nestLabGame(spec);
  const probe = nestProbe();
  const all = [probe, ...probes];
  const every = Math.max(1, spec.every ?? 10) * 60;
  const end = spec.minutes * 60;
  const snapshots: NestSnapshot[] = [];
  let next = every;
  let ticks = 0;
  const t0 = performance.now();
  while (game.time < end - 1e-9) {
    game.tick(DT);
    ticks++;
    if (game.flights.length) loseFlights(game);
    for (const p of all) p.tick(game, DT);
    if (game.time >= next - 1e-9 && game.time < end - 1e-9) {
      snapshots.push(nestSnapshot(game, probe));
      next += every;
    }
  }
  const msPerTick = (performance.now() - t0) / Math.max(1, ticks);
  const last = nestSnapshot(game, probe);
  snapshots.push(last);
  const metrics: Record<string, number> = { ...last.metrics };
  for (const p of probes) Object.assign(metrics, p.summary(game));
  return {
    seed: spec.seed,
    workers: spec.workers,
    minutes: spec.minutes,
    ticks,
    msPerTick,
    snapshots,
    metrics,
    cast: nestCast(game),
  };
}
