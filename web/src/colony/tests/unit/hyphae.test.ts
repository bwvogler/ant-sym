import { test } from "node:test";
import assert from "node:assert/strict";
import { E, NE, nx, ny, SE, W } from "../../hex.ts";
import { localGrowthChoice } from "../../growthBrain.ts";
import type { Ground, Tip } from "../../hyphae.ts";
import {
  cellKey,
  growthUnit,
  AMPLE_STEPS,
  BRANCH_RUN,
  CORD_DIGS,
  CORD_FLOW,
  ENTER_GAP,
  IDLE_ROUNDS,
  FLOW_CORD,
  FLOW_THIN,
  KNOT,
  REGROW_ROUNDS,
  sideFor,
  FRUIT_RUN,
  REGRESS_PER_ROUND,
  HGU,
  HYPHA_MASS,
  Hyphae,
  isWall,
  keyCell,
  localGrowth,
  opposite,
  ROOT,
  selfHitShare,
  situationOf,
  stepRound,
  stepTips,
  turn,
  tipsAt,
  withinBudget,
} from "../../hyphae.ts";

// The hyphae's assays (docs/hyphal-growth.md "Assays and targets", PRD §63, ja-2bw.1): the measures on hand-built
// mycelia, then the behaviour assays H1–H4 and the local rule's other parts.

test("a cell key round-trips, negative columns too (one world's curtain)", () => {
  for (const [x, y] of [
    [0, 0],
    [-40, 41],
    [517, 300],
  ] as const)
    assert.deepEqual(keyCell(cellKey(x, y)), [x, y]);
});

test("a hypha is a chain of cells, each grown from its parent, and costs its price a cell", () => {
  const h = new Hyphae();
  h.root(10, 50, E);
  const tip = h.tips[0]!;
  assert.ok(h.extend(tip, E, 0.5));
  assert.ok(h.extend(tip, SE, 0.5));
  assert.equal(h.length, 3);
  assert.equal(h.parent.get(cellKey(10, 50)), ROOT);
  assert.equal(h.parent.get(cellKey(11, 50)), cellKey(10, 50));
  assert.equal(h.parent.get(cellKey(tip.x, tip.y)), cellKey(11, 50));
  assert.equal(tip.heading, SE);
  assert.equal(tip.first, E);
  assert.equal(tip.run, 2);
  assert.equal(h.spent, 1);
});

test("H1's measure: the growth unit is length over tips", () => {
  const h = new Hyphae();
  assert.equal(growthUnit(h), 0);
  h.root(0, 10, E);
  const a = h.tips[0]!;
  for (let k = 0; k < 5; k++) h.extend(a, E, 1);
  const b = h.branch(a, SE);
  assert.equal(a.run, 0, "branching starts the parent's run again");
  for (let k = 0; k < 3; k++) h.extend(b, SE, 1);
  assert.equal(h.length, 9);
  assert.equal(growthUnit(h), 9 / 2);
});

test("H3's measure: a step into the mycelium's own cell grows nothing and counts as a self-hit", () => {
  const h = new Hyphae();
  h.root(5, 10, E);
  const t = h.tips[0]!;
  h.extend(t, E, 1);
  assert.equal(h.extend(t, W, 1), false);
  assert.equal(h.length, 2);
  assert.equal(h.spent, 1);
  assert.equal(selfHitShare(h), 1 / 2);
});

test("H4's measure: the hypha grown must not cost more than the mass grown", () => {
  const h = new Hyphae();
  h.root(0, 0, E);
  const t = h.tips[0]!;
  for (let k = 0; k < 4; k++) h.extend(t, E, 0.25);
  assert.ok(withinBudget(h, 1));
  assert.ok(!withinBudget(h, 0.99));
});

test("H2's reading: the tips on a cell, and opposite headings", () => {
  const h = new Hyphae();
  h.root(3, 3, NE);
  h.branch(h.tips[0]!, SE);
  assert.deepEqual(tipsAt(h, 3, 3), [NE, SE]);
  assert.ok(opposite(E, W) && opposite(NE, SE + 1) && !opposite(E, SE));
});

// The behaviour assays: targets from docs/hyphal-growth.md "Assays and targets", on the local rule.

/** Open topsoil everywhere but `rock(x, y)` (a top view's ground). */
const plane = (rock: (x: number, y: number) => boolean = () => false): Ground => ({
  topsoil: true,
  kind: (x, y) => (rock(x, y) ? "rock" : "open"),
});

/** Rounds of tip steps with plenty of mass; returns the budget left. */
function run(h: Hyphae, g: Ground, rounds: number, free = 1e9, level = 0): { free: number; tips: number } {
  const budget = { free, tips: h.tips.length };
  for (let r = 0; r < rounds; r++) stepTips(h, g, level, budget);
  return budget;
}

test("H1 growth unit: length ÷ tips settles within ±20 % of HGU past 20 tips, in open soil", () => {
  const h = new Hyphae();
  h.root(0, 0, E);
  const seen: number[] = [];
  for (let r = 0; r < 80 && h.tips.length < 200; r++) {
    run(h, plane(), 1);
    if (h.tips.length > 20) seen.push(growthUnit(h));
  }
  assert.ok(seen.length > 5, `only ${seen.length} rounds past 20 tips`);
  // It oscillates early, then settles (Trinci 1974): the last rounds are what count.
  for (const gu of seen.slice(-8)) assert.ok(Math.abs(gu - HGU) <= 0.2 * HGU, `growth unit ${gu.toFixed(2)} against HGU ${HGU}`);
});

test("H2 slide and split: rock head-on leaves tips on both sides of the tip's line; at a glance, one tip slides along it", () => {
  // A flat wall at x ≥ 10, met head on by a tip heading east.
  const wall = new Hyphae();
  wall.root(5, 20, E);
  run(
    wall,
    plane((x) => x >= 10),
    12,
  );
  assert.ok(wall.tips.length >= 2, `${wall.tips.length} tips after the wall`);
  const ys = wall.tips.map((t) => t.y);
  assert.ok(Math.min(...ys) < 20 && Math.max(...ys) > 20, `tips at rows ${ys.join(", ")}: not split both ways`);
  for (const t of wall.tips) assert.ok(t.x < 10);
  // A wall along a diagonal, met at a glance (the tip heads east; rock where x ≥ y + 10): one tip, no split, still moving.
  const glance = new Hyphae();
  glance.root(0, 0, E);
  const g = plane((x, y) => x >= y + 10);
  run(glance, g, 6);
  const before = glance.length;
  run(glance, g, 4);
  assert.ok(glance.length > before, "stuck at the wall");
  assert.ok(glance.tips.every((t) => g.kind(t.x, t.y) !== "rock"));
});

test("H3 autotropism: under 5 % of tip steps run into the mycelium's own cells", () => {
  const h = new Hyphae();
  h.root(0, 0, E);
  h.root(0, 0, W);
  for (let r = 0; r < 60 && h.tips.length < 300; r++) run(h, plane(), 1);
  assert.ok(h.steps > 200, `${h.steps} steps`);
  assert.ok(selfHitShare(h) < 0.05, `self-hits ${(100 * selfHitShare(h)).toFixed(1)} %`);
});

test("H4 supply: the hypha never costs more than the mass it was given; short of it, no tip extends", () => {
  const h = new Hyphae();
  h.root(0, 0, E);
  const mass = 3;
  const left = run(h, plane(), 100, mass);
  assert.ok(withinBudget(h, mass));
  // Tips rest once the free mass would not pay AMPLE_STEPS rounds of them all: a small reserve stays.
  assert.ok(left.free > 0 && left.free < HYPHA_MASS * AMPLE_STEPS * h.tips.length, `${left.free} left: no reserve kept`);
  const length = h.length;
  run(h, plane(), 10, HYPHA_MASS * 0.5);
  assert.equal(h.length, length, "grew with less than a cell's mass");
});

test("in the curtain a thread keeps to dug walls; a borer pushes into undug soil", () => {
  // Soil below row 10, a dug shaft at column 0; a tip on the shaft's wall heading down and away from it.
  const curtain: Ground = { topsoil: false, kind: (x, y) => (y < 10 ? "rock" : x === 0 ? "open" : "soil") };
  const thread = new Hyphae();
  thread.root(1, 12, SE);
  run(thread, curtain, 20, 1e9, 0);
  for (const k of thread.parent.keys()) {
    const [x, y] = keyCell(k);
    assert.ok(curtain.kind(x, y) === "open" || isWall(curtain, x, y), `a thread grew into undug soil at ${x},${y}`);
  }
  const borer = new Hyphae();
  borer.root(1, 12, SE);
  run(borer, curtain, 20, 1e9, 1);
  assert.ok(
    [...borer.parent.keys()].some((k) => keyCell(k)[0] >= 3),
    "a borer stayed by the wall",
  );
});

test("hyphae save and load as they were", () => {
  const h = new Hyphae();
  h.root(2, 2, E);
  run(h, plane(), 15);
  const back = Hyphae.load(JSON.parse(JSON.stringify(h.save())));
  assert.deepEqual(back.save(), h.save());
});

test("a tip that reaches a tunnel leaves a spore spot there and grows on; another close by leaves none (ja-2bw.15)", () => {
  // Soil, with a dug tunnel along column 5 (rows 10 on); tips in the soil heading east, toward it.
  const g: Ground = { topsoil: false, kind: (x, y) => (y < 10 ? "rock" : x === 5 ? "open" : "soil") };
  const h = new Hyphae();
  // Two cells to the wall (FRUIT_RUN): there the body puts a spot on the dug cell beside it, and the tip goes on.
  h.root(2, 12, E);
  for (let r = 0; r < 3; r++) stepTips(h, g, 1, { free: 1e9, tips: 1 });
  assert.deepEqual(h.fruits.map(keyCell), [[5, 12]]);
  assert.equal(h.tips.length, 1, "the tip grows on past its spot");
  // A second tip a few rows down meets the same tunnel within FRUIT_GAP of the spot: no second spot.
  h.root(3, 16, E);
  for (let r = 0; r < 3; r++) stepTips(h, g, 1, { free: 1e9, tips: 2 });
  assert.equal(h.fruits.length, 1);
  assert.ok(h.tips.length >= 2, "both grow on");
});

