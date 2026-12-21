import { test } from "node:test";
import assert from "node:assert/strict";
import { CURTAIN, localPolicy, PLANE, REST } from "../../colony.ts";
import { type Policy, type Situation } from "../../vocab.ts";
import { Game } from "../../game.ts";
import { mulberry32, OPEN, rockAt } from "../../world.ts";
import { oneColony, own, planeHole, smallOne } from "../builders.ts";

// Nest slice 3 (docs/nest-and-home.md §3.3): chambers have roles, ants lay their chamber's mark on the floor as road
// signs, and an ant inside the nest is asked by where it is, not by the home trail.

test("roles and road signs: chambers dug get roles (brood among them), and the royal mark is strongest in the royal chamber", () => {
  const w = smallOne(2);
  const map = w.curtain;
  const g = new Game(w, {}, mulberry32(4), [{ antCount: 400 }]);
  for (let k = 0; k < 30 * 240; k++) g.tick(1 / 30);
  const ch = map.chambers!;
  const mine = ch.list.filter((c) => c.colony === 0 && c.cells > 0);
  assert.equal(mine.filter((c) => c.role === "royal").length, 1, "one royal chamber");
  assert.ok(
    mine.every((c) => c.role !== "none"),
    `roles: ${mine.map((c) => c.role).join(", ")}`,
  );
  assert.ok(
    mine.some((c) => c.role === "brood"),
    "brood chambers",
  );
  // Mean royal mark in the royal chamber vs in every other chamber.
  const ph = g.colonies[0]!.layers[CURTAIN]!.ph;
  const sum = new Map<number, [number, number]>();
  for (let y = 0; y < map.size.h; y++)
    for (let x = map.x0; x < map.x0 + map.size.w; x++) {
      const id = ch.at(x, y);
      if (id < 0 || rockAt(map, x, y) !== OPEN) continue;
      const a = sum.get(id) ?? [0, 0];
      a[0] += ph.fields.royal.get(x, y);
      a[1]++;
      sum.set(id, a);
    }
  const mean = (id: number) => sum.get(id)![0] / sum.get(id)![1];
  const royal = mine.find((c) => c.role === "royal")!.id;
  for (const c of mine)
    if (c.id !== royal && c.cells > 4)
      assert.ok(
        mean(royal) > mean(c.id),
        `royal mark: royal chamber ${mean(royal).toFixed(2)} vs ${c.role} ${c.id} ${mean(c.id).toFixed(2)}`,
      );
});

test("inside the nest an ant is asked where it is, not the home trail: just home with food, it is asked as in the royal chamber", () => {
  const asked: Situation[] = [];
  const { c } = oneColony(
    1,
    { maxAnts: 1, deposit: 0 },
    (s) => {
      asked.push(s);
      return "explore";
    },
    3,
  );
  // Carrying food into the royal chamber: it puts it down, and is asked afresh.
  c.putAnt(0, CURTAIN, c.nest.x, c.nest.y - 1);
  c.carrying[0] = 1;
  c.mode[0] = 2;
  for (let k = 0; k < 30 && c.stored === 0; k++) c.tick(1 / 30);
  assert.equal(c.stored, 1);
  c.tick(1 / 30);
  const last = asked.at(-1)!;
  assert.equal(last.homeTrail, "royal", `asked ${JSON.stringify(last)}`);
  assert.equal(c.mode[0], 0, "its policy's answer: out again");
  // On the plane the home trail is what it reads.
  const { c: d } = oneColony(
    1,
    { maxAnts: 1, deposit: 0 },
    (s) => {
      asked.push(s);
      return "explore";
    },
    3,
  );
  const h = planeHole(own(d));
  d.putAnt(0, PLANE, h.x + 12, h.y);
  asked.length = 0;
  d.tick(1 / 30);
  assert.ok(["none", "faint", "strong"].includes(asked[0]!.homeTrail), `on the ground: ${asked[0]!.homeTrail}`);
});

test("ja-qnx: a policy that always says 'return' to a homing ant no longer parks the colony at home", () => {
  // The cached-answer trap: an ant just home with food, still in "return", asked and told "return" again, stayed home
  // for good (its time out resets at the nest): all 300 of 300. Its trip now ends when its load is down (decide), and one
  // still home in "return" rests REST seconds and is asked afresh as an explorer.
  const stubborn: Policy = (s: Situation) => (s.mode === "return" ? "return" : localPolicy(s));
  // On one world (S2.3c): 734 food home in 150 s, 4 of 300 resting at home in return; with decide's reset off, 455 and 24
  // (review of #247), 0.62 of the colony's own. The food is judged against the same seed under the local rule, not a fixed 600:
  // with widen 0.5 (#564) seed 9 stores 435 under either policy (seeds 1-20: −34 a game against widen 1, −66 to −1).
  // Seed 5 (review of #564, ja-ksqx.6.46): over seeds 1-10 the stubborn policy stores 0.97-1.03 of the local rule's food, and with
  // decide's reset off 0.59-0.88 on nine seeds (seed 9 1.33, where the local rule itself stores 435). Seed 5: 697 of 701; reset off 412.
  const run = (p: Policy) => {
    const { c } = oneColony(300, { maxAnts: 300 }, p, 5);
    for (let k = 0; k < 30 * 150; k++) c.tick(1 / 30);
    return c;
  };
  const c = run(stubborn);
  const own = run(localPolicy).stored;
  let parked = 0;
  for (let i = 0; i < c.n; i++) if (c.alive[i] && c.mode[i] === 2 && !c.carrying[i] && !c.pellet[i] && c.since[i] === 0) parked++;
  assert.ok(c.stored > 0.85 * own, `food home ${c.stored}, ${own} under the local rule`);
  assert.ok(parked < 30, `${parked} of 300 resting at home in return`);
  assert.ok(REST > 0);
});
