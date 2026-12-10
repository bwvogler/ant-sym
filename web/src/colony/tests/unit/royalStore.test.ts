import { test } from "node:test";
import assert from "node:assert/strict";
import { Colony } from "../../colony.ts";
import { CELL, cellOf, centreX, centreY } from "../../hex.ts";
import { QUEEN_STOCK } from "../../tuning/brood.ts";
import { digCell, OPEN, rockAt } from "../../world.ts";
import { oneColony } from "../builders.ts";

// The royal chamber's spare food stays there unless a chamber wants it (ja-ksqx.6.28, PRD §103): sent on to a store, a
// porter that could not reach it in HOLD_MAX brought it back, and it went round again. Reception's spare food still goes
// down to a store. Seed 2's small one world, colony 0's nest in the curtain.

/** One ant; the royal chamber stocked past the queen's stock, a four-cell store off its west wall and a four-cell reception off its east wall. */
function setup() {
  const { map, c } = oneColony(1, { maxAnts: 5 });
  const ch = map.chambers!;
  cellOf(map.nest.x, map.nest.y);
  const [rx, ry] = [CELL[0], CELL[1]];
  const royal = ch.list[ch.at(rx, ry)]!;
  assert.equal(royal.role, "royal", "the nest's cell is the royal chamber");
  const side = (dir: -1 | 1, role: "store" | "reception") => {
    let x = rx;
    while (rockAt(map, x + dir, ry) === OPEN) x += dir;
    const k = ch.add(0, ry, role);
    for (let s = 1; s <= 4; s++) {
      digCell(map, x + dir * s, ry);
      ch.claim(k.id, x + dir * s, ry, (a, b) => rockAt(map, a, b) === OPEN);
    }
    return { k, cell: [x + dir * 2, ry] as const };
  };
  const store = side(-1, "store");
  const reception = side(1, "reception");
  c.stock(royal, QUEEN_STOCK + 20);
  return { c, royal: [rx, ry] as const, store: store.k, reception };
}

/** Hold ant 0 at (x, y), idle, fed and willing, for `secs`; true if it took up food to carry. */
function carries(c: Colony, at: readonly [number, number], secs: number): boolean {
  for (let t = 0; t < 30 * secs && c.inJaws < 1; t++) {
    c.x[0] = centreX(at[0], at[1]);
    c.y[0] = centreY(at[1]);
    c.need[0] = 0.5;
    c.energy[0] = 1;
    c.tick(1 / 30);
  }
  return c.inJaws >= 1;
}

test("royal store: an idle ant in a royal chamber stocked past the queen's stock carries none of it to a store", () => {
  const { c, royal, store } = setup();
  assert.equal(carries(c, royal, 30), false, "the royal chamber's spare food stays there");
  assert.equal(c.enRouteTo.get(store.id) ?? 0, 0, "no porter set off for the store");
});

test("royal store: an idle ant in a stocked reception still carries its food down to the store", () => {
  const { c, reception, store } = setup();
  c.stock(reception.k, 10);
  assert.equal(carries(c, reception.cell, 30), true, "reception's food goes on");
  assert.equal(c.enRouteTo.get(store.id), 1, "to the store");
});
