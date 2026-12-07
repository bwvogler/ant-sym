import { test } from "node:test";
import assert from "node:assert/strict";
import { loseFlights, nestLabGame } from "../../nestLab.ts";
import { DIGGING } from "../../params.ts";

// soilSigns (ja-ksqx.6.21, docs/nest-wayfinding.md): 1, a soil carrier walking a tunnel out reads the royal chamber's floor marks as any
// returner with empty jaws does (main bit for bit, the golden masters); 0, it reads none. This pins that the setting is read.

const run = (soilSigns: number) => {
  const g = nestLabGame({ seed: 3, workers: 200, minutes: 3, colony: { digging: { ...DIGGING, through: 0, tip: 1 }, soilSigns } });
  for (let i = 0; i < 3 * 60 * 30; i++) {
    g.tick(1 / 30);
    if (g.flights.length) loseFlights(g);
  }
  const c = g.colonies[0]!;
  let h = 0;
  for (let i = 0; i < c.x.length; i++) h = (h * 31 + Math.round(c.x[i]! * 100) + Math.round(c.y[i]! * 7)) % 1e9;
  return h;
};

test("soil carriers with no chamber signs play a different game (the setting is read)", () => {
  assert.notEqual(run(0), run(1));
});
