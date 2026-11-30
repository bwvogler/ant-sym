import assert from "node:assert/strict";
import { test } from "node:test";
import { DESERT_ANT } from "../../desertAnt.ts";
import { generateEndlessWorld } from "../../endlessWorld.ts";
import { Game, gameRng } from "../../game.ts";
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
