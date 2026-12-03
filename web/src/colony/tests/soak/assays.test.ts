import { test } from "node:test";
import assert from "node:assert/strict";
import { CURTAIN, LIFESPAN } from "../../colony.ts";
import { centreX, centreY } from "../../hex.ts";
import { deplete, gameOf, nurseZoneProbe, onPlane, oneAssay, runAssay, runGame, withFirstColony, withOverrides } from "../../experiment.ts";
import { Game, gameRng } from "../../game.ts";
import { localResponses } from "../../responses.ts";
import { generateOneWorld } from "../../oneWorld.ts";
import { arena, oneColony, smallOne } from "../builders.ts";

// The behaviour assays (experiment.ts), the gate: the ones today's ants pass, short, two seeds each.
// The ones they don't pass yet are `todo` in tests/slow/assays.test.ts, with the behaviour MR meant to
// make them pass (docs/PRD.md §42). Full sweeps: npm run exp.
// A3 (assaysDeplete.test.ts) and A4 (assaysAlarm.test.ts) on one world have a file each: this one took 54 to 116 s on CI of a 120 s limit.

test("runGame: the same seed gives the same numbers", () => {
  const a = runAssay(oneAssay("deplete"), 3, {}, 90).metrics;
  const b = runAssay(oneAssay("deplete"), 3, {}, 90).metrics;
  assert.deepEqual(a, b);
});

test("runGame: a game is one world, so a spec on a bare arena is refused (onPlane or oneArena make one)", () => {
  assert.throws(() => runGame({ seed: 1, seconds: 1, map: arena(), colonies: [{ antCount: 5 }] }), /one world/);
  runGame(onPlane({ seed: 1, seconds: 1, map: arena(), colonies: [{ antCount: 5 }] }));
});

test("runGame builds the game the page builds (one world, gameRng): same numbers after 10 s", () => {
  // runGame's default map is still the side view's until Game is one world only (S2.3d); one world is named here.
  const { game } = runGame({
    seed: 4,
    map: (seed) => generateOneWorld(seed),
    seconds: 10,
    colonies: [{ antCount: 150 }, { antCount: 150 }],
  });
  const page = new Game(generateOneWorld(4), {}, gameRng(4), [{ antCount: 150 }, { antCount: 150 }]);
  for (let k = 0; k < 300; k++) page.tick(1 / 30);
  assert.equal(page.colonies[0]!.stored, game.colonies[0]!.stored);
  assert.equal(page.colonies[1]?.stored, game.colonies[1]?.stored);
  assert.equal(page.colonies[0]!.decisions, game.colonies[0]!.decisions);
});

test("overrides: channel params merge per field and reach the pheromone fields", () => {
  const spec = withOverrides(deplete.spec(1), { colony: { deposit: 9, channels: { food: { evaporation: 0.5 } } } });
  assert.equal(spec.colonies?.[0]?.colony?.deposit, 9);
  const { c } = oneColony(10, { ...spec.colonies?.[0]?.colony });
  assert.equal(c.ph.params.food.evaporation, 0.5);
  assert.equal(c.ph.params.food.diffusion, 0.3);
  assert.equal(c.ph.params.alarm.evaporation, 0.25);
});

test("overrides: a fight override keeps the other fight params; second-colony params reach the second colony", () => {
  const spec = withOverrides(
    { ...deplete.spec(1), colonies: [{ antCount: 10 }, { antCount: 10 }] },
    { game: { fight: { rate: 3 } }, second: { deposit: 7 } },
  );
  assert.equal(spec.game?.fight?.rate, 3);
  assert.equal(spec.game?.fight?.alarm, 8);
  const g = new Game(smallOne(1), {}, gameRng(1), spec.colonies);
  assert.equal(g.colonies[1]?.params.deposit, 7);
  assert.equal(g.colonies[0]!.params.deposit, 4);
});

test("overrides on a listed spec: both reaches every colony, secondPolicy only the second, gameOf builds the list", () => {
  const base = { ...deplete.spec(1), colonies: [{ antCount: 10 }, { antCount: 12 }, { antCount: 14 }] };
  const both = withOverrides(base, { both: { deposit: 6 } });
  assert.deepEqual(
    both.colonies?.map((c) => c.colony?.deposit),
    [6, 6, 6],
  );
  const pol = (() => 0) as never;
  const rp = withOverrides(base, { policy: pol, secondPolicy: pol });
  assert.equal(rp.colonies?.[0]?.policy, pol);
  assert.equal(rp.colonies?.[1]?.policy, pol);
  assert.equal(rp.colonies?.[2]?.policy, undefined);
  assert.equal(withOverrides(base, { secondPolicy: pol }).colonies?.[0]?.policy, undefined);
  const { game } = gameOf({ seed: 1, seconds: 0, map: () => smallOne(1), colonies: [{ antCount: 10 }, { antCount: 12 }] });
  assert.deepEqual(
    game.colonies.map((c) => c.params.antCount),
    [10, 12],
  );
});

