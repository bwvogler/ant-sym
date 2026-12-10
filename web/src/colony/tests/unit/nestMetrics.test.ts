import { test } from "node:test";
import assert from "node:assert/strict";
import { centreX, centreY, hexDistance, nx, ny } from "../../hex.ts";
import { STUCK_AFTER } from "../../harness.ts";
import { CURTAIN, PLANE } from "../../colony.ts";
import { CRUST } from "../../oneWorld.ts";
import { isSky, OPEN, openCell, rockAt } from "../../world.ts";
import { nestLabGame } from "../../nestLab.ts";
import {
  ageDepth,
  castText,
  correlation,
  FOUNDING_LINE,
  foundingVerdict,
  NEST_TARGETS,
  nestArchitecture,
  nestCast,
  nestCells,
  nestProbe,
  quantile,
  verdict,
  median,
} from "../../nestMetrics.ts";
import type { Game } from "../../game.ts";

// The nest lab's measures (nestMetrics.ts, PRD §98) on nests dug by hand into the lab's own world (nestLab.ts, its caves
// filled): a known shape must read as that shape. Mutations checked when written: dropping fillCaves leaves the fresh nest
// joined to caves (fresh-nest test fails); counting dead ends at the hole too; ringRuns ≥ 2 for a junction (every passage cell
// would be one); the ring at radius 1; each branching cell a junction (not their touching groups); the ring read without `near` (cells close by but not joined); the gap pairs read against the chamber below, not above; a loop counted where its island touches the box's edge.

/** A fresh lab game: 1 worker, seed 1. */
const fresh = (): Game => nestLabGame({ seed: 1, workers: 1, minutes: 1 });

/** Open cell (x, y) of the game's curtain (whatever it was), keeping the chamber table's floors right. */
function open(g: Game, x: number, y: number): void {
  const map = g.world.curtain;
  map.rock.set(x, y, OPEN);
  map.chambers!.changed(x, y, openCell(map));
}

/** A chamber of colony 0 with its floor on row `row`, columns x0 … x0 + n − 1, `rows` high (1 or CHAMBER_HEIGHT, 2). */
function chamber(g: Game, row: number, x0: number, n: number, rows = 1): void {
  const ch = g.world.curtain.chambers!;
  const c = ch.add(0, row, "store");
  for (let y = row; y > row - rows; y--)
    for (let x = x0; x < x0 + n; x++) {
      open(g, x, y);
      ch.claim(c.id, x, y, openCell(g.world.curtain));
    }
}

const royal = (g: Game) => g.world.curtain.chambers!.list.find((c) => c.colony === 0 && c.role === "royal")!;

test("a fresh lab nest is its shaft and royal chamber alone: one chamber, no dead ends, no loops, every open cell below ground joined to it", () => {
  const g = fresh();
  const a = nestArchitecture(g);
  assert.equal(a.chambers, 1);
  assert.equal(a.junctions, 0, "the shaft meeting its chamber is no junction");
  assert.equal(a.deadEnds, 0);
  assert.equal(a.loops, 0);
  assert.equal(a.unreached, 0);
  const map = g.world.curtain;
  let below = 0;
  for (let y = CRUST; y < map.size.h; y++)
    for (let x = map.x0; x < map.x0 + map.size.w; x++) if (rockAt(map, x, y) === OPEN && !isSky(map, x, y)) below++;
  assert.equal(a.nestCells, below, "the caves are filled: no open ground below the crust outside the nest");
});

test("a tunnel dug out of the royal chamber to a blind end is one dead end and its cells are tunnel", () => {
  const g = fresh();
  const before = nestArchitecture(g);
  const r = royal(g);
  // East out of the chamber's middle row, from its last cell there.
  const row = Math.round(r.sumY / r.cells);
  let east = r.x0;
  for (let x = r.x0; x <= r.x1; x++) if (g.world.curtain.chambers!.at(x, row) === r.id) east = x;
  for (let x = east + 1; x <= east + 5; x++) open(g, x, row);
  const a = nestArchitecture(g);
  assert.equal(a.deadEnds, 1);
  assert.equal(a.tunnelCells - (before.tunnelCells ?? 0), 5);
  assert.equal(a.junctions, before.junctions, "a passage is not a junction");
  assert.equal(a.maxDepth, before.maxDepth);
  // A branch down from its third cell: a junction there, and a second dead end.
  for (let y = row + 1; y <= row + 4; y++) open(g, east + 3, y);
  const b = nestArchitecture(g);
  assert.equal(b.junctions, a.junctions! + 1, "one branch point, however many cells it spans");
  assert.equal(b.deadEnds, 2);
});

