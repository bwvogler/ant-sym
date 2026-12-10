import { test } from "node:test";
import assert from "node:assert/strict";
import { PLANE } from "../../colony.ts";
import { RETURN } from "../../vocab.ts";
import { DESERT_ANT } from "../../desertAnt.ts";
import { Game, gameRng } from "../../game.ts";
import { generateOneWorld } from "../../oneWorld.ts";
import { DEFAULT_COLONY, type ColonyParams } from "../../params.ts";
import { run } from "../builders.ts";

// Split from desertHeat.test.ts (a day-long run each; on the 20-minute day the file passed 120 s, PR #537): the desert ant's heat, docs/desert-heat.md, PRD §60.5.

const P: ColonyParams = { ...DEFAULT_COLONY, ...DESERT_ANT.params } as ColonyParams;
const desert = (over: Partial<ColonyParams> = {}): Game =>
  new Game(generateOneWorld(1), { species: { ...DESERT_ANT, params: { ...DESERT_ANT.params, ...over } } }, gameRng(1), [{ antCount: 60 }]);

test("at night no ant sets out: on the plane in the dark, only ants on their way home (lost carriers searching for the hole)", () => {
  const g = desert();
  const light = (1 - P.heatNight) * P.heatDay;
  const onPlane = () => g.colonies[0]!.layer.filter((l, i) => g.colonies[0]!.alive[i] === 1 && l === PLANE).length;
  run(g, 80); // the morning's high sun: out (at noon itself they come in to cool, the midday dip)
  const morning = onPlane();
  run(g, light + (P.heatNight * P.heatDay) / 2 - P.heatStart - 80); // midnight
  const midnight = onPlane();
  const away = g.colonies[0]!.layer.filter(
    (l, i) => g.colonies[0]!.alive[i] === 1 && l === PLANE && g.colonies[0]!.mode[i] !== RETURN,
  ).length;
  assert.ok(morning > 10, `on the plane in the morning's high sun: ${morning}`);
  assert.equal(away, 0, `at midnight ${midnight} on the plane, ${away} of them not on their way home`);
});
