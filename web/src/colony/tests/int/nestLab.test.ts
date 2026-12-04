import { test } from "node:test";
import assert from "node:assert/strict";
import { centreX, centreY } from "../../hex.ts";
import { PLANE } from "../../vocab.ts";
import { SOIL, rockAt } from "../../world.ts";
import { CRUST } from "../../oneWorld.ts";
import { loseFlights, NEST_LAB_WORLD, nestLabGame, runNestLab } from "../../nestLab.ts";
import { moundShape } from "../../nestMetrics.ts";
import type { Probe } from "../../harness.ts";
import { SENSE_BROOD, SENSE_DIG, SENSE_SPOIL } from "../../params.ts";

// The nest lab (nestLab.ts, PRD §98): one colony that stays inside its fence, never founds another, and plays the same game
// from the same seed. Mutations checked when written: a fence of rock removed (Arena built open) lets ants past the fence
// within the 3 minutes; loseFlights a no-op leaves the flight held; removing `crowded++` or `roleFor++` (colony.ts, dig.ts) zeroes a scripted.* metric; Date.now() mixed into the piles' stream breaks the replay.

test("the colony's ants on the plane stay inside the fence, and the colony grows", () => {
  let outside = 0;
  let farthest = 0;
  const fence: Probe = {
    tick(game) {
      const c = game.colonies[0]!;
      const h = c.holeCells[c.params.nest]!;
      const hx = centreX(h.px, h.py);
      const hy = centreY(h.py);
      for (let i = 0; i < c.n; i++) {
        if (!c.alive[i] || c.layer[i] !== PLANE) continue;
        const d = Math.hypot(c.x[i] - hx, c.y[i] - hy);
        farthest = Math.max(farthest, d);
        if (d > NEST_LAB_WORLD.fence + 1) outside++;
      }
    },
    summary: () => ({}),
  };
  const r = runNestLab({ seed: 3, workers: 150, minutes: 3, every: 1 }, [fence]);
  assert.equal(outside, 0, `ants past the fence (farthest ${farthest.toFixed(1)})`);
  assert.ok(farthest > NEST_LAB_WORLD.fence / 2, `foragers reach the food inside the fence (farthest ${farthest.toFixed(1)})`);
  assert.ok(r.metrics.population! > 150, `grows: ${r.metrics.population}`);
  assert.equal(r.snapshots.length, 3, "a snapshot at 1 and 2 minutes and at the end");
  // The scripted-read counters are the number M2 is judged on: each must fire in a game (a dropped increment would improve
  // the score for free), and the probe must have seen loads and zoning.
  for (const k of ["crowded", "chamberRoom", "chamberDepth", "widenDepth", "broodPull", "roleFor", "chamberGoal", "moundReach"])
    assert.ok(r.metrics[`scripted.${k}`]! > 0, `scripted.${k} = ${r.metrics[`scripted.${k}`]}`);
  assert.ok(r.metrics.scriptedPerMin! > 1000, `scriptedPerMin ${r.metrics.scriptedPerMin}`);
  assert.ok(r.metrics.soilLoads! > 0 && r.metrics.foodLoads! > 0, "loads were timed");
  assert.ok(Number.isFinite(r.metrics.ageDepthR!), `ageDepthR ${r.metrics.ageDepthR}`);
});

test("a queen that flies is lost: the lab keeps one colony", () => {
  const g = nestLabGame({ seed: 1, workers: 20, minutes: 1 });
  assert.equal(g.params.autoFound, false);
  g.flights.push({ mother: 0, x: 0, y: 0, load: 0, strain: 0, at: 0, food: 0 });
  loseFlights(g);
  assert.equal(g.flights.length, 0);
  assert.equal(g.colonies.length, 1);
});

test("the same seed plays the same lab game; the ground under the fence is soil to dig", () => {
  const a = runNestLab({ seed: 2, workers: 80, minutes: 0.5 });
  const b = runNestLab({ seed: 2, workers: 80, minutes: 0.5 });
  assert.deepEqual(a.metrics, b.metrics);
  assert.deepEqual(a.cast, b.cast);
  const g = nestLabGame({ seed: 2, workers: 1, minutes: 1 });
  const curtain = g.world.curtain;
  const hole = g.colonies[0]!.holeCells[0]!.col;
  let soil = 0;
  let n = 0;
  for (let x = hole - NEST_LAB_WORLD.fence; x <= hole + NEST_LAB_WORLD.fence; x++)
    for (let y = CRUST + 2; y < CRUST + 40; y++) {
      n++;
      if (rockAt(curtain, x, y) === SOIL) soil++;
    }
  assert.ok(soil / n > 0.6, `soil ${((100 * soil) / n).toFixed(0)} % of the ground under the fence`);
});