test("a tunnel two cells wide has no junctions along it", () => {
  const g = fresh();
  const r = royal(g);
  const row = Math.round(r.sumY / r.cells);
  let east = r.x0;
  for (let x = r.x0; x <= r.x1; x++) if (g.world.curtain.chambers!.at(x, row) === r.id) east = x;
  const before = nestArchitecture(g).junctions;
  for (let x = east + 1; x <= east + 8; x++) for (const y of [row, row + 1]) open(g, x, y);
  assert.equal(nestArchitecture(g).junctions, before);
});

test("a ragged wide space dug out of the chamber's side has no junctions", () => {
  const g = fresh();
  const r = royal(g);
  const row = Math.round(r.sumY / r.cells);
  let east = r.x0;
  for (let x = r.x0; x <= r.x1; x++) if (g.world.curtain.chambers!.at(x, row) === r.id) east = x;
  const before = nestArchitecture(g).junctions;
  // Three rows of 9, their ends ragged: one cell more or less each row.
  for (const [dy, len] of [
    [-1, 8],
    [0, 10],
    [1, 7],
  ] as const)
    for (let x = east + 1; x <= east + len; x++) open(g, x, row + dy);
  assert.equal(nestArchitecture(g).junctions, before);
});

test("a wide tunnel and a narrow one a row below it, joined only at their far ends (a U), make no junction", () => {
  const g = fresh();
  const r = royal(g);
  const row = Math.round(r.sumY / r.cells);
  let east = r.x0;
  for (let x = r.x0; x <= r.x1; x++) if (g.world.curtain.chambers!.at(x, row) === r.id) east = x;
  const before = nestArchitecture(g).junctions;
  for (let x = east + 1; x <= east + 10; x++) for (const y of [row - 1, row]) open(g, x, y);
  for (let x = east + 4; x <= east + 10; x++) open(g, x, row + 2);
  open(g, east + 10, row + 1);
  const a = nestArchitecture(g);
  assert.equal(a.junctions, before, "the lower arm passes near the upper without meeting it");
  assert.equal(a.deadEnds, 1);
});

test("a ring of tunnel round an island of ground is a loop", () => {
  const g = fresh();
  const r = royal(g);
  const cx = Math.round((r.x0 + r.x1) / 2);
  const cy = r.floorRow + 6;
  for (let y = r.floorRow + 1; y <= cy - 2; y++) open(g, cx, y);
  for (let y = cy - 3; y <= cy + 3; y++) for (let x = cx - 4; x <= cx + 4; x++) if (hexDistance(cx, cy, x, y) === 2) open(g, x, y);
  // The way down must meet the ring: the ring's top row is cy − 2.
  assert.ok(
    [0, 1, 2, 3, 4, 5].some((d) => nestCells(g.world.curtain, { col: cx, row: cy - 2 }).has(`${nx(cx, cy - 2, d)},${ny(cy - 2, d)}`)),
  );
  const a = nestArchitecture(g);
  assert.equal(a.loops, 1);
  assert.equal(a.islands, 1, "one island of ground inside the ring");
  assert.equal(a.islandMedian, 7, "a cell and its six neighbours");
  assert.ok(a.tunnelCells < a.nestCells, "the royal chamber's cells are not tunnel");
  assert.equal(a.loopsPer100, 100 / a.tunnelCells, "loops per 100 tunnel cells, not per nest cell");
});

test("the island median is the middle value; an even count takes the mean of the middle two", () => {
  assert.equal(median([7]), 7);
  assert.equal(median([7, 1, 1]), 1);
  assert.equal(median([4, 1, 9, 2]), 3);
  assert.equal(median([10, 9, 2]), 9, "sorted as numbers, not as text");
  assert.ok(Number.isNaN(median([])));
});

