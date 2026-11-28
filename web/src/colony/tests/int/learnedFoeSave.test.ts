import { test } from "node:test";
import assert from "node:assert/strict";
import { learnFoe } from "../../foe.ts";
import { Game, gameRng, SAVE_VERSION, type GameSave } from "../../game.ts";
import { generateOneWorld } from "../../oneWorld.ts";
import { hashGame } from "../saveHash.ts";
import { run } from "../builders.ts";
import { centreX, centreY, cellOf, CELL } from "../../hex.ts";

// S4 (ja-zg1u.6, PRD §91): the learned foe in a save. ON (recognition.foeMemory above 0) carries the per-ant foe arrays; OFF carries nothing of it, so a
// save is what it was before S4 byte for byte (the OFF game's hash is held by the bench, and by the goldens). A save with foe state is refused by a game
// without it and the other way round: neither is misread.

const small = (foeMemory?: number, ants = 60): Game =>
  new Game(
    generateOneWorld(7, { plane: { size: { w: 160, h: 100 } } }),
    { recognition: { odourAxes: 4, ...(foeMemory !== undefined ? { foeMemory } : {}) } },
    gameRng(7),
    [{ antCount: ants }, { antCount: ants }],
  );
const copy = (s: GameSave): GameSave => JSON.parse(JSON.stringify(s)) as GameSave;

test("ON: every colony of the game carries the arrays, a save loads into a game built afresh and runs on as the unbroken one, the foes included", () => {
  const a = small(90);
  assert.ok(a.colonies.every((c) => c.foeVec && c.foeStr && c.foeVec.length === c.n * 4));
  run(a, 3);
  // some ants have met a foe (the cue itself is in the unit tests): a template and a strength each
  const c0 = a.colonies[0]!;
  const live = [...Array(c0.n).keys()].filter((i) => c0.alive[i]);
  live.slice(0, 7).forEach((i, k) => learnFoe(c0, i, [0.05 + 0.1 * k, 0.75, 0.35, 0.95]));
  run(a, 20);
  const saved = copy(a.save());
  assert.equal(saved.version, SAVE_VERSION);
  assert.ok(JSON.stringify(saved).includes('"foe"'), "the save holds the foe");
  const b = small(90);
  b.load(copy(saved));
  assert.equal(hashGame(b), hashGame(a), "the same at the save (the hash walks the colony's typed arrays: the foe's too)");
  assert.deepEqual(Array.from(b.colonies[0]!.foeStr!), Array.from(c0.foeStr!));
  assert.deepEqual(Array.from(b.colonies[0]!.foeVec!), Array.from(c0.foeVec!));
  assert.ok(
    live.slice(0, 7).some((i) => (b.colonies[0]!.foeStr as Float32Array)[i]! > 0),
    "some are still live after 20 s (half-life 90 s)",
  );
  assert.deepEqual(copy(b.save()), saved, "saving the loaded game gives the same save");
  run(a, 15);
  run(b, 15);
  assert.equal(hashGame(b), hashGame(a), "and after running on");
});

test("OFF: no arrays, and a save carries no trace of the foe (no key, no setting), as before S4", () => {
  const g = small();
  assert.ok(g.colonies.every((c) => c.foeVec === null && c.foeStr === null));
  run(g, 5);
  const json = JSON.stringify(g.save());
  assert.ok(!/"foe"|foeMemory|foeVec|foeStr/.test(json), "no foe key or setting anywhere in the save");
  const zero = small(0);
  assert.ok(zero.colonies.every((c) => c.foeVec === null));
  const z = small(0);
  const o = small();
  run(z, 5);
  run(o, 5);
  assert.equal(hashGame(z), hashGame(o), "foeMemory 0 plays as no setting at all");
  const b = small();
  b.load(copy(g.save()));
  run(g, 10);
  run(b, 10);
  assert.equal(hashGame(b), hashGame(g));
});

test("a save with foe state is refused by a game without it, and a save without it by a game with it, each clearly", () => {
  const on = small(90);
  const off = small();
  run(on, 2);
  run(off, 2);
  assert.throws(() => small().load(copy(on.save())), /foeMemory/);
  assert.throws(() => small(90).load(copy(off.save())), /foeMemory/);
  assert.throws(() => small(30).load(copy(on.save())), /foeMemory 90, this game has 30/, "another memory is another game");
});

test("a colony founded mid-game carries the arrays too (and none in a game without)", () => {
  for (const memory of [75, undefined]) {
    const g = small(memory);
    run(g, 3);
    const v = g.world!.line.holes[0]!;
    const k = g.addColony({ x: centreX(v.x, v.y) - 20, y: centreY(v.y), antCount: 20, odour: 0 });
    const c = g.colonies[k]!;
    cellOf(c.x[0]!, c.y[0]!);
    void CELL;
    if (memory) assert.ok(c.foeVec && c.foeStr && c.foeVec.length === c.n * 4, "the founded colony has them");
    else assert.equal(c.foeVec, null);
    assert.equal(c.params.foeMemory, memory);
  }
});

test("the foe is built on the game's own fights: with directed fights (intent) it is refused, and a negative or non-number memory is a clear error", () => {
  const world = () => generateOneWorld(7, { plane: { size: { w: 160, h: 100 } } });
  assert.throws(
    () =>
      new Game(world(), { recognition: { foeMemory: 60 }, fight: { rate: 1.5, alarm: 8, intent: true } }, gameRng(7), [
        { antCount: 5 },
        { antCount: 5 },
      ]),
    /intent/,
  );
  assert.throws(() => new Game(world(), { recognition: { foeMemory: -1 } }, gameRng(7), [{ antCount: 5 }]), /foeMemory/);
  assert.throws(() => new Game(world(), { recognition: { foeMemory: NaN } }, gameRng(7), [{ antCount: 5 }]), /foeMemory/);
});

test("Game.tick decays every colony's foes: strengths set on the living ants halve every foeMemory seconds of game time, in a game that runs fights too (the wiring, not decayFoe alone)", () => {
  const g = small(100);
  run(g, 1);
  // every living ant gets a full foe; a fight may teach one again (back to 1) and a newborn takes a slot at 0, so the test reads the many that did neither
  const marked = g.colonies.map((c) => {
    const ids = [...Array(c.n).keys()].filter((i) => c.alive[i]);
    for (const i of ids) (c.foeStr as Float32Array)[i] = 1;
    return ids;
  });
  const near = (v: number, want: number): boolean => Math.abs(v - want) < 0.05;
  run(g, 100); // one half-life
  g.colonies.forEach((c, k) => {
    const half = marked[k]!.filter((i) => near(c.foeStr![i]!, 0.5)).length;
    assert.ok(half >= 0.4 * marked[k]!.length, `colony ${k}: ${half} of ${marked[k]!.length} ants at one half after one half-life`);
  });
  run(g, 100);
  g.colonies.forEach((c, k) => {
    const quarter = marked[k]!.filter((i) => near(c.foeStr![i]!, 0.25)).length;
    assert.ok(quarter >= 0.3 * marked[k]!.length, `colony ${k}: ${quarter} of ${marked[k]!.length} at a quarter after two`);
  });
  // a game without a foe memory has no arrays to decay
  assert.equal(small().colonies[0]!.foeStr, null);
});
