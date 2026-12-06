import { test } from "node:test";
import assert from "node:assert/strict";
import { FEVER, FEVER_KINDS, pathTo, PLANE, poolOf, type Game, type GameSave } from "../../colony/index.ts";
import { FEVER_TEXT, feverNotice, feverState, loadFeverKind } from "../fever.ts";
import { buildGame, GAME_STRAIN } from "../useColony.ts";

// Fever on the page (PRD §106, ja-xolq.3.3): the upgrade's gate, the card's control, the cooldown once kept, and the cooldown across a save.

const DT = 1 / 30;

function landed(): Game {
  const g = buildGame({ species: "generic", seed: 1, antCount: 60, rival: true, generation: 0 });
  g.land(0, GAME_STRAIN, { evolve: true });
  return g;
}

/** Keep Fever and everything it needs. */
function unlock(g: Game): void {
  const e = g.fungus.evolution!;
  e.growth = 2e7;
  e.ground = 1e7;
  for (const id of pathTo(e.save().levels, "fever")) assert.ok(g.fungus.upgrade(id), id);
}

/** Two ants of colony 0 outside on the plane carrying the player's strain at `load`. */
function hosts(g: Game, load = 0.8): [number, number] {
  const c = g.colonies[0]!;
  const find = () => {
    const out: number[] = [];
    for (let i = 0; i < c.n && out.length < 2; i++) if (c.alive[i] && c.layer[i] === PLANE) out.push(i);
    return out;
  };
  let got = find();
  for (let t = 0; got.length < 2 && t < 60 * 30; t++) {
    g.tick(DT);
    got = find();
  }
  assert.equal(got.length, 2, "two ants outside");
  for (const i of got) {
    c.load[i] = load;
    c.strain[i] = g.fungus.evolution!.strain;
  }
  return got as [number, number];
}

test("the control shows nothing until Fever is kept, and Fever needs Recognition 1", () => {
  const g = landed();
  const [i] = hosts(g);
  assert.equal(feverState(g, 0, i, "trail").show, false);
  assert.deepEqual(pathTo(g.fungus.evolution!.save().levels, "fever"), ["recognition", "fever"]);
  assert.equal(poolOf("fever"), "ants", "priced in the ants' pool: it acts on a host");
  unlock(g);
  assert.equal(g.feverKept, true);
  assert.equal(feverState(g, 0, i, "trail").show, true);
});

test("once kept, every kind can be cast: none is refused for reach under Recognition 1", () => {
  for (const kind of FEVER_KINDS) {
    const g = landed();
    unlock(g);
    const [i] = hosts(g);
    const s = feverState(g, 0, i, kind);
    assert.equal(s.why, null, kind);
    assert.equal(s.hint, FEVER_TEXT[kind].hint);
    assert.equal(g.fever(0, i, kind), null, kind);
    assert.equal(feverNotice(i, kind, null).text, `Ant #${i} is fevered for a few seconds: ${FEVER_TEXT[kind].hint}`);
  }
});

test("the control: pressable, then 'Fevered' with the time left on that host, the cooldown's reason on another, and pressable again after it", () => {
  const g = landed();
  unlock(g);
  const [i, j] = hosts(g);
  assert.equal(g.fever(0, i, "trail"), null);
  const on = feverState(g, 0, i, "trail");
  assert.deepEqual([on.disabled, on.label], [true, `Fevered: ${FEVER_TEXT.trail.tag} (${FEVER.length} s)`]);
  const other = feverState(g, 0, j, "trail");
  assert.deepEqual([other.disabled, other.why], [true, "the last fever was a moment ago"]);
  assert.equal(feverNotice(j, "trail", other.why).text, `Ant #${j} can't be fevered: the last fever was a moment ago.`);
  const c = g.colonies[0]!;
  for (let t = 0; t < FEVER.cooldown / DT + 2; t++) {
    g.tick(DT);
    c.load[j] = 0.8;
  }
  if (c.alive[j] && c.layer[j] === PLANE) assert.equal(feverState(g, 0, j, "trail").why, null, "after the cooldown");
});

test("the cooldown survives a save and load (the clock is absolute game time)", () => {
  const g = landed();
  unlock(g);
  const [i, j] = hosts(g);
  assert.equal(g.fever(0, i, "lost"), null);
  g.tick(DT);
  const back = landed();
  back.load(JSON.parse(JSON.stringify(g.save())) as GameSave);
  assert.equal(back.feverKept, true);
  back.colonies[0]!.load[j] = 0.8;
  assert.equal(back.whyNotFever(0, j, "lost"), "the last fever was a moment ago");
});

test("a fresh browser offers the trail kind first", () => {
  assert.equal(loadFeverKind(), "trail");
});
