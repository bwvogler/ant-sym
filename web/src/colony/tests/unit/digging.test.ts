import { test } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_COLONY, DIGGING } from "../../params.ts";
import { digChance } from "../../grid.ts";
import { CRUST } from "../../oneWorld.ts";
import { nestLabGame } from "../../nestLab.ts";
import { CountGrid } from "../../battle.ts";
import { FLOOR_PER_ANT, WIDEN, CHAMBER_GAP } from "../../tuning.ts";
import { oneColony, own } from "../builders.ts";

// The nest-shaping tuning as a colony's own parameters (params.ts DIGGING, PRD §98, ja-ksqx.2): a colony that sets none plays as
// the constants always played (the golden masters hold that); one that sets some changes exactly what the constant did, so the
// nest lab can sweep them. Mutations checked when written: chamberRoom reading CHAMBER_GAP again, crowded() reading FLOOR_PER_ANT
// again, deepColony replacing the whole `digging` (so one --set key dropped the rest), digChance ignoring its tuning.

test("the defaults are the constants", () => {
  assert.equal(DEFAULT_COLONY.digging, DIGGING);
  assert.equal(DIGGING.floorPerAnt, FLOOR_PER_ANT);
  assert.equal(DIGGING.widen, WIDEN);
  assert.equal(DIGGING.chamberGap, CHAMBER_GAP);
});

test("chamberRoom reads the colony's own chamberGap", () => {
  const spot = (c: ReturnType<typeof oneColony>["c"]) => {
    const h = own(c);
    return c.chamberRoom(h.col, CRUST + 60, 60); // under the royal chamber, well below it
  };
  assert.equal(spot(oneColony(1).c), true, "room 40 rows under the royal chamber, at the defaults");
  assert.equal(spot(oneColony(1, { digging: { ...DIGGING, chamberGap: 1000 } }).c), false, "no room when chambers must be 1000 rows apart");
});

test("crowded() reads the colony's own floorPerAnt", () => {
  const roomy = oneColony(1).c;
  roomy.inNest = 10;
  const tight = oneColony(1, { digging: { ...DIGGING, floorPerAnt: 100 } }).c;
  tight.inNest = 10;
  assert.equal(roomy.crowded(), false, "10 ants in the founding chamber's floor");
  assert.equal(tight.crowded(), true, "100 floor cells wanted an ant");
});

test("digChance reads its tuning, and the defaults when given none", () => {
  const g = new CountGrid();
  g.add(10, 10); // the ant itself
  assert.ok(Math.abs(digChance(g, 10, 10) - DIGGING.digAlone) < 1e-12);
  assert.ok(Math.abs(digChance(g, 10, 10, { digAlone: 0.5, digCrowd: 2 }) - 0.5) < 1e-12);
});

test("one swept key changes that key alone: the lab merges `digging` over the defaults", () => {
  const g = nestLabGame({ seed: 1, workers: 3, minutes: 1, colony: { digging: { widen: 0 } as never } });
  const d = g.colonies[0]!.params.digging;
  assert.equal(d.widen, 0);
  assert.equal(d.fork, DIGGING.fork, "the rest of the tuning is the defaults'");
  assert.equal(d.chamberGap, DIGGING.chamberGap);
});

test("each colony has its own copy: a save loads into it, a sweep changes it, the shared defaults stay as they were", () => {
  const a = oneColony(1).c;
  const b = oneColony(1).c;
  assert.notEqual(a.params.digging, DIGGING, "not the frozen shared object (a load writes into it)");
  assert.notEqual(a.params.digging, b.params.digging);
  (a.params.digging as { widen: number }).widen = 0.9;
  assert.equal(b.params.digging.widen, DIGGING.widen);
  assert.equal(DIGGING.widen, WIDEN);
});
