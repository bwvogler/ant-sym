import { test } from "node:test";
import assert from "node:assert/strict";
import { Game, gameRng, generateOneWorld } from "../../index.ts";
import { QUEEN_BITE } from "../../vocab.ts";
import { atQueen, biters } from "../../queenAssays.ts";
import { bitingQueen } from "../../recognition.ts";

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
  run(g, 30);
  assert.ok(Number.isFinite(c.queen!.harm) && c.queen!.harm! > 0, `bitten from a start of no harm field: ${c.queen!.harm}`);
});

test("the biters Q3 counts are the ants beside her that take her for a stranger: none while she smells of her nest, none among weapon hosts, never more than stand beside her", () => {
  const g = game();
  const c = g.colonies[0]!;
  run(g, 20);
  assert.equal(biters(c), 0, "she smells of her nest");
  c.queen!.shift = 1;
  const n = biters(c);
  assert.ok(n <= atQueen(c), `${n} biters of ${atQueen(c)} beside her`);
  for (let i = 0; i < c.n; i++) c.estrange[i] = 1;
  assert.equal(biters(c), 0, "weapon hosts do not judge her");
});

test("a save keeps the queen's shift and harm, and a save from before them loads with a queen unshifted and unharmed", () => {
  const a = game();
  run(a, 5);
  const q = a.colonies[0]!.queen!;
  q.shift = 0.5;
  q.harm = 0.3;
  const kept = game();
  kept.load(JSON.parse(JSON.stringify(a.save())));
  assert.equal(kept.colonies[0]!.queen!.shift, 0.5);
  assert.equal(kept.colonies[0]!.queen!.harm, 0.3);
  const old = JSON.parse(JSON.stringify(a.save()));
  const oq = JSON.stringify(old).includes('"harm"');
  assert.ok(oq, "the save carries harm");
  const stripped = JSON.parse(JSON.stringify(old, (k, v) => (k === "harm" || k === "shift" ? undefined : v)));
  const b = game();
  b.load(stripped);
  run(b, 5);
  assert.equal(b.colonies[0]!.queen!.alive, true);
  assert.ok((b.colonies[0]!.queen!.harm ?? 0) === 0 && (b.colonies[0]!.queen!.shift ?? 0) === 0);
  b.colonies[0]!.queen!.shift = 1;
  b.colonies[0]!.params.queenBite = 1;
  run(b, 30);
  assert.ok(b.colonies[0]!.queen!.harm! > 0, "and she is bitten from there");
});

test("a shift too small to make her a stranger is not bitten: the threshold is the ants' own", () => {
  const g = game(1);
  const c = g.colonies[0]!;
  c.queen!.shift = 0.05; // 0.025 from the nest's odour: well within the tolerance
  run(g, 120);
  assert.equal(c.queen!.harm, 0, "no bite below the tolerance");
  assert.equal(c.queen!.alive, true);
});

test("a host the colony partly takes for a stranger does not judge her either (a part-shifted weapon host)", () => {
  const partly = game(1);
  const c = partly.colonies[0]!;
  c.queen!.shift = 1;
  for (let i = 0; i < c.n; i++) c.estrange[i] = 0.2;
  run(partly, 60);
  assert.equal(c.queen!.harm, 0, "every ant is a part-shifted host: none bit her");
  const plain = game(1);
  plain.colonies[0]!.queen!.shift = 1;
  run(plain, 60);
  assert.ok(plain.colonies[0]!.queen!.harm! > 0, "the control: the same run with ordinary ants bites her");
});

test("she dies on the tenth bite, not the eleventh (ten bites of a tenth sum to a hair under 1)", () => {
  const g = game(1);
  const c = g.colonies[0]!;
  c.queen!.shift = 1;
  let t = 0;
  while (c.queen!.alive && t < 600) {
    run(g, 1);
    t++;
  }
  assert.equal(c.queen!.alive, false);
  assert.ok(Math.abs(c.queen!.harm! - 1) < 1e-9, `harm ${c.queen!.harm}: the tenth bite killed her`);
});

test("the ant card's read: an ant beside a shifted queen bites her exactly when the bite's own test says so (ja-gb3t.8)", () => {
  const g = game();
  const c = g.colonies[0]!;
  run(g, 20);
  const beside = () => [...Array(c.n).keys()].filter((i) => bitingQueen(c, i));
  assert.deepEqual(beside(), [], "her odour is her nest's: nobody bites");
  c.queen!.shift = 1;
  assert.equal(beside().length, biters(c), "the card and the assay count the same ants");
  c.queen!.alive = false;
  assert.deepEqual(beside(), [], "a dead queen is bitten by nobody");
});
