import { test } from "node:test";
import assert from "node:assert/strict";
import { COLONY_SCALES, scaleOf } from "../colonyScale.ts";
import { DEFAULT_COLONY_CONTROLS, startControls } from "../useColony.ts";

// The start screen's colony sizes (PRD §95): the first is the game's default, so a player who chooses nothing plays the game as it was.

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

test("Start gives the colony size it was asked for, keeps the page's when none is, and keeps a size between the offered ones as given (review of #455, S2)", () => {
  const page = { ...DEFAULT_COLONY_CONTROLS, antCount: 450 };
  assert.equal(startControls(page, 7).antCount, 450, "none asked: the page's size");
  assert.equal(startControls(page, 7, false, "generic", 200).antCount, 200, "an offered size");
  assert.equal(startControls(page, 7, false, "generic", 350).antCount, 350, "a size the Lab slider set, as given");
  assert.equal(startControls(page, 7, false, "generic", 250.9).antCount, 250, "a fraction is floored");
  assert.equal(startControls(page, 7, false, "generic", 0).antCount, 450, "nonsense is ignored");
  assert.equal(startControls(page, 7, true, "generic", 200).antCount, 200, "with the tutorial too");
  const t = startControls(page, 7, true, "generic", 200);
  assert.deepEqual([t.playing, t.speed], [false, 1], "the tutorial starts paused at 1×");
  const s = startControls(page, 7, false, "generic", 200);
  assert.deepEqual(
    [s.started, s.playing, s.speed, s.seed, s.line],
    [true, true, DEFAULT_COLONY_CONTROLS.speed, 7, 0],
    "and the rest of Start is as it was",
  );
});
