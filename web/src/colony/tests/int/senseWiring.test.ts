import { test } from "node:test";
import assert from "node:assert/strict";
import { loseFlights, nestLabGame } from "../../nestLab.ts";
import { SENSE_BROOD, SENSE_DIG } from "../../params.ts";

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