test("the body spaces fruiting whoever answers it (ja-2bw.16, ja-2bw.15): a spot only after FRUIT_RUN cells and FRUIT_GAP from another, and the tip lives on", () => {
  // A shaft's wall: dug column 5, soil beside it; a tip rooted on the wall heading down it, under a policy that fruits always.
  const g: Ground = { topsoil: false, kind: (x) => (x === 5 ? "open" : "soil") };
  const always = () => "fruit" as const;
  const h = new Hyphae();
  h.root(4, 10, SE);
  for (let r = 0; r < 12; r++) {
    stepTips(h, g, 1, { free: 1e9, tips: 1 }, always);
    if (h.tips.length && h.tips[0]!.run < FRUIT_RUN && h.length <= FRUIT_RUN)
      assert.equal(h.fruits.length, 0, `a spot ${r + 1} steps from its root`);
  }
  assert.equal(h.fruits.length, 1, "one spot: the next is FRUIT_GAP away");
  assert.equal(h.tips.length, 1, "a fruit answer near a spot plays the tip's own rule, and it grows on");
  assert.ok(h.length > 8, `it grew ${h.length} cells`);
});

test("fruit needs a dug cell: never under the plane's surface, nor buried in soil", () => {
  const plane: Ground = { topsoil: true, kind: () => "open" };
  const p = new Hyphae();
  p.root(0, 0, E);
  stepTips(p, plane, 1, { free: 1e9, tips: 1 }, () => "fruit");
  assert.equal(p.fruits.length, 0);
  assert.equal(p.tips.length, 1);
  const soil: Ground = { topsoil: false, kind: () => "soil" };
  const b = new Hyphae();
  b.root(0, 0, E);
  stepTips(b, soil, 1, { free: 1e9, tips: 1 }, () => "fruit");
  assert.equal(b.fruits.length, 0);
  assert.equal(b.tips.length, 1);
});

test("digging a hypha cell cuts only that cell: what grew beyond lives on as a piece of its own, with its tip (ja-2bw.19)", () => {
  // A straight hypha east from (0, 20): cells x = 0…6, its tip at the end.
  const h = new Hyphae();
  h.root(0, 20, E);
  const t = h.tips[0]!;
  for (let k = 0; k < 6; k++) h.extend(t, E, 0);
  assert.equal(h.cut(cellKey(3, 20)), 1, "only the dug cell");
  assert.ok(!h.has(3, 20) && h.has(2, 20) && h.has(4, 20) && h.has(6, 20));
  assert.equal(h.parent.get(cellKey(4, 20)), ROOT, "the severed part roots where it was cut");
  assert.deepEqual(
    h.tips.map((u) => [u.x, u.y]),
    [[6, 20]],
    "its tip grows on",
  );
  assert.equal(h.cutCells, 1);
  // A tip standing on the cut cell goes with it.
  assert.equal(h.cut(cellKey(6, 20)), 1);
  assert.equal(h.tips.length, 0);
});

test("a cut takes a spore spot only once no hypha touches it", () => {
  const g: Ground = { topsoil: false, kind: (x, y) => (y < 10 ? "rock" : x === 5 ? "open" : "soil") };
  const h = new Hyphae();
  h.root(2, 12, E);
  const t = h.tips[0]!;
  h.extend(t, E, 0);
  h.extend(t, E, 0);
  assert.ok(h.fruit(t, g));
  assert.equal(h.fruits.length, 1);
  h.cut(cellKey(3, 12));
  assert.equal(h.fruits.length, 1, "(4, 12) lives on beside the spot");
  h.cut(cellKey(4, 12));
  assert.equal(h.fruits.length, 0);
});

test("cutDug cuts only cells that were soil and are dug now", () => {
  let dug = false;
  const g: Ground = { topsoil: false, kind: (x) => (dug && x === 3 ? "open" : "soil") };
  const h = new Hyphae();
  h.root(0, 12, E);
  stepTips(h, g, 1, { free: 1e9, tips: 1 });
  stepTips(h, g, 1, { free: 1e9, tips: 1 });
  stepTips(h, g, 1, { free: 1e9, tips: 1 });
  stepTips(h, g, 1, { free: 1e9, tips: 1 });
  assert.ok(h.has(3, 12) && h.has(4, 12));
  assert.equal(h.cutDug(g), 0);
  dug = true;
  assert.equal(h.cutDug(g), 1, "cell 3 alone");
  assert.ok(h.has(2, 12) && !h.has(3, 12) && h.has(4, 12));
});

test("a tip turned aside by a stone drifts back to its first heading (directional memory)", () => {
  // One stone ahead of a tip heading east: it splits round it, and the tip goes back to east within a few steps.
  const h = new Hyphae();
  h.root(0, 20, E);
  const tip = h.tips[0]!;
  run(
    h,
    plane((x, y) => x === 3 && y === 20),
    6,
  );
  assert.equal(tip.heading, E, `heading ${tip.heading}`);
  assert.ok(h.tips.length >= 2, "it split round the stone");
});

test("against a flat wall (rock ahead and one turn either way, two turns open) the local rule splits along it", () => {
  const h = new Hyphae();
  h.root(5, 20, E);
  const tip = h.tips[0]!;
  const blocked = new Set([E, turn(E, -1), turn(E, 1)].map((d) => cellKey(nx(5, 20, d), ny(20, d))));
  const g = plane((x, y) => blocked.has(cellKey(x, y)));
  const s = situationOf(h, g, tip, 0, 1e9, 1);
  assert.equal(s.ahead, "rock");
  assert.equal(localGrowth(h, g, tip, s, 0), "branch");
});

test("supply is judged at the round's start: two tips with just enough for both each step", () => {
  const h = new Hyphae();
  h.root(0, 10, E);
  h.root(0, 30, E);
  const budget = { free: HYPHA_MASS * AMPLE_STEPS * 2, tips: 2 };
  stepTips(h, plane(), 0, budget);
  assert.deepEqual(
    h.tips.map((t) => t.x),
    [1, 1],
    "the second tip rested: supply was judged after the first had grown",
  );
});

test("a cut at a branch point loses that cell alone: the trunk beyond and the branch each live on as a piece (ja-2bw.19)", () => {
  // A hypha east from (0, 20) to x = 6, with a branch from (4, 20) going south-east three cells.
  const h = new Hyphae();
  h.root(0, 20, E);
  const t = h.tips[0]!;
  for (let k = 0; k < 4; k++) h.extend(t, E, 0);
  const b = h.branch(t, SE);
  for (let k = 0; k < 3; k++) h.extend(b, SE, 0);
  for (let k = 0; k < 2; k++) h.extend(t, E, 0);
  const cells = h.length;
  assert.equal(h.cut(cellKey(4, 20)), 1);
  assert.equal(h.length, cells - 1);
  const [bx, by] = [nx(4, 20, SE), ny(20, SE)];
  assert.equal(h.parent.get(cellKey(5, 20)), ROOT);
  assert.equal(h.parent.get(cellKey(bx, by)), ROOT);
  assert.equal(h.tips.length, 2, "both tips grow on");
});

test("a policy's turn: the tip turns to whichever side is free (away from its own hypha; along a tunnel's wall)", () => {
  // Its own hypha ahead and to one side: a turn takes the other.
  const h = new Hyphae();
  h.root(5, 20, E);
  const t = h.tips[0]!;
  h.addCell(nx(5, 20, E), ny(20, E));
  h.addCell(nx(5, 20, turn(E, -1)), ny(20, turn(E, -1)));
  stepTips(h, plane(), 0, { free: 1e9, tips: 1 }, () => "turn");
  assert.equal(t.heading, turn(E, 1));
  assert.ok(h.has(nx(5, 20, turn(E, 1)), ny(20, turn(E, 1))));
  // No answer: the tip's own rule plays.
  const l = new Hyphae();
  l.root(0, 0, E);
  stepTips(l, plane(), 0, { free: 1e9, tips: 1 }, () => null);
  assert.equal(l.length, 2);
});

test("a policy that branches while short makes no tips (review of #115, S1): a branch the body can't afford rests", () => {
  const h = new Hyphae();
  h.root(0, 0, E);
  const budget = { free: HYPHA_MASS * AMPLE_STEPS * 0.5, tips: 1 }; // short from the first round
  for (let r = 0; r < 20; r++) stepTips(h, plane(), 0, budget, () => "branch");
  assert.equal(h.tips.length, 1, `${h.tips.length} tips`);
});

test("a policy's turn goes left when the right is blocked (the mirror of the turn above)", () => {
  const h = new Hyphae();
  h.root(5, 20, E);
  const t = h.tips[0]!;
  h.addCell(nx(5, 20, E), ny(20, E));
  h.addCell(nx(5, 20, turn(E, 1)), ny(20, turn(E, 1)));
  stepTips(h, plane(), 0, { free: 1e9, tips: 1 }, () => "turn");
  assert.equal(t.heading, turn(E, -1));
});

test("a policy's turn with both near sides blocked reaches two turns round (sideFor's wide step), turning where it stands", () => {
  const h = new Hyphae();
  h.root(5, 20, E);
  const t = h.tips[0]!;
  for (const k of [0, -1, 1, 2]) h.addCell(nx(5, 20, turn(E, k)), ny(20, turn(E, k)));
  // Only two turns to the left (-2) is open of the near five.
  stepTips(h, plane(), 0, { free: 1e9, tips: 1 }, () => "turn");
  assert.equal(t.heading, turn(E, -1), "turned a step toward the open side, where it stands");
  assert.equal(h.length, 5, "grew nothing this step (the cell one turn left is its own)");
});

