import { afterEach, test } from "node:test";
import assert from "node:assert/strict";
import {
  DESERT_ANT,
  GENERIC_ANT,
  Game,
  LANES,
  gameRng,
  generateEndlessWorld,
  policyContext,
  situationKey,
  type Mode,
} from "../../colony/index.ts";
import { ColonyJev } from "../colonyJev.ts";

// Mixed worlds (docs/species-mix.md, ja-xolq.14.4): each colony's mode lane asks in its own species' words, so a generic and a desert colony in one game read different
// contexts, and an answer Jev gave one species is not read by the other.

const DOCTRINE = "forage";
const sit = LANES.mode.sample;
const live = new Set<ColonyJev>();
afterEach(() => {
  for (const j of live) j.dispose();
  live.clear();
});

function mixed() {
  const g = new Game(generateEndlessWorld(4), {}, gameRng(4), [{ antCount: 8 }, { antCount: 8 }]);
  const s = g.sites[0]!;
  const k = g.wakeSite({ x: s.x, y: s.y, rx: s.rx!, ry: s.ry!, heading: s.heading }, { species: "desert", ants: 8 });
  const jev = new ColonyJev({});
  live.add(jev);
  jev.setDoctrine(DOCTRINE);
  return { g, k, jev };
}

test("the game says each colony's species: the game's for the start colonies, the woken colony's own after", () => {
  const { g, k } = mixed();
  assert.equal(g.speciesOf(0).id, GENERIC_ANT.id);
  assert.equal(g.speciesOf(1).id, GENERIC_ANT.id);
  assert.equal(g.speciesOf(k).id, DESERT_ANT.id);
});

test("a generic and a desert colony in one game ask under their own lane words, and read only their own context", () => {
  const { g, k, jev } = mixed();
  jev.attachColonies(g.colonies, GENERIC_ANT, false, (i) => g.speciesOf(i));
  const answer = (["explore", "follow", "return", "fight"] as Mode[]).find((m) => m !== LANES.mode.local(sit))!;
  assert.equal(jev.seed(policyContext(DOCTRINE), [[situationKey(sit), answer]]), 1, "a generic mode context");
  assert.equal(jev.explain(sit, 0).by, "jev", "the generic colony reads the generic context");
  assert.notEqual(jev.explain(sit, k).by, "jev", "the desert colony's lane does not");
  assert.notEqual(policyContext(DOCTRINE, DESERT_ANT.lanes.mode), policyContext(DOCTRINE), "its own words make its own context");
});
