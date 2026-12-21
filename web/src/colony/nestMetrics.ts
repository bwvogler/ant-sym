// The nest lab's measures (docs/nest-lab.md, PRD §98): what the dug nest looks like and how the ants move in it, read off a
// game and never written to it, so the golden masters hold. Three kinds:
//
// - **Architecture**, from the curtain's cells and chamber table: chambers, floor, depth, the depth profile Tschinkel
//   measured (chambers largest near the top, the gaps between stacked ones growing with depth), branching, loops and how
//   far each chamber is from the hole. And how well the nest is kept (the owner's goal, PRD §103): chambers that hold
//   nothing, wide open spaces (cells open on every side), open cells cut off from the hole.
// - **Behaviour**, from a probe sampling the ants twice a second: soil and food carried underground (how long each load
//   takes, how many are held past STUCK_AFTER at once), ants standing still underground, and zoning by age. It also
//   notes every cell an ant stands in, each tick: tunnel cells and chambers nobody has used for IDLE_AFTER are idle.
// - **Scripted reads** (Colony.scriptedReads): how often the nest code chose from something an ant can't sense. The aim
//   (docs/vision.md) is fewer of them for the same or a better scorecard.
//
// NEST_TARGETS holds each scored measure's band and its source; `score` marks a run pass, near or fail against them.

import type { Colony } from "./colony.ts";
import { CURTAIN } from "./vocab.ts";
import type { Game } from "./game.ts";
import { CELL, cellKey, cellOf, hexDistance, nx, ny } from "./hex.ts";
import { CRUST } from "./oneWorld.ts";
import { isSky, OPEN, ROCK, rockAt, type WorldMap } from "./world.ts";
import { STUCK_AFTER, type Probe } from "./harness.ts";

/** Seconds between the probe's samples of the ants. */
const SAMPLE = 0.5;
/** An ant on the same cell this long underground counts as standing still (the side bench's measure, PRD §39). */
const STILL_AFTER = 20;
/** An island of ground this many cells or more, ringed by the nest, is a loop; a smaller one is a wide tunnel's ragged middle. */
const LOOP_MIN = 6;
/** The middle value of a list (the mean of the middle two when even: unlike `quantile`, which takes the upper), NaN of none. */
export function median(v: number[]): number {
  if (!v.length) return NaN;
  const s = [...v].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
}

/** A tunnel cell with this many tunnel neighbours or more is thick: a one-cell passage has two, a three-way fork three (a
 * four-way crossing's middle cell has four, and counts). Only tunnel cells count, so a tunnel at a chamber's wall is not
 * thick for the chamber beside it (owner, ja-ksqx.6.20). */
const THICK = 4;
/** A tunnel cell or a chamber no ant has stood in for this many seconds is idle: dug and kept open, and not used. */
const IDLE_AFTER = 300;

/** Open cells this far outside the nest's box still count as cut off from it (a natural cave farther off is not the nest's). */
const CUT_OFF_REACH = 2;

/** Pearson's r of two equal-length lists; NaN for fewer than three pairs or no spread. */
export function correlation(a: readonly number[], b: readonly number[]): number {
  const n = Math.min(a.length, b.length);
  if (n < 3) return NaN;
  let ma = 0;
  let mb = 0;
  for (let k = 0; k < n; k++) {
    ma += a[k]!;
    mb += b[k]!;
  }
  ma /= n;
  mb /= n;
  let sab = 0;
  let saa = 0;
  let sbb = 0;
  for (let k = 0; k < n; k++) {
    const da = a[k]! - ma;
    const db = b[k]! - mb;
    sab += da * db;
    saa += da * da;
    sbb += db * db;
  }
  return saa > 0 && sbb > 0 ? sab / Math.sqrt(saa * sbb) : NaN;
}

/** The q-quantile (0–1) of a list, NaN if empty. */
export function quantile(xs: readonly number[], q: number): number {
  if (!xs.length) return NaN;
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor(q * s.length))]!;
}

/** The colony's own nest: its hole's cell in the curtain, or null (no curtain, or a colony with no hole). */
function holeOf(c: Colony): { col: number; row: number } | null {
  const h = c.holeCells[c.params.nest];
  return h ? { col: h.col, row: h.row } : null;
}

/** The curtain a colony's nest is dug in. */
function curtainOf(game: Game, c: Colony): WorldMap {
  return c.layers[CURTAIN]?.map ?? game.world.curtain;
}

const key = (x: number, y: number) => `${x},${y}`;

/** Every open cell below the sky joined to the colony's hole, and each one's steps from it (breadth first). */
export function nestCells(map: WorldMap, hole: { col: number; row: number }): Map<string, number> {
  const dist = new Map<string, number>([[key(hole.col, hole.row), 0]]);
  const queue: [number, number][] = [[hole.col, hole.row]];
  for (let k = 0; k < queue.length; k++) {
    const [x, y] = queue[k]!;
    const d = dist.get(key(x, y))!;
    for (let dir = 0; dir < 6; dir++) {
      const tx = nx(x, y, dir);
      const ty = ny(y, dir);
      if (ty < CRUST || dist.has(key(tx, ty)) || rockAt(map, tx, ty) !== OPEN || isSky(map, tx, ty)) continue;
      dist.set(key(tx, ty), d + 1);
      queue.push([tx, ty]);
    }
  }
  return dist;
}

/**
 * The open cells joined to (x, y) within `radius` steps by a way that stays within them: what an ant at (x, y) could walk to
 * close by. A neighbouring tunnel that passes near without meeting this one is not among them.
 */
function near(open: (x: number, y: number) => boolean, x: number, y: number, radius: number): (x: number, y: number) => boolean {
  const seen = new Set<string>([key(x, y)]);
  const queue: [number, number][] = [[x, y]];
  for (let k = 0; k < queue.length; k++) {
    const [qx, qy] = queue[k]!;
    for (let d = 0; d < 6; d++) {
      const tx = nx(qx, qy, d);
      const ty = ny(qy, d);
      if (seen.has(key(tx, ty)) || !open(tx, ty) || hexDistance(x, y, tx, ty) > radius) continue;
      seen.add(key(tx, ty));
      queue.push([tx, ty]);
    }
  }
  return (a, b) => seen.has(key(a, b));
}

