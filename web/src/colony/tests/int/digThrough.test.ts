import { test } from "node:test";
import assert from "node:assert/strict";
import { loseFlights, nestLabGame } from "../../nestLab.ts";
import { nestArchitecture } from "../../nestMetrics.ts";
import { DIGGING } from "../../params.ts";

// Wiring of DIGGING.through (PRD §103): with it 0 no wall is dug for the open ground beyond it, so a small lab colony's
// tunnels stay one cell wide; the default is the control. Mutations to check: `through` not passed to soilFace in move.ts
// (the walls an ant walks into) or to chooseDig in tunnel.ts (the face a digger picks at a tunnel's end).
test("through 0: a lab colony digs no wide tunnel, and the default does", () => {
  const run = (through: number) => {
    const g = nestLabGame({ seed: 1, workers: 60, minutes: 5, colony: { digging: { ...DIGGING, through } } });
    for (let i = 0; i < 5 * 60 * 30; i++) {
      g.tick(1 / 30);
      if (g.flights.length) loseFlights(g);
    }
    return nestArchitecture(g);
  };
  const on = run(1);
  const off = run(0);
  assert.ok(on.wideTunnelCells! >= 10, `control: the default digs wide tunnels (${on.wideTunnelCells})`);
  // Seed 1, 60 workers, 5 minutes: 0 and 0. With `through` dropped at move.ts they read 2 and 1; at tunnel.ts, 0 and 1.
  assert.equal(off.wideTunnelCells, 0, "through off: no wide tunnel cell");
  assert.equal(off.loops, 0, "through off: no island ringed by tunnel");
  assert.ok(off.nestCells! > 100, `and it still digs (${off.nestCells} cells)`);
});
