import { test } from "node:test";
import assert from "node:assert/strict";
import { Game, gameRng, generateOneWorld } from "../../index.ts";
import { odourDistance, queenIsStranger, queenOdour, queenStrangerTo } from "../../recognition.ts";

// The queen's odour (ja-gb3t.3, docs/odour-execution.md §1, PRD §97): at the nest's odour as she is, moved by `Queen.shift` as an ant is moved by `estrange`.

const game = () => new Game(generateOneWorld(1), {}, gameRng(1), [{ antCount: 8 }, { antCount: 8 }]);

test("a queen with no shift smells exactly of her nest, so she is never a stranger (today's game)", () => {
  const g = game();
  for (const c of g.colonies) {
    const o = queenOdour(c, new Float64Array(c.odourAxes));
    assert.deepEqual(
      [...o],
      [...c.nestVec].map((x) => Math.min(1, Math.max(0, x))),
    );
    assert.equal(queenIsStranger(c), false);
    delete c.queen!.shift; // a save from before the field
    assert.equal(queenIsStranger(c), false, "absent reads as 0");
  }
});

test("her shift moves her odour by shift × 0.5 from the nest's, and past the tolerance she is a stranger", () => {
  const g = game();
  const c = g.colonies[0]!;
  const dist = (s: number) => {
    c.queen!.shift = s;
    return odourDistance(c.odourAxes, queenOdour(c, new Float64Array(c.odourAxes)), 0, c.nestVec, 0);
  };
  assert.ok(Math.abs(dist(1) - 0.5) < 1e-9, `a full shift is 0.5 away (${dist(1)})`);
  assert.ok(Math.abs(dist(0.4) - 0.2) < 1e-9);
  c.queen!.shift = 0.7;
  assert.equal(queenIsStranger(c), false, "0.35 is the tolerance itself: not further");
  c.queen!.shift = 0.8;
  assert.equal(queenIsStranger(c), true, "0.4 is");
  c.queen!.shift = 1;
  c.queen!.alive = false;
  assert.equal(queenIsStranger(c), false, "a dead queen is nobody's stranger");
  c.queen = null;
  assert.equal(queenIsStranger(c), false, "nor is no queen");
});

test("the queen's odour is what an ant given the same push smells of (the one formula in two places)", () => {
  const g = game();
  for (const [k, c] of g.colonies.entries()) {
    const s = 0.6 + 0.1 * k;
    c.queen!.shift = s;
    c.estrange[0] = s;
    g.recognition.step(g.colonies, 0.1);
    const K = c.odourAxes;
    const q = queenOdour(c, new Float64Array(K));
    for (let a = 0; a < K; a++)
      assert.ok(Math.abs(c.odour[0 * K + a]! - q[a]!) < 1e-6, `colony ${k} axis ${a}: ant ${c.odour[a]} queen ${q[a]}`);
  }
});

test("an ant takes the queen for a stranger as it takes any ant: by its own tolerance, and she is no stranger at the nest's odour", () => {
  const g = game();
  const c = g.colonies[0]!;
  g.recognition.step(g.colonies, 0.1);
  assert.equal(queenStrangerTo(c, 0), false, "no shift: nobody's stranger");
  c.queen!.shift = 1;
  assert.equal(queenStrangerTo(c, 0), true, "a full shift: a stranger to a nurse at the default tolerance");
  c.tolerance[0] = 2;
  assert.equal(queenStrangerTo(c, 0), false, "to an ant whose own tolerance is wide: not");
  assert.equal(queenStrangerTo(c, 1), true, "while the next ant is still of the default tolerance");
  c.queen!.alive = false;
  assert.equal(queenStrangerTo(c, 1), false, "a dead queen is nobody's stranger");
});

test("a nest at the middle of the space (where the line to the fungal point has no length) gives her the nest's odour, a finite one", () => {
  const g = game();
  const c = g.colonies[0]!;
  c.nestVec.fill(0.5);
  c.queen!.shift = 1;
  const o = queenOdour(c, new Float64Array(c.odourAxes));
  assert.ok([...o].every(Number.isFinite), "finite");
  assert.deepEqual([...o], [...c.nestVec], "unmoved: there is no direction to move in");
  assert.equal(queenIsStranger(c), false);
});