// Cords (a web, ja-2bw.8): the hypha feeding many tips thickens, takes CORD_DIGS digs to cut, dead ends fade.

/** A trunk east from (0, 20) to x = 5, and five branches off its end, each two cells long: the trunk feeds five tips. */
function fan(): Hyphae {
  const h = new Hyphae();
  h.root(0, 20, E);
  const t = h.tips[0]!;
  for (let k = 0; k < 5; k++) h.extend(t, E, 0);
  for (const d of [NE, SE, turn(E, 2), turn(E, -2)]) {
    const b = h.branch(t, d);
    h.extend(b, d, 0);
    h.extend(b, d, 0);
  }
  h.extend(t, E, 0);
  return h;
}

test("a cell feeding CORD_FLOW tips or more thickens into a cord; one feeding fewer stays a hypha", () => {
  const h = fan();
  assert.equal(h.tips.length, 5);
  assert.ok(h.thicken() > 0);
  for (let x = 0; x <= 5; x++) assert.ok(h.cords.has(cellKey(x, 20)), `trunk cell ${x} is no cord`);
  const branchTip = h.tips[1]!;
  assert.ok(!h.cords.has(cellKey(branchTip.x, branchTip.y)), "a branch feeding one tip thickened");
  assert.ok(5 >= CORD_FLOW, "the trunk feeds enough tips");
});

test("a cord takes CORD_DIGS digs to cut (a dig a round it lies in a dug cell); a thin hypha one", () => {
  const h = fan();
  h.thicken();
  for (const k of h.parent.keys()) h.soil.add(k);
  const trunk = cellKey(3, 20);
  const thin = cellKey(h.tips[1]!.x, h.tips[1]!.y);
  const dug = new Set([trunk, thin]);
  const g: Ground = { topsoil: false, kind: (x, y) => (dug.has(cellKey(x, y)) ? "open" : "soil") };
  assert.equal(h.cutDug(g), 1, "the thin hypha's tip cell, at the first dig");
  for (let d = 2; d < CORD_DIGS; d++) {
    h.cutDug(g);
    assert.ok(h.has(3, 20), `the cord was cut at dig ${d}`);
  }
  assert.ok(h.has(3, 20), "a cord was cut before CORD_DIGS");
  assert.equal(h.cutDug(g), 1, "the cord's cut loses that cell alone (ja-2bw.19)");
  assert.ok(!h.has(3, 20), "the cord survived its CORD_DIGS-th dig");
  assert.equal(h.digs.size, 0);
});

test("dead ends nothing uses fade, a cell a round, freeing their mass; roots, cords, fusions and a spot's hypha stay", () => {
  // A hypha east from (0, 10), cut near its end: the cells before the cut are a dead end (no tip, nothing grows from them).
  const h = new Hyphae();
  h.root(0, 10, E);
  const t = h.tips[0]!;
  for (let k = 0; k < 6; k++) h.extend(t, E, 0);
  h.cut(cellKey(6, 10));
  assert.equal(h.tips.length, 0);
  const before = h.length;
  assert.equal(h.regress(), REGRESS_PER_ROUND);
  assert.equal(h.length, before - REGRESS_PER_ROUND);
  assert.ok(!h.has(5, 10), "the dead end's last cell faded first");
  for (let r = 0; r < 20; r++) h.regress();
  assert.ok(h.has(0, 10), "the root stayed");
  assert.equal(h.length, 1);
  // A spot's hypha stays: fruit at a tunnel, then nothing fades next to the spot.
  const g: Ground = { topsoil: false, kind: (x, y) => (y < 0 ? "rock" : x === 5 ? "open" : "soil") };
  const f = new Hyphae();
  f.root(2, 12, E);
  const ft = f.tips[0]!;
  f.extend(ft, E, 0);
  f.extend(ft, E, 0);
  assert.ok(f.fruit(ft, g));
  f.regress();
  assert.ok(f.has(4, 12), "the hypha by the spot faded");
});

test("a tip's cell, a fusion's cells and a kept (corpse) cell don't fade (review of #119, S1)", () => {
  const a = new Hyphae();
  a.root(0, 5, E);
  const ta = a.tips[0]!;
  for (let i = 0; i < 4; i++) a.extend(ta, E, 0);
  assert.equal(a.regress(), 0, "a growing tip's cell faded");
  const b = new Hyphae();
  b.root(0, 5, E);
  const tb = b.tips[0]!;
  for (let i = 0; i < 4; i++) b.extend(tb, E, 0);
  const br = b.branch(tb, turn(E, 1));
  b.extend(br, turn(E, 1), 0);
  b.extend(br, turn(E, 2), 0);
  b.fuse(br, turn(E, 3));
  assert.equal(b.regress(), 0, "a fusion's cell faded");
  const c = new Hyphae();
  c.root(0, 5, E);
  const tc = c.tips[0]!;
  for (let i = 0; i < 3; i++) c.extend(tc, E, 0);
  c.cut(cellKey(3, 5));
  assert.equal(
    c.regress((k) => k === cellKey(2, 5)),
    0,
    "a kept cell faded",
  );
});

const dugAt = (...cells: number[]): Ground => ({ topsoil: false, kind: (x, y) => (cells.includes(cellKey(x, y)) ? "open" : "soil") });

test("a cord that thins back while it lies dug is cut at once; its count is saved (review of #119, S2)", () => {
  const h = fan();
  h.thicken();
  for (const k of h.parent.keys()) h.soil.add(k);
  const trunk = cellKey(3, 20);
  assert.equal(h.cutDug(dugAt(trunk)), 0, "the cord took its first dig");
  assert.deepEqual([...Hyphae.load(JSON.parse(JSON.stringify(h.save()))).digs], [[trunk, 1]], "the dig count was not saved");
  for (const t of h.tips.slice(1, 3)) h.cut(cellKey(t.x, t.y)); // two branches go: the trunk feeds three tips
  h.thicken();
  assert.ok(!h.cords.has(trunk));
  assert.ok(h.cutDug(dugAt(trunk)) > 0, "a thinned cord kept its digs");
  assert.ok(!h.has(3, 20));
});

test("a dug cord keeps its count while it lives, a cut upstream or not, and its count goes with it; one filled back in starts again", () => {
  const h = fan();
  h.thicken();
  for (const k of h.parent.keys()) h.soil.add(k);
  assert.equal(h.cutDug(dugAt(cellKey(4, 20))), 0);
  h.cords.delete(cellKey(2, 20)); // a thin cell upstream
  assert.equal(h.cutDug(dugAt(cellKey(4, 20), cellKey(2, 20))), 1, "the thin cell upstream alone (ja-2bw.19)");
  assert.ok(h.has(4, 20) && h.digs.has(cellKey(4, 20)), "the cord beyond lives on, its digs counted");
  for (let d = 0; d < CORD_DIGS && h.has(4, 20); d++) h.cutDug(dugAt(cellKey(4, 20), cellKey(2, 20)));
  assert.ok(!h.has(4, 20), "cut at CORD_DIGS");
  assert.equal(h.digs.size, 0, "a cut cord's dig count stayed");
  const f = fan();
  f.thicken();
  for (const k of f.parent.keys()) f.soil.add(k);
  f.cutDug(dugAt(cellKey(3, 20)));
  f.cutDug(dugAt()); // filled back with soil
  assert.equal(f.digs.size, 0, "a filled cell kept its count");
});

test("a tip senses its run: short below BRANCH_RUN, long from it; the preset branches at a long run (ja-2bw.18, review of #137 S2)", () => {
  const h = new Hyphae();
  h.root(5, 20, E);
  const tip = h.tips[0]!;
  const g: Ground = { topsoil: true, kind: () => "soil" };
  tip.run = BRANCH_RUN - 1;
  assert.equal(situationOf(h, g, tip, 0, 1e9, 1).run, "short");
  tip.run = BRANCH_RUN;
  assert.equal(situationOf(h, g, tip, 0, 1e9, 1).run, "long");
  assert.equal(localGrowthChoice({ ahead: "soil", exposed: "buried", supply: "ample", run: "long", resource: "none" }), "branch");
  assert.equal(localGrowthChoice({ ahead: "soil", exposed: "buried", supply: "ample", run: "short", resource: "none" }), "grow");
});

/** A dug tunnel: `legs` of [heading, cells] from (x, y); everything else soil. Returns the ground and its cells in order. */
function tunnel(x: number, y: number, legs: [number, number][]): { g: Ground; cells: number[] } {
  const cells = [cellKey(x, y)];
  for (const [d, n] of legs)
    for (let i = 0; i < n; i++) {
      [x, y] = [nx(x, y, d), ny(y, d)];
      cells.push(cellKey(x, y));
    }
  const open = new Set(cells);
  return { g: { topsoil: false, kind: (cx, cy) => (open.has(cellKey(cx, cy)) ? "open" : "soil") }, cells };
}

test("in a tunnel the local rule follows it round its bend (ja-2bw.15)", () => {
  const { g, cells } = tunnel(0, 10, [
    [E, 6],
    [SE, 6],
  ]);
  const h = new Hyphae();
  h.root(0, 10, E);
  // A spot of its own by the start, so the tip doesn't fruit and end along the way (FRUIT_GAP).
  h.fruits.push(cellKey(3, 10));
  for (let r = 0; r < 14; r++) stepTips(h, g, 0, { free: 1e9, tips: h.tips.length });
  const inTunnel = [...h.parent.keys()].filter((k) => cells.includes(k)).length;
  assert.ok(inTunnel >= 11, `${inTunnel} of ${h.length} hypha cells in the tunnel's 13`);
  assert.ok(h.has(...keyCell(cells.at(-1)!)), "it reached the tunnel's end round the bend");
});

