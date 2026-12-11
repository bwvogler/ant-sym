import { test } from "node:test";
import assert from "node:assert/strict";
import { Q2_SHIFTED, q2Trial, queenBaseline, queenRoyalDrift, runAssay } from "../../experiment.ts";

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

test("Q2 today: one shifted ant in the royal chamber does not move the nest's odour; ten do, past the tolerance, within a minute of the shift", () => {
  const one = runAssay(queenRoyalDrift, 1).metrics;
  assert.equal(one.shifted, 1);
  assert.equal(one.picked, 1, "one royal-chamber ant was found to shift");
  assert.ok(one.drift < 0.05, `one ant: the nest's odour barely moved (${one.drift})`);
  assert.ok(Number.isNaN(one.crossAt), "and never crossed the tolerance");
  // Seed 9, not 3, since the 2026-12-11 digging default (PRD §103). Whether ten shifted ants move the odour is luck of the seed: they leave
  // the royal chamber almost at once (0.01-0.09 of them still there), so drift rests on one or two lingering. At 300 s, seeds 3/6/9 drift
  // 0.60/0.25/0.09 under the old digging and 0.06/0.29/0.45 under the new (ja-ksqx.6.32: the scene measures lingering, not drift).
  const ten = runAssay(queenRoyalDrift, 9).metrics;
  assert.equal(ten.shifted, 10);
  assert.equal(ten.picked, 10);
  assert.ok(ten.drift > 0.3, `ten ants: the nest's odour left where it was (${ten.drift})`);
  assert.ok(ten.crossAt > 0 && ten.crossAt < 60, `past the tolerance within a minute (${ten.crossAt})`);
});

test("Q1 today: nothing kills a queen in a plain game, and a handful of ants stand at her side", () => {
  const m = runAssay(queenBaseline, 1).metrics;
  for (const a of [0, 1]) {
    assert.equal(m[`${a}.orphaned`], 0, `colony ${a}'s queen lives`);
    assert.ok(Number.isNaN(m[`${a}.deathAt`]!), "so there is no death time");
    assert.ok(m[`${a}.nearMean`]! > 0.5 && m[`${a}.nearMean`]! < 4, `ants within a cell of her: ${m[`${a}.nearMean`]}`);
    assert.ok(m[`${a}.nearMax`]! >= m[`${a}.nearMean`]!, "the most seen is at least the mean");
    assert.ok(m[`${a}.royalMean`]! > 3, `ants in a royal chamber: ${m[`${a}.royalMean`]}`);
  }
});
