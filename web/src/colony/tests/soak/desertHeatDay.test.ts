import { test } from "node:test";
import assert from "node:assert/strict";
import { DESERT_ANT } from "../../desertAnt.ts";
import { Game, gameRng } from "../../game.ts";
import { generateOneWorld } from "../../oneWorld.ts";
import { DEFAULT_COLONY, type ColonyParams } from "../../params.ts";
import { run } from "../builders.ts";

// Split from desertHeat.test.ts (a day-long run each; on the 20-minute day the file passed 120 s, PR #537): the desert ant's heat, docs/desert-heat.md, PRD §60.5.

const P: ColonyParams = { ...DEFAULT_COLONY, ...DESERT_ANT.params } as ColonyParams;
const desert = (over: Partial<ColonyParams> = {}): Game =>
  new Game(generateOneWorld(1), { species: { ...DESERT_ANT, params: { ...DESERT_ANT.params, ...over } } }, gameRng(1), [{ antCount: 60 }]);

test("heat paces the desert ant's day and never kills it: noon is under its critical heat, and nobody dies of heat in a day (owner, review of #155 D2)", () => {
  assert.ok(P.heatNoon < P.heatDeath, `noon ${P.heatNoon} °C under the critical ${P.heatDeath} °C: a body can't pass the air around it`);
  const g = desert();
  let hot = 0;
  run(g, P.heatDay, () => {
    for (let i = 0; i < g.colonies[0]!.n; i++) if (g.colonies[0]!.alive[i] && g.colonies[0]!.hot[i] === 1) hot++;
  });
  assert.equal(g.colonies[0]!.diedHot, 0);
  // It does feel the heat over a day (ja-pgdg): ants come to feel hot, which is what sends them home. With `hot` stuck at 0 nobody ever did.
  assert.ok(hot > 0, `ant-ticks spent feeling hot over a day: ${hot}`);
});
