import { test } from "node:test";
import assert from "node:assert/strict";
import { PLANE } from "../../colony.ts";
import { STRAINS } from "../../fungus.ts";
import { FEVER, FEVER_KIND, FEVER_KINDS } from "../../fever.ts";
import { Game, gameRng, type GameSave } from "../../game.ts";
import { compose, LEVERS } from "../../levers.ts";
import { generateOneWorld } from "../../oneWorld.ts";

// Fever (docs/fever.md, PRD §106, ja-xolq.3.1): one host's lever at its strongest level within reach, at full strength, for
// FEVER.length seconds, paid from its load, one at a time. These tests hold the rule (casting by force); the upgrade, the card and the ring: ui/tests/feverPage.test.ts.

const GARDEN = STRAINS.findIndex((s) => s.id === "garden");
const OLD_LAW = { piErrorLaw: 0, searchScale: 0 };
const DT = 1 / 30;

/** Seed 7's small plane, the fungus landed by colony 0's hole and evolving (as the Last walk tests build it). */
function game(): Game {
  const g = new Game(
    generateOneWorld(7, { plane: { size: { w: 160, h: 100 } } }),
    { autoFound: false, fungus: { hyphae: true, fociGate: false } },
    gameRng(7),
    [
      { antCount: 40, colony: { routeMemory: 0, ...OLD_LAW } },
      { antCount: 40, colony: { routeMemory: 0, ...OLD_LAW } },
    ],
  );
  g.land(0, GARDEN, { evolve: true });
  return g;
}

const runFor = (g: Game, seconds: number) => {
  const end = g.time + seconds;
  while (g.time < end) g.tick(DT);
};

/** Two live ants of colony 0 outside on the plane, both carrying the player's fungus at `load`. */
function hosts(g: Game, load = 0.3): [number, number] {
  const c = g.colonies[0]!;
  const find = () => {
    const out: number[] = [];
    for (let i = 0; i < c.n && out.length < 2; i++) if (c.alive[i] && c.layer[i] === PLANE && !c.taken[i]) out.push(i);
    return out;
  };
  let got = find();
  for (let t = 0; got.length < 2 && t < 60; t++) {
    runFor(g, 1);
    got = find();
  }
  assert.equal(got.length, 2, "two ants outside on the plane");
  for (const i of got) {
    c.load[i] = load;
    c.strain[i] = g.fungus.evolution!.strain;
  }
  return got as [number, number];
}

test("without the upgrade nothing is fevered; force skips the gate", () => {
  const g = game();
  const [i] = hosts(g);
  assert.equal(g.feverKept, false);
  assert.equal(g.fever(0, i, "lost"), "Fever is not kept");
  assert.equal(g.fevered, null);
  assert.equal(g.fever(0, i, "lost", { force: true }), null);
  const f = g.fevered as { k: number; i: number; kind: string } | null;
  assert.deepEqual(f && { k: f.k, i: f.i, kind: f.kind }, { k: 0, i, kind: "lost" });
});

test("a fever is held to the fungus's reach: with Recognition at none, the strangers kind bends nothing and is refused", () => {
  const g = game();
  const [i] = hosts(g);
  assert.equal(g.fever(0, i, "strangers", { force: true }), "the fungus cannot bend that sense yet");
  assert.equal(g.fevered, null);
  assert.equal(g.colonies[0]!.load[i], Math.fround(0.3), "a refused host pays nothing");
});

test("only the fevered host's lever changes, at full strength whatever its load, for FEVER.length, and it pays once", () => {
  const g = game();
  const c = g.colonies[0]!;
  const [i, j] = hosts(g, 0.25);
  runFor(g, 0.5);
  const loadBefore = c.load[i]!;
  assert.equal(g.fever(0, i, "lost", { force: true }), null);
  assert.ok(Math.abs(c.load[i]! - (loadBefore - FEVER.cost)) < 1e-6, "the host paid FEVER.cost");
  // Senses start at one step of reach, so "lost" (food strongly damped) is held to "damp".
  const held = compose({ food: 1 }).food;
  const start = g.time;
  let ticks = 0;
  while (g.time - start < FEVER.length - 2 * DT) {
    g.tick(DT);
    ticks++;
    if (!c.alive[i]) break;
    assert.equal(c.gainFood[i], Math.fround(held), "at the held level, at full strength, every step");
    assert.notEqual(c.gainFood[j], Math.fround(held), "another host at the same load is the policy's");
  }
  assert.ok(ticks > 100);
  runFor(g, 3 * DT);
  assert.equal(g.fevered, null, "it wears off");
  runFor(g, 1);
  if (c.alive[i] && c.load[i]! > 0) assert.notEqual(c.gainFood[i], Math.fround(held), "and the policy's level is back");
});

