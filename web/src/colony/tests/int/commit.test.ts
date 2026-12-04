import { test } from "node:test";
import assert from "node:assert/strict";
import { PLANE } from "../../colony.ts";
import { COMMIT, CORPSE, STRAINS, type Fungus } from "../../fungus.ts";
import { pathTo, poolOf } from "../../evolution.ts";
import { Game, gameRng, type GameSave } from "../../game.ts";
import { CELL, cellKey, cellOf } from "../../hex.ts";
import { generateOneWorld } from "../../oneWorld.ts";
import { centreX, centreY } from "../../hex.ts";
import { ripeCorpseUnder } from "../../../ui/field/hit.ts";
import { UNKNOWN } from "../../../ui/fog/knowledge.ts";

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
  assert.equal(g.fungus.canOpen, false, "no upgrade, nothing to open");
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

test("opening a ripe corpse lets all its spores out", () => {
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
});

test("the cooldown is COMMIT.cooldown long: refused a second before it ends, allowed a second after", () => {
  const { g, x, y } = withCorpse(true);
  const [x2, y2] = outsideCell(g, 1);
  g.fungus.colonise(PLANE, x2, y2); // laid together, so both are ripe at the same time
  runFor(g, COMMIT.latency + 1);
  assert.equal(g.fungus.open(PLANE, x, y), true);
  runFor(g, COMMIT.cooldown - 1);
  assert.equal(g.fungus.open(PLANE, x2, y2), false, "a second before the cooldown ends");
  runFor(g, 2);
  assert.equal(g.fungus.open(PLANE, x2, y2), true, "a second after");
});

test("left too long it opens by itself, with only the dry share of its spores, all of which then come out", () => {
  const { g, k } = withCorpse(true);
  runFor(g, COMMIT.latency + COMMIT.window + 1);
  assert.equal(g.fungus.corpseState(PLANE, k), "open");
  const dry = CORPSE.spores * COMMIT.dry;
  assert.ok(left(g, k) <= dry && left(g, k) > dry - 1, `it opened with the dry share, less a second's spending: ${left(g, k)}`);
  runFor(g, dry / CORPSE.rate / 2);
  assert.ok(left(g, k) > 0, "the dry share comes out at the corpse's rate, not at once or halved again each step");
  assert.ok(Math.abs(left(g, k) - (dry - CORPSE.rate * (dry / CORPSE.rate / 2 + 1))) < 0.5, `about half of it is out: ${left(g, k)}`);
  runFor(g, dry / CORPSE.rate + 5);
  assert.equal(left(g, k), 0);
});

test("a corpse on a frozen layer cannot be opened, and the cooldown is not spent", () => {
  const { g, x, y } = withCorpse(true);
  runFor(g, COMMIT.latency + 1);
  g.fungus.frozenLayers = new Set([PLANE]);
  assert.equal(g.fungus.open(PLANE, x, y), false);
  g.fungus.frozenLayers = new Set();
  assert.equal(g.fungus.canOpen, true, "the refused opening spent nothing");
});

test("a save keeps which corpses are open and the cooldown running; a game that never opened one saves as it did", () => {
  const plain = withCorpse(true);
  runFor(plain.g, 1);
  assert.equal("corpseOpened" in (plain.g.save().fungus as object), false, "nothing opened: no new key in the save");
  const { g, x, y, k } = withCorpse(true);
  runFor(g, COMMIT.latency + 1);
  assert.ok(g.fungus.open(PLANE, x, y));
  runFor(g, 3);
  const save = JSON.parse(JSON.stringify(g.save())) as GameSave;
  const h = withCorpse(true).g;
  h.load(save);
  assert.equal(h.fungus.corpseState(PLANE, k), "open");
  // the loaded game's cooldown ends when the original's does (it is rebuilt against the loaded clock, not carried as a reading)
  for (const game of [g, h]) {
    runFor(game, COMMIT.cooldown - 3 - 1);
    assert.equal(game.fungus.canOpen, false, "a second before the cooldown ends");
    runFor(game, 2);
    assert.equal(game.fungus.canOpen, true, "a second after");
  }
});

test("a held corpse raises no stalk, and a tap finds it only once it is ripe (the page's pick)", () => {
  const { g, x, y, k } = withCorpse(true);
  const e = g.fungus.evolution!;
  e.growth = 2e7;
  e.ground = 1e7;
  keep(g.fungus, "stalks");
  const cam = { x: centreX(x, y), y: centreY(y), zoom: 20 };
  const vp = { w: 800, h: 600 } as never;
  const tap = () => ripeCorpseUnder(g.fungus, cam, vp, 1, PLANE, 400, 300);
  assert.equal(tap(), null, "unripe: no tap");
  assert.equal(g.fungus.stalksOn(PLANE).includes(k), false, "held: no stalk");
  runFor(g, COMMIT.latency + 1);
  assert.deepEqual(tap(), [x, y], "ripe: the tap finds it");
  assert.ok(g.fungus.open(PLANE, x, y));
  assert.equal(tap(), null, "open: nothing to tap");
});

test("the tap's reach, the nearer corpse, and the fog (the page's pick)", () => {
  const { g, x, y } = withCorpse(true);
  const [x2, y2] = outsideCell(g, 1);
  g.fungus.colonise(PLANE, x2, y2);
  runFor(g, COMMIT.latency + 1);
  const vp = { w: 800, h: 600 } as never;
  const at = (wx: number, wy: number, fog = null as never) =>
    ripeCorpseUnder(g.fungus, { x: wx, y: wy, zoom: 20 }, vp, 1, PLANE, 400, 300, fog);
  const [cx, cy] = [centreX(x, y), centreY(y)];
  const reach = 21 / 20; // 1.5 x PICK_PX at 20 px a world unit
  assert.deepEqual(at(cx + 0.9 * reach, cy), [x, y], "inside the reach");
  assert.notDeepEqual(at(cx + 1.1 * reach, cy), [x, y], "outside it");
  assert.equal(at(cx, cy, { state: () => UNKNOWN } as never), null, "a corpse the fog hides cannot be tapped");
});

test("Commit is paid from the fungus's free pool, like Stalks (a one-word choice in FREE_UPGRADES)", () => {
  assert.equal(poolOf("commit"), "free");
  assert.equal(poolOf("stalks"), "free");
});
