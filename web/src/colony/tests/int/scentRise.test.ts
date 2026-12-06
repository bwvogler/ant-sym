import { test } from "node:test";
import assert from "node:assert/strict";
import { loseFlights, nestLabGame } from "../../nestLab.ts";
import { homeScentRises } from "../../homing.ts";
import { nx, ny } from "../../hex.ts";
import { OPEN, rockAt } from "../../world.ts";
import { DIGGING, SCENT_RISE } from "../../params.ts";
import type { Game } from "../../game.ts";

// SCENT_RISE (ja-ksqx.6.21, PRD §103): past NO_GAIN a wall-following homer may still take the home-scent release where the
// scent rises toward a neighbour. Off plays as before, bit for bit (the golden masters); these pin the check and its read.

/** An open cell below ground with an open neighbour: the royal chamber's first cell. */
function openPair(g: Game): { x: number; y: number; d: number } {
  const ch = g.world.curtain.chambers!;
  const r = ch.list.find((c) => c.colony === 0 && c.role === "royal")!;
  for (let y = r.y0; y <= r.y1; y++)
    for (let x = r.x0; x <= r.x1; x++) {
      if (ch.at(x, y) !== r.id) continue;
      for (let d = 0; d < 6; d++) if (rockAt(g.world.curtain, nx(x, y, d), ny(y, d)) === OPEN) return { x, y, d };
    }
  throw new Error("no open pair in the royal chamber");
}

test("home scent rises to a neighbour only when it is stronger by the share and at least faint", () => {
  const g = nestLabGame({ seed: 1, workers: 4, minutes: 1 });
  const c = g.colonies[0]!;
  const home = c.ph.fields.home;
  const { x, y, d } = openPair(g);
  const tx = nx(x, y, d);
  const ty = ny(y, d);
  home.clear();
  assert.equal(homeScentRises(c, x, y, 0.1), false, "no scent anywhere");
  home.set(tx, ty, 0.04);
  assert.equal(homeScentRises(c, x, y, 0.1), false, "below FAINT next door");
  home.clear();
  home.set(x, y, 1);
  home.set(tx, ty, 1.05);
  assert.equal(homeScentRises(c, x, y, 0.1), false, "5 % stronger is not 10 %");
  home.set(tx, ty, 1.15);
  assert.equal(homeScentRises(c, x, y, 0.1), true, "15 % stronger rises");
  assert.equal(homeScentRises(c, tx, ty, 0.1), false, "and from the stronger cell, no rise back");
});

test("off and on-with-no-rise play the same game; on plays a different one (the setting is read)", () => {
  const run = (scentRise: { on: number; rise?: number; extra?: number }) => {
    const g = nestLabGame({
      seed: 3,
      workers: 100,
      minutes: 3,
      colony: { digging: { ...DIGGING, through: 0, tip: 1, roomyDig: 0.03 }, scentRise: { ...SCENT_RISE, ...scentRise } },
    });
    for (let i = 0; i < 3 * 60 * 30; i++) {
      g.tick(1 / 30);
      if (g.flights.length) loseFlights(g);
    }
    const c = g.colonies[0]!;
    let h = 0;
    for (let i = 0; i < c.x.length; i++) h = (h * 31 + Math.round(c.x[i]! * 100) + Math.round(c.y[i]! * 7)) % 1e9;
    return h;
  };
  const off = run({ on: 0, rise: 0.1 });
  assert.equal(run({ on: 1, rise: 1e9 }), off, "on, but no scent ever rises that much: the same game");
  assert.equal(run({ on: 1, extra: 0 }), off, "on, but no release allowed past NO_GAIN: the same game");
  assert.notEqual(run({ on: 1, rise: 0.1 }), off, "on: some homer past NO_GAIN took the rising scent");
});