/**
 * How many separate runs of open cells cross the ring of cells `radius` steps round (x, y), walked in order: a dead end has 1,
 * a passage 2, a branching 3 or more. The ring two out is used for junctions: on the ring of six neighbours a branch always
 * touches an arm of the way it leaves, and a ragged wide space reads as many short runs there.
 */
function ringRuns(open: (x: number, y: number) => boolean, x: number, y: number, radius: number): number {
  const ring: boolean[] = [];
  let cx = x;
  let cy = y;
  for (let k = 0; k < radius; k++) {
    cx = nx(cx, cy, 0);
    cy = ny(cy, 0);
  }
  for (let side = 0; side < 6; side++)
    for (let k = 0; k < radius; k++) {
      ring.push(open(cx, cy));
      const d = (side + 2) % 6;
      cx = nx(cx, cy, d);
      cy = ny(cy, d);
    }
  let runs = 0;
  for (let k = 0; k < ring.length; k++) if (ring[k] && !ring[(k + ring.length - 1) % ring.length]) runs++;
  return runs;
}

/**
 * The dug nest's shape: the colony's open cells below the ground joined to its hole, and its chambers. Depths are rows
 * below the ground line (CRUST). Correlations are NaN where there are too few chambers to say.
 */
export function nestArchitecture(game: Game, c: Colony = game.colonies[0]!): Record<string, number> {
  const map = curtainOf(game, c);
  const hole = holeOf(c);
  const ch = map.chambers;
  if (!hole || !ch) return { nestCells: 0 };
  const dist = nestCells(map, hole);
  const inNest = (x: number, y: number) => dist.has(key(x, y));
  const mine = ch.list.filter((k) => k.colony === c.params.nest && k.cells > 0);

  let maxDepth = 0;
  let tunnelCells = 0;
  const branching = new Set<string>();
  let deadEnds = 0;
  let thickTunnelCells = 0;
  let x0 = Infinity;
  let x1 = -Infinity;
  for (const k of dist.keys()) {
    const [x, y] = k.split(",").map(Number) as [number, number];
    maxDepth = Math.max(maxDepth, y - CRUST);
    x0 = Math.min(x0, x);
    x1 = Math.max(x1, x);
    if (ch.at(x, y) >= 0) continue;
    tunnelCells++;
    let n = 0;
    let tn = 0;
    for (let d = 0; d < 6; d++) {
      const tx = nx(x, y, d);
      const ty = ny(y, d);
      if (!inNest(tx, ty)) continue;
      n++;
      if (ch.at(tx, ty) < 0) tn++;
    }
    const runs = ringRuns(near(inNest, x, y, 2), x, y, 2);
    if (tn >= THICK) thickTunnelCells++;
    if (n === 1 && y > hole.row) deadEnds++;
    else if (n >= 3 && runs >= 3) branching.add(k);
  }

  // Junctions: the branching cells in touching groups, one junction a group (a branch point on hexes is a few cells wide).
  let junctions = 0;
  const grouped = new Set<string>();
  for (const k of branching) {
    if (grouped.has(k)) continue;
    junctions++;
    const q = [k];
    grouped.add(k);
    for (let i = 0; i < q.length; i++) {
      const [qx, qy] = q[i]!.split(",").map(Number) as [number, number];
      for (let d = 0; d < 6; d++) {
        const t = key(nx(qx, qy, d), ny(qy, d));
        if (branching.has(t) && !grouped.has(t)) {
          grouped.add(t);
          q.push(t);
        }
      }
    }
  }

  // Loops: islands of ground (LOOP_MIN cells or more) the nest's open cells ring right round, not touching the box's edge.
  let loops = 0;
  const islands: number[] = [];
  if (dist.size) {
    const y0 = CRUST;
    const y1 = CRUST + maxDepth;
    const seen = new Set<string>();
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        if (inNest(x, y) || seen.has(key(x, y))) continue;
        let edge = false;
        const q: [number, number][] = [[x, y]];
        seen.add(key(x, y));
        for (let k = 0; k < q.length; k++) {
          const [qx, qy] = q[k]!;
          if (qx <= x0 || qx >= x1 || qy <= y0 || qy >= y1) edge = true;
          for (let d = 0; d < 6; d++) {
            const tx = nx(qx, qy, d);
            const ty = ny(qy, d);
            if (tx < x0 || tx > x1 || ty < y0 || ty > y1 || inNest(tx, ty) || seen.has(key(tx, ty))) continue;
            seen.add(key(tx, ty));
            q.push([tx, ty]);
          }
        }
        if (edge) continue;
        islands.push(q.length);
        if (q.length >= LOOP_MIN) loops++;
      }
  }

  // Chambers: area and depth, the stacked gaps, the route from the hole.
  const depthOf = (k: (typeof mine)[number]) => k.floorRow - CRUST;
  const areas = mine.map((k) => k.cells);
  const depths = mine.map(depthOf);
  const gapsAt: number[] = [];
  const gaps: number[] = [];
  const byDepth = [...mine].sort((a, b) => a.floorRow - b.floorRow);
  byDepth.forEach((k, idx) => {
    for (let j = idx - 1; j >= 0; j--) {
      const above = byDepth[j]!;
      if (above.x1 >= k.x0 && above.x0 <= k.x1 && above.floorRow < k.floorRow) {
        gaps.push(k.floorRow - above.floorRow);
        gapsAt.push(depthOf(k));
        break;
      }
    }
  });
  let stacked = 0;
  for (let x = x0; x <= x1; x++) stacked = Math.max(stacked, mine.filter((k) => k.x0 <= x && k.x1 >= x).length);
  let paths = 0;
  let tort = 0;
  let reached = 0;
  for (const k of mine) {
    let best = Infinity;
    let bx = 0;
    let by = 0;
    for (let y = k.y0; y <= k.y1; y++)
      for (let x = k.x0; x <= k.x1; x++) {
        const d = ch.at(x, y) === k.id ? dist.get(key(x, y)) : undefined;
        if (d !== undefined && d < best) {
          best = d;
          bx = x;
          by = y;
        }
      }
    if (!Number.isFinite(best)) continue;
    reached++;
    paths += best;
    tort += best / Math.max(1, hexDistance(hole.col, hole.row, bx, by));
  }
  const chamberCells = areas.reduce((s, a) => s + a, 0);
  // Kept or not: open cells with every neighbour open (a space wider than a chamber is high), open cells near the nest
  // that no way joins to the hole (a tunnel filled behind them), chambers with nothing lying in them (the queen's aside).
  let wideCells = 0;
  let wideTunnelCells = 0;
  for (const k of dist.keys()) {
    const [x, y] = k.split(",").map(Number) as [number, number];
    let n = 0;
    for (let d = 0; d < 6; d++) if (inNest(nx(x, y, d), ny(y, d))) n++;
    if (n < 6) continue;
    wideCells++;
    if (ch.at(x, y) < 0) wideTunnelCells++;
  }
  let cutOffCells = 0;
  for (let y = CRUST; y <= CRUST + maxDepth + CUT_OFF_REACH; y++)
    for (let x = x0 - CUT_OFF_REACH; x <= x1 + CUT_OFF_REACH; x++)
      if (!inNest(x, y) && rockAt(map, x, y) === OPEN && !isSky(map, x, y)) cutOffCells++;
  const empty = mine.filter((k) => k.role !== "royal" && k.brood <= 0 && k.food <= 0);
  const emptyCells = empty.reduce((s, k) => s + k.cells, 0);
  const deep = maxDepth / 2;
  const upper = mine.filter((k) => depthOf(k) <= deep).reduce((s, k) => s + k.cells, 0);
  const royal = mine.find((k) => k.role === "royal");
  const brood = mine.filter((k) => k.role === "brood");
  const stores = mine.filter((k) => k.role === "store").map(depthOf);
  const receptions = mine.filter((k) => k.role === "reception").map(depthOf);
  const floor = mine.reduce((s, k) => s + k.floor, 0);
  const workers = c.population;
  // Widening's brood pull (ja-ksqx.6.31): the mean size of the chambers that hold brood over that of those that hold none, the
  // royal chamber left out of both.
  const meanCells = (ks: typeof mine) => (ks.length ? ks.reduce((s, k) => s + k.cells, 0) / ks.length : NaN);
  const others = mine.filter((k) => k.role !== "royal");
  const broodAreaRatio = meanCells(others.filter((k) => k.brood > 0)) / meanCells(others.filter((k) => k.brood <= 0));
  return {
    nestCells: dist.size,
    tunnelCells,
    chamberCells,
    chambers: mine.length,
    largestChamber: areas.length ? Math.max(...areas) : 0,
    broodAreaRatio,
    emptyChambers: empty.length,
    emptyChamberShare: chamberCells > 0 ? emptyCells / chamberCells : NaN,
    wideCells,
    wideTunnelCells,
    thickTunnelShare: tunnelCells > 0 ? thickTunnelCells / tunnelCells : NaN,
    islands: islands.length,
    islandMedian: median(islands),
    loopsPer100: tunnelCells > 0 ? (100 * loops) / tunnelCells : NaN,
    cutOffCells,
    floor,
    floorPerWorker: workers > 0 ? floor / workers : NaN,
    maxDepth,
    meanChamberDepth: depths.length ? depths.reduce((s, d) => s + d, 0) / depths.length : NaN,
    areaDepthR: correlation(depths, areas),
    gapDepthR: correlation(gapsAt, gaps),
    topHeavy: chamberCells > 0 ? upper / chamberCells : NaN,
    stacked,
    junctions,
    deadEnds,
    loops,
    unreached: mine.length - reached,
    meanPath: reached ? paths / reached : NaN,
    tortuosity: reached ? tort / reached : NaN,
    broodFromRoyal: royal && brood.length ? brood.reduce((s, k) => s + Math.abs(k.floorRow - royal.floorRow), 0) / brood.length : NaN,
    storesBelowReception: stores.length && receptions.length ? (Math.min(...stores) > Math.max(...receptions) ? 1 : 0) : NaN,
  };
}

