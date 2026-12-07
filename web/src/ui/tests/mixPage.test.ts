import { test } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_DAY, DEFAULT_NIGHT, DESERT_ANT, Game, GENERIC_ANT } from "../../colony/index.ts";
import { guideFor, speciesIn } from "../guide.ts";
import { MIX_SHARE, MIX_SPECIES } from "../mixWorld.ts";
import { DEFAULT_COLONY_CONTROLS, applyPatch, buildGame, startControls, startsNewGame } from "../useColony.ts";

// The page's mixed world (docs/species-mix.md, ja-xolq.14.6): a start-screen choice that builds a game with a second species among the wild colonies and one sky.

const base = { species: "generic", seed: 4, antCount: 20, rival: true, generation: 0, world: "endless" as const };

test("a mixed setting builds the endless game with the mix; every world, mixed or not, has the one world day and its night rule (PRD §107)", () => {
  void DESERT_ANT;
  const mixed = buildGame({ ...base, mix: MIX_SPECIES });
  assert.deepEqual(mixed.params.mix, { species: MIX_SPECIES, share: MIX_SHARE });
  assert.deepEqual(mixed.params.day, DEFAULT_DAY);
  const plain = buildGame(base);
  assert.equal(plain.params.mix, undefined);
  for (const g of [plain, mixed, buildGame({ ...base, world: "bounded" })]) {
    assert.deepEqual(g.params.day, DEFAULT_DAY);
    assert.deepEqual(g.params.night, DEFAULT_NIGHT);
    assert.equal(g.colonies[0]!.params.heatDay, DEFAULT_DAY.heatDay, "one sky in every world");
    assert.equal(g.colonies[0]!.params.heatBody, false, "the generic ant takes no heat from it");
  }
  assert.equal(DEFAULT_DAY.heatDay, 1200, "a 20-minute day (owner, 2026-12-07)");
});

test("the bounded world has no wild sites, so a mix there is ignored", () => {
  const g = buildGame({ ...base, world: "bounded", mix: MIX_SPECIES });
  assert.equal(g.params.mix, undefined);
});

test("the mix is a new-game control, and Start sets it", () => {
  assert.equal(startsNewGame(DEFAULT_COLONY_CONTROLS, { mix: MIX_SPECIES }), true);
  assert.equal(applyPatch({ ...DEFAULT_COLONY_CONTROLS, line: 2 }, { mix: MIX_SPECIES }).line, 0);
  assert.equal(startControls(DEFAULT_COLONY_CONTROLS, 3, false, "generic", 20, MIX_SPECIES).mix, MIX_SPECIES);
  assert.equal(startControls(DEFAULT_COLONY_CONTROLS, 3).mix, "", "the default start has none");
});

test("a mixed game saves and loads through the page's settings: the woken desert colony comes back as a desert colony", () => {
  void DESERT_ANT;
  const g = buildGame({ ...base, mix: MIX_SPECIES });
  for (let i = 0; i < 400 && !g.colonies.some((_, k) => g.speciesOf(k).id === MIX_SPECIES); i++) {
    const s = g.sites[i % g.sites.length]!;
    g.wakeSite({ x: s.x, y: s.y, rx: s.rx!, ry: s.ry!, heading: s.heading }, { ants: 5 });
  }
  const k = g.colonies.findIndex((_, i) => g.speciesOf(i).id === MIX_SPECIES);
  assert.ok(k >= 2, "a desert colony woke among the wild ones");
  const h: Game = buildGame({ ...base, mix: MIX_SPECIES });
  h.load(g.save());
  assert.equal(h.speciesOf(k).id, MIX_SPECIES);
});

test("the Codex shows a species' own entry once one of its colonies is on the map", () => {
  void DESERT_ANT;
  const g = buildGame({ ...base, mix: MIX_SPECIES });
  assert.deepEqual(speciesIn(g), [GENERIC_ANT.id], "only the game's species at the start");
  const own = (ids: readonly string[]) => guideFor(() => true, ids).some((e) => e.id === "desert-ant");
  assert.equal(own(speciesIn(g)), false);
  assert.equal(own([GENERIC_ANT.id, MIX_SPECIES]), true, "the desert ant's entry joins with a desert colony");
});

test("the desert ant's own day is the world day (owner, review of #531 D1; PRD §107.1)", () => {
  const { heatDay, heatNight, heatStart } = DESERT_ANT.params;
  assert.deepEqual(
    { heatDay, heatNight, heatStart },
    { heatDay: DEFAULT_DAY.heatDay, heatNight: DEFAULT_DAY.heatNight, heatStart: DEFAULT_DAY.heatStart },
  );
});
