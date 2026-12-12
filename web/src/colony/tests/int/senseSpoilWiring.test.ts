import { test } from "node:test";
import assert from "node:assert/strict";
import { loseFlights, nestLabGame } from "../../nestLab.ts";
import { SENSE_SPOIL } from "../../params.ts";

// Wiring of the sensed spoil drop (PRD §103, S4). Its own file so each wiring file stays well under the 60 s a file may take
// (CI runs about twice as slow as a laptop).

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

// The mound-spread test is in soak/senseSpoilSpread.test.ts: at 150 workers (2026-12-11 digging default) it outgrew this tier's 60 s.