test("chambers smaller with depth and stacked wider apart read as Tschinkel's profile; reversed, the signs flip", () => {
  const g = fresh();
  const r = royal(g);
  // Under the royal chamber: 8 cells 6 rows down, 6 cells 8 rows below that, 4 cells 12 below that.
  chamber(g, r.floorRow + 6, r.x0, 8);
  chamber(g, r.floorRow + 14, r.x0, 6);
  chamber(g, r.floorRow + 26, r.x0, 4);
  const a = nestArchitecture(g);
  assert.equal(a.chambers, 4);
  assert.equal(a.stacked, 4);
  assert.equal(a.unreached, 3, "dug by hand with no way to them");
  assert.ok(a.areaDepthR! < -0.5, `areaDepthR ${a.areaDepthR}`);
  assert.ok(a.gapDepthR! > 0.5, `gapDepthR ${a.gapDepthR}`);

  const h = fresh();
  const q = royal(h);
  // Growing with depth past the royal chamber's size, the gaps shrinking: 2 × 45, 2 × 55 and 2 × 60 cells at gaps 12, 8, 6.
  chamber(h, q.floorRow + 12, q.x0, 45, 2);
  chamber(h, q.floorRow + 20, q.x0, 55, 2);
  chamber(h, q.floorRow + 26, q.x0, 60, 2);
  const b = nestArchitecture(h);
  assert.ok(b.areaDepthR! > 0, `areaDepthR ${b.areaDepthR}`);
  assert.ok(b.gapDepthR! < 0, `gapDepthR ${b.gapDepthR}`);
});

test("the cast draws the royal chamber and marks the hole", () => {
  const g = fresh();
  const cast = nestCast(g);
  assert.equal(cast.cells.length, cast.w * cast.h);
  assert.ok(cast.cells.includes("R"));
  const text = castText(cast);
  assert.ok(text.split("\n")[0]!.includes("v"), "the ruler marks the hole");
  assert.ok(text.includes("R"));
});

test("correlation, quantile and the verdict bands", () => {
  assert.ok(Math.abs(correlation([1, 2, 3, 4], [2, 4, 6, 8]) - 1) < 1e-12);
  assert.ok(Math.abs(correlation([1, 2, 3, 4], [8, 6, 4, 2]) + 1) < 1e-12);
  assert.ok(Number.isNaN(correlation([1, 2], [1, 2])));
  assert.ok(Number.isNaN(correlation([1, 1, 1], [1, 2, 3])));
  assert.equal(quantile([5, 1, 3], 0.5), 3);
  const area = NEST_TARGETS.find((t) => t.metric === "areaDepthR")!;
  assert.equal(verdict(area, -0.5), "pass");
  assert.equal(verdict(area, -0.1), "near");
  assert.equal(verdict(area, 0.3), "fail");
  assert.equal(verdict(area, NaN), "n/a");
  const held = NEST_TARGETS.find((t) => t.metric === "soilHeldMax")!;
  assert.equal(verdict(held, 0), "pass");
  assert.equal(verdict(held, 2), "near");
  assert.equal(verdict(held, 3), "fail");
});

test("a ring of tunnel round a single cell of ground is no loop: an island under LOOP_MIN cells is a wide tunnel's ragged middle", () => {
  const g = fresh();
  const r = royal(g);
  const cx = Math.round((r.x0 + r.x1) / 2);
  const cy = r.floorRow + 6;
  for (let y = r.floorRow + 1; y <= cy - 2; y++) open(g, cx, y);
  for (let y = cy - 3; y <= cy + 3; y++) for (let x = cx - 4; x <= cx + 4; x++) if (hexDistance(cx, cy, x, y) === 1) open(g, x, y);
  const cells = nestCells(g.world.curtain, { col: g.colonies[0]!.holeCells[0]!.col, row: g.colonies[0]!.holeCells[0]!.row });
  assert.ok(cells.has(`${nx(cx, cy, 0)},${ny(cy, 0)}`), "the ring is joined to the nest");
  const a = nestArchitecture(g);
  assert.equal(a.loops, 0);
  assert.equal(a.loopsPer100, 0);
  assert.equal(a.islands, 1, "but it is an island of ground, of one cell");
  assert.equal(a.islandMedian, 1);
});

test("the probe times soil loads, counts those held past 120 s, and sees ants standing still underground", () => {
  const g = nestLabGame({ seed: 1, workers: 4, minutes: 1 });
  const c = g.colonies[0]!;
  const probe = nestProbe();
  // The game is not ticked: its ants stay where they were put, and time is set by hand, half a second a sample.
  for (let t = 0; t <= 200; t += 0.5) {
    g.time = t;
    c.pellet[0] = t >= 5 && t < 15 ? 1 : 0; // one load, ten seconds
    c.pellet[1] = t >= 10 ? 1 : 0; // a load carried on and on
    probe.tick(g, 0.5);
  }
  const m = probe.read(g);
  assert.equal(m.soilLoads, 1);
  assert.ok(Math.abs(m.soilLoadP50! - 10) <= 0.5, `p50 ${m.soilLoadP50}`);
  assert.equal(m.soilHeldMax, 1, `a pellet held past ${STUCK_AFTER} s`);
  assert.ok(m.stillShare! > 0.8, `ants on one cell for 20 s or more: ${m.stillShare}`);
});