test("a policy's turn in a tunnel that bends goes the way the tunnel goes (ja-2bw.15)", () => {
  for (const [bend, want] of [
    [SE, "right"],
    [NE, "left"],
  ] as const) {
    const { g } = tunnel(0, 10, [
      [E, 3],
      [bend, 3],
    ]);
    const h = new Hyphae();
    h.root(3, 10, E);
    const tip = h.tips[0]!;
    const s = situationOf(h, g, tip, 0, 1e9, 1);
    assert.equal(s.exposed, "open");
    assert.equal(s.ahead, "soil");
    assert.equal(sideFor(h, g, tip, s, 0), want, `bend ${bend}`);
  }
});

test("from the soil the local rule goes into a tunnel ahead, unless its own hypha already runs in it near (ja-2bw.15)", () => {
  const { g } = tunnel(6, 8, [[SE, 8]]);
  const h = new Hyphae();
  h.root(2, 12, E);
  h.tips[0]!.run = 3;
  const tip = h.tips[0]!;
  // Walk it to the cell before the tunnel.
  while (situationOf(h, g, tip, 0, 1e9, 1).ahead !== "open") assert.ok(h.extend(tip, E, 0));
  const s = situationOf(h, g, tip, 0, 1e9, 1);
  // A spot of its own right there, so fruiting is no choice (FRUIT_GAP): it goes in.
  h.fruits.push(cellKey(tip.x, tip.y));
  assert.equal(localGrowth(h, g, tip, s, 0), "grow");
  // A hypha of its own already in the tunnel close by: it slides along the wall instead.
  const [ax, ay] = [nx(tip.x, tip.y, E), ny(tip.y, E)];
  h.addCell(nx(ax, ay, SE), ny(ay, SE));
  assert.notEqual(localGrowth(h, g, tip, s, 0), "grow");
});

test("a hypha cut by digging regrows from its stump into the dug cell after REGROW_ROUNDS rounds; stumps are saved (ja-2bw.15)", () => {
  const dug = new Set<number>();
  const g: Ground = { topsoil: false, kind: (x, y) => (dug.has(cellKey(x, y)) ? "open" : "soil") };
  const h = new Hyphae();
  h.root(0, 10, E);
  const tip = h.tips[0]!;
  for (let i = 0; i < 6; i++) assert.ok(h.extend(tip, E, 0));
  for (let x = 0; x <= 6; x++) h.soil.add(cellKey(x, 10));
  // The ants dig cell (3, 10): it alone is cut, what grew beyond lives on; (2, 10) is the stump.
  dug.add(cellKey(3, 10));
  assert.equal(h.cutDug(g), 1);
  assert.deepEqual(
    h.tips.map((t) => [t.x, t.y]),
    [[6, 10]],
    "the tip beyond grows on",
  );
  assert.deepEqual([...h.stumps.keys()], [cellKey(2, 10)]);
  const back = Hyphae.load(JSON.parse(JSON.stringify(h.save())));
  assert.deepEqual([...back.stumps], [...h.stumps]);
  for (let r = 1; r < REGROW_ROUNDS; r++) assert.equal(h.resprout(g, 0), 0, `regrew after ${r} rounds`);
  assert.equal(h.resprout(g, 0), 1);
  assert.deepEqual(
    h.tips.filter((t) => t.x === 2).map((t) => [t.x, t.y, t.heading]),
    [[2, 10, E]],
  );
  stepTips(h, g, 0, { free: 1e9, tips: 2 });
  assert.ok(h.has(3, 10), "it grew back into the dug cell");
  assert.equal(h.stumps.size, 0);
});

test("with the mass to pay for it, a stump regrows straight into its dug cell, even beside hypha already in the tunnel (ja-2bw.15)", () => {
  const dug = new Set<number>([cellKey(3, 11)]);
  const g: Ground = { topsoil: false, kind: (x, y) => (dug.has(cellKey(x, y)) ? "open" : "soil") };
  const h = new Hyphae();
  h.root(0, 10, E);
  const tip = h.tips[0]!;
  for (let i = 0; i < 6; i++) assert.ok(h.extend(tip, E, 0));
  for (let x = 0; x <= 6; x++) h.soil.add(cellKey(x, 10));
  h.addCell(3, 11); // its own hypha already in the tunnel beside the cut
  dug.add(cellKey(3, 10));
  h.cutDug(g);
  for (const r of h.stumps.values()) r.wait = 1;
  const budget = { free: 1 };
  assert.equal(h.resprout(g, 0, budget), 1);
  assert.ok(h.has(3, 10), "regrown into the dug cell");
  assert.equal(budget.free, 1 - HYPHA_MASS);
  assert.deepEqual(
    h.tips.map((t) => [t.x, t.y]),
    [
      [6, 10],
      [3, 10],
    ],
    "the severed part's tip, and the regrown one in the dug cell",
  );
  // Without the mass, the tip waits on the stump.
  const poor = new Hyphae();
  poor.root(0, 10, E);
  for (let i = 0; i < 6; i++) assert.ok(poor.extend(poor.tips[0]!, E, 0));
  for (let x = 0; x <= 6; x++) poor.soil.add(cellKey(x, 10));
  poor.cutDug(g);
  for (const r of poor.stumps.values()) r.wait = 1;
  assert.equal(poor.resprout(g, 0, { free: 0 }), 1);
  assert.ok(!poor.has(3, 10));
});

test("in a tunnel the local rule grows on where it ends, keeps on down it off its first heading, and takes a sharp bend two turns off (ja-2bw.15, review of #146 S1)", () => {
  const at = (legs: [number, number][], x: number, y: number, heading: number, first = heading) => {
    const { g } = tunnel(0, 10, legs);
    const h = new Hyphae();
    h.root(x, y, heading);
    h.tips[0]!.first = first;
    h.fruits.push(cellKey(x, y)); // a spot here, so fruiting is no choice
    const tip = h.tips[0]!;
    const s = situationOf(h, g, tip, 0, 1e9, 1);
    return { local: localGrowth(h, g, tip, s, 0), turn: sideFor(h, g, tip, s, 0) };
  };
  // The tunnel ends ahead: on into the soil.
  assert.equal(at([[E, 3]], 3, 10, E).local, "grow");
  // Down the tunnel's second leg, off the tip's first heading: on down it, not back toward its first heading.
  const [bx, by] = [nx(3, 10, SE), ny(10, SE)];
  assert.equal(
    at(
      [
        [E, 3],
        [SE, 3],
      ],
      bx,
      by,
      SE,
      E,
    ).local,
    "grow",
  );
  // A bend of 120°: two turns off, the way the tunnel goes.
  for (const [bend, want] of [
    [turn(E, 2), "right"],
    [turn(E, -2), "left"],
  ] as const) {
    const r = at(
      [
        [E, 3],
        [bend, 3],
      ],
      3,
      10,
      E,
    );
    assert.equal(r.local, want, `local, bend ${bend}`);
    assert.equal(r.turn, want, `turn, bend ${bend}`);
  }
});

test("a stump puts out no tip where one stands already, nor into a cell it can't enter; ENTER_GAP spaces tunnel entries (review of #146 N3)", () => {
  const dug = new Set<number>();
  const g: Ground = { topsoil: false, kind: (x, y) => (dug.has(cellKey(x, y)) ? "open" : "soil") };
  const cutAt = () => {
    const h = new Hyphae();
    h.root(0, 10, E);
    for (let i = 0; i < 6; i++) assert.ok(h.extend(h.tips[0]!, E, 0));
    for (let x = 0; x <= 6; x++) h.soil.add(cellKey(x, 10));
    dug.clear();
    dug.add(cellKey(3, 10));
    h.cutDug(g);
    for (const r of h.stumps.values()) r.wait = 1;
    return h;
  };
  // A tip already stands on the stump: no second one.
  const a = cutAt();
  a.tips.push({ x: 2, y: 10, heading: E, first: E, run: 0 });
  assert.equal(a.resprout(g, 0), 0);
  assert.equal(a.tips.filter((t) => t.x === 2).length, 1);
  // The cut cell holds hypha again (grown back another way): no tip into it.
  const b = cutAt();
  b.addCell(3, 10);
  assert.equal(b.resprout(g, 0), 0);
  assert.equal(b.tips.filter((t) => t.x === 2).length, 0);
  // From the soil, its own hypha down the tunnel: 5 cells from the cell ahead it slides along the wall, 8 cells it goes in.
  const { g: t } = tunnel(6, 8, [[SE, 10]]);
  const near = (steps: number) => {
    const h = new Hyphae();
    h.root(5, 8, E);
    const tip = h.tips[0]!;
    tip.run = 3;
    h.fruits.push(cellKey(tip.x, tip.y));
    let [fx, fy] = [6, 8];
    for (let i = 0; i < steps; i++) [fx, fy] = [nx(fx, fy, SE), ny(fy, SE)];
    h.addCell(fx, fy);
    return localGrowth(h, t, tip, situationOf(h, t, tip, 0, 1e9, 1), 0);
  };
  assert.equal(ENTER_GAP, 6);
  assert.notEqual(near(5), "grow");
  assert.equal(near(8), "grow");
});

test("a cut drops the fusions that name the dug cell, so the partner's dead end can fade (review of #152 S2)", () => {
  // A hypha east from (0, 20) to x = 6; a second from (0, 24) east four cells, fused into (5, 20).
  const h = new Hyphae();
  h.root(0, 20, E);
  for (let k = 0; k < 6; k++) h.extend(h.tips[0]!, E, 0);
  h.root(0, 24, E);
  const o = h.tips[1]!;
  for (let k = 0; k < 4; k++) h.extend(o, E, 0);
  const partner = cellKey(o.x, o.y);
  h.fusions.push(partner, cellKey(5, 20));
  h.tips.length = 0; // nothing grows: only fading moves
  h.cut(cellKey(5, 20));
  assert.deepEqual(h.fusions, [], "a fusion pair kept the dug cell");
  for (let r = 0; r < 20; r++) h.regress();
  assert.ok(!h.parent.has(partner), "the partner's dead end never faded");
});

