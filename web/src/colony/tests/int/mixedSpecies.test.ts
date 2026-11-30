import assert from "node:assert/strict";
import { test } from "node:test";
import { DESERT_ANT } from "../../desertAnt.ts";
import { generateEndlessWorld } from "../../endlessWorld.ts";
import { Game, gameRng } from "../../game.ts";
import { DEFAULT_DAY, sunDown } from "../../heat.ts";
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

test("a world day gives every colony the sky; only a species with heat takes heat from it (ja-xolq.14.8)", () => {
  void DESERT_ANT;
  const g = new Game(generateEndlessWorld(4), { day: DEFAULT_DAY }, gameRng(4), SPECS);
  const s = g.sites[0]!;
  const k = g.wakeSite({ x: s.x, y: s.y, rx: s.rx!, ry: s.ry!, heading: s.heading }, { species: "desert" });
  const [a, wild] = [g.colonies[0]!, g.colonies[k]!];
  for (const c of [a, wild]) assert.equal(c.params.heatDay, DEFAULT_DAY.heatDay, "one sky");
  assert.equal(sunDown(a.params, 0.7 * 600 - 60), sunDown(wild.params, 0.7 * 600 - 60), "the same night for both");
  assert.equal(sunDown(a.params, 0.7 * 600 - 60), true, "and the generic colony's sky has a night");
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
