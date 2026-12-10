import { test } from "node:test";
import assert from "node:assert/strict";
import { Game, gameRng, generateOneWorld, QUEEN_TURNOVER, SPECIES } from "../../colony/index.ts";
import { statsOf } from "../stats.ts";
import { needText } from "../upgradeText.ts";

// The species flag a need may name reaches the page (PRD §97, ja-gb3t.5): the Mutations tree reads it in the stats' levels, and a need that names it has words.

const game = (species: string) =>
  new Game(generateOneWorld(1), { species: SPECIES[species]! }, gameRng(1), [{ antCount: 20 }, { antCount: 20 }]);

test("a need that names the species flag has words, so the Lab's whole tree can say what is missing", () => {
  assert.equal(needText({ id: QUEEN_TURNOVER, level: 1 }), "a species whose queens are replaced");
});

test("the stats' levels carry the flag: 1 for the invasive garden ant, 0 for the generic one", () => {
  for (const [species, flag] of [
    ["neglectus", 1],
    ["generic", 0],
  ] as const) {
    const g = game(species);
    g.fungus.evolve(0);
    const levels = statsOf(g, 0, 4).evolution!.levels;
    assert.equal(levels[QUEEN_TURNOVER], flag, species);
    assert.equal(levels.queenshift, 0, "the upgrade is at its start");
  }
});
