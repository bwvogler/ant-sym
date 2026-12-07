import { test } from "node:test";
import assert from "node:assert/strict";
import { Game, gameRng } from "../../game.ts";
import { STRAINS } from "../../fungus.ts";
import { generateOneWorld } from "../../oneWorld.ts";

// The tips' traffic bias in a one-world game (docs/hyphal-traffic.md, PRD §88, ja-ogph.3): with it off no side choice reads the
// ants (and the golden masters, which play it off, hold that bit for bit); with it on the occupancy grids reach the tips'
// side choices, and some of them are decided by the ants.

const GARDEN = STRAINS.findIndex((s) => s.id === "garden");

function played(trafficBias: "off" | "count" | "levels") {
  const g = new Game(
    generateOneWorld(3, { plane: { size: { w: 160, h: 100 } } }),
    { autoFound: false, fungus: { hyphae: true, flow: true, trafficBias } },
    gameRng(3),
    [{ antCount: 120 }, { antCount: 120 }],
  );
  g.land(0, GARDEN, { evolve: true });
  while (g.time < 150) g.tick(1 / 30);
  return g.fungus.hyphaeOn(0)!;
}

test("the default game has the traffic lean on (count, r 3, tropism 4 since 2026-11-23): its tips veer toward ants", () => {
  const g = new Game(
    generateOneWorld(3, { plane: { size: { w: 160, h: 100 } } }),
    { autoFound: false, fungus: { hyphae: true, flow: true } },
    gameRng(3),
    [{ antCount: 120 }, { antCount: 120 }],
  );
  g.land(0, GARDEN, { evolve: true });
  while (g.time < 150) g.tick(1 / 30);
  const h = g.fungus.hyphaeOn(0)!;
  assert.ok(h.tropismChoices > 0, `${h.tropismChoices} grow steps had a traffic reading: the default reads the ants`);
  assert.ok(h.tropisms > 0, `${h.tropisms} of them veered toward ants`);
});

test("with the bias on, the tips' side choices read the ants and some are decided by them; off, none do", () => {
  const off = played("off");
  assert.equal(off.sideChoices, 0, "off: no side choice has a traffic reading");
  const count = played("count");
  assert.ok(count.sideChoices > 0, `${count.sideChoices} side choices with both sides open and a reading: the grids reach the tips`);
  assert.ok(count.trafficLeans >= 1, `${count.trafficLeans} of them decided by the ants`);
  assert.ok(count.trafficLeans <= count.sideChoices);
});

test("a mark reaches the tips with the traffic bias off, and no mark (or a removed one) is the game as before (ja-xolq.4.2)", () => {
  const play = (mark: "none" | "set" | "removed") => {
    const g = new Game(
      generateOneWorld(3, { plane: { size: { w: 160, h: 100 } } }),
      { autoFound: false, fungus: { hyphae: true, flow: true, trafficBias: "off" } },
      gameRng(3),
      [{ antCount: 120 }, { antCount: 120 }],
    );
    g.land(0, GARDEN, { evolve: true });
    if (mark === "set") g.fungus.setMark(0, (x, y) => 1 / (1 + Math.hypot(x - 150, y - 50)));
    if (mark === "removed") {
      g.fungus.setMark(0, (x, y) => 1 / (1 + Math.hypot(x - 150, y - 50)));
      g.fungus.setMark(0, null);
    }
    while (g.time < 60) g.tick(1 / 30);
    return g.fungus.hyphaeOn(0)!;
  };
  const none = play("none");
  const removed = play("removed");
  const set = play("set");
  assert.equal(none.markChoices, 0, "no mark: no reading");
  assert.equal(none.tropismChoices, 0, "traffic bias off: no traffic reading either");
  assert.equal(removed.markChoices, 0, "a removed mark is not read");
  assert.deepEqual([...removed.parent.keys()].sort(), [...none.parent.keys()].sort(), "a removed mark leaves the game as it was");
  assert.ok(set.markChoices > 0, `${set.markChoices} grow steps had a mark reading with the traffic bias off`);
  assert.ok(set.markVeers > 0, `${set.markVeers} of them veered toward the mark`);
  assert.equal(set.tropismChoices, 0, "the traffic counters stay at zero");
});
