import { test } from "node:test";
import assert from "node:assert/strict";
import { Game } from "../../game.ts";
import { DEFAULT_COLONY } from "../../params.ts";
import { localPolicy } from "../../colony.ts";
import { readMode } from "../../colonyBrain.ts";
import { mulberry32 } from "../../world.ts";
import { isWeighted, pick, topOf, unitOf as unitOfText, weigh, weightedValid, weightsOf } from "../../weighted.ts";
import { MODES, type Mode, type Policy } from "../../vocab.ts";
import { smallOne, ticks } from "../builders.ts";

// Jev's mode with its probabilities (ja-nan3; weighted.ts): kept with the answer, drawn from by each ant with its
// colony's rng, and drawn afresh after `reroll` seconds; a policy that never draws leaves the game as it was.

const MODES_ALL = [...MODES];

test("weigh keeps Jev's choice first, the other allowed modes by probability, and drops what would almost never be drawn", () => {
  assert.equal(
    weigh("follow", { follow: 0.6, explore: 0.3, return: 0.098, fight: 0.002 }, MODES_ALL),
    "follow=0.601,explore=0.301,return=0.098",
  );
  // renormalised over what is kept; a choice that is not the most likely still comes first (it is what the caches held)
  assert.equal(weigh("explore", { follow: 0.5, explore: 0.25, fight: 0.25 }, ["follow", "explore"]), "explore=0.333,follow=0.667");
  assert.equal(weigh("return", undefined, MODES_ALL), "return", "no probabilities: a bare mode");
  assert.equal(
    weigh("return", { return: 0.999, explore: 0.001 }, MODES_ALL),
    "return=1",
    "nothing else worth drawing: certain, and marked as asked",
  );
  assert.equal(weigh("fight", { explore: 1 }, MODES_ALL), "fight", "probabilities that miss the choice are not trusted");
});

test("readMode reads a reply's probabilities over the modes allowed", () => {
  const answers = {
    s0_mode: { type: "choice" as const, choice: "follow", probabilities: { follow: 0.7, explore: 0.2, return: 0.1 } },
    s1_mode: { type: "choice" as const, choice: "follow" },
    s2_mode: { type: "choice" as const, choice: "dance", probabilities: { dance: 1 } },
  };
  assert.equal(readMode(answers, "s0"), "follow=0.7,explore=0.2,return=0.1");
  assert.equal(readMode(answers, "s0", ["follow", "return"]), "follow=0.875,return=0.125", "a species' modes only");
  assert.equal(readMode(answers, "s1"), "follow");
  assert.equal(readMode(answers, "s2"), null);
});

test("an answer parses, checks and reads its choice whether weighted or bare", () => {
  assert.equal(topOf("follow=0.7,explore=0.3"), "follow");
  assert.equal(topOf("follow"), "follow");
  assert.deepEqual(weightsOf("follow=0.7,explore=0.3"), [
    ["follow", 0.7],
    ["explore", 0.3],
  ]);
  assert.deepEqual(weightsOf("follow"), [["follow", 1]]);
  assert.equal(weightsOf("follow=x"), null);
  assert.equal(weightsOf("follow=1.5"), null);
  assert.equal(isWeighted("follow"), false);
  const ok = (m: string) => (MODES as readonly string[]).includes(m);
  assert.ok(weightedValid("follow=0.7,explore=0.3", ok));
  assert.ok(weightedValid("return", ok));
  assert.ok(!weightedValid("follow=0.7,dance=0.3", ok));
  assert.ok(!weightedValid("", ok));
});