test("zoning reads young ants deeper as a negative correlation of age with depth", () => {
  const g = nestLabGame({ seed: 1, workers: 4, minutes: 1 });
  const c = g.colonies[0]!;
  for (let i = 0; i < 4; i++) {
    c.age[i] = i * 100;
    c.y[i] = centreY(CRUST + 40 - 10 * i); // the older, the nearer the ground
    c.x[i] = centreX(c.holeCells[0]!.col, CRUST);
  }
  assert.ok(ageDepth(c) < -0.99, `young deep: ${ageDepth(c)}`);
  for (let i = 0; i < 4; i++) c.y[i] = centreY(CRUST + 10 * (i + 1));
  assert.ok(ageDepth(c) > 0.99, `old deep: ${ageDepth(c)}`);
});

test("foundingVerdict: grown twice over by minute 10 and a chamber beyond the royal one by minute 30, each read at its own minute", () => {
  const snap = (minute: number, population: number, chambers: number) => ({ minute, metrics: { population, chambers } });
  const ok = foundingVerdict([snap(10, 12, 1), snap(20, 40, 2), snap(30, 90, 4)], 5);
  assert.deepEqual(ok, {
    popTimes: 2.4,
    chambersBeyondRoyal: 3,
    firstChamberMinute: 20,
    antsAtFirstChamber: 40,
    grew: true,
    dug: true,
    pass: true,
  });
  // Grew but never dug past the royal chamber (chambers counts it): fails on digging, not growth.
  const noDig = foundingVerdict([snap(10, 12, 1), snap(30, 90, 1)], 5);
  assert.equal(noDig.grew, true);
  assert.equal(noDig.dug, false);
  assert.equal(noDig.pass, false);
  // Dug but under 2x at minute 10 (9 of 5 workers): the population line reads minute 10, not minute 30.
  const slow = foundingVerdict([snap(10, 9, 1), snap(30, 200, 5)], 5);
  assert.equal(slow.grew, false);
  assert.equal(slow.dug, true);
  assert.equal(slow.pass, false);
  // A run too short to reach the line's minutes passes nothing.
  const short = foundingVerdict([snap(1, 5, 1)], 5);
  assert.equal(short.pass, false);
  assert.ok(Number.isNaN(short.popTimes));
  assert.ok(Number.isNaN(short.firstChamberMinute), "no chamber yet: no minute");
  assert.equal(FOUNDING_LINE.popMinute, 10);
  assert.equal(FOUNDING_LINE.chamberMinute, 30);
});

// A kept nest (PRD §103). Mutations checked when written: the royal chamber counted as empty; a chamber with food counted
// empty; a wide cell at five open neighbours; cut-off cells counted with no reach limit (or none below, none west); the
// largest chamber as the smallest; an ant on the plane marking a curtain cell; a cell not noted when left; an idle cell judged by the first
// time an ant stood in it, not the last; the ant standing in a cell now not counted as using it.

/** A tunnel east out of the royal chamber's middle row, `n` cells: their columns and the row. */
function tunnelEast(g: Game, n: number): { xs: number[]; row: number } {
  const r = royal(g);
  const row = Math.round(r.sumY / r.cells);
  let east = r.x0;
  for (let x = r.x0; x <= r.x1; x++) if (g.world.curtain.chambers!.at(x, row) === r.id) east = x;
  const xs: number[] = [];
  for (let x = east + 1; x <= east + n; x++) {
    open(g, x, row);
    xs.push(x);
  }
  return { xs, row };
}

