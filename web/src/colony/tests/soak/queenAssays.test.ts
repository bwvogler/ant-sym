import { test } from "node:test";
import assert from "node:assert/strict";
import { Q2_SHIFTED, q2Trial, queenRoyalDrift, runAssay } from "../../experiment.ts";

// The queen-odour assays' own guard (ja-gb3t.2): each measures what it says on today's game, the baseline in PRD §97.

test("Q2's trials: 1, 3 and 10 shifted ants by seed, on one world each, the worlds advancing every third seed", () => {
  assert.deepEqual(
    [1, 2, 3, 4, 5, 6].map((s) => q2Trial(s)),
    [
      { shifted: 1, world: 1 },
      { shifted: 3, world: 1 },
      { shifted: 10, world: 1 },
      { shifted: 1, world: 2 },
      { shifted: 3, world: 2 },
      { shifted: 10, world: 2 },
    ],
  );
  assert.deepEqual([...Q2_SHIFTED], [1, 3, 10]);
});

test("Q2 today: one shifted ant in the royal chamber does not move the nest's odour; ten do, past the tolerance, within seconds", () => {
  const one = runAssay(queenRoyalDrift, 1).metrics;
  assert.equal(one.shifted, 1);
  assert.equal(one.picked, 1, "one royal-chamber ant was found to shift");
  assert.ok(one.drift < 0.05, `one ant: the nest's odour barely moved (${one.drift})`);
  assert.ok(Number.isNaN(one.crossAt), "and never crossed the tolerance");
  const ten = runAssay(queenRoyalDrift, 3).metrics;
  assert.equal(ten.shifted, 10);
  assert.equal(ten.picked, 10);
  assert.ok(ten.drift > 0.3, `ten ants: the nest's odour left where it was (${ten.drift})`);
  assert.ok(ten.crossAt > 0 && ten.crossAt < 60, `past the tolerance within a minute (${ten.crossAt})`);
});
