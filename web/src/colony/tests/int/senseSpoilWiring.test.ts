import { test } from "node:test";
import assert from "node:assert/strict";
import { loseFlights, nestLabGame } from "../../nestLab.ts";
import { moundShape } from "../../nestMetrics.ts";
import { PERTURB, SENSE_SPOIL } from "../../params.ts";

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

// The ground read at the drop (arrive.ts `readsSpoil`) and the mound measure: a pellet put down on a cell with spoil slides
// to a neighbour, so heaps are tall and cells few; read from the ground, carriers drop at the mound's edge and the heap
// spreads: more cells for the same pellets. Measured (seeds 1-3, 4 minutes, 60 workers): cells per pellet heaped 0.96-0.99
// with the ground read, 0.83-0.85 deaf. Mutations to check: `readsSpoil` always true, or `corpse` only; `moundShape` zeros.
test("senseSpoil on: carriers drop on bare ground, so the mound spreads wider than when deaf to it", () => {
  const spread = (deaf: number, perturb: Record<keyof typeof PERTURB, number> = PERTURB) => {
    // 150 workers, not 60, since the 2026-12-11 digging default (PRD §103): 60 heap only ~56 pellets in 4 minutes and the deaf heap barely
    // piles (0.95 cells a pellet); 150 heap 163-236 (read 0.99, deaf 0.80).
    const g = nestLabGame({ seed: 1, workers: 150, minutes: 4, colony: { senseSpoil: { ...SENSE_SPOIL, on: 1, deaf }, perturb } });
    for (let i = 0; i < 4 * 60 * 30; i++) {
      g.tick(1 / 30);
      if (g.flights.length) loseFlights(g);
    }
    const c = g.colonies[0]!;
    return moundShape(g, c).moundCells / Math.max(1, c.heaped);
  };
  const read = spread(0);
  const deaf = spread(1);
  // M3: every ant a host deaf to spoil (PERTURB.spoil 0) piles up as the deaf setting does. Mutation: the gain not read in arrive.ts.
  const hosts = spread(0, { ...PERTURB, share: 1, spoil: 0 });
  assert.ok(read > 0.9, `the ground read spreads the heap: ${read}`);
  assert.ok(deaf < 0.9, `deaf, the heap piles up: ${deaf}`);
  assert.ok(hosts < 0.9, `hosts deaf to spoil pile up too: ${hosts}`);
});