/** A hypha east from (0, 30): a root and `n` grown cells, its tip at the end, starved for `starved` rounds. */
function starvedLine(n: number, starved: number): Hyphae {
  const h = new Hyphae();
  h.root(0, 30, E);
  const t = h.tips[0]!;
  for (let k = 0; k < n; k++) assert.ok(h.extend(t, E, 0));
  t.starved = starved;
  return h;
}

test("a tip starved KNOT.rounds rounds hardens into a knot, drawing in its cell and up to KNOT.pull behind it; their mass is its store (ja-2bw.9)", () => {
  // Not yet starved long enough, or no knots bought: nothing.
  assert.equal(starvedLine(6, KNOT.rounds[1] - 1).harden(1), 0);
  assert.equal(starvedLine(6, 99).harden(0), 0);
  const h = starvedLine(6, KNOT.rounds[1]);
  const cells = h.length;
  const stored = h.harden(1);
  assert.equal(stored, (KNOT.pull + 1) * HYPHA_MASS);
  assert.equal(h.length, cells - (KNOT.pull + 1), "the drawn-in cells left the hyphae");
  assert.equal(h.tips.length, 0, "the tip ended");
  assert.deepEqual([...h.knots.keys()].map(keyCell), [[6 - KNOT.pull - 1, 30]], "the knot sits behind the cells drawn in");
  assert.equal(h.knots.get(cellKey(6 - KNOT.pull - 1, 30))!.store, stored);
  // At *many* it hardens sooner.
  assert.ok(starvedLine(6, KNOT.rounds[2]).harden(2) > 0);
  assert.ok(KNOT.rounds[2] < KNOT.rounds[1]);
  // Never onto a root: a tip one cell from its root draws in nothing and stays a tip.
  const short = starvedLine(1, 99);
  assert.equal(short.harden(1), 0);
  assert.equal(short.tips.length, 1);
  assert.equal(short.tips[0]!.starved, 0, "its count starts again");
});

test("stepping counts a tip's starved rounds: short supply and nothing grown adds one, a step that grows resets it (ja-2bw.9)", () => {
  const h = new Hyphae();
  h.root(0, 10, E);
  const tip = h.tips[0]!;
  for (let r = 0; r < 3; r++) stepTips(h, plane(), 0, { free: 0, tips: 1 });
  assert.equal(tip.starved, 3);
  stepTips(h, plane(), 0, { free: 1e9, tips: 1 });
  assert.equal(tip.starved, 0);
});

test("a knot is hard: digging its cell doesn't cut it, and it never fades; knots save and load (ja-2bw.9)", () => {
  const h = starvedLine(8, 99);
  h.harden(1);
  const [k] = [...h.knots.keys()];
  const [kx, ky] = keyCell(k!);
  for (const c of h.parent.keys()) h.soil.add(c);
  const g: Ground = { topsoil: false, kind: (x, y) => (x === kx && y === ky ? "open" : "soil") };
  assert.equal(h.cutDug(g), 0, "the knot was cut");
  assert.ok(h.has(kx, ky));
  for (let r = 0; r < 30; r++) h.regress();
  assert.ok(h.has(kx, ky), "the knot faded");
  h.knots.get(k!)!.age = 12.5;
  const back = Hyphae.load(JSON.parse(JSON.stringify(h.save())));
  assert.deepEqual([...back.knots], [...h.knots]);
});

test("a knot sprouts one tip KNOT.sprout seconds after forming, onward from where it was fed, when supply is ample (ja-2bw.9)", () => {
  const h = starvedLine(8, 99);
  h.harden(1);
  const [k] = [...h.knots.keys()];
  const knot = h.knots.get(k!)!;
  const g = plane();
  knot.age = KNOT.sprout[1] - 1;
  assert.equal(h.sproutKnots(g, 1, { free: 1e9, tips: 0 }), 0, "too young");
  knot.age = KNOT.sprout[1];
  assert.equal(h.sproutKnots(g, 1, { free: 0, tips: 0 }), 0, "short of mass");
  assert.equal(h.sproutKnots(g, 1, { free: 1e9, tips: 0 }), 1);
  assert.deepEqual(
    h.tips.map((t) => [...keyCell(cellKey(t.x, t.y)), t.heading]),
    [[...keyCell(k!), E]],
  );
  assert.equal(h.sproutKnots(g, 1, { free: 1e9, tips: 1 }), 0, "it sprouts once");
});

test("hardening leaves no orphan: a cell feeding a branch, grown or a bare tip, stops the draw, and a spot no hypha touches goes (review of #161 S2)", () => {
  // A line east from (0, 30), its tip at (6, 30), and a branch from (4, 30): grown one cell, or a bare tip on (4, 30).
  for (const grown of [true, false]) {
    const h = starvedLine(6, 99);
    const tip = h.tips[0]!;
    const b: Tip = { x: 4, y: 30, heading: SE, first: SE, run: 0 };
    h.tips.push(b);
    if (grown) assert.ok(h.extend(b, SE, 0));
    // A spot touched only by the tip's cell.
    const spot = cellKey(nx(6, 30, NE), ny(30, NE));
    h.fruits.push(spot);
    assert.ok(h.harden(1) > 0);
    assert.ok(!h.tips.includes(tip));
    assert.deepEqual([...h.knots.keys()].map(keyCell), [[4, 30]], `grown ${grown}: the knot sits at the branch point`);
    for (const [c, p] of h.parent) if (p !== ROOT) assert.ok(h.parent.has(p), `grown ${grown}: ${keyCell(c)} left with a deleted parent`);
    for (const t of h.tips) assert.ok(h.has(t.x, t.y), `grown ${grown}: a tip left on a deleted cell`);
    assert.ok(!h.fruits.includes(spot), "a spot no hypha touches was kept");
  }
});

test("a knot sprouts onward from where it was fed, also off the east heading; a starved count is saved (review of #161 S3, N2)", () => {
  const h = new Hyphae();
  h.root(0, 30, SE);
  const t = h.tips[0]!;
  for (let k = 0; k < 6; k++) assert.ok(h.extend(t, SE, 0));
  t.starved = 99;
  h.harden(1);
  const [k] = [...h.knots.keys()];
  h.knots.get(k!)!.age = KNOT.sprout[1];
  assert.equal(h.sproutKnots(plane(), 1, { free: 1e9, tips: 0 }), 1);
  assert.equal(h.tips[0]!.heading, SE);
  h.tips[0]!.starved = 3;
  assert.equal(Hyphae.load(JSON.parse(JSON.stringify(h.save()))).tips[0]!.starved, 3);
});

test("on the plane a knot is a reserve: sprouting gives its store back; underground it keeps it (review of #161 D1)", () => {
  for (const topsoil of [true, false]) {
    const h = starvedLine(8, 99);
    h.harden(1);
    const [k] = [...h.knots.keys()];
    const knot = h.knots.get(k!)!;
    const store = knot.store;
    knot.age = KNOT.sprout[1];
    const g: Ground = { topsoil, kind: () => "soil" };
    const budget = { free: 1e9, tips: 0 };
    let back = 0;
    assert.equal(
      h.sproutKnots(g, 1, budget, 1, (m) => (back += m)),
      1,
    );
    assert.equal(back, topsoil ? store : 0);
    assert.equal(knot.store, topsoil ? 0 : store);
    assert.equal(budget.free, 1e9 + back);
  }
});

// Mass flow (ja-tgw9, docs/mycelial-transport.md, PRD §72): assays F1–F4 on hand-built mycelia.

/** A root at (0, y) and one tip grown `n` cells east of it; returns the hyphae and the tip. */
function line(n: number, y = 10): { h: Hyphae; tip: Tip } {
  const h = new Hyphae();
  h.root(0, y, E);
  const tip = h.tips.at(-1)!;
  for (let i = 0; i < n; i++) assert.ok(h.extend(tip, E, 0));
  return { h, tip };
}

/** Rounds of flow until the tip's cell holds `want`, at most `limit`. */
function roundsToFeed(h: Hyphae, tip: Tip, want: number, limit = 50): number {
  for (let r = 1; r <= limit; r++) {
    h.flow();
    if ((h.loads.get(cellKey(tip.x, tip.y)) ?? 0) >= want) return r;
  }
  return Infinity;
}

test("F1 (ja-tgw9): mass at a root reaches a tip 20 thin cells out after ceil(20 / FLOW_THIN) rounds, and sooner behind a cord", () => {
  const { h, tip } = line(20);
  h.addLoad(cellKey(0, 10), 5);
  assert.equal(roundsToFeed(h, tip, 5 - 1e-9), Math.ceil(20 / FLOW_THIN));
  assert.ok(Math.abs(h.loaded - 5) < 1e-9, "flow keeps the mass");
  const corded = line(20);
  for (let x = 1; x <= 18; x++) corded.h.cords.add(cellKey(x, 10));
  corded.h.addLoad(cellKey(0, 10), 5);
  const rounds = roundsToFeed(corded.h, corded.tip, 5 - 1e-9);
  assert.ok(rounds < Math.ceil(20 / FLOW_THIN), `behind a cord: ${rounds} rounds`);
  assert.ok(FLOW_CORD > FLOW_THIN);
});

test("F1 (ja-tgw9): at a branch, mass divides by the tips each side feeds; with no tip beyond it, it stays", () => {
  const h = new Hyphae();
  h.root(0, 10, E);
  const a = h.tips[0]!;
  assert.ok(h.extend(a, E, 0));
  // Two tips go on north-east, one east.
  const b = h.branch(a, NE);
  assert.ok(h.extend(b, NE, 0));
  const c = h.branch(b, E);
  assert.ok(h.extend(c, E, 0));
  assert.ok(h.extend(a, E, 0));
  h.addLoad(cellKey(0, 10), 3);
  h.flow();
  const at = (t: Tip) => h.loads.get(cellKey(t.x, t.y)) ?? 0;
  assert.ok(Math.abs(at(a) - 1) < 1e-9, `east tip ${at(a)}`);
  assert.ok(Math.abs(at(b) + at(c) - 2) < 1e-9, `north-east tips ${at(b) + at(c)}`);
  // No tips at all: the load stays put.
  const still = line(5);
  still.h.tips = [];
  still.h.addLoad(cellKey(0, 10), 2);
  still.h.flow();
  assert.equal(still.h.loads.get(cellKey(0, 10)), 2);
});