/** What the probe keeps between samples, per ant slot. */
interface Watch {
  gen: Uint32Array;
  soilFrom: Float64Array;
  foodFrom: Float64Array;
  cell: Int32Array;
  cellY: Int32Array;
  since: Float64Array;
  /** the cell last noted as walked (every tick, where `cell` is sampled) */
  walked: Float64Array;
}

/** The nest probe: loads carried underground and ants standing still there, sampled every SAMPLE seconds. */
export interface NestProbe extends Probe {
  /** behaviour so far, and the colony's own counters, flat */
  read(game: Game): Record<string, number>;
}

/** A probe of the first colony's ants underground (soil and food loads, stillness), for nestSnapshot. */
export function nestProbe(colony = 0): NestProbe {
  let w: Watch | null = null;
  let next = 0;
  const soilTrips: number[] = [];
  const foodTrips: number[] = [];
  let soilHeldMax = 0;
  let foodHeldMax = 0;
  let stillSum = 0;
  let stillN = 0;
  const grow = (n: number): Watch => ({
    gen: new Uint32Array(n),
    soilFrom: new Float64Array(n).fill(NaN),
    foodFrom: new Float64Array(n).fill(NaN),
    cell: new Int32Array(n).fill(-1),
    cellY: new Int32Array(n).fill(-1),
    since: new Float64Array(n),
    walked: new Float64Array(n).fill(-1),
  });
  /** when an ant last stood in each curtain cell */
  const usedAt = new Map<number, number>();
  // Fills (R0, docs/nest-restructuring.md): every cell an ant filled below ground, by its latest fill, and what each closed.
  const fills = new Map<number, { x: number; y: number; at: number }>();
  const fill = {
    seen: 0,
    last: -Infinity,
    events: 0,
    end: 0,
    narrow: 0,
    loop: 0,
    cut: 0,
    pocket: 0,
    redug: 0,
    loops: 0,
    missed: 0,
    ants: 0,
    brood: 0,
    food: 0,
    chamber: 0,
  };
  /**
   * What the fill of (x, y) closed, read at the end of the tick it was made in (so on the nest as the other ants left it):
   * - a dead end or a wide space's edge: its open neighbours are one run;
   * - a cut: some of its sides are still joined to the hole and some no longer are; the ants, brood, food and chamber cells
   *   beyond it are stranded;
   * - a fill in a pocket: none of its sides is joined to the hole, so it was made in a part already cut off (by an ant
   *   stranded there) and cuts nothing new;
   * - else every side is still joined the other way round, and the ground between the sides says which. The fill joins
   *   those pieces of ground into one; `loops` counts a piece of LOOP_MIN cells or more, and the ground outside the nest
   *   is always one such piece, so the loops closed are the pieces that large, less one. None closed is a narrowing (a
   *   wide space's ragged middle, or a small island joined to its wall). A fill at a three-way junction can close two:
   *   `fillsLoop` counts the fill, `loopsClosed` the loops.
   */
  const closed = (c: Colony, map: WorldMap, x: number, y: number) => {
    const open = (px: number, py: number) => py >= CRUST && rockAt(map, px, py) === OPEN && !isSky(map, px, py);
    const sides: [number, number][] = []; // the first cell of each run of open neighbours
    const ground: [number, number][] = []; // the first cell of each run of ground between them
    let prev = open(nx(x, y, 5), ny(y, 5));
    for (let d = 0; d < 6; d++) {
      const tx = nx(x, y, d);
      const ty = ny(y, d);
      const o = open(tx, ty);
      if (o && !prev) sides.push([tx, ty]);
      if (!o && prev) ground.push([tx, ty]);
      prev = o;
    }
    if (sides.length < 2) return void fill.end++; // (all six open: no run starts, so that is here too)
    const hole = holeOf(c);
    const reach = hole ? nestCells(map, hole) : null;
    const lost = reach ? sides.filter(([sx, sy]) => !reach.has(key(sx, sy))) : [];
    if (lost.length === sides.length) return void fill.pocket++;
    if (lost.length) {
      fill.cut++;
      const beyond = new Set<string>(lost.map(([sx, sy]) => key(sx, sy)));
      const queue = [...lost];
      for (let k = 0; k < queue.length; k++) {
        const [qx, qy] = queue[k]!;
        if (map.food.get(qx, qy) > 0) fill.food++;
        if ((map.chambers?.at(qx, qy) ?? -1) >= 0) fill.chamber++;
        for (let d = 0; d < 6; d++) {
          const tx = nx(qx, qy, d);
          const ty = ny(qy, d);
          if (beyond.has(key(tx, ty)) || !open(tx, ty)) continue;
          beyond.add(key(tx, ty));
          queue.push([tx, ty]);
        }
      }
      for (let i = 0; i < c.n; i++) {
        if (!c.alive[i] || c.layer[i] !== CURTAIN) continue;
        cellOf(c.x[i], c.y[i]);
        if (beyond.has(key(CELL[0], CELL[1]))) fill.ants++;
      }
      for (const b of c.brood.items) if (b.held < 0 && beyond.has(key(b.x, b.y))) fill.brood++;
      return;
    }
    // Every side still joined: the fill has joined the pieces of ground that lay between them.
    let big = 0;
    for (const [gx, gy] of ground) {
      const seen = new Set<string>([key(x, y), key(gx, gy)]); // never back through the filled cell
      const queue: [number, number][] = [[gx, gy]];
      for (let k = 0; k < queue.length && queue.length < LOOP_MIN; k++) {
        const [qx, qy] = queue[k]!;
        for (let d = 0; d < 6; d++) {
          const tx = nx(qx, qy, d);
          const ty = ny(qy, d);
          if (seen.has(key(tx, ty)) || open(tx, ty)) continue;
          seen.add(key(tx, ty));
          queue.push([tx, ty]);
        }
      }
      if (queue.length >= LOOP_MIN) big++;
    }
    if (big < 2) return void fill.narrow++;
    fill.loop++;
    fill.loops += big - 1;
  };
  /**
   * New fills since the last tick. Every fill is an ant's (dig.ts backfill), made from the cell beside it, and the ant may
   * step once more in the same tick: so when the colony's fill counters move, the cells within two steps of each ant
   * underground are read for a fill made since the last tick. One whose ant has gone by then (it died in the same tick) is
   * counted in `fillMissed` and never placed later: only this tick's fills are read (a colony's clock moves on before its
   * ants act, so a fill carries the time of the tick it was made in).
   */
  const noteFills = (game: Game) => {
    const c = game.colonies[colony];
    if (!c) return;
    const count = c.soilFilled + c.looseFilled;
    const since = fill.last;
    fill.last = c.time; // a fill carries its colony's clock (dig.ts backfill)
    if (count === fill.seen) return;
    const map = curtainOf(game, c);
    let found = 0;
    const look = (tx: number, ty: number) => {
      if (ty < CRUST || rockAt(map, tx, ty) === OPEN) return;
      const at = map.filledAt.get(tx, ty);
      if (!(at > Math.fround(since))) return; // not filled, or filled before this tick (the layer holds 32-bit times)
      const k = cellKey(tx, ty);
      const was = fills.get(k);
      if (was?.at === at) return;
      if (was) fill.redug++; // filled, dug out and filled again
      fills.set(k, { x: tx, y: ty, at });
      found++;
      fill.events++;
      closed(c, map, tx, ty);
    };
    for (let i = 0; i < c.n; i++) {
      if (!c.alive[i] || c.layer[i] !== CURTAIN) continue;
      cellOf(c.x[i], c.y[i]);
      const ax = CELL[0];
      const ay = CELL[1];
      for (let d = 0; d < 6; d++) {
        const tx = nx(ax, ay, d);
        const ty = ny(ay, d);
        look(tx, ty);
        for (let e = 0; e < 6; e++) look(nx(tx, ty, e), ny(ty, e));
      }
    }
    fill.missed += Math.max(0, count - fill.seen - found);
    fill.seen = count;
  };
  /**
   * The fills as measures: standing ones are still soil with that fill's time on them; an open one was dug out again.
   * `fillStandingShare` is the field studies' figure, soil left below ground over all the soil ever taken out for the nest:
   * standing fills over the nest's open cells (the nest the colony started with among them) plus the standing fills. A cell
   * dug, filled and dug again is one open cell there, where `fillEventShare` (fills over `soilDug`) counts it dug twice.
   */
  const filled = (game: Game, c: Colony): Record<string, number> => {
    const map = curtainOf(game, c);
    let standing = 0;
    let open = 0;
    for (const f of fills.values()) {
      if (rockAt(map, f.x, f.y) === OPEN) open++;
      else if (map.filledAt.get(f.x, f.y) === f.at) standing++;
    }
    const hours = game.time / 3600;
    const hole = holeOf(c);
    const nest = hole ? nestCells(map, hole).size : 0;
    return {
      fillEvents: fill.events,
      fillEventShare: c.soilDug > 0 ? fill.events / c.soilDug : NaN,
      fillStanding: standing,
      fillStandingShare: c.soilDug > 0 ? standing / (nest + standing) : NaN,
      fillRedug: fill.redug + open,
      fillsEnd: fill.end,
      fillsNarrow: fill.narrow,
      fillsLoop: fill.loop,
      loopsClosed: fill.loops,
      loopsClosedPerHour: hours > 0 ? fill.loops / hours : NaN,
      fillsCut: fill.cut,
      fillsPocket: fill.pocket,
      strandedAnts: fill.ants,
      strandedBrood: fill.brood,
      strandedFood: fill.food,
      strandedChamberCells: fill.chamber,
      fillMissed: fill.missed,
      looseFilled: c.looseFilled,
    };
  };
  const walk = (game: Game) => {
    const c = game.colonies[colony];
    if (!c) return;
    if (!w || w.gen.length < c.n) w = grow(c.n);
    for (let i = 0; i < c.n; i++) {
      // A cell is used until the ant leaves it: on leaving (or dying, or going up) the cell it stood in is noted once more.
      if (!c.alive[i] || c.layer[i] !== CURTAIN) {
        if (w.walked[i] >= 0) usedAt.set(w.walked[i], game.time);
        w.walked[i] = -1;
        continue;
      }
      cellOf(c.x[i], c.y[i]);
      const k = cellKey(CELL[0], CELL[1]);
      if (k === w.walked[i]) continue;
      if (w.walked[i] >= 0) usedAt.set(w.walked[i], game.time);
      w.walked[i] = k;
      usedAt.set(k, game.time);
    }
  };
  /**
   * Idle tunnel cells and chambers: joined to the hole, and no ant in them for IDLE_AFTER. An ant standing in a cell now
   * uses it, so a read notes those cells in `usedAt`: it writes to the probe (never to the game).
   */
  const idle = (game: Game, c: Colony): Record<string, number> => {
    const map = curtainOf(game, c);
    const hole = holeOf(c);
    const ch = map.chambers;
    if (!hole || !ch) return {};
    for (let i = 0; i < c.n; i++) {
      if (!c.alive[i] || c.layer[i] !== CURTAIN) continue;
      cellOf(c.x[i], c.y[i]);
      usedAt.set(cellKey(CELL[0], CELL[1]), game.time);
    }
    const since = game.time - IDLE_AFTER;
    let tunnel = 0;
    let idleTunnel = 0;
    const usedChamber = new Set<number>();
    for (const k of nestCells(map, hole).keys()) {
      const [x, y] = k.split(",").map(Number) as [number, number];
      const used = (usedAt.get(cellKey(x, y)) ?? -Infinity) > since;
      const id = ch.at(x, y);
      if (id >= 0) {
        if (used) usedChamber.add(id);
        continue;
      }
      tunnel++;
      if (!used) idleTunnel++;
    }
    const mine = ch.list.filter((k) => k.colony === c.params.nest && k.cells > 0);
    return {
      idleTunnelCells: idleTunnel,
      idleTunnelShare: tunnel > 0 ? idleTunnel / tunnel : NaN,
      idleChambers: mine.filter((k) => !usedChamber.has(k.id)).length,
    };
  };
  return {
    tick(game) {
      walk(game);
      noteFills(game);
      if (game.time < next) return;
      next = game.time + SAMPLE;
      const c = game.colonies[colony];
      if (!c) return;
      if (!w || w.gen.length < c.n) w = grow(c.n);
      const t = game.time;
      let soilHeld = 0;
      let foodHeld = 0;
      let still = 0;
      let under = 0;
      for (let i = 0; i < c.n; i++) {
        if (!c.alive[i] || w.gen[i] !== c.gen[i]) {
          // A new ant in the slot (or none): what was watched there is forgotten, not counted as a load ended.
          w.gen[i] = c.gen[i];
          w.soilFrom[i] = NaN;
          w.foodFrom[i] = NaN;
          w.cell[i] = -1;
          if (!c.alive[i]) continue;
        }
        const soil = c.pellet[i] > 0 && !c.corpse[i];
        if (soil && Number.isNaN(w.soilFrom[i])) w.soilFrom[i] = t;
        else if (!soil && !Number.isNaN(w.soilFrom[i])) {
          soilTrips.push(t - w.soilFrom[i]);
          w.soilFrom[i] = NaN;
        }
        if (soil && t - w.soilFrom[i] > STUCK_AFTER) soilHeld++;
        const below = c.layer[i] === CURTAIN;
        const food = c.carrying[i] > 0 && below;
        if (food && Number.isNaN(w.foodFrom[i])) w.foodFrom[i] = t;
        else if (!food && !Number.isNaN(w.foodFrom[i])) {
          foodTrips.push(t - w.foodFrom[i]);
          w.foodFrom[i] = NaN;
        }
        if (food && t - w.foodFrom[i] > STUCK_AFTER) foodHeld++;
        if (!below) {
          w.cell[i] = -1;
          continue;
        }
        under++;
        cellOf(c.x[i], c.y[i]);
        if (CELL[0] !== w.cell[i] || CELL[1] !== w.cellY[i]) {
          w.cell[i] = CELL[0];
          w.cellY[i] = CELL[1];
          w.since[i] = t;
        } else if (t - w.since[i] >= STILL_AFTER) still++;
      }
      soilHeldMax = Math.max(soilHeldMax, soilHeld);
      foodHeldMax = Math.max(foodHeldMax, foodHeld);
      if (under > 0) {
        stillSum += still / under;
        stillN++;
      }
    },
    read(game) {
      const c = game.colonies[colony]!;
      const over = (xs: number[]) => (xs.length ? xs.filter((d) => d > STUCK_AFTER).length / xs.length : NaN);
      return {
        soilLoads: soilTrips.length,
        soilLoadP50: quantile(soilTrips, 0.5),
        soilLoadP90: quantile(soilTrips, 0.9),
        soilLoadsOver120: over(soilTrips),
        soilHeldMax,
        foodLoads: foodTrips.length,
        foodLoadP50: quantile(foodTrips, 0.5),
        foodLoadP90: quantile(foodTrips, 0.9),
        foodLoadsOver120: over(foodTrips),
        foodHeldMax,
        stillShare: stillN ? stillSum / stillN : NaN,
        ageDepthR: ageDepth(c),
        ...idle(game, c),
        ...filled(game, c),
        population: c.population,
        brood: c.brood.size,
        births: c.births,
        losses: c.losses,
        stored: c.stored,
        larder: c.larder,
        soilDug: c.soilDug,
        soilOut: c.soilOut,
        soilFilled: c.soilFilled,
      };
    },
    summary(game) {
      return this.read(game);
    },
  };
}

