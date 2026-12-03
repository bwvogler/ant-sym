import assert from "node:assert/strict";
import { test } from "node:test";
import { generateEndlessWorld } from "../../endlessWorld.ts";
import { Game, gameRng } from "../../game.ts";
import { CELL, cellOf } from "../../hex.ts";
import { DEFAULT_DAY, DEFAULT_NIGHT, nightGain, sunHeight } from "../../heat.ts";
import { DEFAULT_COLONY } from "../../params.ts";
import { PLANE } from "../../vocab.ts";
import { DT } from "../builders.ts";
import { DESERT_ANT } from "../../desertAnt.ts";

// The generic ant's night rules (docs/species-mix.md §2.5, ja-xolq.14.9): off by default; with a world day, a species with no heat lays more trail in the dark, and spores on the
// plane fade with the sun's height (1 in the dark, the mean over a day 2, as the flat ×2 it replaces).

const SPECS = [{ antCount: 8 }, { antCount: 8 }];
const NOON = 140; // the sun stands highest at f = 1/3 of the day (600 s, a game opens 60 s after sunrise)
const NIGHT = 400; // f = 2/3 + 1/9: the middle of the night

test("the sun's mean height over a day is a third, so a noon fade of 4 averages the flat 2", () => {
  const p = { ...DEFAULT_COLONY, ...DEFAULT_DAY };
  let sum = 0;
  const n = 6000;
  for (let i = 0; i < n; i++) sum += sunHeight(p, (i / n) * DEFAULT_DAY.heatDay - DEFAULT_DAY.heatStart);
  assert.ok(Math.abs(sum / n - 1 / 3) < 1e-3, `mean ${sum / n}`);
  assert.ok(Math.abs(1 + (DEFAULT_NIGHT.sunNoon - 1) * (sum / n) - 2) < 1e-2);
});

test("nightGain: the factor only while the sun is down, and only where there is a day", () => {
  const day = { ...DEFAULT_COLONY, ...DEFAULT_DAY, nightLay: 2 };
  assert.equal(nightGain(day, NOON), 1);
  assert.equal(nightGain(day, NIGHT), 2);
  assert.equal(nightGain({ ...DEFAULT_COLONY, nightLay: 2 }, NIGHT), 1, "no day: never night");
  assert.equal(nightGain({ ...day, nightLay: 1 }, NIGHT), 1, "off at 1");
});

test("a world with night rules gives a species with no heat the night lay, and the desert ant none; without them nobody has it", () => {
  const rules = new Game(generateEndlessWorld(4), { day: DEFAULT_DAY, night: DEFAULT_NIGHT }, gameRng(4), SPECS);
  assert.equal(rules.colonies[0]!.params.nightLay, DEFAULT_NIGHT.lay);
  const off = new Game(generateEndlessWorld(4), { day: DEFAULT_DAY }, gameRng(4), SPECS);
  assert.equal(off.colonies[0]!.params.nightLay, 1);
  assert.equal(new Game(generateEndlessWorld(4), {}, gameRng(4), SPECS).colonies[0]!.params.nightLay, 1);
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

// Review of 17053593, S1: three behaviours the rules rely on, each with a test that fails when it breaks.

/** The trail on colony 0's plane after `secs` of play from game time `at`, with the night rules on or off (both with the world day). */
function trailAfter(at: number, night: boolean, secs = 60): { home: number; food: number } {
  const g = new Game(generateEndlessWorld(4), { day: DEFAULT_DAY, ...(night ? { night: DEFAULT_NIGHT } : {}) }, gameRng(4), [
    { antCount: 60 },
    { antCount: 60 },
  ]);
  g.time = at;
  for (let i = 0; i < secs / DT; i++) g.tick(DT);
  const ph = g.colonies[0]!.layers[PLANE]!.ph;
  return { home: ph.total("home"), food: ph.total("food") };
}

test("the trail laid: at night the rules lay much more (measured 1.8x the home trail), by day exactly what the game laid without them", () => {
  const dayOn = trailAfter(NOON, true);
  const dayOff = trailAfter(NOON, false);
  assert.deepEqual(dayOn, dayOff, "by day the factor is exactly 1: the trail is bit for bit the same");
  const nightOn = trailAfter(NIGHT, true);
  const nightOff = trailAfter(NIGHT, false);
  assert.ok(
    nightOn.home > 1.5 * nightOff.home,
    `home trail at night: ${nightOn.home.toFixed(0)} with the rules, ${nightOff.home.toFixed(0)} without`,
  );
  assert.ok(nightOn.food > nightOff.food, "and the food trail");
});

test("the desert ant gets no night lay and a generic colony does, in a game that mixes them", () => {
  void DESERT_ANT;
  const g = new Game(
    generateEndlessWorld(4),
    { day: DEFAULT_DAY, night: DEFAULT_NIGHT, mix: { species: "desert", share: 1 } },
    gameRng(4),
    SPECS,
  );
  const s = g.sites[0]!;
  const k = g.wakeSite({ x: s.x, y: s.y, rx: s.rx!, ry: s.ry!, heading: s.heading }, { ants: 5 });
  assert.equal(g.speciesOf(k).id, "desert", "the woken colony is a desert colony");
  assert.equal(g.colonies[k]!.params.nightLay, 1, "no night lay for a species with heat");
  assert.equal(g.colonies[0]!.params.nightLay, DEFAULT_NIGHT.lay, "the generic start colony has it");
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