test("F3 (ja-tgw9): a piece cut off from its root grows only what its own loads pay for, then starves", () => {
  const { h, tip } = line(10);
  tip.run = 0;
  // Load out at cell 6, then cut cell 3: cells 4.. are a piece of their own.
  h.addLoad(cellKey(6, 10), 4 * HYPHA_MASS);
  h.addLoad(cellKey(3, 10), 7);
  assert.equal(h.cut(cellKey(3, 10)), 1);
  assert.equal(h.takeLost(), 7, "the cut cell's load is lost with it");
  const g = plane();
  const budget = { free: 1e9, tips: h.tips.length, flow: true };
  const cells = h.length;
  for (let r = 0; r < 40; r++) stepTips(h, g, 0, budget);
  const grown = h.length - cells;
  // Every cell grown was paid from the piece's 4 cells' worth; what is left is too little to feel ample.
  assert.ok(grown >= 2, `grew ${grown}`);
  assert.ok(Math.abs(grown * HYPHA_MASS + h.loaded - 4 * HYPHA_MASS) < 1e-9, `${grown} cells and ${h.loaded} left`);
  assert.ok(h.loaded < HYPHA_MASS * AMPLE_STEPS * Math.max(1, h.tips.length));
  assert.equal(budget.free, 1e9, "nothing from the shared budget");
});

test("F4 (ja-tgw9): a fused loop brings mass to the far tip sooner than the tree alone", () => {
  // A root, a hypha 15 cells east then 15 back west one row down to the tip: 30 thin cells from the root.
  const build = () => {
    const h = new Hyphae();
    h.root(0, 10, E);
    const t = h.tips[0]!;
    for (let i = 0; i < 15; i++) assert.ok(h.extend(t, E, 0));
    assert.ok(h.extend(t, SE, 0));
    for (let i = 0; i < 14; i++) assert.ok(h.extend(t, W, 0));
    h.addLoad(cellKey(0, 10), 5);
    return { h, t };
  };
  const tree = build();
  const loop = build();
  // The tip fused into the root's row beside it: a short way back.
  const [tx, ty] = [loop.t.x, loop.t.y];
  const above = [0, 1, 2, 3, 4, 5].map((d) => [nx(tx, ty, d), ny(ty, d)] as const).find(([x, y]) => y === 10 && loop.h.has(x, y))!;
  loop.h.fusions.push(cellKey(tx, ty), cellKey(above[0], above[1]));
  const slow = roundsToFeed(tree.h, tree.t, 5 - 1e-9);
  const fast = roundsToFeed(loop.h, loop.t, 5 - 1e-9);
  assert.ok(fast < slow, `loop ${fast} rounds, tree ${slow}`);
});

test("flow (ja-tgw9): a tip senses its own cell's load and pays its steps from it", () => {
  const { h, tip } = line(3);
  const g = plane();
  const budget = { free: 1e9, tips: 1, flow: true };
  const x0 = tip.x;
  stepTips(h, g, 0, budget);
  assert.equal(tip.x, x0, "no load at the tip: it rests, whatever the shared budget");
  h.addLoad(cellKey(tip.x, tip.y), HYPHA_MASS); // one step's worth: under flow a tip grows on it (FLOW_AMPLE_STEPS)
  stepTips(h, g, 0, budget);
  assert.equal(tip.x, x0 + 1, "fed: it grows");
  assert.equal(budget.free, 1e9, "the shared budget is untouched");
});

test("flow (ja-tgw9): a tip idle IDLE_ROUNDS rounds with mass draws no more; the mass goes to a tip still growing", () => {
  // Two tips from one root: one east, one north-east. The east tip is held still (ample but idle).
  const h = new Hyphae();
  h.root(0, 10, E);
  const a = h.tips[0]!;
  assert.ok(h.extend(a, E, 0));
  const b = h.branch(a, NE);
  assert.ok(h.extend(b, NE, 0));
  assert.ok(h.extend(a, E, 0));
  const at = (t: Tip) => h.loads.get(cellKey(t.x, t.y)) ?? 0;
  h.addLoad(cellKey(0, 10), 2);
  h.flow();
  assert.ok(Math.abs(at(a) - 1) < 1e-9 && Math.abs(at(b) - 1) < 1e-9, "both draw while growing");
  a.idle = IDLE_ROUNDS;
  h.addLoad(cellKey(0, 10), 2);
  h.flow();
  // The new mass, and what the idle tip held (back toward the root and down the other branch), all go to the growing tip.
  assert.ok(Math.abs(at(b) - 4) < 1e-9, `the growing tip took the mass: ${at(b)}`);
  assert.equal(at(a), 0);
  assert.ok(!h.feedingCells().has(cellKey(a.x, a.y)) && h.feedingCells().has(cellKey(b.x, b.y)), "new mass goes to the idle tip");
  // An idle tip counts its rounds: ample, growing nothing.
  const { h: one, tip } = line(2);
  tip.run = 0;
  const blocked = plane((x, y) => !one.has(x, y)); // walled in: rock all round its hypha
  one.addLoad(cellKey(tip.x, tip.y), 10 * HYPHA_MASS);
  const budget = { free: 1e9, tips: 1, flow: true };
  for (let r = 0; r < IDLE_ROUNDS; r++) stepTips(one, blocked, 0, budget);
  assert.ok((tip.idle ?? 0) >= IDLE_ROUNDS, `idle ${tip.idle}`);
  assert.equal(Hyphae.load(one.save()).tips[0]!.idle, tip.idle, "a save keeps the idle rounds");
});

test("flow (ja-tgw9): mass on a branch with nothing growing beyond goes back and on down the growing branch in a round", () => {
  // Root, two cells east, then a dead branch north-east (no tip) and a tip going on east.
  const h = new Hyphae();
  h.root(0, 10, E);
  const a = h.tips[0]!;
  assert.ok(h.extend(a, E, 0));
  const dead = h.branch(a, NE);
  assert.ok(h.extend(dead, NE, 0));
  const deadCell = cellKey(dead.x, dead.y);
  h.tips = h.tips.filter((t) => t !== dead);
  assert.ok(h.extend(a, E, 0));
  h.addLoad(deadCell, 1);
  h.flow();
  assert.equal(h.loads.get(deadCell) ?? 0, 0, "the dead end kept its mass");
  assert.ok(Math.abs((h.loads.get(cellKey(a.x, a.y)) ?? 0) - 1) < 1e-9, "the growing tip got it");
});

test("flow (ja-tgw9): a faded or hardened cell hands its load to the cell it grew from; nothing is lost", () => {
  // regress: a dead end at a web fades, its load to its parent.
  const { h } = line(4);
  h.tips = [];
  h.cords = new Set([cellKey(1, 10)]);
  h.addLoad(cellKey(4, 10), 1);
  const before = h.loaded;
  assert.ok(h.regress() > 0);
  assert.ok(Math.abs(h.loaded - before) < 1e-9, `loaded ${h.loaded}, was ${before}`);
  assert.equal(h.takeLost(), 0);
  // harden: a starved tip draws in its cells; their loads stay on the knot's cell.
  const k = line(6);
  k.tip.starved = KNOT.rounds[1]!;
  k.h.addLoad(cellKey(6, 10), 1);
  k.h.addLoad(cellKey(5, 10), 0.5);
  const was = k.h.loaded;
  assert.ok(k.h.harden(1) > 0);
  assert.ok(Math.abs(k.h.loaded - was) < 1e-9, `loaded ${k.h.loaded}, was ${was}`);
  assert.equal(k.h.takeLost(), 0);
});

// Thicken (PRD §85, ja-vlla.4): a tip at a colonised corpse fills the open cells round its own cell.

const CORPSE_AT = (x: number, y: number) => new Map([[cellKey(x, y), 1]]);

test("a tip's resource is corpse when a colonised corpse lies on its cell or beside it, else none", () => {
  const h = new Hyphae();
  h.root(10, 20, E);
  const tip = h.tips[0]!;
  const g = plane();
  assert.equal(situationOf(h, g, tip, 0, 1e9, 1).resource, "none", "no corpses known");
  assert.equal(situationOf(h, g, tip, 0, 1e9, 1, new Map()).resource, "none");
  assert.equal(situationOf(h, g, tip, 0, 1e9, 1, CORPSE_AT(10, 20)).resource, "corpse", "on its cell");
  assert.equal(situationOf(h, g, tip, 0, 1e9, 1, CORPSE_AT(nx(10, 20, NE), ny(20, NE))).resource, "corpse", "beside it");
  assert.equal(situationOf(h, g, tip, 0, 1e9, 1, CORPSE_AT(14, 20)).resource, "none", "four cells off");
});

test("the local rule never thickens, whatever the situation", () => {
  const h = new Hyphae();
  h.root(10, 20, E);
  for (const resource of ["none", "corpse"] as const)
    for (const ahead of ["soil", "open", "rock", "own"] as const)
      for (const exposed of ["buried", "wall", "open"] as const)
        for (const supply of ["short", "ample"] as const)
          for (const run of ["short", "long"] as const) {
            const s = { ahead, exposed, supply, run, resource };
            assert.notEqual(localGrowthChoice(s), "thicken");
            assert.notEqual(localGrowth(h, plane(), h.tips[0]!, s, 0), "thicken");
          }
});