/** Zoning: Pearson's r between age and depth over the colony's ants underground (Tschinkel: the young sit deep, so below 0). */
export function ageDepth(c: Colony): number {
  const ages: number[] = [];
  const depths: number[] = [];
  for (let i = 0; i < c.n; i++) {
    if (!c.alive[i] || c.layer[i] !== CURTAIN) continue;
    cellOf(c.x[i], c.y[i]);
    ages.push(c.age[i]);
    depths.push(CELL[1] - CRUST);
  }
  return correlation(ages, depths);
}

/**
 * The mound on the plane round the colony's hole (S4, PRD §103): cells with spoil, the farthest one from the hole, its mean
 * distance and the tallest heap. Read only; 0 where the map has no plane mound.
 */
export function moundShape(game: Game, c: Colony): Record<string, number> {
  const spoil = game.map.spoil;
  const h = c.holeCells[c.params.nest];
  if (!spoil || !h) return { moundCells: 0, moundR: 0, moundMean: 0, moundMax: 0 };
  let cells = 0;
  let far = 0;
  let sum = 0;
  let top = 0;
  const reach = 70;
  for (let y = h.py - reach; y <= h.py + reach; y++)
    for (let x = h.px - reach; x <= h.px + reach; x++) {
      const v = spoil.get(x, y);
      if (v <= 0) continue;
      const d = hexDistance(x, y, h.px, h.py);
      cells++;
      sum += d;
      far = Math.max(far, d);
      top = Math.max(top, v);
    }
  return { moundCells: cells, moundR: far, moundMean: cells ? sum / cells : 0, moundMax: top };
}