test("a chamber with nothing lying in it is empty, the queen's is not; food or brood in it makes it kept", () => {
  const g = fresh();
  const a0 = nestArchitecture(g);
  assert.equal(a0.emptyChambers, 0, "the royal chamber alone");
  assert.equal(a0.largestChamber, royal(g).cells);
  const { xs, row } = tunnelEast(g, 4);
  chamber(g, row, xs.at(-1)! + 1, 6);
  const a = nestArchitecture(g);
  assert.equal(a.emptyChambers, 1);
  assert.equal(a.largestChamber, Math.max(6, royal(g).cells), "the larger of the two");
  assert.ok(royal(g).cells !== 6);
  assert.ok(Math.abs(a.emptyChamberShare! - 6 / (6 + royal(g).cells)) < 1e-9, `share ${a.emptyChamberShare}`);
  const store = g.world.curtain.chambers!.list.find((c) => c.role === "store")!;
  store.food = 2;
  assert.equal(nestArchitecture(g).emptyChambers, 0, "food lies in it");
  store.food = 0;
  store.brood = 1;
  assert.equal(nestArchitecture(g).emptyChambers, 0, "brood lies in it");
});

test("a cell open on all six sides is wide; a tunnel, even two cells wide, has none", () => {
  const g = fresh();
  const before = nestArchitecture(g).wideCells!;
  const { xs: all, row } = tunnelEast(g, 9);
  const thin = nestArchitecture(g);
  assert.equal(thin.thickTunnelShare, 0, "a one-cell tunnel has no thick cell");
  assert.equal(thin.islands, 0);
  assert.ok(Number.isNaN(thin.islandMedian));
  const xs = all.slice(3); // clear of the royal chamber's own open rows
  for (const x of xs) open(g, x, row + 1);
  assert.equal(nestArchitecture(g).wideCells, before, "two rows: every cell has ground above or below");
  const two = nestArchitecture(g);
  assert.equal(two.thickTunnelShare, 9 / 24, "but a tunnel two cells wide is thick: its cells have four tunnel neighbours");
  for (const x of xs) open(g, x, row + 2);
  assert.equal(nestArchitecture(g).wideCells, before + 4, "three rows of six: the middle row's cells but its two ends are open all round");
  assert.equal(nestArchitecture(g).wideTunnelCells, 4, "and none of them is in a chamber");
  const ch = g.world.curtain.chambers!;
  const c = ch.add(0, row + 1, "store");
  ch.claim(c.id, xs[2]!, row + 1, openCell(g.world.curtain));
  assert.equal(nestArchitecture(g).wideTunnelCells, 3, "one of them claimed by a chamber");
  assert.equal(nestArchitecture(g).wideCells, before + 4);
});

test("a one-cell tunnel along a chamber's edge is not thick: only tunnel neighbours count (ja-ksqx.6.20)", () => {
  const g = fresh();
  const { xs: all, row } = tunnelEast(g, 9);
  const xs = all.slice(3); // clear of the royal chamber's own open rows
  const ch = g.world.curtain.chambers!;
  const c = ch.add(0, row + 1, "store");
  for (const x of xs) {
    open(g, x, row + 1);
    ch.claim(c.id, x, row + 1, openCell(g.world.curtain));
  }
  const a = nestArchitecture(g);
  assert.ok(a.tunnelCells > 0);
  assert.equal(a.thickTunnelShare, 0, "two tunnel neighbours and two chamber cells below: a passage, not a wide tunnel");
});

test("a fork is not thick: a tunnel cell with three open neighbours is a branch, four is width", () => {
  const g = fresh();
  const { xs, row } = tunnelEast(g, 9);
  open(g, xs[6]!, row + 1);
  assert.equal(nestArchitecture(g).thickTunnelShare, 0);
});

test("an open cell beside the nest that nothing joins to the hole is cut off; one far from the nest is not the nest's", () => {
  const g = fresh();
  assert.equal(nestArchitecture(g).cutOffCells, 0);
  const { xs, row } = tunnelEast(g, 3);
  open(g, xs.at(-1)! + 2, row); // one cell of ground between it and the tunnel's end
  assert.equal(nestArchitecture(g).cutOffCells, 1);
  open(g, xs.at(-1)! + 12, row);
  assert.equal(nestArchitecture(g).cutOffCells, 1, "beyond the reach: a cave, not the nest");
  // The reach is the same below the nest and to its west.
  const cells = [...nestCells(g.world.curtain, g.colonies[0]!.holeCells[0]!).keys()].map(
    (k) => k.split(",").map(Number) as [number, number],
  );
  const west = Math.min(...cells.map(([x]) => x));
  const deep = Math.max(...cells.map(([, y]) => y));
  const mid = cells.find(([x]) => x === west)![1];
  open(g, west - 2, mid);
  assert.equal(nestArchitecture(g).cutOffCells, 2, "two columns west of the nest");
  open(g, west + 1, deep + 2);
  assert.equal(nestArchitecture(g).cutOffCells, 3, "two rows under its deepest");
});

