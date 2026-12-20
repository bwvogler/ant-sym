import { test } from "node:test";
import assert from "node:assert/strict";
import {
  aphidsEaten,
  aphidsFound,
  desertFirstFind,
  desertInvitation,
  desertNoTrail,
  oneAssay,
  runAssay,
  crayonLine,
  wall,
} from "../../experiment.ts";
import { DESERT_ANT } from "../../desertAnt.ts";

// The behaviour assays too slow for npm test's 60 s per file (experiment.ts, docs/PRD.md §42), on one world (their
// ONE_ASSAYS twins, S2.2e, PRD §76). The owner's marks rule (2026-11-14, 2026-11-15): an assay that passes is held to its
// mark; one that fails today (A5, A9, A10 here; A6 and A13 in slow/defence.test.ts) is held only to no worse than its
// worst seed over 1–20 (PRD §76.1, §76.3) widened by 10 %, until its bead is fixed. Those today's ants don't pass yet and
// aren't guarded run as `todo`, naming the bead or MR meant to pass them. (G, the whole game, is guarded by G1,
// slow/g1/oneWorldG1.test.ts.) A11 and A12, the longest, have files of their own (raidFind, raidStop), so the slow tier's shards
// balance (slow.yml).

// One world (PRD §76.1): A1 20/20 on seeds 1–20 (shortShare median 0.90, worst 0.865).
test("A1 double bridge: ≥ 80 % on the short branch", () => {
  for (const seed of [1, 2]) {
    const m = runAssay(oneAssay("bridge"), seed).metrics;
    assert.ok(Number.isFinite(m.shortShare));
    assert.equal(m.pass, 1, `seed ${seed}: shortShare ${m.shortShare}`);
  }
});

// One world (PRD §76.1): A2a 20/20, A2b 17/20 (fails 9, 18, 20).
// Followers climbing out (followClimb, PRD §103): seeds 1-20 pass 19 against main's 20 (median majorityShare 0.92 against 0.93), and the one
// that fails is seed 2 (0.66), which this guard played; so 2 of seeds 1-3 must pass (at 19/20 about 99 % of the time).
test("A2a two equal sources: the colony concentrates on one", () => {
  const runs = [1, 2, 3].map((seed) => runAssay(oneAssay("twin"), seed).metrics);
  assert.ok(runs.filter((m) => m.pass === 1).length >= 2, `majorityShare by seed 1-3: ${runs.map((m) => m.majorityShare).join(", ")}`);
});

// A2b on seeds 1-40 (PRD §103, 2026-12-11): main 33/40, the tipAll + stall 60 digging default 29/40 (6 seeds main passes fail,
// 2 pass that main fails: within chance). Seeds 1 and 2 both had to pass, and seed 2 fails under the new default (richShare 0.12),
// so the mark is a count over seeds 1-6, as A5b's (owner, 2026-12-12): main 5 of 6, the default 3 of 6 (fails 2, 4, 5). At the
// default's rate over 40 seeds (0.725) a 6-seed set reaches 3 about 95 % of the time.
const A2B_SEEDS = [1, 2, 3, 4, 5, 6];
const A2B_PASS = 3;
test(`A2b rich vs poor source: the colony picks the richer (at least ${A2B_PASS} of seeds ${A2B_SEEDS.join(", ")})`, () => {
  const runs = A2B_SEEDS.map((seed) => ({ seed, m: runAssay(oneAssay("richPoor"), seed).metrics }));
  const passed = runs.filter((r) => r.m.pass === 1).length;
  const seen = runs.map((r) => `seed ${r.seed}: richShare ${r.m.richShare}`).join("; ");
  assert.ok(passed >= A2B_PASS, `${passed} of ${A2B_SEEDS.length} pass, need ${A2B_PASS}: ${seen}`);
});