/** One moment of a lab run: its time and every measure. */
export interface NestSnapshot {
  minute: number;
  metrics: Record<string, number>;
}

/** Every measure now: the architecture, the probe's behaviour and counters, the scripted reads per sim minute. */
export function nestSnapshot(game: Game, probe: NestProbe, colony = 0): NestSnapshot {
  const c = game.colonies[colony]!;
  const metrics: Record<string, number> = { ...nestArchitecture(game, c), ...moundShape(game, c), ...probe.read(game) };
  const minutes = Math.max(1e-9, game.time / 60);
  let scripted = 0;
  for (const [k, v] of Object.entries(c.scriptedReads)) {
    metrics[`scripted.${k}`] = v / minutes;
    scripted += v;
  }
  metrics.scriptedPerMin = scripted / minutes;
  return { minute: Math.round(game.time / 6) / 10, metrics };
}

// ---------------------------------------------------------------- the scorecard

/** A scored measure: pass inside [lo, hi], near inside [nearLo, nearHi], else fail; why, and the source. */
export interface NestTarget {
  metric: string;
  lo: number;
  hi: number;
  nearLo: number;
  nearHi: number;
  why: string;
  source: string;
}

/**
 * The bands the lab scores (docs/nest-lab.md §Targets). Literature bands are signs and ratios, not the sim's absolute sizes;
 * the bug bands are the beads' own bars. Everything else is reported, not scored.
 */
