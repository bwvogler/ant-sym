import { test } from "node:test";
import assert from "node:assert/strict";
import { Game, gameRng, generateOneWorld } from "../../index.ts";
import { QUEEN_BITE } from "../../vocab.ts";

// The bite (ja-gb3t.4, docs/odour-execution.md §2, PRD §97): nurses beside a queen whose odour the fungus has shifted bite her, each bite a tenth of her life.

const game = (queenBite?: number) =>
  new Game(generateOneWorld(1), {}, gameRng(1), [
    { antCount: 60, ...(queenBite === undefined ? {} : { colony: { queenBite } }) },
    { antCount: 60 },
  ]);
const run = (g: Game, seconds: number) => {
  for (let t = 0; t < seconds * 30; t++) g.tick(1 / 30);
};

test("the default bite rate is the tuned one, and a game whose queen's odour is not shifted is the game without a bite, bit for bit", () => {
  assert.equal(game().colonies[0]!.params.queenBite, QUEEN_BITE);
  const a = game(0);
  const b = game();
  run(a, 40);
  run(b, 40);
  for (const k of [0, 1]) {
    const x = a.colonies[k]!;
    const y = b.colonies[k]!;
    assert.deepEqual([...x.x], [...y.x], `colony ${k}: every ant where it was`);
    assert.deepEqual([...x.y], [...y.y]);
    assert.equal(x.queen!.harm, 0);
    assert.equal(y.queen!.harm, 0);
    assert.equal(y.queen!.alive, true);
  }
});

test("a queen her colony takes for a stranger is bitten and dies of it; before she is, harm only grows", () => {
  const g = game(1); // a bite a second, to see it in a short run
  const c = g.colonies[0]!;
  run(g, 20);
  assert.equal(c.queen!.harm, 0, "nobody bites a queen who smells of her nest");
  c.queen!.shift = 1;
  let last = 0;
  let t = 0;
  while (c.queen!.alive && t < 300) {
    run(g, 1);
    t++;
    assert.ok((c.queen!.harm ?? 0) >= last, "harm never falls");
    last = c.queen!.harm ?? 0;
  }
  assert.equal(c.queen!.alive, false, `she was bitten to death within ${t} s`);
  assert.ok((c.queen!.harm ?? 0) >= 1 - 1e-9, `of ten bites' harm (${c.queen!.harm})`);
  assert.equal(g.colonies[1]!.queen!.alive, true, "the other colony's queen is untouched");
});

test("a host the colony itself takes for a stranger (the odour weapon's) does not judge her, and a rate of 0 turns the bite off", () => {
  const weapon = game(1);
  const c = weapon.colonies[0]!;
  c.queen!.shift = 1;
  for (let i = 0; i < c.n; i++) c.estrange[i] = 1;
  run(weapon, 20);
  assert.equal(c.queen!.harm, 0, "every ant in the colony was a weapon host: nobody bit her");
  const off = game(0);
  off.colonies[0]!.queen!.shift = 1;
  run(off, 60);
  assert.equal(off.colonies[0]!.queen!.harm, 0, "off");
  assert.equal(off.colonies[0]!.queen!.alive, true);
});

test("a queen saved before the harm field reads as unharmed", () => {
  const g = game(1);
  const c = g.colonies[0]!;
  delete c.queen!.harm;
  run(g, 5);
  assert.equal(c.queen!.alive, true);
  c.queen!.shift = 1;
  run(g, 5);
  assert.ok((c.queen!.harm ?? 0) >= 0);
});
