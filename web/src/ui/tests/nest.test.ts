import { test } from "node:test";
import assert from "node:assert/strict";
import { Colony, CURTAIN, PLANE, Game, gameRng, CELL, cellOf, generateOneWorld, mulberry32 } from "../../colony/index.ts";
import { asleepNote, nestView } from "../nest.ts";

test("the nest: its own chambers only, the royal one with the queen in it, below the ground line", () => {
  // On the curtain of a small one world (S2.3c).
  const w = generateOneWorld(2, { plane: { size: { w: 160, h: 100 } } });
  const map = w.curtain;
  const at = { plane: w.plane, line: w.line };
  const a = new Colony(map, { antCount: 40, nest: 0 }, mulberry32(1), undefined, at);
  const b = new Colony(map, { antCount: 40, nest: 1 }, mulberry32(2), undefined, at);
  for (let t = 0; t < 300; t++) {
    a.tick(1 / 10);
    b.tick(1 / 10);
  }
  for (const [col, k] of [
    [a, 0],
    [b, 1],
  ] as const) {
    const v = nestView(col)!;
    assert.ok(v.chambers.length >= 1);
    const ids = new Set(map.chambers!.list.filter((c) => c.colony === k).map((c) => c.id));
    assert.ok(
      v.chambers.every((c) => ids.has(c.id)),
      "only its own colony's chambers",
    );
    const royal = v.chambers.find((c) => c.role === "royal")!;
    assert.ok(royal.queen, "the queen is in the royal chamber");
    assert.equal(v.chambers.filter((c) => c.queen).length, 1);
    assert.equal(v.queen, "alive");
    assert.ok(
      v.chambers.every((c) => c.depth > 0),
      "every chamber lies under the ground line",
    );
    for (let i = 1; i < v.chambers.length; i++) assert.ok(v.chambers[i]!.depth >= v.chambers[i - 1]!.depth, "shallowest first");
    const inChambers = v.chambers.reduce((s, c) => s + c.ants, 0);
    assert.ok(inChambers <= col.population);
    assert.deepEqual(v.brood, col.brood.counts());
  }
});

test("one world's nest: an ant on the plane over a chamber is not in it; only the curtain's ants count", () => {
  const g = new Game(generateOneWorld(7, { plane: { size: { w: 160, h: 100 } } }), {}, gameRng(7), [{ antCount: 30 }, { antCount: 30 }]);
  const col = g.colonies[0]!;
  const before = nestView(col)!;
  const royal = before.chambers.find((c) => c.role === "royal")!;
  const inRoyal = royal.ants;
  // Every ant starts underground, most in the royal chamber. One of them onto the plane at the chamber's own coordinates
  // (the plane is another map: above ground, not in it).
  let a = -1;
  for (let i = 0; i < col.n && a < 0; i++) if (col.alive[i] && col.layer[i] === CURTAIN && cellIn(col, i) === royal.id) a = i;
  assert.ok(a >= 0 && inRoyal > 1);
  col.putAnt(a, PLANE, royal.x, royal.y);
  const after = nestView(col)!.chambers.find((c) => c.id === royal.id)!;
  assert.equal(after.ants, inRoyal - 1, "the plane ant over the chamber isn't in it");
});

/** The chamber ant i stands in, on the colony's home map. */
function cellIn(col: Colony, i: number): number {
  cellOf(col.x[i]!, col.y[i]!);
  return col.map.chambers!.at(CELL[0]!, CELL[1]!);
}

test("the nest card says a frozen colony is asleep, and says nothing of one that is awake", () => {
  const g = new Game(generateOneWorld(1), { regrow: 0 }, gameRng(1), [{ antCount: 8 }, { antCount: 8 }]);
  assert.equal(asleepNote(g, 0), null, "awake: nothing said");
  g.freeze(0);
  assert.match(asleepNote(g, 0)!, /^Asleep: the game has paused this colony/);
  assert.equal(asleepNote(g, 1), null, "another colony is still awake");
  g.thaw(0);
  assert.equal(asleepNote(g, 0), null, "woken: nothing said");
  // a frozen colony that has died out is not asleep: the card says so (ja-ko75)
  const c = g.colonies[1]!;
  c.alive.fill(0);
  if (c.queen) c.queen.alive = false;
  c.brood.items.length = 0;
  c.alates.length = 0;
  g.freeze(1);
  assert.match(asleepNote(g, 1)!, /^Extinct: no ant, no brood and no queen are left/);
  assert.match(asleepNote({ isFrozen: () => true, colonies: [] as never }, 5)!, /^Asleep:/, "no such colony: asleep, not extinct");
});

test("under the fog the nest lists only the chambers the fungus has sensed (PRD §94, ja-77si.5)", () => {
  const w = generateOneWorld(2, { plane: { size: { w: 160, h: 100 } } });
  const at = { plane: w.plane, line: w.line };
  const col = new Colony(w.curtain, { antCount: 40, nest: 0 }, mulberry32(1), undefined, at);
  for (let t = 0; t < 300; t++) col.tick(1 / 10);
  const chambers = w.curtain.chambers!;
  const royal = chambers.list.find((c) => c.colony === 0 && c.cells > 0)!;
  // Two more chambers of the colony, apart from the royal one and from each other (the digging is slow: they are put in the table).
  const far = [
    [royal.x0 + 20, royal.y0 + 12],
    [royal.x0 - 20, royal.y0 + 24],
  ] as const;
  for (const [x, y] of far) {
    const ch = chambers.add(0, y);
    chambers.claim(ch.id, x, y, () => true);
  }
  const all = nestView(col)!;
  assert.equal(all.chambers.length, 3, "the table has three chambers");
  // A host has sensed one cell of the royal chamber only.
  const seen = nestView(col, (layer, gx, gy) => (layer === col.home && gx === royal.x0 && gy === royal.y0 ? 2 : 0))!;
  assert.deepEqual(
    seen.chambers.map((c) => c.id),
    [royal.id],
    "only the chamber that cell lies in",
  );
  assert.equal(nestView(col, () => 0)!.chambers.length, 0, "nothing sensed: no chamber");
  assert.equal(seen.chambers[0]!.live, true, "a chamber a host senses now shows its numbers");
  const remembered = nestView(col, (layer, gx, gy) => (layer === col.home && gx === royal.x0 && gy === royal.y0 ? 1 : 0))!;
  assert.deepEqual(
    remembered.chambers.map((c) => [c.id, c.live]),
    [[royal.id, false]],
    "a chamber only remembered is listed but not live: its ants, brood and food are not shown",
  );
  assert.equal(nestView(col, () => 2)!.chambers.length, 3, "everything sensed: the whole table, as without the fog");
  assert.deepEqual(seen.brood, all.brood, "the colony's own numbers are as before");
});
