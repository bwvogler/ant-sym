import assert from "node:assert/strict";
import { test } from "node:test";
import { DESERT_ANT } from "../../desertAnt.ts";
import { generateEndlessWorld } from "../../endlessWorld.ts";
import { Game, gameRng } from "../../game.ts";
import { CELL, cellOf } from "../../hex.ts";
import { DEFAULT_DAY, DEFAULT_NIGHT, sunHeight, sunSeenBy } from "../../heat.ts";
import { DEFAULT_COLONY } from "../../params.ts";
import { touchOn } from "../../sense.ts";
import { CURTAIN, PLANE } from "../../vocab.ts";
import { DT } from "../builders.ts";

// The night rule and the sun-height sense (docs/species-mix.md §2.5, PRD §101; owner 2026-12-03): spores on the plane fade with the sun's height (1 in the dark, the mean over a day 2,
// as the flat x2 it replaces), a world process; and every ant, whatever its species, senses the sun's height as the sky shows it (`sunSeenBy`). The trail multiplier of the first
// version is gone: an ant's choice must come from what it senses.

const SPECS = [{ antCount: 8 }, { antCount: 8 }];
const NOON = DEFAULT_DAY.heatDay / 3 - DEFAULT_DAY.heatStart; // the sun stands highest at f = 1/3 of the day (a game opens heatStart s after sunrise)
const NIGHT = (7 / 9) * DEFAULT_DAY.heatDay - DEFAULT_DAY.heatStart; // f = 2/3 + 1/9: the middle of the night

test("the sun's mean height over a day is a third, so a noon fade of 4 averages the flat 2", () => {
  const p = { ...DEFAULT_COLONY, ...DEFAULT_DAY };
  let sum = 0;
  const n = 6000;
  for (let i = 0; i < n; i++) sum += sunHeight(p, (i / n) * DEFAULT_DAY.heatDay - DEFAULT_DAY.heatStart);
  assert.ok(Math.abs(sum / n - 1 / 3) < 1e-3, `mean ${sum / n}`);
  assert.ok(Math.abs(1 + (DEFAULT_NIGHT.sunNoon - 1) * (sum / n) - 2) < 1e-2);
});

/** The spores left on a patch of the plane, far from every colony, after `seconds` at game time `at`. */
function fade(night: boolean, at: number, seconds = 30): number {
  const g = new Game(generateEndlessWorld(4), { day: DEFAULT_DAY, ...(night ? { night: DEFAULT_NIGHT } : {}) }, gameRng(4), SPECS);
  const h = (g.colonies[0]!.layers[PLANE] as { nest: { x: number; y: number } }).nest;
  g.paintSpores(h.x + 1400, h.y, 3, 5, 0, 0, PLANE);
  cellOf(h.x + 1400, h.y);
  const [cx, cy] = [CELL[0] as number, CELL[1] as number];
  const before = g.fungus.spores.get(cx, cy);
  assert.ok(before > 0, "spores were painted");
  g.time = at; // the sky is the game's clock, whatever the colonies' own
  for (let i = 0; i < seconds / DT; i++) g.tick(DT);
  return g.fungus.spores.get(cx, cy) / before;
}

test("with night rules, spores on the plane last through the night and burn at noon; without them the fade is the flat figure either time", () => {
  const nightKept = fade(true, NIGHT);
  const noonKept = fade(true, NOON);
  assert.ok(nightKept > noonKept, `the night keeps more (${nightKept.toFixed(3)}) than noon (${noonKept.toFixed(3)})`);
  const flatNight = fade(false, NIGHT);
  const flatNoon = fade(false, NOON);
  assert.ok(Math.abs(flatNight - flatNoon) < 1e-9, "the flat fade does not depend on the hour");
});

test("night rules without a world day are inert: the spores stay finite and fade as the flat figure does", () => {
  const g = new Game(generateEndlessWorld(4), { night: DEFAULT_NIGHT }, gameRng(4), SPECS);
  const h = (g.colonies[0]!.layers[PLANE] as { nest: { x: number; y: number } }).nest;
  g.paintSpores(h.x + 1400, h.y, 3, 5, 0, 0, PLANE);
  cellOf(h.x + 1400, h.y);
  const [cx, cy] = [CELL[0] as number, CELL[1] as number];
  const before = g.fungus.spores.get(cx, cy);
  for (let i = 0; i < 30 / DT; i++) g.tick(DT);
  const kept = g.fungus.spores.get(cx, cy) / before;
  assert.ok(Number.isFinite(kept), `finite (${kept})`);
  assert.ok(kept > 0 && kept < 1, `faded, not gone (${kept})`);
});

test("every ant senses the sun's height as the sky shows it: high at noon, down at night, low at dawn; unseen underground and in a world with no day", () => {
  const g = new Game(generateEndlessWorld(4), { day: DEFAULT_DAY }, gameRng(4), SPECS);
  const c = g.colonies[0]!;
  c.layer[0] = PLANE;
  const seen = (at: number) => {
    g.time = at;
    g.tick(DT);
    return sunSeenBy(c, 0);
  };
  assert.equal(seen(NOON), "high");
  assert.equal(seen(NIGHT), "down");
  assert.equal(seen(-55), "low", "at sunrise (the game opens 60 s later, with the sun already at the threshold of high)");
  c.layer[0] = CURTAIN;
  assert.equal(seen(NOON), "unseen", "deep in the nest it sees no sky");
  const plain = new Game(generateEndlessWorld(4), {}, gameRng(4), SPECS).colonies[0]!;
  plain.layer[0] = PLANE;
  assert.equal(sunSeenBy(plain, 0), "unseen", "no day, no sun to see");
});

test("the sense is on what an ant touches, for the responses to read, and the generic and the desert ant of one game see the same sky", () => {
  void DESERT_ANT;
  const g = new Game(generateEndlessWorld(4), { day: DEFAULT_DAY, mix: { species: "desert", share: 1 } }, gameRng(4), SPECS);
  const s = g.sites[0]!;
  const k = g.wakeSite({ x: s.x, y: s.y, rx: s.rx!, ry: s.ry!, heading: s.heading }, { ants: 5 });
  assert.equal(g.speciesOf(k).id, "desert");
  g.time = NIGHT;
  g.tick(DT);
  for (const c of [g.colonies[0]!, g.colonies[k]!]) {
    c.layer[0] = PLANE;
    assert.equal(touchOn(c, 0, false, 0, "none", "none").sun, "down", `${c.params.maxAnts}: the sun is down for both`);
  }
});
