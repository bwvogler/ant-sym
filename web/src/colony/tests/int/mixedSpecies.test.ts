import assert from "node:assert/strict";
import { test } from "node:test";
import { DESERT_ANT } from "../../desertAnt.ts";
import { generateEndlessWorld } from "../../endlessWorld.ts";
import { Game, gameRng, wildOdour } from "../../game.ts";
import { odourDistance, odourSalt } from "../../recognition.ts";
import { hash01 } from "../../world.ts";
import { DEFAULT_DAY, groundHeat, heatStep, sunDown, sunSeen } from "../../heat.ts";
import { PLANE } from "../../vocab.ts";
import { DT } from "../builders.ts";
import { GENERIC_ANT } from "../../species.ts";

// Mixed worlds, the plumbing (docs/species-mix.md, ja-xolq.14.1): a colony may name its own species; a game that names none is unchanged.

const SPECS = [{ antCount: 30 }, { antCount: 30 }];
const game = (seed = 4) => new Game(generateEndlessWorld(seed), {}, gameRng(seed), SPECS);

test("a woken site names its species: its params and mode words are that species', and the start colonies keep the game's", () => {
  void DESERT_ANT; // importing the module registers it
  const g = game();
  const s = g.sites[0]!;
  const k = g.wakeSite({ x: s.x, y: s.y, rx: s.rx!, ry: s.ry!, heading: s.heading }, { species: "desert" });
  assert.equal(g.colonies[k]!.params.maxAnts, DESERT_ANT.params.maxAnts, "the desert ant's cap");
  assert.notEqual(g.colonies[k]!.params.maxAnts, g.colonies[0]!.params.maxAnts);
  assert.equal(g.colonies[0]!.params.maxAnts, GENERIC_ANT.params.maxAnts ?? g.colonies[0]!.params.maxAnts, "a start colony is the game's");
  assert.equal(g.founded.at(-1)!.species, "desert", "the founding keeps the id, so a save builds it again");
});

test("wokenCount counts the wild sites woken, once each (Era 5 opens on the first: PRD §102.6)", () => {
  const g = game();
  assert.equal(g.wokenCount, 0, "a new game has woken none");
  const [a, b] = g.sites;
  const wake = (s: NonNullable<typeof a>) => g.wakeSite({ x: s.x, y: s.y, rx: s.rx!, ry: s.ry!, heading: s.heading });
  wake(a!);
  assert.equal(g.wokenCount, 1);
  wake(a!);
  assert.equal(g.wokenCount, 1, "waking a site twice is the colony already woken");
  wake(b!);
  assert.equal(g.wokenCount, 2);
});

test("naming no species (or the game's own) leaves the founding as it was: no species key, so saves and goldens are unchanged", () => {
  const g = game();
  const [a, b] = g.sites;
  g.wakeSite({ x: a!.x, y: a!.y, rx: a!.rx!, ry: a!.ry!, heading: a!.heading });
  g.wakeSite({ x: b!.x, y: b!.y, rx: b!.rx!, ry: b!.ry!, heading: b!.heading }, { species: GENERIC_ANT.id });
  for (const f of g.founded) assert.equal("species" in f, false);
});

test("a mixed game saves and loads: the woken colony is built again as its species", () => {
  void DESERT_ANT;
  const g = game();
  const s = g.sites[0]!;
  const k = g.wakeSite({ x: s.x, y: s.y, rx: s.rx!, ry: s.ry!, heading: s.heading }, { species: "desert" });
  const saved = g.save();
  const h = game();
  h.load(saved);
  assert.equal(h.colonies[k]!.params.maxAnts, DESERT_ANT.params.maxAnts);
});

// Seven tenths through the world's day: the night has begun.
const NIGHT_AT = 0.7 * DEFAULT_DAY.heatDay - DEFAULT_DAY.heatStart;

