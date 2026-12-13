import { test } from "node:test";
import assert from "node:assert/strict";
import { centreX, centreY, hexDistance, nx, ny } from "../../hex.ts";
import { CURTAIN, PLANE } from "../../colony.ts";
import { digCell, fillCell, OPEN, openCell } from "../../world.ts";
import { nestLabGame } from "../../nestLab.ts";
import { NEST_TARGETS, nestArchitecture, nestCells, nestProbe, verdict, type NestProbe } from "../../nestMetrics.ts";
import type { Game } from "../../game.ts";

// The lab's fill measures (nestMetrics.ts nestProbe; R0 of docs/nest-restructuring.md, PRD §110) on nests dug and filled by
// hand: each fill must read as what it closed. The game is not ticked; a fill is made as dig.ts makes one (fillCell at the
// game's time, the colony's counter moved) with an ant beside it. Mutations checked when written, each failing a test here: reading only the cells
// beside an ant (the fill two steps off is missed); LOOP_MIN − 1 in the island search (the 5-cell island reads as a loop);
// a cut tallied without the search beyond it (the stranded ant and food are not found); re-dug counted without the cells
// open now; the brood count dropped, and every brood item counted; the chamber-cell count dropped; a cut wherever any side
// is lost (the pocket fill reads as a second cut); a fill of any age placed (the missed fill is placed a tick late); an ant on
// any layer counted beyond a cut; brood in an ant's jaws counted; only the last piece of ground looked at, and the smallest
// piece deciding (the junction fill reads as a narrowing).

const royal = (g: Game) => g.world.curtain.chambers!.list.find((c) => c.colony === 0 && c.role === "royal")!;

function open(g: Game, x: number, y: number): void {
  const map = g.world.curtain;
  map.rock.set(x, y, OPEN);
  map.chambers!.changed(x, y, openCell(map));
}

/** A lab game with `workers` ants, a tunnel dug `n` cells east out of the royal chamber's middle row, and a probe. */
function dug(n: number, workers = 1) {
  const g = nestLabGame({ seed: 1, workers, minutes: 1 });
  const c = g.colonies[0]!;
  const r = royal(g);
  const row = Math.round(r.sumY / r.cells);
  let east = r.x0;
  for (let x = r.x0; x <= r.x1; x++) if (g.world.curtain.chambers!.at(x, row) === r.id) east = x;
  const xs: number[] = [];
  for (let x = east + 1; xs.length < n; x++) {
    open(g, x, row);
    xs.push(x);
  }
  const probe = nestProbe();
  const at = (i: number, x: number, y: number) => {
    c.layer[i] = CURTAIN;
    c.x[i] = centreX(x, y);
    c.y[i] = centreY(y);
  };
  let t = 0;
  const tick = () => {
    g.time = c.time = t += 0.5; // the colony's clock is the game's (colony 0), and a fill carries the colony's
    probe.tick(g, 0.5);
  };
  /** Fill (x, y) as a carrier's backfill does: in a new tick, at that tick's time. `seen` false: no probe tick after it. */
  const fill = (x: number, y: number, seen = true) => {
    g.time = c.time = t += 0.5; // the colony's clock is the game's (colony 0), and a fill carries the colony's
    assert.ok(fillCell(g.world.curtain, x, y, g.time), `filled ${x},${y}`);
    c.soilFilled++;
    if (seen) probe.tick(g, 0.5);
  };
  c.soilDug = 10;
  tick();
  return { g, c, r, row, xs, probe, at, tick, fill };
}

const read = (g: Game, probe: NestProbe) => probe.read(g) as Record<string, number>;

test("a fill at a tunnel's end is a dead end closed and stands; dug out again it is re-dug, not standing", () => {
  const { g, xs, row, probe, at, tick, fill } = dug(4);
  at(0, xs[2]!, row);
  fill(xs[3]!, row);
  let m = read(g, probe);
  assert.deepEqual(
    [m.fillEvents, m.fillsEnd, m.fillsNarrow, m.fillsLoop, m.fillsCut, m.fillMissed],
    [1, 1, 0, 0, 0, 0],
    "one fill, of a dead end",
  );
  assert.equal(m.fillStanding, 1);
  const nest = nestCells(g.world.curtain, g.colonies[0]!.holeCells[0]!).size;
  assert.equal(m.fillStandingShare, 1 / (nest + 1), "one cell standing of all the soil taken out: the open nest and the fill");
  assert.equal(m.fillEventShare, 0.1, "one fill of ten cells dug");
  assert.equal(m.fillRedug, 0);
  digCell(g.world.curtain, xs[3]!, row, g.time);
  tick();
  m = read(g, probe);
  assert.deepEqual([m.fillStanding, m.fillRedug, m.fillEvents], [0, 1, 1], "dug out: no longer standing");
  fill(xs[3]!, row);
  m = read(g, probe);
  assert.deepEqual([m.fillStanding, m.fillRedug, m.fillEvents], [1, 1, 2], "filled again: two fills, one standing, re-dug once");
});

