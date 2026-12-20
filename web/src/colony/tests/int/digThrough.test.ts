import { test } from "node:test";
import assert from "node:assert/strict";
import { loseFlights, nestLabGame } from "../../nestLab.ts";
import { nestArchitecture } from "../../nestMetrics.ts";
import { DIGGING } from "../../params.ts";

// DIGGING.through (PRD §103): with it 0 no wall is dug for the open ground beyond it, so a small lab colony's tunnels stay
// one cell wide (0 wide tunnel cells on seeds 1-8 when written; 2-7 on five of six seeds with `through` not passed to
// soilFace in move.ts). Both read sites are pinned, whatever the seed, by diggingReads.test.ts; that the default digs wide
// tunnels is the nest lab's own reading (PRD §103), not re-run here.
test("through 0: a lab colony digs no wide tunnel, and still digs", () => {
  // 6 minutes, not 5: with followers climbing out (followClimb, PRD §103) seed 1 digs 97 nest cells in 5 (the check wants over 100).
  const run = (seed: number, through: number) => {
    const g = nestLabGame({ seed, workers: 60, minutes: 6, colony: { digging: { ...DIGGING, through } } });
    for (let i = 0; i < 6 * 60 * 30; i++) {
      g.tick(1 / 30);
      if (g.flights.length) loseFlights(g);
    }
    return nestArchitecture(g);
  };
  const off = run(1, 0);
  assert.equal(off.wideTunnelCells, 0, "through off: no wide tunnel cell");
  assert.ok(off.nestCells! > 100, `and it still digs (${off.nestCells} cells)`);
});