test("one at a time: the cooldown, the load floor and a host on its last walk refuse", () => {
  const g = game();
  const c = g.colonies[0]!;
  const [i, j] = hosts(g);
  g.fungus.evolution!.growth = 2e7;
  assert.equal(g.fever(0, i, "lost", { force: true }), null);
  // Not kept, so the gate speaks first; the cooldown is read once kept (ui/tests/feverPage.test.ts).
  assert.equal(g.whyNotFever(0, j, "lost"), "Fever is not kept");
  c.load[j] = FEVER.load - 0.01;
  assert.equal(g.whyNotFever(0, j, "lost", true), "that host does not carry enough of the fungus yet");
  c.load[j] = 0.5;
  c.taken[j] = 1;
  assert.equal(g.whyNotFever(0, j, "lost", true), "that host is on its last walk");
  c.taken[j] = 0;
  c.strain[j] = (g.fungus.evolution!.strain + 1) % STRAINS.length;
  assert.equal(g.whyNotFever(0, j, "lost", true), "that ant does not carry the fungus you play");
  c.strain[j] = g.fungus.evolution!.strain;
  assert.equal(g.whyNotFever(0, j, "nope" as never, true), "no such fever");
  assert.equal(g.whyNotFever(0, -1, "lost", true), "that ant is gone");
});

test("a fever ends with its host", () => {
  const g = game();
  const c = g.colonies[0]!;
  const [i] = hosts(g);
  assert.equal(g.fever(0, i, "hush", { force: true }), null);
  assert.equal(c.gainAlarm[i], Math.fround(compose({ alarm: 1 }).alarm), "hush holds alarm at one step of reach");
  c.alive[i] = 0;
  g.tick(DT);
  assert.equal(g.fevered, null);
});

test("a fever ends when its host is cleared of the fungus", () => {
  const g = game();
  const c = g.colonies[0]!;
  const [i] = hosts(g);
  assert.equal(g.fever(0, i, "lost", { force: true }), null);
  c.load[i] = 0;
  g.tick(DT);
  assert.equal(g.fevered, null);
});

test("with Recognition bought, the strangers kind widens the host's tolerance to the held level", () => {
  const g = game();
  const c = g.colonies[0]!;
  const [i] = hosts(g);
  g.fungus.evolution!.growth = 2e7;
  assert.ok(g.fungus.upgrade("recognition"));
  assert.equal(g.fever(0, i, "strangers", { force: true }), null);
  g.tick(DT);
  assert.equal(c.tolerance[i], Math.fround(c.params.tolerance + compose({ strangers: 1 }).tolerance));
});

test("a save carries the fever in force and its clock; a game that never fevered saves without either", () => {
  const g = game();
  const plain = JSON.parse(JSON.stringify(g.save())) as GameSave;
  assert.equal("fever" in plain.private, false);
  assert.equal("feveredAt" in plain.private, false);
  const [i] = hosts(g);
  assert.equal(g.fever(0, i, "trail", { force: true }), null);
  runFor(g, 1);
  const saved = JSON.parse(JSON.stringify(g.save())) as GameSave;
  assert.equal(saved.private.fever?.kind, "trail");
  const back = game();
  back.load(JSON.parse(JSON.stringify(saved)) as GameSave);
  assert.deepEqual(back.fevered, g.fevered, "the fever came back");
  assert.deepEqual(JSON.parse(JSON.stringify(back.save())), saved, "and it saves again as it was");
});

test("every kind is one end of a perception lever that exists", () => {
  for (const k of FEVER_KINDS) {
    const { lever, level } = FEVER_KIND[k];
    const v = LEVERS.find((x) => x.id === lever);
    assert.ok(v && v.kind === "perceive", k);
    assert.ok(level === 0 || level === v.values.length - 1, `${k} is an end of ${lever}`);
  }
});