test("a fill is found when its carrier has stepped one cell on in the same tick", () => {
  const { g, xs, row, probe, at, fill } = dug(4);
  at(0, xs[1]!, row); // two steps from the fill
  fill(xs[3]!, row);
  const m = read(g, probe);
  assert.deepEqual([m.fillEvents, m.fillMissed], [1, 0]);
});

test("a fill with no ant near it is counted as missed, not placed", () => {
  const { g, c, r, xs, row, probe, at, fill } = dug(6);
  at(0, r.x0, r.floorRow);
  assert.ok(hexDistance(r.x0, r.floorRow, xs[5]!, row) > 2);
  fill(xs[5]!, row);
  const m = read(g, probe);
  assert.deepEqual([m.fillEvents, m.fillMissed, c.soilFilled], [0, 1, 1]);
});

test("a fill in a corridor with an ant, brood, food and a chamber cell beyond it is a cut, and they are stranded", () => {
  const { g, c, xs, row, probe, at, fill } = dug(6, 3);
  const map = g.world.curtain;
  at(0, xs[1]!, row);
  at(1, xs[5]!, row);
  at(2, xs[5]!, row);
  c.layer[2] = PLANE; // above ground, over the far end: not stranded
  c.brood.add(xs[4]!, row, -1).held = 1; // in an ant's jaws: counted with its ant, not as brood
  map.food.set(xs[4]!, row, 3);
  c.brood.add(xs[3]!, row, -1);
  c.brood.add(xs[0]!, row, -1); // on the near side: not stranded
  const store = map.chambers!.add(0, row, "store");
  map.chambers!.claim(store.id, xs[5]!, row, openCell(map));
  fill(xs[2]!, row);
  const m = read(g, probe);
  assert.deepEqual([m.fillEvents, m.fillsCut, m.fillsEnd, m.fillsLoop, m.fillsPocket], [1, 1, 0, 0, 0]);
  assert.equal(m.strandedAnts, 1, "the ant at the far end");
  assert.equal(m.strandedFood, 1, "the cell with food");
  assert.equal(m.strandedBrood, 1, "the brood beyond the fill, not the one before it");
  assert.equal(m.strandedChamberCells, 1, "the store's one cell");
  const joined = nestCells(g.world.curtain, c.holeCells[0]!);
  assert.ok(joined.has(`${xs[1]},${row}`) && !joined.has(`${xs[5]},${row}`), "the near side is joined to the hole, the far side is not");
  const guard = NEST_TARGETS.find((t) => t.metric === "fillsCut")!;
  assert.equal(verdict(guard, m.fillsCut), "fail");
  assert.equal(verdict(guard, 0), "pass");
});

test("a fill made inside a part already cut off is a fill in a pocket: no new cut, nothing stranded twice", () => {
  const { g, xs, row, probe, at, fill } = dug(10, 3);
  at(0, xs[1]!, row);
  at(1, xs[5]!, row);
  at(2, xs[9]!, row);
  fill(xs[2]!, row);
  assert.deepEqual([read(g, probe).fillsCut, read(g, probe).strandedAnts], [1, 2]);
  fill(xs[7]!, row); // ant 1 and ant 2 are both within two steps of it; both sides were already cut off
  const m = read(g, probe);
  assert.deepEqual([m.fillEvents, m.fillsCut, m.fillsPocket, m.strandedAnts, m.fillsLoop], [2, 1, 1, 2, 0]);
});

test("a fill the probe missed is not placed in a later tick", () => {
  const { g, c, r, xs, row, probe, at, fill, tick } = dug(6);
  at(0, r.x0, r.floorRow);
  fill(xs[5]!, row); // no ant near: missed
  at(0, xs[3]!, row); // an ant comes by, and the counter moves again for a fill elsewhere, unplaced
  g.time += 0.5;
  c.soilFilled++;
  tick();
  const m = read(g, probe);
  assert.deepEqual([m.fillEvents, m.fillMissed], [0, 2]);
});

/** A ring of tunnel round an island of ground (its cells in a row, `n` long) under the royal chamber, joined to it by a shaft. */
function ringRound(g: Game, n: number): { cells: [number, number][]; island: [number, number][] } {
  const r = royal(g);
  const cx = Math.round((r.x0 + r.x1) / 2);
  const cy = r.floorRow + 5;
  const island: [number, number][] = [];
  for (let k = 0; k < n; k++) island.push([cx + k, cy]);
  return { cells: ringOf(g, island), island };
}