test("a world day gives every colony the sky; only a species with heat takes heat from it (ja-xolq.14.8)", () => {
  void DESERT_ANT;
  const g = new Game(generateEndlessWorld(4), { day: DEFAULT_DAY }, gameRng(4), SPECS);
  const s = g.sites[0]!;
  const k = g.wakeSite({ x: s.x, y: s.y, rx: s.rx!, ry: s.ry!, heading: s.heading }, { species: "desert" });
  const [a, wild] = [g.colonies[0]!, g.colonies[k]!];
  for (const c of [a, wild]) assert.equal(c.params.heatDay, DEFAULT_DAY.heatDay, "one sky");
  assert.equal(sunDown(a.params, NIGHT_AT), sunDown(wild.params, NIGHT_AT), "the same night for both");
  assert.equal(sunDown(a.params, NIGHT_AT), true, "and the generic colony's sky has a night");
  assert.equal(a.params.heatBody, false, "the generic ant takes no body heat");
  assert.equal(wild.params.heatBody, true, "the desert ant does");
  for (let i = 0; i < 300; i++) g.tick(DT);
  for (let i = 0; i < a.n; i++) assert.equal(a.bodyHeat[i], 0, "no body heat on a generic ant, even on the plane at noon");
});

test("without a world day nothing changes: the generic colony has no day, and a desert game keeps its own", () => {
  const g = game();
  assert.equal(g.colonies[0]!.params.heatDay, 0);
  assert.equal(g.colonies[0]!.params.heatBody, true, "the default: heat is applied wherever a day is set");
});

// The odour regions and the wake pick (ja-xolq.14.3, .5): the other species is always a stranger; the pick is a pure hash of the site.
function wake(g: Game, n: number): void {
  while (g.colonies.length < n) {
    const s = g.sites[0];
    if (!s) break;
    g.wakeSite({ x: s.x, y: s.y, rx: s.rx!, ry: s.ry!, heading: s.heading }, { ants: 5 });
  }
}

test("in a mixed world the desert ant smells like a stranger to every generic colony, start and wild, and the generic wild colonies keep out of its region", () => {
  void DESERT_ANT;
  const g = new Game(generateEndlessWorld(6), { mix: { species: "desert", share: 0.5 } }, gameRng(6), SPECS);
  wake(g, 24);
  const tol = g.recognition.params.tolerance;
  const gap = (a: number, b: number) => {
    const [x, y] = [g.colonies[a]!, g.colonies[b]!];
    return odourDistance(x.odourAxes, x.nestVec, 0, y.nestVec, 0, x.odourW);
  };
  const desert = g.colonies.map((c, k) => (c.params.maxAnts === DESERT_ANT.params.maxAnts ? k : -1)).filter((k) => k >= 0);
  const generic = g.colonies.map((_, k) => k).filter((k) => !desert.includes(k));
  assert.ok(desert.length >= 4 && generic.length >= 6, `both species woke (${desert.length} desert, ${generic.length} generic)`);
  for (const d of desert)
    for (const o of generic)
      assert.ok(gap(d, o) > tol, `desert ${d} vs generic ${o}: ${gap(d, o).toFixed(3)} is within the tolerance ${tol}`);
});

test("the pick of a site's species is a pure hash: the same in two games, and about the share", () => {
  void DESERT_ANT;
  const picks = (seed: number) => {
    const g = new Game(generateEndlessWorld(seed), { mix: { species: "desert", share: 0.5 } }, gameRng(seed), SPECS);
    wake(g, 30);
    return g.founded.map((f) => `${f.wild!.rx},${f.wild!.ry}:${f.species ?? "-"}`);
  };
  assert.deepEqual(picks(6), picks(6));
  const p = picks(6);
  const share = p.filter((s) => s.endsWith("desert")).length / p.length;
  assert.ok(share > 0.25 && share < 0.75, `about half of ${p.length} woke as desert (${share.toFixed(2)})`);
});

test("without a mix a wild colony's odour is the hash it always was", () => {
  assert.deepEqual(
    wildOdour(6, 3, -2, 4),
    [0, 1, 2, 3].map((k) => hash01(6, odourSalt(k), 3, -2)),
  );
});