test("thicken at a corpse fills every open cell round the tip's cell, a hypha's mass each, and the tip stays", () => {
  const h = new Hyphae();
  h.root(10, 20, E);
  const tip = h.tips[0]!;
  const budget = { free: 100, tips: 1 };
  stepRound([{ h, g: plane(), resources: CORPSE_AT(10, 20) }], 0, budget, () => "thicken");
  assert.equal(h.length, 7, "the cell and its six neighbours");
  for (let d = 0; d < 6; d++) assert.ok(h.has(nx(10, 20, d), ny(20, d)), `neighbour ${d}`);
  assert.equal([tip.x, tip.y].join(), "10,20", "the tip stays where it was");
  assert.equal(h.tips.length, 1);
  assert.equal(h.spent, 6 * HYPHA_MASS);
  assert.equal(budget.free, 100 - 6 * HYPHA_MASS, "paid from the supply");
  assert.equal(h.parent.get(cellKey(nx(10, 20, E), ny(20, E))), cellKey(10, 20), "grown from the tip's cell");
});

test("thicken skips rock and cells the mycelium holds, and stops when the supply runs out", () => {
  const h = new Hyphae();
  h.root(10, 20, E);
  h.addCell(nx(10, 20, W), ny(20, W));
  const rock = cellKey(nx(10, 20, NE), ny(20, NE));
  const g = plane((x, y) => cellKey(x, y) === rock);
  stepRound([{ h, g, resources: CORPSE_AT(10, 20) }], 0, { free: 100, tips: 1 }, () => "thicken");
  assert.equal(h.length, 2 + 4, "four of six: one is rock, one was held");
  const poor = new Hyphae();
  poor.root(10, 20, E);
  stepRound([{ h: poor, g: plane(), resources: CORPSE_AT(10, 20) }], 0, { free: HYPHA_MASS * 2, tips: 1 }, () => "thicken");
  assert.equal(poor.length, 1 + 2, "two cells' mass, two cells");
});

test("a thicken answer away from a corpse plays the tip's own rule, and grows no mat", () => {
  const h = new Hyphae();
  h.root(10, 20, E);
  stepRound([{ h, g: plane(), resources: CORPSE_AT(30, 20) }], 0, { free: 100, tips: 1 }, () => "thicken");
  assert.equal(h.mat.size, 0);
  assert.equal(h.length, 2, "the tip grew one cell on, as its own rule has it");
});

test("a mat does not fade as an unused dead end does, and it saves and loads", () => {
  const h = new Hyphae();
  h.root(10, 20, E);
  stepRound([{ h, g: plane(), resources: CORPSE_AT(10, 20) }], 0, { free: 100, tips: 1 }, () => "thicken");
  assert.equal(h.regress(), 0, "none of the six leaves fades");
  assert.equal(h.length, 7);
  const back = Hyphae.load(JSON.parse(JSON.stringify(h.save())));
  assert.deepEqual([...back.mat].sort(), [...h.mat].sort());
  assert.equal(back.regress(), 0);
  const plain = new Hyphae();
  plain.root(1, 1, E);
  assert.equal("mat" in plain.save(), false, "a mycelium that never thickened saves as it always has");
});

test("a cut takes a mat cell out of the mat, and a mat cut away saves without one", () => {
  const h = new Hyphae();
  h.root(10, 20, E);
  stepRound([{ h, g: plane(), resources: CORPSE_AT(10, 20) }], 0, { free: 100, tips: 1 }, () => "thicken");
  const cells = [...h.mat];
  assert.equal(cells.length, 6);
  for (const k of cells) h.cut(k);
  assert.equal(h.mat.size, 0, "cut cells leave the mat at once");
  assert.equal("mat" in h.save(), false, "nothing left to save");
});

test("thicken in flow mode pays from the tip's own load, and keeps what is left", () => {
  const h = new Hyphae();
  h.root(10, 20, E);
  const k = cellKey(10, 20);
  h.loads.set(k, HYPHA_MASS * 2.5);
  stepRound([{ h, g: plane(), resources: CORPSE_AT(10, 20) }], 0, { free: 0, tips: 1, flow: true }, () => "thicken");
  assert.equal(h.mat.size, 2, "two cells' mass in the load, two cells");
  assert.ok(Math.abs((h.loads.get(k) ?? 0) - HYPHA_MASS * 0.5) < 1e-9, "the half cell's mass stays in the load");
});

// A tip in the open soil of a flat plane, heading east: both sides (NE, SE) free (docs/hyphal-traffic.md, ja-ogph.3).
test("a tip that may turn either way takes the side with more traffic, and a tie or no traffic is the alternating choice", () => {
  const plane = (traffic?: Ground["traffic"]): Ground => ({ topsoil: true, kind: () => "open", traffic });
  const side = (g: Ground, steps: number) => {
    const h = new Hyphae();
    h.root(10, 10, E);
    h.steps = steps;
    const tip = h.tips[0]!;
    return sideFor(h, g, tip, situationOf(h, g, tip, 0, 1e9, 1), 0);
  };
  const left = [nx(10, 10, turn(E, -1)), ny(10, turn(E, -1))] as const;
  const right = [nx(10, 10, turn(E, 1)), ny(10, turn(E, 1))] as const;
  const at = (c: readonly [number, number]) => (x: number, y: number) => (x === c[0] && y === c[1] ? 5 : 0);
  // No traffic on the ground: the alternating choice, one way on an odd step, the other on an even one.
  assert.equal(side(plane(), 1), "left");
  assert.equal(side(plane(), 2), "right");
  // Traffic round one side: that side, whatever the step.
  for (const steps of [1, 2]) {
    assert.equal(side(plane(at(left)), steps), "left", `left busy, step ${steps}`);
    assert.equal(side(plane(at(right)), steps), "right", `right busy, step ${steps}`);
  }
  // Equal traffic round both: back to the alternating choice.
  assert.equal(
    side(
      plane(() => 3),
      1,
    ),
    "left",
  );
  assert.equal(
    side(
      plane(() => 3),
      2,
    ),
    "right",
  );
});

test("with both near sides blocked, the two-turn sides lean the same way: toward the cell two turns off with more traffic", () => {
  // A tip heading east on a flat wall: NE, SE and E blocked; the cells two turns off (NW-ish SW side and the other) free.
  const h = new Hyphae();
  h.root(10, 10, E);
  const tip = h.tips[0]!;
  const near = new Set([-1, 0, 1].map((k) => cellKey(nx(10, 10, turn(E, k)), ny(10, turn(E, k)))));
  const cell = (k: number) => [nx(10, 10, turn(E, k)), ny(10, turn(E, k))] as const;
  const at = (c: readonly [number, number]) => (x: number, y: number) => (x === c[0] && y === c[1] ? 4 : 0);
  const ground = (traffic: Ground["traffic"]): Ground => ({
    topsoil: true,
    kind: (x, y) => (near.has(cellKey(x, y)) ? "rock" : "open"),
    traffic,
  });
  for (const steps of [1, 2]) {
    h.steps = steps;
    const g = ground(at(cell(-2)));
    assert.equal(sideFor(h, g, tip, situationOf(h, g, tip, 0, 1e9, 1), 0), "left", `traffic two turns left, step ${steps}`);
    const g2 = ground(at(cell(2)));
    assert.equal(sideFor(h, g2, tip, situationOf(h, g2, tip, 0, 1e9, 1), 0), "right", `traffic two turns right, step ${steps}`);
  }
});

test("a branch takes the side with more traffic when both are open, else the alternating side", () => {
  const sideOfBranch = (traffic: Ground["traffic"], steps: number): number => {
    const g: Ground = { topsoil: true, kind: () => "open", traffic };
    const h = new Hyphae();
    h.root(10, 10, E);
    h.steps = steps;
    const tip = h.tips[0]!;
    stepTips(h, g, 0, { free: 1e9, tips: 1 }, () => "branch");
    const branch = h.tips.find((t) => t !== tip)!;
    return branch.heading;
  };
  const cell = (k: number) => [nx(10, 10, turn(E, k)), ny(10, turn(E, k))] as const;
  const at = (c: readonly [number, number]) => (x: number, y: number) => (x === c[0] && y === c[1] ? 4 : 0);
  for (const steps of [1, 2]) {
    assert.equal(sideOfBranch(at(cell(-1)), steps), turn(E, -1), `traffic on the left, step ${steps}`);
    assert.equal(sideOfBranch(at(cell(1)), steps), turn(E, 1), `traffic on the right, step ${steps}`);
  }
  assert.notEqual(sideOfBranch(undefined, 1), sideOfBranch(undefined, 2), "no traffic: it alternates");
  assert.notEqual(
    sideOfBranch(() => 2, 1),
    sideOfBranch(() => 2, 2),
    "equal traffic: it alternates",
  );
});

test("a tropism: on its every-nth cell a growing tip grows toward the side with more traffic than straight ahead; never otherwise", () => {
  const cell = (k: number) => [nx(10, 10, turn(E, k)), ny(10, turn(E, k))] as const;
  const busy =
    (c: readonly [number, number], n = 4) =>
    (x: number, y: number) =>
      x === c[0] && y === c[1] ? n : 0;
  const grown = (traffic: Ground["traffic"], tropism: number, run = 0) => {
    const g: Ground = { topsoil: true, kind: () => "open", traffic, tropism };
    const h = new Hyphae();
    h.root(10, 10, E);
    const tip = h.tips[0]!;
    tip.run = run;
    stepTips(h, g, 0, { free: 1e9, tips: 1 }, () => "grow");
    return { h, cells: [...h.parent.keys()] };
  };
  const key = (c: readonly [number, number]) => cellKey(c[0], c[1]);
  // Every cell (1): it grows into the busy left cell, or the busy right one, instead of straight ahead.
  assert.ok(grown(busy(cell(-1)), 1).cells.includes(key(cell(-1))), "left busy: grows left");
  assert.ok(grown(busy(cell(1)), 1).cells.includes(key(cell(1))), "right busy: grows right");
  assert.ok(grown(busy(cell(-1)), 1).h.tropisms === 1);
  // Not the nth cell: straight ahead. No tropism set: straight ahead. Busy straight ahead too: straight ahead.
  assert.ok(grown(busy(cell(-1)), 3, 0).cells.includes(key(cell(0))), "run 0 of every 3: straight");
  assert.ok(grown(busy(cell(-1)), 3, 2).cells.includes(key(cell(-1))), "run 2 of every 3: leans");
  assert.ok(grown(busy(cell(-1)), 0).cells.includes(key(cell(0))), "tropism 0: straight");
  assert.ok(grown((x) => (x >= 11 ? 4 : 0), 1).cells.includes(key(cell(0))), "as busy ahead as to the sides: straight");
  assert.ok(grown(() => 2, 1).cells.includes(key(cell(0))), "equal traffic: straight");
});