// One world (PRD §76.1): A5 fails 0/20, more ants outside before food than after (ja-lp4.6.8), so it is guarded: outside
// before ÷ after at most A5_GUARD (worst seed 2.645, seed 5, + 10 %). A5b passed 18/20 (fails 7, 20) on seeds 1 and 2, both held.
// With the floor-mark max rule on (PRD §77.8) A5b is 15/20 on seeds 1-20 (17 on the old rule at the same head, 17 and 19 on seeds 21-40
// for the old rule and the new) and a seed flips with the stream: seed 2 passes at decays 3 s and 10 s and fails at 4-8 s (gone/flow 0.72
// at 6 s, the pass mark 0.5). So A5b's mark is a count over seeds 1-6 (old rule 5 of 6, the default 4 of 6; owner, 2026-11-24, PR #402).
const A5_GUARD = 2.91;
const A5B_SEEDS = [1, 2, 3, 4, 5, 6];
const A5B_PASS = 4;
for (const seed of [1, 2]) {
  test(`A5 regulation, guarded (ja-lp4.6.8): no more ants out before food than today's worst seed (seed ${seed})`, () => {
    const m = runAssay(oneAssay("regulate"), seed).metrics;
    assert.ok(Number.isFinite(m.outsideBefore) && m.outsideAfter > 0);
    const ratio = m.outsideBefore / m.outsideAfter;
    assert.ok(ratio <= A5_GUARD, `outside before ${m.outsideBefore} ÷ after ${m.outsideAfter} = ${ratio}, guard ${A5_GUARD}`);
  });
}
test(`A5b foraging stops: departures fall once food is gone (at least ${A5B_PASS} of seeds ${A5B_SEEDS.join(", ")})`, () => {
  const runs = A5B_SEEDS.map((seed) => ({ seed, m: runAssay(oneAssay("regulateStop"), seed).metrics }));
  const passed = runs.filter((r) => r.m.pass === 1).length;
  const seen = runs
    .map((r) => `seed ${r.seed}: ${r.m.pass === 1 ? "pass" : "fail"} (flow ${r.m.departsFlow}, gone ${r.m.departsGone})`)
    .join("; ");
  assert.ok(passed >= A5B_PASS, `${passed} of ${A5B_SEEDS.length} pass, need ${A5B_PASS}: ${seen}`);
});

// One world (PRD §76.1): A9 10/20 at its mark of 4 lost per 100 food (ja-lp4.6.4), A10 2/20 at its draw of 2 (ja-je8), so
// both are guarded: A9 at most A9_GUARD lost per 100 food (worst 8.04, seed 7, + 10 %, rounded up); A10's draw at least A10_GUARD
// (worst −0.5, seed 6, − 10 %).
const A9_GUARD = 8.85;
const A10_GUARD = -0.55;
test("A9 strangers meet at food, guarded (ja-lp4.6.4): no more lost per food than today's worst seed", () => {
  for (const seed of [1, 2]) {
    const m = runAssay(oneAssay("contact"), seed).metrics;
    assert.ok(m.lostPer100Food <= A9_GUARD, `seed ${seed}: ${m.lostPer100Food} lost per 100 food, guard ${A9_GUARD}`);
  }
});

test("A10 faint alarm, guarded (ja-je8): the draw no weaker than today's worst seed", () => {
  for (const seed of [1, 2]) {
    const m = runAssay(oneAssay("faintAlarm"), seed).metrics;
    assert.ok(m.draw >= A10_GUARD, `seed ${seed}: draw ${m.draw}, guard ${A10_GUARD}`);
  }
});

// The desert ant's assays (ja-rf5.2, PRD §60.1): landed before the species, so today they measure the generic ant, which fails both.
// Baselines, seeds 1–10: D1 lays food trail on a median 2,036 cells and home trail on 7,530; D2's ratio is a median 0.97 (0.88–1.05).
// ja-rf5.3: D1 passes with the desert ant (tests/int/desertAnt.test.ts runs it on seeds 1–2); the generic ant, the baseline above, still fails it.
test("D1 a desert ant lays no trail", () => {
  for (const seed of [1, 2, 3]) {
    const m = runAssay(desertNoTrail, seed, { game: { species: DESERT_ANT } }).metrics;
    assert.equal(m.pass, 1, `seed ${seed}: food trail on ${m.foodCells} cells, home trail on ${m.homeCells}`);
  }
});