test("pick draws once by probability, and not at all without a draw, from a bare answer or at temperature 0", () => {
  let calls = 0;
  const at = (u: number) => Object.assign(() => (calls++, u), { temperature: 1 });
  const w = "follow=0.6,explore=0.3,return=0.1";
  assert.equal(pick(w), "follow");
  assert.equal(pick(w, at(0)), "follow");
  assert.equal(pick(w, at(0.65)), "explore");
  assert.equal(pick(w, at(0.95)), "return");
  assert.equal(calls, 3, "one draw a pick");
  calls = 0;
  assert.equal(pick("return", at(0.95)), "return");
  assert.equal(pick("return=1", at(0.95)), "return");
  assert.equal(
    pick(
      w,
      Object.assign(() => (calls++, 0.95), { temperature: 0 }),
    ),
    "follow",
  );
  assert.equal(calls, 0, "a bare or certain answer and temperature 0 never draw");
  // temperature flattens or sharpens: at a high one the three are close to even, at a low one Jev's choice almost always
  const share = (temperature: number) => {
    let follow = 0;
    for (let k = 0; k < 1000; k++)
      if (
        pick(
          w,
          Object.assign(() => (k + 0.5) / 1000, { temperature }),
        ) === "follow"
      )
        follow++;
    return follow / 1000;
  };
  assert.ok(Math.abs(share(1) - 0.6) < 0.01);
  assert.ok(share(100) < 0.36 && share(100) > 0.31, `high temperature: ${share(100)}`);
  assert.ok(share(0.1) > 0.98, `low temperature: ${share(0.1)}`);
});

const game = (params: { reroll?: number; rerollLaw?: number; sampleTemp?: number } = {}) =>
  new Game(smallOne(1), {}, mulberry32(3), [{ antCount: 40, colony: params }, { antCount: 10 }]);

/** A policy that answers every situation with the same distribution, drawn from as the page's does. */
const drawing =
  (w: string): Policy =>
  (_s, draw) =>
    pick(w, draw) as Mode;

test("ants of one colony asked the same weighted answer draw different modes, and draw again after `reroll` seconds", () => {
  const g = game({ reroll: 2 });
  const c = g.colonies[0]!;
  c.bindPolicy("mode", drawing("explore=0.5,follow=0.5"));
  ticks(g, 3);
  const empty = [...Array(c.params.antCount).keys()].filter((i) => c.alive[i] && !c.carrying[i] && !c.pellet[i]);
  const modes = new Set(empty.map((i) => c.mode[i]));
  assert.ok(modes.size >= 2, "one situation, more than one mode");
  assert.ok(
    empty.some((i) => c.redraw[i] > 0),
    "an ant that drew has a clock to draw again",
  );
});

test("an ant draws again on the clock: the same game asks its policy more often with `reroll` on than off", () => {
  // Situations change often in a small world, so the count alone says little: the same game with the clock on and off
  // does (review of #169, S1: both mutations of the clock, never counted down or not forgetting the question, gave equal counts).
  const asked = (reroll: number) => {
    const g = game({ reroll });
    let n = 0;
    g.colonies[0]!.bindPolicy("mode", (_s, draw) => (n++, pick("explore=0.5,follow=0.5", draw) as Mode));
    ticks(g, 5 * 30);
    return n;
  };
  const on = asked(0.5);
  const off = asked(0);
  assert.ok(on > off * 1.2, `${on} asks with the clock, ${off} without`);
});

test("the defaults: temperature 0.5 (PRD §68.2), a fixed 10 s hold", () => {
  assert.equal(DEFAULT_COLONY.sampleTemp, 0.5);
  assert.equal(DEFAULT_COLONY.reroll, 10);
  assert.equal(DEFAULT_COLONY.rerollLaw, 0);
});

test("rerollLaw 1: the clocks differ ant to ant and average `reroll`; rerollLaw 0: every clock is `reroll`", () => {
  const clocks = (rerollLaw: number): number[] => {
    const g = game({ reroll: 8, rerollLaw });
    const c = g.colonies[0]!;
    c.bindPolicy("mode", drawing("explore=0.5,follow=0.5"));
    g.tick(1 / 30);
    return [...Array(c.params.antCount).keys()].filter((i) => c.redraw[i] > 0).map((i) => c.redraw[i]!);
  };
  const fixed = clocks(0);
  assert.ok(fixed.length > 10);
  for (const v of fixed) assert.ok(Math.abs(v - 8) < 1e-3, `fixed clock ${v}`);
  const law = clocks(1);
  assert.ok(law.length > 10);
  assert.ok(new Set(law.map((v) => v.toFixed(3))).size > law.length / 2, "the clocks are spread out");
  const mean = law.reduce((a, b) => a + b, 0) / law.length;
  assert.ok(mean > 8 * 0.5 && mean < 8 * 1.6, `mean ${mean.toFixed(1)} of ${law.length} clocks, about 8`);
});