test("a branch does not lean into a blocked side: with the busier side rock, traffic does not pull it there", () => {
  const cell = (k: number) => [nx(10, 10, turn(E, k)), ny(10, turn(E, k))] as const;
  const blocked = cellKey(...cell(-1));
  const g: Ground = {
    topsoil: true,
    kind: (x, y) => (cellKey(x, y) === blocked ? "rock" : "open"),
    traffic: (x, y) => (x === cell(-1)[0] && y === cell(-1)[1] ? 9 : 0),
  };
  // On an odd step the alternating rule takes the right side; traffic on the blocked left must not override it (the old
  // alternating rule is not blocked-aware on an even step, which this does not change).
  const h = new Hyphae();
  h.root(10, 10, E);
  h.steps = 1;
  const tip = h.tips[0]!;
  stepTips(h, g, 0, { free: 1e9, tips: 1 }, () => "branch");
  const branch = h.tips.find((t) => t !== tip)!;
  assert.equal(branch.heading, turn(E, 1), "the branch goes to the open side");
});

test("a mark: on its every-nth cell a growing tip grows toward the side with the stronger mark than straight ahead; never otherwise (ja-xolq.4.2)", () => {
  const cell = (k: number) => [nx(10, 10, turn(E, k)), ny(10, turn(E, k))] as const;
  const key = (c: readonly [number, number]) => cellKey(c[0], c[1]);
  const marked =
    (c: readonly [number, number], n = 0.8) =>
    (x: number, y: number) =>
      x === c[0] && y === c[1] ? n : 0;
  const grown = (mark: Ground["mark"], markEvery: number | undefined, run = 0) => {
    const g: Ground = { topsoil: true, kind: () => "open", mark, markEvery };
    const h = new Hyphae();
    h.root(10, 10, E);
    h.tips[0]!.run = run;
    stepTips(h, g, 0, { free: 1e9, tips: 1 }, () => "grow");
    return { h, cells: [...h.parent.keys()] };
  };
  assert.ok(grown(marked(cell(-1)), 1).cells.includes(key(cell(-1))), "left marked: grows left");
  assert.ok(grown(marked(cell(1)), 1).cells.includes(key(cell(1))), "right marked: grows right");
  const veered = grown(marked(cell(-1)), 1).h;
  assert.deepEqual([veered.markChoices, veered.markVeers, veered.tropismChoices, veered.tropisms], [1, 1, 0, 0], "counts the mark only");
  assert.ok(grown(marked(cell(-1)), 3, 0).cells.includes(key(cell(0))), "run 0 of every 3: straight");
  assert.ok(grown(marked(cell(-1)), 3, 2).cells.includes(key(cell(-1))), "run 2 of every 3: leans");
  assert.ok(grown(marked(cell(-1)), 0).cells.includes(key(cell(0))), "markEvery 0: straight");
  assert.ok(grown(marked(cell(-1)), undefined).cells.includes(key(cell(0))), "no markEvery: straight");
  assert.ok(grown(undefined, 1).cells.includes(key(cell(0))), "no mark: straight");
  assert.equal(grown(undefined, 1).h.markChoices, 0, "no mark: no reading counted");
});

test("a mark needs a strictly stronger open side: strong ahead, equal sides and a rock side all grow straight (ja-xolq.4.2)", () => {
  const cell = (k: number) => [nx(10, 10, turn(E, k)), ny(10, turn(E, k))] as const;
  const key = (c: readonly [number, number]) => cellKey(c[0], c[1]);
  const at =
    (...m: [readonly [number, number], number][]) =>
    (x: number, y: number) =>
      m.find(([c]) => c[0] === x && c[1] === y)?.[1] ?? 0;
  const run = (mark: Ground["mark"], rock?: number) => {
    const g: Ground = { topsoil: true, kind: (x, y) => (cellKey(x, y) === rock ? "rock" : "open"), mark, markEvery: 1 };
    const h = new Hyphae();
    h.root(10, 10, E);
    h.tips[0]!.run = 0;
    stepTips(h, g, 0, { free: 1e9, tips: 1 }, () => "grow");
    return [...h.parent.keys()];
  };
  assert.ok(run(at([cell(0), 0.9], [cell(-1), 0.4])).includes(key(cell(0))), "ahead stronger than the side");
  assert.ok(run(at([cell(-1), 0.4], [cell(1), 0.4])).includes(key(cell(0))), "equal sides");
  const tie = run(at([cell(0), 0.4], [cell(-1), 0.4]));
  assert.ok(tie.includes(key(cell(0))) && !tie.includes(key(cell(-1))), "a side only as strong as ahead: straight");
  assert.equal(run(at([cell(-1), 0.9])).length, 2, "a veer is the step: the root and one cell grown, not two");
  const left = run(at([cell(-1), 0.9]), key(cell(-1)));
  assert.ok(left.includes(key(cell(0))) && !left.includes(key(cell(-1))), "rock side: straight, not into rock");
  // No mass for the step: nothing grows, so nothing veers.
  const g: Ground = { topsoil: true, kind: () => "open", mark: at([cell(-1), 0.9]), markEvery: 1 };
  const h = new Hyphae();
  h.root(10, 10, E);
  h.tips[0]!.run = 0;
  stepTips(h, g, 0, { free: 0, tips: 1 }, () => "grow");
  assert.equal(h.markVeers, 0, "no mass: no veer");
});

test("a mark is read before the traffic and needs none: both on, the mark's side wins; with no traffic reading it still leans (ja-xolq.4.2)", () => {
  const cell = (k: number) => [nx(10, 10, turn(E, k)), ny(10, turn(E, k))] as const;
  const key = (c: readonly [number, number]) => cellKey(c[0], c[1]);
  const at = (c: readonly [number, number], n: number) => (x: number, y: number) => (x === c[0] && y === c[1] ? n : 0);
  const grown = (traffic: Ground["traffic"]) => {
    const g: Ground = { topsoil: true, kind: () => "open", traffic, tropism: 1, mark: at(cell(1), 0.8), markEvery: 1 };
    const h = new Hyphae();
    h.root(10, 10, E);
    h.tips[0]!.run = 0;
    stepTips(h, g, 0, { free: 1e9, tips: 1 }, () => "grow");
    return { h, cells: [...h.parent.keys()] };
  };
  const both = grown(at(cell(-1), 9));
  assert.ok(both.cells.includes(key(cell(1))) && !both.cells.includes(key(cell(-1))), "the mark's right side, not the busy left");
  assert.deepEqual([both.h.markVeers, both.h.tropisms], [1, 0], "the mark turned it; the traffic did not get a say");
  const fallthrough = (() => {
    const g: Ground = { topsoil: true, kind: () => "open", traffic: at(cell(1), 9), tropism: 1, mark: at(cell(0), 0.8), markEvery: 1 };
    const h = new Hyphae();
    h.root(10, 10, E);
    h.tips[0]!.run = 0;
    stepTips(h, g, 0, { free: 1e9, tips: 1 }, () => "grow");
    return h;
  })();
  assert.deepEqual([fallthrough.markVeers, fallthrough.tropisms], [0, 1], "a mark that leaves the tip alone leaves the traffic its say");
  const alone = grown(undefined);
  assert.ok(alone.cells.includes(key(cell(1))), "no traffic reading: the mark still leans");
  assert.deepEqual([alone.h.markVeers, alone.h.tropismChoices], [1, 0]);
});

test("a tropism needs a strictly busier open side: busy ahead, equal sides and a rock side all grow straight", () => {
  const cell = (k: number) => [nx(10, 10, turn(E, k)), ny(10, turn(E, k))] as const;
  const key = (c: readonly [number, number]) => cellKey(c[0], c[1]);
  const at =
    (...busy: [readonly [number, number], number][]) =>
    (x: number, y: number) =>
      busy.find(([c]) => c[0] === x && c[1] === y)?.[1] ?? 0;
  const run = (traffic: Ground["traffic"], rock?: number) => {
    const g: Ground = { topsoil: true, kind: (x, y) => (cellKey(x, y) === rock ? "rock" : "open"), traffic, tropism: 1 };
    const h = new Hyphae();
    h.root(10, 10, E);
    const tip = h.tips[0]!;
    tip.run = 0;
    stepTips(h, g, 0, { free: 1e9, tips: 1 }, () => "grow");
    return [...h.parent.keys()];
  };
  // Busy straight ahead (9) and to the left (4): ahead is busier than the side, so straight.
  assert.ok(run(at([cell(0), 9], [cell(-1), 4])).includes(key(cell(0))), "ahead busier than the side");
  // Both sides busy, equally, ahead empty: no side is busier, so straight.
  assert.ok(run(at([cell(-1), 4], [cell(1), 4])).includes(key(cell(0))), "equal sides");
  // The busier side is rock: straight.
  const left = run(at([cell(-1), 9]), key(cell(-1)));
  assert.ok(left.includes(key(cell(0))) && !left.includes(key(cell(-1))), "rock side: straight, not into rock");
});
