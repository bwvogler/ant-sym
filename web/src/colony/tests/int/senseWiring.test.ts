import { test } from "node:test";
import assert from "node:assert/strict";
import { loseFlights, nestLabGame } from "../../nestLab.ts";
import { moundShape } from "../../nestMetrics.ts";
import { SENSE_BROOD, SENSE_DIG, SENSE_SPOIL } from "../../params.ts";

// Wiring of the sensed digging settings (PRD §103: S1 the gate, S4 the spoil drop, S2a the brood pull): each ticks a small lab
// colony with a setting on and checks the code path reads what it should and not the scripted value. A file of their own so
// nestLab.test.ts stays under the 60 s a file may take (CI runs about twice as slow as a laptop).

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

// `hug` uses the odour value `broodHere` returns, not only the counter: with the sense forced to read 10 brood the pull widens
// more chambers than when forced to read none (widenWay is reached ~3x as often at the same seed). Mutation to check: `hug`
// ignoring `broodHere`'s return (the table's count or 0 used instead).
test("senseBrood on: hug's widening follows the brood the ant reads", () => {
  const widens = (read: number) => {
    const g = nestLabGame({ seed: 1, workers: 60, minutes: 3, colony: { senseBrood: { ...SENSE_BROOD, on: 1 } } });
    g.colonies[0]!.broodHere = () => read;
    for (let i = 0; i < 3 * 60 * 30; i++) {
      g.tick(1 / 30);
      if (g.flights.length) loseFlights(g);
    }
    return g.colonies[0]!.scriptedReads.widenDepth;
  };
  const none = widens(0);
  const dense = widens(10);
  assert.ok(dense > none * 1.5, `reading 10 brood widens more than reading none: ${dense} against ${none}`);
});