test("every colony reads the day on the game's clock: a colony woken late shares the sky, not a day of its own", () => {
  const g = new Game(generateEndlessWorld(4), { day: DEFAULT_DAY }, gameRng(4), SPECS);
  for (let i = 0; i < 30 / DT; i++) g.tick(DT);
  g.time = 500; // late in the night
  const s = g.sites[0]!;
  const k = g.wakeSite({ x: s.x, y: s.y, rx: s.rx!, ry: s.ry!, heading: s.heading }, { ants: 5 });
  g.tick(DT);
  assert.equal(g.colonies[k]!.time < 1, true, "its own clock is young");
  assert.ok(Math.abs(g.colonies[k]!.sky - g.time) <= DT + 1e-9, "its sky is the game's, to within a tick");
  assert.ok(Math.abs(g.colonies[0]!.sky - g.time) <= DT + 1e-9);
});

test("a species whose odour region is on an axis the game lacks is refused, not silently mixed", () => {
  void DESERT_ANT;
  const g = new Game(generateEndlessWorld(4), { recognition: { odourAxes: 2 } }, gameRng(4), SPECS);
  const s = g.sites[0]!;
  assert.throws(() => g.wakeSite({ x: s.x, y: s.y, rx: s.rx!, ry: s.ry!, heading: s.heading }, { species: "desert" }), /odour axis 3/);
});

// What reads the day must read it on the sky, not on a colony's own clock (review of 3a074423, S4): each test would fail if its reader went back to `.time`.
// Late in the night: nine tenths through the world's day (the night is its last third).
const LATE = 0.9 * DEFAULT_DAY.heatDay - DEFAULT_DAY.heatStart;
function wokenLate(at = LATE) {
  const g = new Game(generateEndlessWorld(4), { day: DEFAULT_DAY }, gameRng(4), SPECS);
  for (let i = 0; i < 30 / DT; i++) g.tick(DT);
  g.time = at; // late in the night: the sun is down
  const s = g.sites[0]!;
  const k = g.wakeSite({ x: s.x, y: s.y, rx: s.rx!, ry: s.ry!, heading: s.heading }, { species: "desert", ants: 5 });
  g.tick(DT);
  const c = g.colonies[k]!;
  c.layer[0] = PLANE;
  return { g, k, c };
}

test("the desert ant of a colony woken late sees the sun as the world has it, not as its own young clock would", () => {
  void DESERT_ANT;
  const { g, c } = wokenLate();
  assert.equal(sunDown(c.params, g.time), true, "the world's night");
  assert.equal(DESERT_ANT.sense!(c, 0).sun, "down", "its sense says the sun is down");
  assert.equal(DESERT_ANT.sense!(c, 0).sun, sunSeen(c.params, g.time));
  assert.notEqual(sunSeen(c.params, c.time), "down", "(on its own clock it would be the morning)");
});

test("the heat of a colony woken late follows the world's night: the body cools toward the night ground, not warms toward a morning one", () => {
  void DESERT_ANT;
  const { g, c } = wokenLate();
  // Its own clock in the warm morning (a tenth through the day) while the sky stays the world's night, as the game's sync keeps it.
  c.time = 0.1 * c.params.heatDay;
  c.skyShift = g.time - c.time;
  c.bodyHeat[0] = 0;
  const ground = groundHeat(c.params, g.time) - c.params.heatNest;
  assert.ok(ground < 0, "the night ground is cooler than the nest");
  assert.ok(groundHeat(c.params, c.time) - c.params.heatNest > 0, "(on its own clock it would be warmer than the nest)");
  heatStep(c, 1);
  assert.ok(c.bodyHeat[0]! < 0, `an ant out on the plane cools toward the night (${c.bodyHeat[0]})`);
});

test("a colony asleep keeps the world's sky: the clock sync runs each tick, not only when it is built", () => {
  const { g, k, c } = wokenLate();
  g.freeze(k);
  for (let i = 0; i < 10 / DT; i++) g.tick(DT);
  assert.ok(c.time < 2, "asleep, its own clock has not moved");
  assert.ok(Math.abs(c.sky - g.time) <= DT + 1e-9, `its sky is the game's (${c.sky.toFixed(2)} against ${g.time.toFixed(2)})`);
});