test("a policy that never draws leaves every ant without a clock (the local rule's game is unchanged)", () => {
  const g = game();
  const c = g.colonies[0]!;
  c.bindPolicy("mode", (s) => localPolicy(s));
  ticks(g, 30);
  for (let i = 0; i < c.params.antCount; i++) assert.equal(c.redraw[i], -1);
});

test("the Lab's setChoice reaches every colony, and colonies founded after it", () => {
  const g = game();
  g.setChoice({ sampleTemp: 0.5, reroll: 4 });
  for (const c of g.colonies) assert.deepEqual([c.params.sampleTemp, c.params.reroll], [0.5, 4]);
  const later = g.colonies[g.addColony({ x: 80, y: 50, antCount: 5, odour: 0.5 })]!;
  assert.deepEqual([later.params.sampleTemp, later.params.reroll], [0.5, 4]);
  assert.equal(later.policyDraw.temperature, 0.5, "the draw a colony hands its policy carries its temperature");
});

// The policy path's speed-ups (PRD §95, ja-xsqv.4) are the same draws as before, only made once.

test("unitOf is the finaliser over FNV-1a, and FNV can go on from a prefix's state", async () => {
  const { unitOf, fnvOn, unitFrom, FNV_START } = await import("../../weighted.ts");
  for (const [a, b] of [
    ["0.123|7|2", "|4|carry|out,none"],
    ["", "x"],
    ["prefix", ""],
  ] as const) {
    assert.equal(unitFrom(fnvOn(fnvOn(FNV_START, a), b)), unitOf(a + b), `${a} + ${b}`);
  }
});

test("pick draws the same option from a parsed answer as from its text, at any temperature, and a changed temperature is not served stale", () => {
  const answer = "follow=0.62,explore=0.3,return=0.08";
  // The draw before the memo, written out: p^(1/T), summed in order, walked down.
  const byHand = (u: number, T: number) => {
    const w = weightsOf(answer)!;
    const s = w.map(([, p]) => (T === 1 ? p : p ** (1 / T)));
    let x = u * s.reduce((a, b) => a + b, 0);
    for (let k = 0; k < w.length; k++) if ((x -= s[k]!) < 0) return w[k]![0];
    return w[w.length - 1]![0];
  };
  for (const T of [1, 0.5, 2, 0.5]) {
    for (let k = 0; k < 50; k++) {
      const u = k / 50;
      assert.equal(
        pick(answer, () => u, T),
        byHand(u, T),
        `u ${u}, T ${T}`,
      );
    }
  }
  assert.equal(
    pick("return=1", () => 0.9, 1),
    "return",
    "a certain answer is its choice",
  );
  assert.equal(
    pick("return=1", () => 0.9, 1),
    "return",
    "and still is, from the memo",
  );
});

test("an ant's response draw is the hash of the whole string, also after a load sets another salt", () => {
  const g = new Game(smallOne(4), {}, mulberry32(9), [{ antCount: 30 }]);
  const c = g.colonies[0]!;
  const whole = (i: number, salt: string) => {
    const at = `${c.drawSalt}|${i}|${c.gen[i]}`;
    const r = c.params.reroll;
    const epoch = r > 0 ? Math.floor(c.time / r + unitOfText(at)) : 0;
    return unitOfText(`${at}|${epoch}|${salt}`);
  };
  ticks(g, 60);
  for (const i of [0, 3, 17]) assert.equal(c.antDraw(i)("carry|out"), whole(i, "carry|out"));
  // A load (or anything) may set another salt: no ant's cached part may outlive it.
  c.drawSalt = 0.25;
  for (const i of [0, 3, 17]) assert.equal(c.antDraw(i)("drop|in"), whole(i, "drop|in"));
  // A new generation in a slot (an ant died and another was born there) is a new part too.
  c.gen[3]! += 1;
  assert.equal(c.antDraw(3)("get|out"), whole(3, "get|out"));
});
