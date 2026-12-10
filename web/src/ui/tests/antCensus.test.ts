import { test } from "node:test";
import assert from "node:assert/strict";
import { censusOf, snapshotOf, STILL_BELOW } from "../antCensus.ts";
import { buildGame, DEFAULT_COLONY_CONTROLS } from "../useColony.ts";
import type { GameSettings } from "../saves.ts";

// The ant census of a capture (antCensus.ts): which colonies the game steps, and how many ants moved over the capture. It is what tells a
// game that looks frozen while its clock runs a sleeping colony from ants that stand still.

const SETTINGS: GameSettings = { species: DEFAULT_COLONY_CONTROLS.species, seed: 1, antCount: 60, rival: true, generation: 0 };
const tick = (g: ReturnType<typeof buildGame>, n: number) => {
  for (let k = 0; k < n; k++) g.tick(1 / 30);
};

test("ants that were stepped for a few seconds have moved; ants that were not have stood still", () => {
  const g = buildGame(SETTINGS);
  tick(g, 30);
  const before = snapshotOf(g);
  const idle = censusOf(g, before);
  assert.equal(idle.total.moved, 0, "no step since the snapshot: nothing moved");
  assert.equal(idle.total.still, idle.total.tracked);
  assert.ok(idle.total.tracked > 0);
  tick(g, 150); // 5 s: a walking ant goes 7 cells a second
  const c = censusOf(g, before);
  assert.ok(c.total.moved > 0.5 * c.total.tracked, `most ants walked: ${c.total.moved} of ${c.total.tracked}`);
  assert.equal(c.total.moved + c.total.still, c.total.tracked);
  for (const col of c.perColony) {
    assert.equal(
      Object.values(col.modes).reduce((a, b) => a + b, 0),
      col.alive,
      "every living ant is in a mode",
    );
    assert.ok(col.moved + col.still === col.tracked && col.tracked <= col.alive);
  }
});

test("a colony the game froze is reported asleep, its ants stand still, and it is left out of the totals", () => {
  const g = buildGame(SETTINGS);
  tick(g, 30);
  g.freeze(0);
  const before = snapshotOf(g);
  tick(g, 150);
  const c = censusOf(g, before);
  assert.equal(c.perColony[0]!.awake, false);
  assert.equal(c.perColony[0]!.moved, 0, "a frozen colony is not stepped");
  assert.equal(c.perColony[1]!.awake, true);
  assert.ok(c.perColony[1]!.moved > 0);
  assert.equal(c.awake, g.colonies.length - 1);
  assert.equal(c.total.alive, c.perColony[1]!.alive, "the totals are the awake colonies'");
});

test("an ant that died and was replaced in its slot is not tracked as a move", () => {
  const g = buildGame(SETTINGS);
  tick(g, 30);
  const before = snapshotOf(g);
  const c0 = g.colonies[0]!;
  const i = [...Array(c0.n).keys()].find((j) => c0.alive[j])!;
  const tracked = censusOf(g, before).perColony[0]!.tracked;
  c0.gen[i] = c0.gen[i]! + 1; // a new life in the slot
  c0.x[i] = c0.x[i]! + 10 * STILL_BELOW;
  const after = censusOf(g, before).perColony[0]!;
  assert.equal(after.tracked, tracked - 1);
});