export const NEST_TARGETS: readonly NestTarget[] = [
  {
    metric: "areaDepthR",
    lo: -1,
    hi: -0.2,
    nearLo: -1,
    nearHi: 0,
    why: "chambers largest near the top, smaller with depth",
    source: "Tschinkel 2004, J. Insect Sci. 4:21 (PMC528881); docs/nest-and-home.md",
  },
  {
    metric: "gapDepthR",
    lo: 0.2,
    hi: 1,
    nearLo: 0,
    nearHi: 1,
    why: "the vertical gap between stacked chambers grows with depth",
    source: "Tschinkel 2004 (PMC528881)",
  },
  {
    metric: "topHeavy",
    lo: 0.5,
    hi: 1,
    nearLo: 0.4,
    nearHi: 1,
    why: "most chamber area in the upper half of the nest",
    source: 'proxy for "largest near the top" (Tschinkel 2004, PMC528881); the 0.5 is ours, not the paper\'s',
  },
  {
    metric: "stacked",
    lo: 3,
    hi: Infinity,
    nearLo: 2,
    nearHi: Infinity,
    why: "chambers stacked down a shaft (shish-kebab)",
    source: "proxy for the shaft-and-chambers unit (Tschinkel 2018, Myrmecol. News); the count of 3 is ja-stk's bar, not the paper's",
  },
  {
    metric: "ageDepthR",
    lo: -1,
    hi: -0.1,
    nearLo: -1,
    nearHi: 0,
    why: "the young deep, the old near the top",
    source: "Tschinkel 2004 (PMC528881); ja-zamh",
  },
  {
    metric: "soilHeldMax",
    lo: 0,
    hi: 0,
    nearLo: 0,
    nearHi: 2,
    why: "no soil carrier holds its pellet past 120 s",
    source: "ja-k4k.15.8",
  },
  {
    metric: "soilLoadsOver120",
    lo: 0,
    hi: 0.05,
    nearLo: 0,
    nearHi: 0.15,
    why: "soil loads out within 120 s",
    source: "ja-cwu (about 15 % of trips over 120 s, 2026-11)",
  },
  {
    metric: "foodLoadsOver120",
    lo: 0,
    hi: 0.05,
    nearLo: 0,
    nearHi: 0.15,
    why: "food carried underground delivered within 120 s",
    source: "ja-cwu, ja-3po",
  },
  {
    metric: "fillStandingShare",
    lo: 0,
    hi: 0.17,
    nearLo: 0,
    nearHi: 0.25,
    why: "soil put back and still there, over all the soil taken out for the nest: no more than the most found standing in a field nest (a ceiling, not a goal)",
    source: "Tschinkel & Seal 2016 (17 %); Tschinkel, Rink & Kwapich 2015 (about 1 % as backfill); docs/nest-restructuring.md",
  },
  {
    metric: "fillsCut",
    lo: 0,
    hi: 0,
    nearLo: 0,
    nearHi: 0,
    why: "no fill cuts open cells off from the hole (the stranding guard)",
    source: "ja-ksqx.9.2; docs/nest-restructuring.md",
  },
];