/** The ring itself: every cell beside the island opened, and a shaft from the royal chamber's floor down to its top row. */
function ringOf(g: Game, island: [number, number][]): [number, number][] {
  const r = royal(g);
  const cx = island[0]![0];
  const cy = island[0]![1];
  const inIsland = (x: number, y: number) => island.some(([ix, iy]) => ix === x && iy === y);
  const cells: [number, number][] = [];
  for (const [ix, iy] of island)
    for (let d = 0; d < 6; d++) {
      const x = nx(ix, iy, d);
      const y = ny(iy, d);
      if (inIsland(x, y) || cells.some(([px, py]) => px === x && py === y)) continue;
      open(g, x, y);
      cells.push([x, y]);
    }
  const top = cells.filter(([, y]) => y === cy - 1).sort((a, b) => Math.abs(a[0] - cx) - Math.abs(b[0] - cx))[0]!;
  for (let y = r.floorRow + 1; y < cy - 1; y++) open(g, top[0], y);
  return cells;
}

const loops = (g: Game) => nestArchitecture(g).loops;

for (const [n, what] of [
  [1, "narrow"],
  [2, "narrow"],
  [5, "narrow"],
  [6, "loop"],
] as const)
  test(`a fill in the ring round an island of ${n} cell${n > 1 ? "s" : ""} of ground is a ${what === "loop" ? "loop closed, as the lab's loops counts it" : "narrowing, not a loop"}`, () => {
    const { g, c, probe, at, fill, tick } = dug(1);
    const { cells } = ringRound(g, n);
    tick();
    const low = Math.max(...cells.map(([, y]) => y));
    const [fx, fy] = cells.find(([, y]) => y === low)!; // the ring's bottom row, away from the shaft
    const beside = cells.find(([x, y]) => hexDistance(x, y, fx, fy) === 1)!;
    assert.ok(nestCells(g.world.curtain, c.holeCells[0]!).has(`${fx},${fy}`), "the ring is joined to the hole");
    at(0, beside[0], beside[1]);
    const before = loops(g);
    fill(fx, fy);
    const m = read(g, probe);
    assert.deepEqual(
      [m.fillEvents, m.fillsNarrow, m.fillsLoop, m.fillsCut, m.fillsEnd],
      what === "loop" ? [1, 0, 1, 0, 0] : [1, 1, 0, 0, 0],
    );
    assert.equal(before - loops(g), m.loopsClosed, "the lab's loops fell by the loops read as closed");
    assert.equal(m.loopsClosed, what === "loop" ? 1 : 0);
    if (what === "loop") assert.equal(m.loopsClosedPerHour, 1 / (g.time / 3600));
  });

/**
 * A three-way junction: the cell below and right of a row island's last cell, with a second island on its right and the
 * wall below it. `second` is the second island's length along its row.
 */
function junction(g: Game, first: number, second: number) {
  const r = royal(g);
  const cx = Math.round((r.x0 + r.x1) / 2);
  const cy = r.floorRow + 5;
  const a: [number, number][] = [];
  for (let k = 0; k < first; k++) a.push([cx + k, cy]);
  const ring = ringOf(g, a);
  const last = a[a.length - 1]!;
  const east = (cells: [number, number][]) => cells.sort((p, q) => centreX(q[0], q[1]) - centreX(p[0], p[1]))[0]!;
  const f = east(ring.filter(([x, y]) => y === cy + 1 && hexDistance(x, y, last[0], last[1]) === 1));
  const b: [number, number][] = [];
  for (let k = 1; k <= second; k++) b.push([f[0] + k, f[1]]);
  for (const [bx, by] of b)
    for (let d = 0; d < 6; d++) {
      const x = nx(bx, by, d);
      const y = ny(by, d);
      if (b.some(([px, py]) => px === x && py === y)) continue;
      open(g, x, y);
    }
  for (const [bx, by] of b) fillCell(g.world.curtain, bx, by, -1); // the island itself is ground (ringOf may have opened it)
  return { f, west: [f[0] - 1, f[1]] as [number, number] };
}

for (const [second, closes] of [
  [1, 1],
  [6, 2],
] as const)
  test(`a fill at a junction between a 6-cell island, ${second === 1 ? "a 1-cell island" : "another"} and the wall closes ${closes === 1 ? "one loop" : "two loops, in one fill"}`, () => {
    const { g, probe, at, fill, tick } = dug(1);
    const { f, west } = junction(g, 6, second);
    tick();
    at(0, west[0], west[1]);
    const before = loops(g);
    fill(f[0], f[1]);
    const m = read(g, probe);
    assert.deepEqual([m.fillEvents, m.fillsNarrow, m.fillsLoop, m.fillsCut, m.fillsEnd], [1, 0, 1, 0, 0]);
    assert.equal(m.loopsClosed, closes);
    assert.equal(before - loops(g), closes, "as the lab's loops counts it");
  });

test("the standing-fill ceiling: 17 % passes, a quarter is near, more fails", () => {
  const t = NEST_TARGETS.find((x) => x.metric === "fillStandingShare")!;
  assert.deepEqual([verdict(t, 0.13), verdict(t, 0.17), verdict(t, 0.2), verdict(t, 0.3)], ["pass", "pass", "near", "fail"]);
});
