import { test } from "node:test";
import assert from "node:assert/strict";
import { centreX, centreY, hexDistance, nx, ny } from "../../hex.ts";
import { CURTAIN } from "../../colony.ts";
import { digCell, fillCell, OPEN, openCell, rockAt } from "../../world.ts";
import { nestLabGame } from "../../nestLab.ts";
import { NEST_TARGETS, nestCells, nestProbe, verdict, type NestProbe } from "../../nestMetrics.ts";
import type { Game } from "../../game.ts";

// The lab's fill measures (nestMetrics.ts nestProbe; R0 of docs/nest-restructuring.md, PRD §110) on nests dug and filled by
// hand: each fill must read as what it closed. The game is not ticked; a fill is made as dig.ts makes one (fillCell at the
// game's time, the colony's counter moved) with an ant beside it. Mutations checked when written, each failing a test here: reading only the cells
// beside an ant (the fill two steps off is missed); LOOP_DETOUR 3 (the narrowing reads as a loop); a cut tallied without
// the search beyond it (the stranded ant and food are not found); re-dug counted without the cells open now.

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
    g.time = t += 0.5;
    probe.tick(g, 0.5);
  };
  /** Fill (x, y) as a carrier's backfill does. */
  const fill = (x: number, y: number) => {
    assert.ok(fillCell(g.world.curtain, x, y, g.time), `filled ${x},${y}`);
    c.soilFilled++;
    tick();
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
  assert.equal(m.fillStandingShare, 0.1, "one cell standing of ten dug");
  assert.equal(m.fillEventShare, 0.1);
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

test("a fill in a corridor with an ant and food beyond it is a cut, and they are stranded", () => {
  const { g, c, xs, row, probe, at, fill } = dug(6, 2);
  at(0, xs[1]!, row);
  at(1, xs[5]!, row);
  g.world.curtain.food.set(xs[4]!, row, 3);
  fill(xs[2]!, row);
  const m = read(g, probe);
  assert.deepEqual([m.fillEvents, m.fillsCut, m.fillsEnd, m.fillsLoop], [1, 1, 0, 0]);
  assert.equal(m.strandedAnts, 1, "the ant at the far end");
  assert.equal(m.strandedFood, 1, "the cell with food");
  assert.equal(m.strandedBrood, 0);
  const joined = nestCells(g.world.curtain, c.holeCells[0]!);
  assert.ok(joined.has(`${xs[1]},${row}`) && !joined.has(`${xs[5]},${row}`), "the near side is joined to the hole, the far side is not");
  const guard = NEST_TARGETS.find((t) => t.metric === "fillsCut")!;
  assert.equal(verdict(guard, m.fillsCut), "fail");
  assert.equal(verdict(guard, 0), "pass");
});

/** A ring of tunnel `radius` steps round (cx, cy) under the royal chamber, joined to it by a shaft; the ring's cells. */
function ring(g: Game, radius: number): { cells: [number, number][]; cx: number; cy: number } {
  const r = royal(g);
  const cx = Math.round((r.x0 + r.x1) / 2);
  const cy = r.floorRow + radius + 4;
  for (let y = r.floorRow + 1; y <= cy - radius; y++) open(g, cx, y);
  const cells: [number, number][] = [];
  for (let y = cy - radius - 1; y <= cy + radius + 1; y++)
    for (let x = cx - 2 * radius; x <= cx + 2 * radius; x++)
      if (hexDistance(cx, cy, x, y) === radius) {
        open(g, x, y);
        cells.push([x, y]);
      }
  return { cells, cx, cy };
}

test("a fill in a ring round an island of ground closes a loop: both sides stay joined the long way round", () => {
  const { g, c, probe, at, fill, tick } = dug(1);
  const { cells, cy } = ring(g, 2);
  tick();
  const [fx, fy] = cells.find(([, y]) => y === cy + 2)!; // the ring's bottom row, away from the shaft
  const beside = [0, 1, 2, 3, 4, 5]
    .map((d) => [nx(fx, fy, d), ny(fy, d)] as const)
    .find(([x, y]) => rockAt(g.world.curtain, x, y) === OPEN)!;
  at(0, beside[0], beside[1]);
  fill(fx, fy);
  const m = read(g, probe);
  assert.deepEqual([m.fillEvents, m.fillsLoop, m.fillsNarrow, m.fillsCut, m.fillsEnd], [1, 1, 0, 0, 0]);
  assert.equal(m.loopsClosedPerHour, 1 / (g.time / 3600));
  assert.ok(nestCells(g.world.curtain, c.holeCells[0]!).has(`${beside[0]},${beside[1]}`), "still joined to the hole");
});

test("a fill in the ring round one cell of ground is a narrowing, not a loop closed", () => {
  const { g, probe, at, fill, tick } = dug(1);
  const { cells, cy } = ring(g, 1);
  tick();
  const [fx, fy] = cells.find(([, y]) => y === cy + 1)!;
  const beside = cells.find(([x, y]) => hexDistance(x, y, fx, fy) === 1)!;
  at(0, beside[0], beside[1]);
  fill(fx, fy);
  const m = read(g, probe);
  assert.deepEqual([m.fillEvents, m.fillsNarrow, m.fillsLoop, m.fillsCut], [1, 1, 0, 0]);
});

test("the standing-fill ceiling: 17 % passes, a quarter is near, more fails", () => {
  const t = NEST_TARGETS.find((x) => x.metric === "fillStandingShare")!;
  assert.deepEqual([verdict(t, 0.13), verdict(t, 0.17), verdict(t, 0.2), verdict(t, 0.3)], ["pass", "pass", "near", "fail"]);
});
