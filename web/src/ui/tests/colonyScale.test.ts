import { test } from "node:test";
import assert from "node:assert/strict";
import { COLONY_SCALES, scaleOf } from "../colonyScale.ts";
import { DEFAULT_COLONY_CONTROLS } from "../useColony.ts";

// The start screen's colony sizes (PRD §94): the first is the game's default, so a player who chooses nothing plays the game as it was.

test("the first colony size is the game's default, the sizes fall, and each is within the Lab's slider", () => {
  assert.equal(COLONY_SCALES[0]!.ants, DEFAULT_COLONY_CONTROLS.antCount);
  const ants = COLONY_SCALES.map((s) => s.ants);
  assert.deepEqual(
    ants,
    [...ants].sort((a, b) => b - a),
    "largest first",
  );
  assert.equal(new Set(ants).size, ants.length);
  assert.equal(new Set(COLONY_SCALES.map((s) => s.id)).size, ants.length);
  for (const n of ants) assert.ok(n >= 100 && n <= 2000, `${n} is within the Lab slider (100-2000)`);
});

test("scaleOf finds an offered size and nothing between them", () => {
  assert.equal(scaleOf(300)?.id, "half");
  assert.equal(scaleOf(350), null);
});
