import { test } from "node:test";
import assert from "node:assert/strict";
import { loseFlights, nestLabGame } from "../../nestLab.ts";
import { DIGGING, SENSE_BROOD, SENSE_DIG, SENSE_START } from "../../params.ts";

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
    // widen 0.3 (the pre-2026-12-11 default): at the default 1 the chance saturates at 1 and brood adds nothing (ja-ksqx.6.31).
    // 150 workers, not 60: under the 2026-12-11 digging default 60 widen no chamber in 3 minutes.
    const colony = { senseBrood: { ...SENSE_BROOD, on: 1 }, digging: { ...DIGGING, widen: 0.3 } };
    const g = nestLabGame({ seed: 1, workers: 150, minutes: 3, colony });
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

// The default's widening follows brood too (ja-ksqx.6.31, Römer & Roces 2014: the cavity grows round brood). Widening's chance
// is widen × (1 + broodPull × brood); a widen at which that is 1 with no brood saturates, and brood adds nothing. Mutation
// to check: DIGGING.widen set back to 1, or broodPull to 0.
test("default digging: hug's widening follows the brood the ant counts", () => {
  const widens = (read: number) => {
    const g = nestLabGame({ seed: 1, workers: 150, minutes: 3 });
    g.colonies[0]!.broodHere = () => read;
    for (let i = 0; i < 3 * 60 * 30; i++) {
      g.tick(1 / 30);
      if (g.flights.length) loseFlights(g);
    }
    return g.colonies[0]!.scriptedReads.widenDepth;
  };
  const none = widens(0);
  const dense = widens(10);
  assert.ok(dense > none * 1.5, `counting 10 brood widens more than counting none: ${dense} against ${none}`);
});

// Wiring of the sensed chamber start (S2b): ticking, no step reads the depth chance or the chamber table's gap (not in
// `newChamberWay`, and not at the first dug cell in dig.ts); the default is the control. Mutation to check: the gap check
// in dig.ts made again when on, the depth read counted when on.
test("senseStart on: chambers start with no read of the depth or of the chamber table, and the default reads both", () => {
  const run = (on: number) => {
    // forks and tunnel starts at their rates of before 2026-12-12 (PRD §103): at a fifth, 60 ants start no second chamber in 8 minutes
    const digging = { ...DIGGING, fork: 0.15, start: 0.05, startHug: 0.1 };
    const g = nestLabGame({ seed: 1, workers: 60, minutes: 4, colony: { digging, senseStart: { ...SENSE_START, on, chance: 1 } } });
    for (let i = 0; i < 4 * 60 * 30; i++) {
      g.tick(1 / 30);
      if (g.flights.length) loseFlights(g);
    }
    return g.colonies[0]!;
  };
  const off = run(0);
  assert.ok(off.scriptedReads.chamberDepth > 0 && off.scriptedReads.chamberRoom > 0, "control: the default reads both");
  const c = run(1);
  assert.ok(c.map.chambers!.list.filter((k) => k.colony === c.params.nest && k.cells > 0).length > 1, "a chamber was started and dug");
  assert.equal(c.scriptedReads.chamberDepth, 0, "no depth read");
  assert.equal(c.scriptedReads.chamberRoom, 0, "no chamber-table read");
});