export type Verdict = "pass" | "near" | "fail" | "n/a";

/** One measure's verdict against its target. */
export function verdict(t: NestTarget, v: number | undefined): Verdict {
  if (v === undefined || Number.isNaN(v)) return "n/a";
  if (v >= t.lo && v <= t.hi) return "pass";
  if (v >= t.nearLo && v <= t.nearHi) return "near";
  return "fail";
}

// ---------------------------------------------------------------- the founding assay

/**
 * The founding assay (ja-ksqx.6.8, docs/sensed-digging.md §1): a colony that starts as a queen and `FOUNDING_WORKERS` workers
 * in the founding shaft and royal chamber, on the lab's plane with room to grow (`FOUNDING_CAP` times its start). It asks
 * whether the nest digs its first chambers and the colony grows from nothing, the case a count of nestmates met underground
 * cannot see. The pass line is calibrated on today's scripted founding (seeds 1-5, 30 sim-minutes: population 25-80 at minute
 * 10, chambers beyond the royal one 6-11 at minute 30, none at minute 10), kept where today passes on every seed, so a
 * sensed rule is held to what the game does now and no more: design numbers, not the literature's. The line is loose on
 * purpose: a floor against a colony that stalls or never digs, not today's speed (today it is 5-16x at minute 10, so the 2x
 * can't fail on today's code). It does not say WHEN the first chamber is dug nor at how many ants: today the first extra
 * chamber comes at minute 16-22 with 196-200 ants (the cap is 200), so a rule that waits for a crowd passes. The founding
 * table prints `firstChamberMinute` and the ants then, for the owner to hold a sensed rule to.
 */
export const FOUNDING_WORKERS = 5;
export const FOUNDING_CAP = 40;
/** population at minute `popMinute` at least this many times the start, and `chambersBeyondRoyal` or more chambers by `chamberMinute` */
export const FOUNDING_LINE = { popMinute: 10, popTimes: 2, chamberMinute: 30, chambersBeyondRoyal: 1 } as const;

export interface FoundingVerdict {
  /** population at the line's minute, over the start */
  popTimes: number;
  /** chambers besides the royal one at the line's minute (chambers counts the royal one) */
  chambersBeyondRoyal: number;
  /** the first snapshot minute with a chamber beyond the royal one, and the ants then (NaN: none yet); as fine as the run's `every` */
  firstChamberMinute: number;
  antsAtFirstChamber: number;
  grew: boolean;
  dug: boolean;
  pass: boolean;
}

/** One founding run against `FOUNDING_LINE`: its snapshots at the line's minutes (the run must reach them). */
export function foundingVerdict(snapshots: NestSnapshot[], workers: number): FoundingVerdict {
  const at = (m: number) => snapshots.find((s) => Math.abs(s.minute - m) < 0.05)?.metrics;
  const pop = at(FOUNDING_LINE.popMinute)?.population;
  const ch = at(FOUNDING_LINE.chamberMinute)?.chambers;
  const popTimes = pop === undefined ? NaN : pop / Math.max(1, workers);
  const beyond = ch === undefined ? NaN : ch - 1;
  const grew = popTimes >= FOUNDING_LINE.popTimes;
  const dug = beyond >= FOUNDING_LINE.chambersBeyondRoyal;
  const first = snapshots.find((s) => (s.metrics.chambers ?? 0) > 1);
  return {
    popTimes,
    chambersBeyondRoyal: beyond,
    firstChamberMinute: first ? first.minute : NaN,
    antsAtFirstChamber: first ? (first.metrics.population ?? NaN) : NaN,
    grew,
    dug,
    pass: grew && dug,
  };
}