test("overrides on a spec with no colony list keep the default's clamp: a one-nest world builds one colony (review of #321, S1)", () => {
  const map = () => generateOneWorld(2, { plane: { size: { w: 160, h: 100 }, nestCount: 1 } });
  const base = { seed: 2, seconds: 0, map };
  assert.equal(gameOf(base).game.colonies.length, 1, "the default alone");
  for (const spec of [withOverrides(base, { both: { deposit: 6 } }), withOverrides(base, { colony: { deposit: 6 } })]) {
    const { game } = gameOf(spec);
    assert.equal(game.colonies.length, 1);
    assert.equal(game.colonies[0]!.params.deposit, 6);
  }
  assert.equal(gameOf(withFirstColony(base, { colony: { deposit: 7 } })).game.colonies[0]!.params.deposit, 7);
  // On a two-nest world the same specs build the pair.
  assert.equal(gameOf({ ...base, map: () => generateOneWorld(2, { plane: { size: { w: 160, h: 100 } } }) }).game.colonies.length, 2);
});

test("overrides: responses replace the assay's own hook by hook", () => {
  const base = { ...deplete.spec(1), colonies: [{ antCount: 10, responses: { ...localResponses, trailRate: () => 3 } }] };
  const spec = withOverrides(base, { responses: { get: () => false } });
  const t = {
    mode: "explore",
    carrying: "none",
    porter: false,
    digging: false,
    place: "out",
    offered: "none",
    enemy: false,
    stance: "forage",
    quality: "fair",
    alarm: "none",
    odds: "none",
    returns: "none",
    raid: "strong",
    crowd: "few",
    sun: "unseen",
    deliveryAttempt: "none",
    deliveryTarget: "none",
    deliveryPlace: "none",
  } as const;
  assert.equal(spec.colonies?.[0]?.responses?.get(t), false);
  assert.equal(spec.colonies?.[0]?.responses?.trailRate(t), 3, "the assay's own trailRate stays");
  assert.equal(spec.colonies?.[0]?.responses?.carry(t), "take");
});

test("nurseZoneProbe: a young ant on the brood and a middle-aged one five cells off give a margin of 5 (ja-k4k.15.1; review of #192, N7)", () => {
  const g = new Game(smallOne(2), {}, gameRng(1), [{ antCount: 2 }]);
  const c = g.colonies[0]!;
  const royal = g.world!.curtain.chambers!.list.find((k) => k.colony === 0 && k.role === "royal")!;
  const y = royal.floorRow - 2;
  const x = royal.x0 + 1;
  c.brood.items.length = 0;
  c.brood.add(x, y, royal.id);
  // A held item is in a nurse's jaws: not where the brood lies, so the probe leaves it out.
  c.brood.add(x + 5, y, royal.id).held = 0;
  for (let i = 0; i < c.n; i++) c.alive[i] = i < 2 ? 1 : 0;
  c.age[0] = 0.02 * LIFESPAN;
  c.age[1] = 0.22 * LIFESPAN;
  c.under[0] = c.under[1] = 1;
  c.putAnt(0, CURTAIN, centreX(x, y), centreY(y));
  c.putAnt(1, CURTAIN, centreX(x + 5, y), centreY(y));
  assert.deepEqual([c.band(0), c.band(1)], [0, 1], "a young and a middle-aged ant (the test's own check)");
  const probe = nurseZoneProbe();
  g.time = 120;
  probe.tick(g, 0);
  const m = probe.summary(g);
  assert.equal(m.youngToBrood, 0);
  assert.equal(m.middleToBrood, 5);
  assert.equal(m.margin, 5);
});

test("heldProbe: a carrier that won't put its food down at home counts as carrying, though the nest resets its clock", () => {
  const run = (drop: () => boolean) =>
    runGame({
      seed: 1,
      map: smallOne,
      seconds: 200,
      // the recovery after refused unloading (dropRefusalLimit, ja-g7nz) is off here: this test is about the probe's count of a carrier that never puts down
      colonies: [{ antCount: 60, responses: { ...localResponses, drop }, colony: { dropRefusalLimit: 0 } }, { antCount: 0 }],
    }).result.metrics;
  const keeps = run(() => false);
  assert.ok(keeps["you.maxCarrying"] > 0, `maxCarrying ${keeps["you.maxCarrying"]}`);
  const local = run(() => true);
  assert.equal(local["you.maxCarrying"], 0);
});
