import { test } from "node:test";
import assert from "node:assert/strict";
import { loseFlights, nestLabGame } from "../../nestLab.ts";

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
