import { test } from "node:test";
import assert from "node:assert/strict";
import { Game, gameRng, generateOneWorld, inertLevers, pathTo, QUEEN_TURNOVER } from "../../index.ts";
import { CountGrid, occupancy } from "../../battle.ts";
import { askedLevers, Fungus, STRAINS } from "../../fungus.ts";
import { encodeLevels } from "../../levers.ts";
import { oneColony } from "../builders.ts";
import { GENERIC_ANT } from "../../species.ts";
import { NEGLECTUS_ANT } from "../../neglectus.ts";
import { queenStrangerTo } from "../../recognition.ts";

// The queen-odour lever (ja-gb3t.5, docs/odour-execution.md, PRD §97): only a species with a queen-turnover story (owner, 2026-12-07), off the menu until the
// player turns it on, held off until its upgrade, after the queen's own signal and scent levels (owner, 2026-11-30).

const game = (species = NEGLECTUS_ANT, colony: Record<string, unknown> = {}) =>
  new Game(generateOneWorld(1), { species }, gameRng(1), [{ antCount: 60, colony }, { antCount: 60 }]);

const GARDEN = STRAINS.findIndex((x) => x.id === "garden");

test("only a species with a queen-turnover story has the lever on its menu and its upgrade to keep", () => {
  const generic = game(GENERIC_ANT);
  const neglectus = game();
  assert.equal(generic.fungus.queenTurnover, false);
  assert.equal(neglectus.fungus.queenTurnover, true);
  generic.fungus.menu = [...generic.fungus.menu, "queenOdour"];
  assert.equal(generic.fungus.menu.has("queenOdour"), false, "dropped from the generic ant's menu");
  neglectus.fungus.menu = [...neglectus.fungus.menu, "queenOdour"];
  assert.equal(neglectus.fungus.menu.has("queenOdour"), true, "kept on the invasive garden ant's");
  assert.equal(neglectus.fungus.menu.has("crown") || neglectus.fungus.menu.size > 0, true);
  for (const [g, has] of [
    [generic, false],
    [neglectus, true],
  ] as const) {
    const e = g.fungus.evolve(0);
    e.replicate(1e7);
    for (const id of ["recognition", "recognition", "trails", "trails", "royal", "royal"]) assert.ok(e.buy(id), `${id}`);
    assert.equal(
      e.locked("queenshift").some((n) => n.id === QUEEN_TURNOVER),
      !has,
      "the flag is the only thing missing for a species without the story",
    );
    assert.equal(e.buy("queenshift"), has, has ? "kept after the queen's own levels" : "refused");
  }
});

test("it needs the queen's own signal and scent levels first", () => {
  const g = game();
  const e = g.fungus.evolve(0);
  e.replicate(1e7);
  assert.equal(e.buy("queenshift"), false, "at the start");
  for (const id of ["recognition", "recognition", "trails", "trails", "royal"]) assert.ok(e.buy(id));
  assert.equal(e.buy("queenshift"), false, "with one step of the queen's odour");
  assert.ok(e.buy("royal"));
  assert.equal(e.buy("queenshift"), true, "with both");
});

test("an infected queen is shifted only while the lever is on the menu and its upgrade is kept", () => {
  const shift = (menuOn: boolean, kept: boolean, load = 1): number => {
    const { map, c } = oneColony(4, { maxAnts: 4 });
    const f = new Fungus(map, { grooming: 0 });
    f.queenTurnover = true;
    const e = f.evolve(GARDEN);
    e.replicate(1e7);
    // Through the Fungus, as the page does: it refreshes the reach the levers are held to.
    if (kept)
      for (const id of ["recognition", "recognition", "trails", "trails", "royal", "royal", "queenshift"]) assert.ok(f.upgrade(id), id);
    f.menu = menuOn ? [...f.menu, "queenOdour"] : [...f.menu];
    c.queen!.load = load;
    c.queen!.strain = GARDEN;
    f.hosts = 5;
    f.bindPolicy("fungus", (s) => (s.task === "queen" ? encodeLevels({ queenOdour: 1 }, askedLevers(f.menu, true)) : "default"));
    f.step([c], [occupancy(c, new CountGrid())], 0.1);
    return c.queen!.shift ?? 0;
  };
  assert.ok(shift(true, true) > 0.9, "on the menu and kept: her odour is moved");
  assert.equal(shift(false, true), 0, "off the menu: not");
  assert.equal(shift(true, false), 0, "upgrade not kept: not");
  const light = shift(true, true, 0.3);
  assert.ok(light > 0.2 && light < 0.6, `a queen carrying little is shifted less (${light}): the lever times her load over a high load`);
});

test("her odour comes back when the fungus in her is gone", () => {
  const { map, c } = oneColony(4, { maxAnts: 4 });
  const f = new Fungus(map, { grooming: 0 });
  f.queenTurnover = true;
  f.evolve(GARDEN);
  c.queen!.shift = 1;
  c.queen!.load = 1e-9; // clears on the step
  f.hosts = 5;
  f.step([c], [occupancy(c, new CountGrid())], 0.1);
  assert.equal(c.queen!.load, 0, "the load cleared");
  assert.equal(c.queen!.shift, 0, "and her odour is her nest's again: her nurses stop biting");
});

test("the tree reads the flag: pathTo skips it, and the lever is inert for a species without the story", () => {
  const zero = Object.fromEntries(["recognition", "trails", "royal", "queenshift"].map((id) => [id, 0]));
  assert.deepEqual(pathTo(zero, "queenshift"), ["recognition", "recognition", "royal", "trails", "trails", "royal", "queenshift"]);
  assert.ok(!inertLevers(null).includes("queenOdour"), "the default says the species has the story");
  assert.ok(inertLevers(null, false, false).includes("queenOdour"), "a species without it: the lever does nothing");
});

test("in a species whose nestmates never take each other for strangers, the queen is still judged, and bitten", () => {
  const g = game(NEGLECTUS_ANT, { queenBite: 1 });
  const c = g.colonies[0]!;
  assert.ok(c.tolerance[0]! > 1, "its nestmates' tolerance is the space's diameter: nothing is a stranger to them");
  c.queen!.shift = 1;
  assert.equal(queenStrangerTo(c, 0), true, "yet she is, by her own tolerance");
  for (let t = 0; t < 30 * 120 && c.queen!.alive; t++) g.tick(1 / 30);
  assert.equal(c.queen!.alive, false, "and her nurses bite her to death");
});