test("the probe reads a tunnel no ant has stood in for five minutes as idle, and one an ant stands in as used", () => {
  const g = nestLabGame({ seed: 1, workers: 1, minutes: 1 });
  const c = g.colonies[0]!;
  const { xs, row } = tunnelEast(g, 3);
  const r = royal(g);
  const probe = nestProbe();
  const at = (x: number, y: number) => {
    c.x[0] = centreX(x, y);
    c.y[0] = centreY(y);
  };
  const home = () => at(Math.round(r.sumX / r.cells), r.floorRow);
  const run = (from: number, to: number) => {
    for (let t = from; t <= to; t += 0.5) {
      g.time = t;
      probe.tick(g, 0.5);
    }
  };
  home();
  run(0, 10);
  const shaft = probe.read(g).idleTunnelCells!; // the shaft's cells and the new tunnel's: none walked yet
  assert.ok(shaft >= 3, `idle at the start ${shaft}`);
  at(xs[0]!, row);
  run(10.5, 20);
  home();
  run(20.5, 200);
  assert.equal(probe.read(g).idleTunnelCells, shaft - 1, "walked three minutes ago: still in use");
  at(xs[1]!, row);
  run(200.5, 210);
  home();
  run(210.5, 400);
  assert.equal(probe.read(g).idleTunnelCells, shaft - 1, "the first cell has gone idle, the second is in use");
  assert.equal(probe.read(g).idleChambers, 0, "the ant is in the royal chamber");
  at(xs[0]!, row);
  run(400.5, 410);
  home();
  run(410.5, 420);
  assert.equal(probe.read(g).idleTunnelCells, shaft - 2, "walked again: the first cell is in use by its last visit, not its first");
  // An ant on the plane whose coordinates fall on a curtain cell is not in that cell.
  at(xs[1]!, row);
  c.layer[0] = PLANE;
  run(420.5, 520);
  const up = probe.read(g);
  assert.equal(up.idleTunnelCells, shaft - 1, "the second cell, last walked at 210 s, is idle: the ant over it is on the plane");
  const tunnels = nestArchitecture(g).tunnelCells!;
  assert.equal(up.idleTunnelShare, up.idleTunnelCells! / tunnels);
  c.layer[0] = CURTAIN;
  home();
  run(520.5, 530);
  at(xs[2]!, row);
  g.time = 850;
  const m = probe.read(g);
  assert.equal(m.idleTunnelCells, shaft - 1, "the ant stands in the third cell now, unsampled: it is used");
  assert.equal(m.idleChambers, 1, "nobody in the royal chamber for five minutes");
});

test("a cell an ant stood in for a long while is in use until five minutes after it left, not after it entered", () => {
  const g = nestLabGame({ seed: 1, workers: 1, minutes: 1 });
  const c = g.colonies[0]!;
  const { xs, row } = tunnelEast(g, 3);
  const r = royal(g);
  const probe = nestProbe();
  const run = (from: number, to: number) => {
    for (let t = from; t <= to; t += 0.5) {
      g.time = t;
      probe.tick(g, 0.5);
    }
  };
  const home = () => {
    c.x[0] = centreX(Math.round(r.sumX / r.cells), r.floorRow);
    c.y[0] = centreY(r.floorRow);
  };
  home();
  const none = probe.read(g).idleTunnelCells!; // no tunnel cell walked yet (no read while the ant stands in one: a read notes it)
  c.x[0] = centreX(xs[0]!, row);
  c.y[0] = centreY(row);
  run(0, 290);
  home();
  run(290.5, 310);
  assert.equal(probe.read(g).idleTunnelCells, none - 1, "left 20 s ago: in use");
  run(310.5, 600);
  assert.equal(probe.read(g).idleTunnelCells, none, "left over five minutes ago: idle");
  // Leaving by going up to the plane (or dying) is noted the same way.
  c.x[0] = centreX(xs[1]!, row);
  c.y[0] = centreY(row);
  run(600.5, 890);
  c.layer[0] = PLANE;
  run(890.5, 910);
  assert.equal(probe.read(g).idleTunnelCells, none - 1, "went up 20 s ago: in use");
});
