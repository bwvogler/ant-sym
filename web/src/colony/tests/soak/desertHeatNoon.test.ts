import { test } from "node:test";
import assert from "node:assert/strict";
import { PLANE } from "../../colony.ts";
import { DESERT_ANT } from "../../desertAnt.ts";
import { Game, gameRng } from "../../game.ts";
import { generateOneWorld } from "../../oneWorld.ts";
import { DEFAULT_COLONY, type ColonyParams } from "../../params.ts";
import { run } from "../builders.ts";

// Split from desertHeat.test.ts (a day-long run each; on the 20-minute day the file passed 120 s, PR #537): the desert ant's heat, docs/desert-heat.md, PRD §60.5.

const P: ColonyParams = { ...DEFAULT_COLONY, ...DESERT_ANT.params } as ColonyParams;
const desert = (over: Partial<ColonyParams> = {}): Game =>
  new Game(generateOneWorld(1), { species: { ...DESERT_ANT, params: { ...DESERT_ANT.params, ...over } } }, gameRng(1), [{ antCount: 60 }]);

test("the papers' direction: more desert ants out under the high sun than in the low sun of the morning (owner, review of #155 D1)", () => {
  const g = desert();
  const light = (1 - P.heatNight) * P.heatDay;
  const onPlane = () => g.colonies[0]!.layer.filter((l, i) => g.colonies[0]!.alive[i] === 1 && l === PLANE).length;
  let low = 0;
  let noon = 0;
  for (let t = 0; t < P.heatDay; t += 5) {
    run(g, 5);
    const at = (g.time + P.heatStart) % P.heatDay; // seconds since sunrise
    if (at < light / 8) low += onPlane();
    else if (Math.abs(at - light / 2) < light / 8) noon += onPlane();
  }
  assert.ok(noon > low, `ant-samples on the plane: ${noon} at noon, ${low} in the morning's low sun`);
});
