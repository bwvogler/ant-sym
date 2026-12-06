import { test } from "node:test";
import assert from "node:assert/strict";
import { loseFlights, nestLabGame } from "../../nestLab.ts";
import { CLIMB_RELEASE, DIGGING } from "../../params.ts";

// CLIMB_RELEASE (ja-ksqx.6.21, PRD §103): a soil carrier following a wall underground lets go when it stands higher than its
// best this trip. Off plays as before, bit for bit (the golden masters); this pins that the setting is read, and that a
// release which needs more height than the nest has never fires.

const run = (climbRelease: { on: number; gain?: number }) => {
  const g = nestLabGame({
    seed: 3,
    workers: 200,
    minutes: 3,
    colony: { digging: { ...DIGGING, through: 0, tip: 1, roomyDig: 0.03 }, climbRelease: { ...CLIMB_RELEASE, ...climbRelease } },
  });
  for (let i = 0; i < 3 * 60 * 30; i++) {
    g.tick(1 / 30);
    if (g.flights.length) loseFlights(g);
  }
  const c = g.colonies[0]!;
  let h = 0;
  for (let i = 0; i < c.x.length; i++) h = (h * 31 + Math.round(c.x[i]! * 100) + Math.round(c.y[i]! * 7)) % 1e9;
  return h;
};

test("off and on-with-no-reachable-height play the same game; on plays a different one (the setting is read)", () => {
  const off = run({ on: 0 });
  assert.equal(run({ on: 1, gain: 1e9 }), off, "on, but no carrier ever climbs that far: the same game");
  assert.notEqual(run({ on: 1 }), off, "on: some carrier let go of a wall higher than its best");
});