// Wiring of the sensed digging gate (PRD §103, ja-ksqx.6.4): the unit tests check `meet`, `needsRoom` and `faceFull` alone;
// this ticks a colony with the gate on. Mutations to check: `col.meet` deleted from walkTunnel (no ant ever has an encRate),
// `crowded()` put back at `hug`, `builds` (tunnel.ts) or the move.ts start gate (its scripted read is counted).
test("senseDig on: ants keep an encounter rate in chambers and no use site reads the head count", () => {
  const g = nestLabGame({ seed: 1, workers: 60, minutes: 3, colony: { senseDig: { ...SENSE_DIG, on: 1 } } });
  for (let i = 0; i < 3 * 60 * 30; i++) {
    g.tick(1 / 30);
    if (g.flights.length) loseFlights(g);
  }
  const c = g.colonies[0]!;
  assert.ok(
    c.encRate.some((r) => r > 0),
    "ants met something in a chamber",
  );
  assert.equal(c.scriptedReads.crowded, 0, "no use site reads the head count");
});

// Wiring of the sensed spoil drop (S4): ticking, the carriers heap spoil with no read of the heap's size; the same run with it
// off makes those reads (the control), so the test can't pass on a colony that never carried soil out.
test("senseSpoil on: spoil is heaped on the plane and the heap's size is never read", () => {
  const run = (on: number) => {
    const g = nestLabGame({ seed: 1, workers: 60, minutes: 4, colony: { senseSpoil: { ...SENSE_SPOIL, on } } });
    for (let i = 0; i < 4 * 60 * 30; i++) {
      g.tick(1 / 30);
      if (g.flights.length) loseFlights(g);
    }
    return g.colonies[0]!;
  };
  assert.ok(run(0).scriptedReads.moundReach > 0, "control: the default reads the heap");
  const c = run(1);
  assert.ok(c.heaped > 0, "soil was carried out and heaped");
  assert.equal(c.scriptedReads.moundReach, 0, "no read of the heap");
});

// The ground read at the drop (arrive.ts `readsSpoil`) and the mound measure: a pellet put down on a cell with spoil slides
// to a neighbour, so heaps are tall and cells few; read from the ground, carriers drop at the mound's edge and the heap
// spreads: more cells for the same pellets. Measured (seeds 1-3, 4 minutes, 60 workers): cells per pellet heaped 0.96-0.99
// with the ground read, 0.83-0.85 deaf. Mutations to check: `readsSpoil` always true, or `corpse` only; `moundShape` zeros.
test("senseSpoil on: carriers drop on bare ground, so the mound spreads wider than when deaf to it", () => {
  const spread = (deaf: number) => {
    const g = nestLabGame({ seed: 1, workers: 60, minutes: 4, colony: { senseSpoil: { ...SENSE_SPOIL, on: 1, deaf } } });
    for (let i = 0; i < 4 * 60 * 30; i++) {
      g.tick(1 / 30);
      if (g.flights.length) loseFlights(g);
    }
    const c = g.colonies[0]!;
    return moundShape(g, c).moundCells / Math.max(1, c.heaped);
  };
  const read = spread(0);
  const deaf = spread(1);
  assert.ok(read > 0.9, `the ground read spreads the heap: ${read}`);
  assert.ok(deaf < 0.9, `deaf, the heap piles up: ${deaf}`);
});

// Wiring of the sensed brood pull (S2a): ticking, `hug` reads the odour and not the chamber table; the default is the control
// (it reads the table whenever an ant hugs a chamber wall). Mutation to check: `hug` calling the table's count again.
test("senseBrood on: the widening pull reads no chamber table, and the default does", () => {
  const run = (on: number) => {
    const g = nestLabGame({ seed: 1, workers: 60, minutes: 3, colony: { senseBrood: { ...SENSE_BROOD, on } } });
    for (let i = 0; i < 3 * 60 * 30; i++) {
      g.tick(1 / 30);
      if (g.flights.length) loseFlights(g);
    }
    return g.colonies[0]!;
  };
  assert.ok(run(0).scriptedReads.broodPull > 0, "control: the default reads the table");
  assert.equal(run(1).scriptedReads.broodPull, 0, "no read of the table");
});