// ja-rf5.4 (PRD §60.4): the desert ant climbs food odour in the air. Seeds 1–20 all find sooner than its blind search (foodPlume 0):
// worst seed of 1–10 13.2 → 11.6 s, of 11–20 12.9 → 12.1 s.
test("D3 food odour brings the first find sooner than a blind search", () => {
  for (const seed of [1, 2, 3]) {
    const first = (blind: boolean) =>
      runAssay(desertFirstFind, seed, { game: { species: DESERT_ANT }, ...(blind ? { colony: { foodPlume: 0 } } : {}) }).metrics.firstFind;
    const smelt = first(false);
    const blind = first(true);
    assert.ok(smelt < blind, `seed ${seed}: first find at ${smelt} s with the plume, ${blind} s blind`);
  }
});

// ja-nzkg.3 (PRD §78.2): the generic ant climbs aphid odour. Judged by the median gain over seeds 1-10 (owner, 2026-11-16,
// #264): which seeds tie is chance (a finder walking straight at the clump needs no plume), so a strict "sooner" on three
// fixed seeds re-rolled with any change to play. Median gain 0.40 s under the odometer law, 0.58 s under piErrorLaw 1
// (plume sooner on 10 and 7 of 10). A design mark: the assay's target is "sooner", no literature figure.
test("B9 aphid odour brings the first find of a clump sooner than a blind search (median over seeds 1-10)", () => {
  const gains: number[] = [];
  for (let seed = 1; seed <= 10; seed++) {
    const first = (blind: boolean) => runAssay(aphidsFound, seed, blind ? { colony: { aphidPlume: 0 } } : {}).metrics.firstFind;
    gains.push(first(true) - first(false));
  }
  const sorted = [...gains].sort((a, b) => a - b);
  const median = (sorted[4] + sorted[5]) / 2;
  assert.ok(median > 0, `median gain ${median.toFixed(2)} s (gains ${gains.map((g) => g.toFixed(2)).join(", ")})`);
});

// ja-nzkg.5 (PRD §78.4): ants eat a few aphids. With aphidPrey 0.05, 23 % of a clump's aphids at 240 s were eaten on seeds 1–4
// (18–27 %) and 21 % on 11–20 (Oliver et al. 2012: 20 % fewer); with 0, none.
test("B12 ants eat some of a clump's aphids, as many as a fifth", () => {
  const share = runAssay(aphidsEaten, 1).metrics.eatenShare as number;
  assert.ok(share > 0.1 && share < 0.4, `eaten share ${share}`);
  assert.equal(runAssay(aphidsEaten, 1, { colony: { aphidPrey: 0 } }).metrics.aphidsEaten, 0);
});

test(
  "D2 a returning finder invites nestmates out (in the game: reported; the gate is D2c, the staged chamber, tests/int/desertInvite)",
  {
    todo: "ja-rf5.6: few isolated returns a game, so it swings (over two days, 1200 s, with the first build's 20 s lift: median 7.2x, pass 5/10)",
  },
  () => {
    // The desert ant (desertSpec sets no species; review of #186, S1), over two days, as its figures were measured.
    const m = runAssay(desertInvitation, 1, { game: { species: DESERT_ANT } }, 1200).metrics;
    assert.equal(m.pass, 1, `ratio ${m.ratio}`);
  },
);

// The builder (PRD §73.1, ja-kjj8.1): B1 passes 10/10 on seeds 1–10 (median 6.4×, worst 4.3); B2 fails 0/10 (delivery
// after the wall at a median 14 % of before).
test("B1 a crayon line is followed: ≥ 3× its undrawn mirror", () => {
  for (const seed of [1, 4]) {
    const m = runAssay(crayonLine, seed).metrics;
    assert.equal(m.pass, 1, `seed ${seed}: lineRatio ${m.lineRatio}`);
  }
});

test(
  "B2 a rock wall across a trail: food comes home again by another way",
  { todo: "ja-y94o: carriers stall at the wall (median 14 % of before)" },
  () => {
    const m = runAssay(wall, 1).metrics;
    assert.equal(m.pass, 1, `afterShare ${m.afterShare}`);
  },
);