// ---------------------------------------------------------------- the cast

/**
 * The dug nest as a picture: one character per cell of the curtain over the nest's columns, from the ground line down
 * past its deepest cell. `s` soil, `k` rock, `o` open (tunnel), and chamber cells by role: `R` royal, `B` brood, `S`
 * store, `E` reception (the entrance chamber), `M` midden, `C` none yet.
 */
export interface NestCast {
  /** curtain column and row of the first cell */
  x0: number;
  y0: number;
  w: number;
  h: number;
  /** the hole's column */
  hole: number;
  /** w × h characters, row by row */
  cells: string;
}

const ROLE_CHAR: Record<string, string> = { royal: "R", brood: "B", store: "S", reception: "E", midden: "M", none: "C" };

/** The first colony's nest as a cast: columns `margin` beyond the dug extent each side, rows to 4 below its deepest cell. */
export function nestCast(game: Game, c: Colony = game.colonies[0]!, margin = 4): NestCast {
  const map = curtainOf(game, c);
  const hole = holeOf(c) ?? { col: map.x0 + Math.floor(map.size.w / 2), row: CRUST };
  const dist = nestCells(map, hole);
  let x0 = hole.col;
  let x1 = hole.col;
  let y1 = CRUST;
  for (const k of dist.keys()) {
    const [x, y] = k.split(",").map(Number) as [number, number];
    x0 = Math.min(x0, x);
    x1 = Math.max(x1, x);
    y1 = Math.max(y1, y);
  }
  x0 = Math.max(map.x0, x0 - margin);
  x1 = Math.min(map.x0 + map.size.w - 1, x1 + margin);
  y1 = Math.min(map.size.h - 1, y1 + 4);
  const y0 = CRUST;
  const ch = map.chambers;
  let cells = "";
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      const id = ch ? ch.at(x, y) : -1;
      const r = rockAt(map, x, y);
      if (id >= 0 && r === OPEN) cells += ROLE_CHAR[ch!.list[id]!.role] ?? "C";
      else if (r === OPEN) cells += "o";
      else if (r === ROCK) cells += "k";
      else cells += "s";
    }
  return { x0, y0, w: x1 - x0 + 1, h: y1 - y0 + 1, hole: hole.col, cells };
}

/**
 * A cast as text, two rows a character (the upper and lower halves of a block), so a cell is about as wide as it is tall in a
 * monospaced font: █ ▀ ▄ for open ground, a chamber's letter where either half is a chamber, ░ for rock, blank for soil. A
 * ruler above marks the hole (v) and every 10 columns.
 */
export function castText(cast: NestCast): string {
  const at = (x: number, y: number) => (y < cast.h ? cast.cells[y * cast.w + x]! : "s");
  const lines: string[] = [];
  let ruler = "";
  for (let x = 0; x < cast.w; x++) ruler += cast.x0 + x === cast.hole ? "v" : (cast.x0 + x - cast.hole) % 10 === 0 ? "+" : "─";
  lines.push(ruler);
  for (let y = 0; y < cast.h; y += 2) {
    let line = "";
    for (let x = 0; x < cast.w; x++) {
      const a = at(x, y);
      const b = at(x, y + 1);
      const role = /[A-Z]/.test(a) ? a : /[A-Z]/.test(b) ? b : "";
      if (role) line += role;
      else if (a === "o" && b === "o") line += "█";
      else if (a === "o") line += "▀";
      else if (b === "o") line += "▄";
      else if (a === "k" || b === "k") line += "░";
      else line += " ";
    }
    lines.push(line.replace(/\s+$/, ""));
  }
  return lines.join("\n");
}

/** RGB of each cast character. */
const RGB: Record<string, [number, number, number]> = {
  s: [176, 138, 96],
  k: [120, 120, 124],
  o: [40, 28, 20],
  R: [196, 64, 160],
  B: [232, 196, 72],
  S: [72, 160, 88],
  E: [80, 144, 224],
  M: [140, 90, 60],
  C: [210, 120, 60],
};

/** A cast as RGBA pixels, `scale` pixels a cell, odd rows shifted half a cell (the hex grid's offset rows). */
export function castPixels(cast: NestCast, scale = 4): { width: number; height: number; data: Uint8Array } {
  const width = (cast.w + 1) * scale;
  const height = cast.h * scale;
  const data = new Uint8Array(width * height * 4);
  for (let p = 0; p < width * height; p++) data.set([236, 228, 214, 255], p * 4);
  const shift = Math.floor(scale / 2);
  for (let y = 0; y < cast.h; y++)
    for (let x = 0; x < cast.w; x++) {
      const [r, g, b] = RGB[cast.cells[y * cast.w + x]!] ?? RGB.s!;
      const px0 = x * scale + (((cast.y0 + y) & 1) === 1 ? shift : 0);
      for (let dy = 0; dy < scale; dy++)
        for (let dx = 0; dx < scale; dx++) data.set([r, g, b, 255], ((y * scale + dy) * width + px0 + dx) * 4);
    }
  // The hole: a dark mark above its column.
  const hx = (cast.hole - cast.x0) * scale;
  for (let dy = 0; dy < Math.min(scale, height); dy++)
    for (let dx = 0; dx < scale; dx++) if (hx + dx >= 0 && hx + dx < width) data.set([0, 0, 0, 255], (dy * width + hx + dx) * 4);
  return { width, height, data };
}
