import { test } from "node:test";
import assert from "node:assert/strict";
import { PLANE } from "../../colony.ts";
import { COMMIT, CORPSE, STRAINS, type Fungus } from "../../fungus.ts";
import { pathTo } from "../../evolution.ts";
import { Game, gameRng, type GameSave } from "../../game.ts";
import { CELL, cellKey, cellOf } from "../../hex.ts";
import { generateOneWorld } from "../../oneWorld.ts";

// Commit (docs/sporulate-here.md, PRD §104, ja-xolq.2.3): with the upgrade a colonised corpse is held for a latency, opened by the player, or opens by itself past a window with
// `dry` of its spores. These tests hold the rules and that without the upgrade a corpse opens at once, as it always did.

const GARDEN = STRAINS.findIndex((s) => s.id === "garden");
const DT = 1 / 30;

function game(): Game {
  const g = new Game(
    generateOneWorld(7, { plane: { size: { w: 160, h: 100 } } }),
    { autoFound: false, fungus: { hyphae: true, fociGate: false } },
    gameRng(7),
    [
      { antCount: 40, colony: { routeMemory: 0, piErrorLaw: 0, searchScale: 0 } },
      { antCount: 40, colony: { routeMemory: 0, piErrorLaw: 0, searchScale: 0 } },
    ],
  );
  g.land(0, GARDEN, { evolve: true });
  return g;
}

const runFor = (g: Game, seconds: number) => {
  const end = g.time + seconds;
  while (g.time < end) g.tick(DT);
};

function keep(f: Fungus, id: string): boolean {
  return pathTo(f.evolution!.save().levels, id).every((x) => f.upgrade(x));
}

/** The cell of the nth live ant of colony 0 outside on the plane (the game runs on until there are enough). */
function outsideCell(g: Game, nth: number): [number, number] {
  const c = g.colonies[0]!;
  const find = (): number[] => {
    const out: number[] = [];
    for (let i = 0; i < c.n; i++) if (c.alive[i] && c.layer[i] === PLANE) out.push(i);
    return out;
  };
  let ants = find();
  for (let t = 0; ants.length <= nth && t < 120; t++) {
    runFor(g, 1);
    ants = find();
  }
  assert.ok(ants.length > nth, "not enough ants outside on the plane");
  cellOf(c.x[ants[nth]!]!, c.y[ants[nth]!]!);
  return [CELL[0]!, CELL[1]!];
}

/** The game with Commit kept (or not) and one corpse laid on a cell an ant outside stands in. */
function withCorpse(commit: boolean): { g: Game; x: number; y: number; k: number } {
  const g = game();
  if (commit) {
    const e = g.fungus.evolution!;
    e.growth = 2e7;
    e.ground = 1e7;
    assert.ok(keep(g.fungus, "commit"));
  }
  const [x, y] = outsideCell(g, 0);
  g.fungus.colonise(PLANE, x, y);
  return { g, x, y, k: cellKey(x, y) };
}

const left = (g: Game, k: number) => g.fungus.corpsesOn(PLANE).get(k) ?? 0;

test("without Commit a corpse opens at once, as before: its spores come out from the first second", () => {
  const { g, k } = withCorpse(false);
  assert.equal(g.fungus.corpseState(PLANE, k), "open");
  const before = left(g, k);
  runFor(g, 2);
  assert.ok(left(g, k) < before, "no spores came out");
  assert.equal(g.fungus.open(PLANE, 0, 0), false, "no upgrade, nothing to open");
});

test("held: nothing comes out for the latency, then it is ripe; it cannot be opened before", () => {
  const { g, x, y, k } = withCorpse(true);
  assert.equal(g.fungus.corpseState(PLANE, k), "mycosed");
  runFor(g, COMMIT.latency - 1);
  assert.equal(left(g, k), CORPSE.spores, "spores came out while held");
  assert.equal(g.fungus.open(PLANE, x, y), false, "opened before it was ripe");
  runFor(g, 2);
  assert.equal(g.fungus.corpseState(PLANE, k), "ready");
  assert.equal(left(g, k), CORPSE.spores, "a ripe corpse is still held");
});

test("opening a ripe corpse lets all its spores out; the cooldown stops a second opening", () => {
  const { g, x, y, k } = withCorpse(true);
  runFor(g, COMMIT.latency + 1);
  assert.ok(g.fungus.canOpen);
  assert.equal(g.fungus.open(PLANE, x, y), true);
  assert.equal(g.fungus.corpseState(PLANE, k), "open");
  assert.equal(g.fungus.canOpen, false, "cooldown");
  runFor(g, 5);
  assert.ok(left(g, k) < CORPSE.spores, "an opened corpse puts spores out");
  runFor(g, CORPSE.spores / CORPSE.rate + 5);
  assert.equal(left(g, k), 0, "all of it, in the end");
  // a second corpse is not openable inside the cooldown
  const [x2, y2] = outsideCell(g, 1);
  g.fungus.colonise(PLANE, x2, y2);
  runFor(g, COMMIT.latency + 1);
  const since = COMMIT.latency + 1 + 5 + CORPSE.spores / CORPSE.rate + 5;
  assert.equal(g.fungus.open(PLANE, x2, y2), since >= COMMIT.cooldown, "the cooldown is counted from the opening");
});

test("left too long it opens by itself, with only the dry share of its spores", () => {
  const { g, k } = withCorpse(true);
  runFor(g, COMMIT.latency + COMMIT.window + 1);
  assert.equal(g.fungus.corpseState(PLANE, k), "open");
  assert.ok(left(g, k) <= CORPSE.spores * COMMIT.dry + 1e-9, `it kept more than the dry share: ${left(g, k)}`);
  runFor(g, CORPSE.spores / CORPSE.rate + 5);
  assert.equal(left(g, k), 0);
});

test("a save keeps which corpses are open and the cooldown; a game that never opened one saves as it did", () => {
  const plain = withCorpse(true);
  runFor(plain.g, 1);
  assert.equal("corpseOpened" in (plain.g.save().fungus as object), false, "nothing opened: no new key in the save");
  const { g, x, y, k } = withCorpse(true);
  runFor(g, COMMIT.latency + 1);
  assert.ok(g.fungus.open(PLANE, x, y));
  const save = JSON.parse(JSON.stringify(g.save())) as GameSave;
  const h = withCorpse(true).g;
  h.load(save);
  assert.equal(h.fungus.corpseState(PLANE, k), "open");
  assert.equal(h.fungus.canOpen, false, "the cooldown came back with the save");
});
