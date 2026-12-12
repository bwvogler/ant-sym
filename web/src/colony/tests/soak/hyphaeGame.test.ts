import { test } from "node:test";
import assert from "node:assert/strict";
import { CURTAIN, PLANE } from "../../colony.ts";
import { CORPSE, corpseHeadings, STALK, STRAINS, type Fungus } from "../../fungus.ts";
import { pathTo } from "../../evolution.ts";
import { DIGGING } from "../../params.ts";
import { Game, gameRng, type GameSave } from "../../game.ts";
import { cellKey as hyphaKey, HYPHA_MASS, KNOT, keyCell } from "../../hyphae.ts";
import { CELL, cellOf, centreX, centreY, dirOf, hexDistance, nx, ny } from "../../hex.ts";
import { generateOneWorld } from "../../oneWorld.ts";
import { columnsOver } from "../../transect.ts";
import { OPEN, rockAt, SOIL } from "../../world.ts";

// The mycelium as hyphae in a one-world game (docs/hyphal-growth.md, ja-2bw.2): rooted by the hole on the plane (the
// topsoil), it reaches the curtain by growing down the hole onto the shaft's walls (ja-2bw.14), grows on both maps from the mass the body has grown, puts its
// spores out only on open cells, and saves and loads as it was.

const GARDEN = STRAINS.findIndex((s) => s.id === "garden");

/** Seed 7's small plane (160 × 100), hyphae on, the fungus landed by colony 0's hole and evolving. */
const OLD_LAW = { piErrorLaw: 0, searchScale: 0 };

/** The flower rule tests run ungated (fociGate off) unless they say otherwise: the gate has its own tests below. */
function game(hyphae: boolean, flow = false, fungus: { fociGate?: boolean; hungry?: boolean; litter?: boolean } = {}): Game {
  // With flow on, the fork and start rates of before 2026-12-12 (PRD §103): on the default's stream the one tip that heads for the hole
  // passes it by and none crosses down (so do 3 % of streams at either rates: 9 and 11 of 300).
  const digging = flow ? { ...DIGGING, fork: 0.15, start: 0.05, startHug: 0.1 } : DIGGING;
  const g = new Game(
    generateOneWorld(7, { plane: { size: { w: 160, h: 100 } } }),
    { autoFound: false, fungus: { hyphae, flow, fociGate: false, ...fungus } },
    gameRng(7),
    [
      { antCount: 40, colony: { routeMemory: 0, ...OLD_LAW, digging } },
      { antCount: 40, colony: { routeMemory: 0, ...OLD_LAW, digging } },
    ],
  );
  g.land(0, GARDEN, { evolve: true });
  return g;
}

const runFor = (g: Game, seconds: number) => {
  const end = g.time + seconds;
  while (g.time < end) g.tick(1 / 30);
};

/** Run until a plane tip has come to the hole and crossed down it (ja-2bw.14), at most `limit` s; returns when. */
function crossDown(g: Game, limit = 90): number {
  while (!g.fungus.hyphaeOn(CURTAIN) && g.time < limit) runFor(g, 1);
  assert.ok(g.fungus.hyphaeOn(CURTAIN), `no tip crossed down the hole in ${limit} s`);
  return g.time;
}

/** Keep the next level of `id`, keeping first what it needs (the mutation tree, ja-52ui). */
function keep(f: Fungus, id: string): boolean {
  return pathTo(f.evolution!.save().levels, id).every((x) => f.upgrade(x));
}

test("the patch lands on the hole's inner side, and its hyphae reach the curtain by growing down the hole (ja-2bw.14)", () => {
  const g = game(true);
  const line = g.world!.line;
  const plane = g.fungus.hyphaeOn(PLANE)!;
  // Every patch cell on the line lies over a column between the holes, never the margin past an end hole.
  const margin = (cells: Iterable<number>) => {
    let onLine = 0;
    for (const k of cells) {
      const [x, y] = keyCell(k);
      for (const s of columnsOver(line, x, y)) {
        onLine++;
        assert.ok(s > line.sHole[0]! && s < line.sHole[line.sHole.length - 1]!, `patch cell over column ${s}, outside the holes`);
      }
    }
    return onLine;
  };
  assert.equal(margin(plane.parent.keys()), 0, "the seven-cell flower lies beside the line, not over it");
  assert.equal(g.fungus.hyphaeOn(CURTAIN), null, "hyphae in the curtain before any tip reached the hole");
  const t = crossDown(g);
  // The seven-cell flower (PRD §85) lies beside the line, not over it: the tips that crossed down the hole grew onto it.
  assert.ok(margin(g.fungus.hyphaeOn(PLANE)!.parent.keys()) > 0, "no hypha reached the line");
  const curtain = g.fungus.hyphaeOn(CURTAIN)!;
  // Its first tips root on the shaft's walls: soil, below the surface, beside the dug shaft.
  assert.ok(curtain.tips.length > 0, `no tip in the curtain after crossing at ${t} s`);
  for (const [k, p] of curtain.parent)
    if (p === -1) assert.equal(rockAt(g.world!.curtain, ...keyCell(k)), SOIL, `a root off the wall at ${keyCell(k)}`);
});

test("hyphae grow on both maps from the mycelium's mass", () => {
  const g = game(true);
  const plane0 = g.fungus.hyphaeOn(PLANE)!.length;
  assert.ok(plane0 > 0, "no hyphae on the plane");
  crossDown(g);
  const curtain0 = g.fungus.hyphaeOn(CURTAIN)!.length;
  runFor(g, 60);
  const plane = g.fungus.hyphaeOn(PLANE)!;
  const curtain = g.fungus.hyphaeOn(CURTAIN)!;
  assert.ok(plane.length > plane0, `the plane's hyphae did not grow (${plane.length})`);
  assert.ok(curtain.length > curtain0, `the curtain's hyphae did not grow (${curtain.length})`);
  // H4 in the game: the hyphae embody no more than the mycelium's mass.
  assert.ok((plane.length + curtain.length) * HYPHA_MASS <= g.fungus.evolution!.mass + HYPHA_MASS);
});

test("with hyphae, spores go out only on open cells, never into soil, rock or sky", () => {
  const g = game(true);
  crossDown(g);
  runFor(g, 30);
  for (const l of [PLANE, CURTAIN]) {
    const map = l === PLANE ? g.world!.plane : g.world!.curtain;
    const { spores } = g.fungus.sporesOn(l)!;
    const h = g.fungus.hyphaeOn(l)!;
    for (const k of h.parent.keys()) {
      const [x, y] = keyCell(k);
      for (const [dx, dy] of [
        [0, 0],
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ] as const)
        if (spores.get(x + dx, y + dy) > 0)
          assert.equal(rockAt(map, x + dx, y + dy), OPEN, `spores in a solid cell at ${x + dx},${y + dy} (layer ${l})`);
    }
  }
});

test("a game with hyphae saves and loads as it was", () => {
  const g = game(true);
  crossDown(g);
  runFor(g, 10);
  const saved = JSON.parse(JSON.stringify(g.save())) as GameSave;
  const back = game(true);
  back.load(JSON.parse(JSON.stringify(saved)) as GameSave);
  assert.deepEqual(JSON.parse(JSON.stringify(back.save())), saved);
  assert.deepEqual(back.fungus.hyphaeOn(CURTAIN)!.save(), g.fungus.hyphaeOn(CURTAIN)!.save());
});

test("with mass flow on (the default), a game saves, loads and plays on as it would have (ja-tgw9)", () => {
  const g = game(true, true);
  crossDown(g);
  runFor(g, 20);
  const saved = JSON.parse(JSON.stringify(g.save())) as GameSave;
  const back = game(true, true);
  back.load(JSON.parse(JSON.stringify(saved)) as GameSave);
  assert.deepEqual(JSON.parse(JSON.stringify(back.save())), saved);
  assert.ok(g.fungus.hyphaeOn(PLANE)!.loaded > 0, "nothing in transit to save");
  // Played on, the loaded game's hyphae match the unbroken game's: loads, links and idle rounds all came back.
  runFor(g, 60);
  runFor(back, 60);
  for (const l of [PLANE, CURTAIN]) assert.deepEqual(back.fungus.hyphaeOn(l)!.save(), g.fungus.hyphaeOn(l)!.save(), `layer ${l}`);
});

test("with hyphae off, the fungus grows none", () => {
  const g = game(false);
  runFor(g, 10);
  assert.equal(g.fungus.hyphaeOn(PLANE), null);
  assert.equal(g.fungus.hyphaeOn(CURTAIN), null);
});

test("a corpse's six tips are rooted body axis first, and a body turned round roots them in the same order", () => {
  // headings round the circle at Float32 precision (as a worker's are stored), every 15 degrees: that takes in the hex ways, the
  // lines between two axes (where a rounding error used to send a body and its reverse to different axes: #288's review) and
  // the places between. The same six directions, and the same order for a body and its reverse, whichever way it is written.
  for (let k = 0; k < 24; k++) {
    const heading = Math.fround((k * Math.PI) / 12 - Math.PI);
    const order = corpseHeadings(heading);
    assert.deepEqual([...order].sort(), [0, 1, 2, 3, 4, 5], `all six ways (heading ${heading})`);
    for (const reverse of [Math.fround(heading + Math.PI), Math.fround(heading - Math.PI)])
      assert.deepEqual(corpseHeadings(reverse), order, `a reversed body (${heading}, ${reverse}): the same order`);
    // the body's axis first: the hex axis nearest the heading (either of two on a line between them), then its opposite way
    const off = (axis: number) => {
      const d = Math.abs((((heading - (axis * Math.PI) / 3) % Math.PI) + Math.PI) % Math.PI);
      return Math.min(d, Math.PI - d);
    };
    const chosen = order[0]!;
    assert.ok(chosen < 3 && order[1] === chosen + 3, `the first two tips are one axis (heading ${heading})`);
    assert.ok(off(chosen) <= Math.min(off(0), off(1), off(2)) + 1e-3, `the nearest axis (heading ${heading})`);
  }
  assert.deepEqual(corpseHeadings(Math.fround(Math.PI / 2)), corpseHeadings(Math.fround(-Math.PI / 2)), "a vertical body, either way");
  assert.deepEqual(corpseHeadings(-Math.PI / 3), [2, 5, 3, 0, 4, 1]);
  assert.deepEqual(corpseHeadings(), [...CORPSE.headings], "no heading: the fallback");
});

test("a host that died of the fungus, buried on the midden, is a new start that fruits for free", () => {
  const g = game(true);
  const e = g.fungus.evolution!;
  const plane = g.fungus.hyphaeOn(PLANE)!;
  const tips = plane.tips.length;
  const mass = e.mass;
  // The burial hook as an undertaker calls it, a cell clear of the landing patch.
  const [x, y] = [60, 40];
  g.colonies[0]!.onBury!({ x, y, held: -1, died: g.time, load: 0.5, strain: e.strain }, PLANE);
  assert.equal(plane.tips.length, tips + 6, "six tips set out from the corpse");
  // No recorded heading: the fallback order.
  assert.deepEqual(
    plane.tips.slice(tips).map((tip) => tip.heading),
    [...CORPSE.headings],
  );
  assert.ok(plane.has(x, y));
  // A recorded heading (the burial hook gets the body's): its axis is rooted first.
  const before = plane.tips.length;
  g.colonies[0]!.onBury!({ x: x + 6, y, held: -1, died: g.time, heading: -Math.PI / 3, load: 0.5, strain: e.strain }, PLANE);
  assert.deepEqual(
    plane.tips.slice(before).map((tip) => tip.heading),
    [2, 5, 3, 0, 4, 1],
  );
  assert.equal(g.fungus.corpsesOn(PLANE).get(hyphaKey(x, y)), CORPSE.spores);
  assert.ok(e.mass >= mass + CORPSE.mass - 1e-9, "the cadaver fed the mycelium");
  runFor(g, 10);
  assert.ok(g.fungus.sporesOn(PLANE)!.spores.get(x, y) > 0, "no spores on the corpse");
  const left = g.fungus.corpsesOn(PLANE).get(hyphaKey(x, y))!;
  assert.ok(left < CORPSE.spores && left > 0, `${left} left`);
  // An uninfected corpse is not a start.
  g.colonies[0]!.onBury!({ x: 80, y: 40, held: -1, died: g.time, load: 0, strain: e.strain }, PLANE);
  assert.equal(g.fungus.corpsesOn(PLANE).has(hyphaKey(80, 40)), false);
});

test("a hypha that reaches a corpse on the midden colonises it", () => {
  const g = game(true);
  const plane = g.fungus.hyphaeOn(PLANE)!;
  const tip = plane.tips[0]!;
  // A corpse two cells ahead of the first tip.
  const ax = nx(tip.x, tip.y, tip.heading);
  const ay = ny(tip.y, tip.heading);
  const cx = nx(ax, ay, tip.heading);
  const cy = ny(ay, tip.heading);
  const was = g.fungus.corpseAt!;
  g.fungus.corpseAt = (l, x, y) => (l === PLANE && x === cx && y === cy ? 1 : was(l, x, y));
  runFor(g, 60);
  assert.ok(g.fungus.corpsesOn(PLANE).has(hyphaKey(cx, cy)), "not colonised");
});

test("corpses colonised are saved", () => {
  const g = game(true);
  g.colonies[0]!.onBury!({ x: 60, y: 40, held: -1, died: 0, load: 0.5, strain: g.fungus.evolution!.strain }, PLANE);
  runFor(g, 5);
  const saved = JSON.parse(JSON.stringify(g.save())) as GameSave;
  const back = game(true);
  back.load(JSON.parse(JSON.stringify(saved)) as GameSave);
  assert.deepEqual([...back.fungus.corpsesOn(PLANE)], [...g.fungus.corpsesOn(PLANE)]);
});

test("with hyphae off, a corpse is no start", () => {
  const g = game(false);
  g.colonies[0]!.onBury!({ x: 60, y: 40, held: -1, died: 0, load: 0.5, strain: g.fungus.evolution!.strain }, PLANE);
  assert.equal(g.fungus.corpsesOn(PLANE).size, 0);
});

test("a host that dies on the plane is a new start where it lies; a clean ant leaves nothing", () => {
  const g = game(true);
  const c = g.colonies[0]!;
  const plane = (i: number) => c.alive[i] && c.layer[i] === PLANE;
  const pick = (from: number) => {
    for (let i = from; i < c.n; i++) if (plane(i)) return i;
    return -1;
  };
  let i = pick(0);
  if (i < 0) {
    runFor(g, 30);
    i = pick(0);
  }
  assert.ok(i >= 0, "no ant on the plane");
  c.load[i] = 0.5;
  c.strain[i] = g.fungus.evolution!.strain;
  const before = g.fungus.corpsesOn(PLANE).size;
  c.heading[i] = Math.PI / 3;
  const tips = g.fungus.hyphaeOn(PLANE)!.tips;
  const first = tips.length;
  c.kill(i);
  // The body's own axis first (a heading of 60 degrees: the axis of directions 1 and 4), then the other two axes in pairs.
  assert.deepEqual(
    tips.slice(first).map((tip) => tip.heading),
    [1, 4, 2, 5, 3, 0],
  );
  assert.equal(g.fungus.corpsesOn(PLANE).size, before + 1);
  const j = pick(i + 1);
  assert.ok(j >= 0);
  c.load[j] = 0;
  c.kill(j);
  assert.equal(g.fungus.corpsesOn(PLANE).size, before + 1);
  // A host dying underground is no start on the plane (its cell is the curtain's).
  let u = -1;
  for (let k = 0; k < c.n; k++) if (c.alive[k] && c.layer[k] === CURTAIN) u = k;
  assert.ok(u >= 0, "no ant underground");
  c.load[u] = 0.5;
  c.strain[u] = g.fungus.evolution!.strain;
  c.kill(u);
  assert.equal(g.fungus.corpsesOn(PLANE).size, before + 1);
});

test("ants digging through a hypha in the curtain cut that cell, and the mycelium loses the mass it held; what grew beyond lives on (ja-2bw.19)", () => {
  const g = game(true);
  crossDown(g);
  runFor(g, 30);
  const h = g.fungus.hyphaeOn(CURTAIN)!;
  // A soil cell a hypha holds that something grew from.
  const parents = new Set(h.parent.values());
  const k = [...h.soil].find((c) => parents.has(c));
  assert.ok(k !== undefined, "no hypha in the curtain's soil with a cell grown from it");
  const beyond = [...h.parent].filter(([, p]) => p === k).map(([c]) => c);
  const e = g.fungus.evolution!;
  const lost: number[] = [];
  const lose = e.lose.bind(e);
  e.lose = (m: number) => {
    lost.push(m);
    lose(m);
  };
  // Dig it, as a digger would.
  const [x, y] = keyCell(k);
  g.world!.curtain.rock.set(x, y, OPEN);
  const cut = h.cutCells;
  while (h.has(x, y)) runFor(g, 1 / 30);
  assert.equal(h.cutCells, cut + 1, "more than the dug cell was cut");
  assert.deepEqual(lost, [HYPHA_MASS], "the mass lost is the dug cell's");
  for (const c of beyond) assert.ok(h.has(...keyCell(c)), `${keyCell(c)} beyond the cut died`);
});

test("a spore spot a tip fruited on puts out spores, until it is filled in", () => {
  const g = game(true);
  crossDown(g);
  const h = g.fungus.hyphaeOn(CURTAIN)!;
  for (let t = 0; t < 240 && h.fruits.length === 0; t += 10) runFor(g, 10);
  assert.ok(h.fruits.length > 0, "no tip fruited in 240 s");
  const [x, y] = keyCell(h.fruits[0]!);
  const { spores } = g.fungus.sporesOn(CURTAIN)!;
  runFor(g, 5);
  assert.ok(spores.get(x, y) > 0, "the spot puts out no spores");
  // Filled in (backfill): it fruits no more, and its spores only fade.
  g.world!.curtain.rock.set(x, y, SOIL);
  runFor(g, 3);
  const was = spores.get(x, y);
  runFor(g, 5);
  assert.ok(spores.get(x, y) <= was, "a filled spot kept fruiting");
});

test("a later tip crossing down the hole puts a fresh tip on a wall cell whose tip is gone, never a second one beside a tip (ja-2bw.16)", () => {
  const g = game(true);
  crossDown(g);
  const h = g.fungus.hyphaeOn(CURTAIN)!;
  const nest = g.colonies[0]!.layers[PLANE]!.nest;
  cellOf(nest.x, nest.y);
  const e = g.fungus.crossAt!(CELL[0], CELL[1])!;
  const walls = [...h.parent].filter(([, p]) => p === -1).map(([k]) => k);
  assert.ok(walls.length > 0);
  // A crossing puts no tip on a cell that has one.
  g.fungus.rootShaft(CURTAIN, e.x, e.y);
  const cells = h.tips.map((t) => hyphaKey(t.x, t.y));
  assert.equal(new Set(cells).size, cells.length, "two tips on one wall cell");
  // Every tip gone (grown on, fruited or cut): the next crossing seeds each wall cell again.
  h.tips.length = 0;
  g.fungus.rootShaft(CURTAIN, e.x, e.y);
  assert.deepEqual(h.tips.map((t) => hyphaKey(t.x, t.y)).sort(), [...walls].sort(), "fresh tips on the walls");
});

test("a crossing tip leaves the plane: no plane tip stays in a hole's mouth, so the walls are rooted once, not every round (review of #130, S1)", () => {
  const g = game(true);
  let rooted = 0;
  const was = g.fungus.rootShaft.bind(g.fungus);
  g.fungus.rootShaft = (l, x, y) => {
    rooted++;
    return was(l, x, y);
  };
  const plane = g.fungus.hyphaeOn(PLANE)!;
  const end = g.time + 120;
  while (g.time < end) {
    g.tick(1 / 30);
    for (const t of plane.tips) assert.equal(g.fungus.crossAt!(t.x, t.y), null, `a plane tip left in the hole's mouth at ${t.x},${t.y}`);
  }
  assert.ok(rooted >= 1 && rooted <= 4, `the shaft's walls rooted ${rooted} times in 120 s`);
});

test("a daughter founded with the fungus in her queen gets a patch by her own hole, and her curtain's hyphae come only by crossing (review of #130, S2)", () => {
  const g = game(true);
  const e = g.fungus.evolution!;
  const f = { mother: 0, x: g.colonies[0]!.nest.x, y: g.colonies[0]!.nest.y, load: 0.5, strain: e.strain, at: g.time, food: 2 };
  g.flights.push(f);
  const plane = g.fungus.hyphaeOn(PLANE)!;
  const cells = plane.length;
  const tips = plane.tips.length;
  const curtain = g.fungus.hyphaeOn(CURTAIN)?.length ?? 0;
  const k = g.found(f);
  assert.ok(k > 0, "she founded");
  const nest = g.colonies[k]!.layers[PLANE]!.nest;
  cellOf(nest.x, nest.y);
  const [hx, hy] = [CELL[0], CELL[1]];
  // A new patch by her hole, its tips set out; nothing new in the curtain yet.
  assert.ok(plane.length > cells && plane.tips.length > tips, "no patch for her");
  const near = [...plane.parent.keys()].filter((key) => hexDistance(...keyCell(key), hx, hy) <= Math.round(nest.r) + 6);
  assert.ok(near.length > 0, "her patch is not by her hole");
  assert.equal(g.fungus.hyphaeOn(CURTAIN)?.length ?? 0, curtain, "her curtain rooted at founding");
  // Her patch lies on her hole's inner side (toward the neighbouring hole), and its first tip aims at her hole from its rim cell.
  const others = g.colonies.filter((_, i) => i !== k).map((o) => o.layers[PLANE]!.nest);
  const next = others.reduce((a, b) => (Math.hypot(b.x - nest.x, b.y - nest.y) < Math.hypot(a.x - nest.x, a.y - nest.y) ? b : a));
  const mid = near.map(keyCell).reduce(([sx, sy], [x, y]) => [sx + centreX(x, y) / near.length, sy + centreY(y) / near.length], [0, 0]);
  assert.ok(Math.hypot(next.x - mid[0]!, next.y - mid[1]!) < Math.hypot(next.x - nest.x, next.y - nest.y), "her patch is past her hole");
  const t = plane.tips[tips]!;
  assert.equal(t.heading, dirOf(Math.atan2(nest.y - centreY(t.y), nest.x - centreX(t.x, t.y))), "her first tip does not head for her hole");
});

test("the patch's tip aimed at the hole never starts with its own patch ahead (ja-2bw.17: seed 9's fused at once and no hypha reached the hole)", () => {
  for (const seed of [7, 9, 12]) {
    const g = new Game(generateOneWorld(seed), { autoFound: false, fungus: { hyphae: true } }, gameRng(seed), [
      { antCount: 8 },
      { antCount: 8 },
    ]);
    g.land(0, GARDEN, { evolve: true });
    const plane = g.fungus.hyphaeOn(PLANE)!;
    const t = plane.tips[0]!;
    assert.ok(!plane.has(nx(t.x, t.y, t.heading), ny(t.y, t.heading)), `seed ${seed}: its own patch ahead of the aimed tip`);
  }
});

test("in the game, a hypha dug through in the curtain regrows from its stump into the dug cell (ja-2bw.15)", () => {
  const g = game(true);
  crossDown(g);
  runFor(g, 30);
  const h = g.fungus.hyphaeOn(CURTAIN)!;
  // A soil cell a hypha holds that grew from another (not a root), so it leaves a stump.
  const k = [...h.soil].find((c) => (h.parent.get(c) ?? -1) !== -1)!;
  assert.ok(k !== undefined, "no hypha grown in the curtain's soil");
  const [x, y] = keyCell(k);
  g.world!.curtain.rock.set(x, y, OPEN);
  runFor(g, 3);
  assert.ok(!h.has(x, y), "not cut");
  assert.ok(h.stumps.size > 0, "no stump left");
  for (let t = 0; t < 60 && !h.has(x, y); t++) runFor(g, 1);
  assert.ok(h.has(x, y), "nothing regrew into the dug cell in 60 s");
  assert.equal(rockAt(g.world!.curtain, x, y), OPEN, "the cell is still dug: the hypha runs on its back wall");
});

test("with Knots bought, starved tips harden into knots in the game, paid from the body; dug open, a knot stays and fruits its store there (ja-2bw.9)", () => {
  /** The game to the first stocked knot in the curtain, its cell dug and 3 s run; `empty` first takes every knot's store away (the control). */
  const fruit = (empty: boolean) => {
    const g = game(true);
    const e = g.fungus.evolution!;
    e.growth = 2e7;
    e.ground = 1e7; // mutations enough to buy it at once
    assert.ok(keep(g.fungus, "knots"));
    const moved: number[] = [];
    const lose = e.lose.bind(e);
    e.lose = (m: number) => {
      moved.push(m);
      lose(m);
    };
    const h = () => g.fungus.hyphaeOn(CURTAIN);
    const stocked = () => [...(h()?.knots ?? [])].find(([, n]) => n.store > 0)?.[0];
    for (let t = 0; t < 300 && stocked() === undefined; t++) runFor(g, 1);
    const k = stocked();
    assert.ok(k !== undefined, "no knot with a store formed in the curtain in 300 s");
    // Its store came out of the body: what moved equals what the knots hold (none has fruited or been cut yet, or less).
    const held = [PLANE, CURTAIN].flatMap((l) => [...(g.fungus.hyphaeOn(l)?.knots.values() ?? [])]).reduce((a, n) => a + n.store, 0);
    assert.ok(held <= moved.reduce((a, m) => a + m, 0) + 1e-9);
    // Dig the knot's own cell: it stays, and fruits its store onto it.
    const [kx, ky] = keyCell(k);
    const knot = h()!.knots.get(k)!;
    if (empty) for (const n of h()!.knots.values()) n.store = 0;
    const before = knot.store;
    const stores = (): number => [...h()!.knots.values()].reduce((a, n) => a + n.store, 0);
    const all = stores();
    g.world!.curtain.rock.set(kx, ky, OPEN);
    runFor(g, 3);
    assert.ok(h()!.has(kx, ky), "the knot was cut");
    const spores = g.fungus.sporesOn(CURTAIN)!.spores;
    let ground = 0;
    for (let y = Math.max(0, ky - 60); y <= ky + 60; y++) for (let x = kx - 60; x <= kx + 60; x++) ground += spores.get(x, y);
    return { g, e, gave: before - knot.store, paid: all - stores(), there: spores.get(kx, ky), ground };
  };
  const { g, e, gave, paid, there, ground } = fruit(false);
  const none = fruit(true);
  assert.ok(gave > 0, "the store put out nothing");
  assert.ok(there > none.there, "no spores from the knot on its dug cell");
  assert.equal(none.paid, 0, "an empty store paid");
  // A knot's store buys spores at the evolution's spore cost (0.1 of mass for a hungry fungus, PRD §93). Against the same game with
  // every store emptied, the ground holds what the knots paid divided by that cost, less a little fading in 3 s (reviews of #438
  // and #512 S1: the path was under no test, then under one that a wrong cost passed).
  assert.ok(e.hungry && e.sporeCost < 1, "the game's fungus is hungry, its spores cheap");
  const bought = ground - none.ground;
  assert.ok(
    Math.abs(bought - paid / e.sporeCost) < (0.2 * paid) / e.sporeCost,
    `the knots paid ${paid} mass at ${e.sporeCost} a spore, and the ground holds ${bought} spores more for it`,
  );
  g.fungus.sporesOn(CURTAIN)!.spores.forEach((cx, cy) => assert.ok(cy >= 0, `a spore chunk off the map, at chunk (${cx}, ${cy})`));
});

test("in the game a knot ages and sprouts after KNOT.sprout; a buried one keeps its store until a cell beside it is dug, then fruits there (review of #161 S1, S3)", () => {
  const g = game(true);
  const e = g.fungus.evolution!;
  e.growth = 2e7;
  e.ground = 1e7;
  assert.ok(keep(g.fungus, "knots"));
  const curtain = () => g.fungus.hyphaeOn(CURTAIN);
  const map = g.world!.curtain;
  // A knot with a store; the dug cells round it filled back in (backfill), so it is buried.
  const stocked = () => [...(curtain()?.knots ?? [])].find(([, n]) => n.store > 0)?.[0];
  for (let t = 0; t < 300 && stocked() === undefined; t++) runFor(g, 1);
  const k = stocked();
  assert.ok(k !== undefined, "no knot with a store formed in 300 s");
  {
    const [x, y] = keyCell(k);
    for (const [cx, cy] of [[x, y], ...[0, 1, 2, 3, 4, 5].map((d) => [nx(x, y, d), ny(y, d)])] as [number, number][])
      if (rockAt(map, cx, cy) === OPEN) map.rock.set(cx, cy, SOIL);
  }
  const h = curtain()!;
  const knot = h.knots.get(k)!;
  const [kx, ky] = keyCell(k);
  const store = knot.store;
  const age = knot.age;
  runFor(g, 2);
  assert.ok(knot.age >= age + 1.9, "the knot did not age");
  if ([0, 1, 2, 3, 4, 5].every((d) => rockAt(map, nx(kx, ky, d), ny(ky, d)) !== OPEN))
    assert.equal(knot.store, store, "a buried knot spent its store");
  // Dig a soil cell beside it: its store fruits there.
  let dug: [number, number] | null = null;
  for (let d = 0; d < 6 && !dug; d++) if (rockAt(map, nx(kx, ky, d), ny(ky, d)) === SOIL) dug = [nx(kx, ky, d), ny(ky, d)];
  assert.ok(dug, "no soil beside the knot");
  map.rock.set(dug[0], dug[1], OPEN);
  const was = knot.store;
  runFor(g, 3);
  assert.ok(knot.store < was, "the store put out nothing");
  assert.ok(g.fungus.sporesOn(CURTAIN)!.spores.get(...dug) > 0, "no spores on the dug cell beside it");
  // Ample mass and time: it sprouts.
  e.mass += 200;
  for (let t = 0; t < KNOT.sprout[1] + 10 && !knot.sprouted; t++) runFor(g, 1);
  assert.ok(knot.sprouted, `no sprout ${KNOT.sprout[1] + 10} s after forming`);
});

/** A game with *Stalks* bought to `level` and one corpse buried on the plane at (60, 40). */
function buried(level: number): Game {
  const g = game(true);
  const e = g.fungus.evolution!;
  e.growth = 2e7;
  e.ground = 1e7;
  for (let k = 0; k < level; k++) assert.ok(keep(g.fungus, "stalks"));
  e.grow = () => 0; // the body puts no spores out (a hungry body's are cheap and many, PRD §93), so the ground's spores are the cadaver's
  g.colonies[0]!.onBury!({ x: 60, y: 40, held: -1, died: g.time, load: 0.5, strain: e.strain }, PLANE);
  return g;
}

/** The spores on the plane within hex distance `from`..`to` of cell (cx, cy). */
function sporesNearAt(g: Game, cx: number, cy: number, from: number, to: number): number {
  const spores = g.fungus.sporesOn(PLANE)!.spores;
  let sum = 0;
  for (let y = cy - to - 1; y <= cy + to + 1; y++)
    for (let x = cx - to - 1; x <= cx + to + 1; x++) {
      const d = hexDistance(x, y, cx, cy);
      if (d >= from && d <= to) sum += spores.get(x, y);
    }
  return sum;
}

/** The spores on the plane within hex distance `from`..`to` of the corpse at (60, 40). */
const sporesNear = (g: Game, from: number, to: number) => sporesNearAt(g, 60, 40, from, to);

test("with Stalks bought, a corpse colonised outside grows a stalk after STALK.delay and its spores then fill a ring; the ground holds what the cadaver paid (ja-2bw.10)", () => {
  // The design's numbers (PRD §63.12; the delays the owner's, 2026-11-14): the checks below read them from STALK.
  assert.deepEqual(STALK, { delay: [0, 20, 10], radius: [0, 2, 4] });
  const k = hyphaKey(60, 40);
  for (const level of [1, 2]) {
    const g = buried(level);
    const none = buried(0);
    const delay: number = STALK.delay[level] ?? 0;
    const radius: number = STALK.radius[level] ?? 0;
    runFor(g, delay - 1);
    assert.ok(!g.fungus.stalksOn(PLANE).includes(k), `a stalk before its delay at level ${level}`);
    assert.equal(sporesNear(g, 1, radius), 0, `spores round the corpse before the stalk at level ${level}`);
    runFor(g, 2);
    assert.ok(g.fungus.stalksOn(PLANE).includes(k), `no stalk after its delay at level ${level}`);
    runFor(g, 20);
    // Most of what it paid since the stalk lies round it, out to the edge of its radius and no further.
    assert.ok(sporesNear(g, 1, radius) > 0.5 * CORPSE.rate * 20, `the ring holds little at level ${level}`);
    assert.ok(sporesNear(g, radius, radius) > 0, `nothing at the ring's edge at level ${level}`);
    assert.equal(sporesNear(g, radius + 1, radius + 1), 0, `spores past the radius at level ${level}`);
    // The ground holds about what the cadaver paid, as without a stalk: spread, not lost to the fade, nor made from
    // nothing. A little less, since more of the ring lies where foragers pass and take some (level 2: 4.0 against 4.6).
    runFor(none, g.time - none.time);
    assert.ok(!none.fungus.stalksOn(PLANE).includes(k), "a stalk without the upgrade");
    const [ours, theirs] = [sporesNear(g, 0, radius), sporesNear(none, 0, radius)];
    assert.ok(ours > 0.75 * theirs && ours < 1.05 * theirs, `level ${level}: ${ours} on the ground against ${theirs} without a stalk`);
    assert.ok(Math.abs(none.fungus.corpsesOn(PLANE).get(k)! - g.fungus.corpsesOn(PLANE).get(k)!) < 1e-9, "the cadaver paid differently");
    if (level !== 1) continue;
    // A second corpse on the same cell adds its spores and keeps the stalk; its age is saved.
    g.colonies[0]!.onBury!({ x: 60, y: 40, held: -1, died: g.time, load: 0.5, strain: g.fungus.evolution!.strain }, PLANE);
    assert.ok(g.fungus.stalksOn(PLANE).includes(k), "a second corpse reset the stalk");
    const back = game(true);
    back.load(JSON.parse(JSON.stringify(g.save())) as GameSave);
    assert.ok(back.fungus.stalksOn(PLANE).includes(k), "the stalk was not saved");
  }
  // A spent corpse's stalk is gone.
  const spent = buried(1);
  runFor(spent, CORPSE.spores / CORPSE.rate + 2);
  assert.ok(!spent.fungus.stalksOn(PLANE).includes(k), "a spent corpse still has a stalk");
});

test("a stalk beside rock puts no spores on the rock (ja-2bw.10)", () => {
  const g = game(true);
  const e = g.fungus.evolution!;
  e.growth = 2e7;
  e.ground = 1e7;
  assert.ok(keep(g.fungus, "stalks"));
  assert.ok(keep(g.fungus, "stalks"));
  // (55, 30) on seed 7's small plane has rock within a tall stalk's radius (review of #178: 10 cells).
  const [x, y, radius] = [55, 30, STALK.radius[2]];
  const map = g.world!.plane;
  const rocks: [number, number][] = [];
  for (let cy = y - radius - 1; cy <= y + radius + 1; cy++)
    for (let cx = x - radius - 1; cx <= x + radius + 1; cx++)
      if (hexDistance(cx, cy, x, y) <= radius && rockAt(map, cx, cy) !== OPEN) rocks.push([cx, cy]);
  assert.ok(rocks.length > 0, "no rock round the corpse");
  g.colonies[0]!.onBury!({ x, y, held: -1, died: g.time, load: 0.5, strain: e.strain }, PLANE);
  const spores = g.fungus.sporesOn(PLANE)!.spores;
  for (let t = 0; t < STALK.delay[2] + 30; t++) {
    runFor(g, 1);
    for (const [cx, cy] of rocks) assert.equal(spores.get(cx, cy), 0, `spores on rock at (${cx}, ${cy}) after ${g.time.toFixed(0)} s`);
  }
  assert.ok(sporesNearAt(g, x, y, 1, radius) > 0, "no spores round the corpse");
});

test("a corpse colonised in the nest (a layer that is not topsoil) never grows a stalk (ja-2bw.10)", () => {
  const g = game(true);
  const e = g.fungus.evolution!;
  e.growth = 2e7;
  e.ground = 1e7;
  // Down the hole first: a tall stalk needs a dense fruiting body (ja-52ui), which leaves less mycelium to grow there.
  crossDown(g);
  assert.ok(keep(g.fungus, "stalks"));
  assert.ok(keep(g.fungus, "stalks"));
  const map = g.world!.curtain;
  let at: [number, number] | null = null;
  for (let y = 45; y < 80 && !at; y++) for (let x = 0; x < 40 && !at; x++) if (rockAt(map, x, y) === OPEN) at = [x, y];
  assert.ok(at);
  g.fungus.colonise(CURTAIN, ...at);
  runFor(g, STALK.delay[2] + 5);
  assert.deepEqual(g.fungus.stalksOn(CURTAIN), []);
});

test("F2 (ja-tgw9): with flow on, the hyphae and their loads hold the body's mass; mass reaches the curtain down the hole, and its tips grow on it", () => {
  const g = game(true, true);
  const e = g.fungus.evolution!;
  let worst = 0;
  let curtainFed = false;
  for (let t = 0; t < 150; t++) {
    runFor(g, 1);
    let held = 0;
    for (const l of [PLANE, CURTAIN]) {
      const h = g.fungus.hyphaeOn(l);
      if (h) held += h.length * HYPHA_MASS + h.loaded;
    }
    // From the first rounds on (the body's mass is placed at each round, TIP_STEP apart; at 8–9 s the seven-cell landing's body is 4.7 and one hypha is a tenth of it).
    // From 30 s on: a hungry body's income (litter, PRD §93) joins the mass at a round and is placed at the next, so the hyphae run one round's
    // income behind, which is 19 % of the body at 10 s while the landing disc pours in, 5 % at 30 s and about 2 % from 80 s (review of #512, N3).
    if (t >= 30) worst = Math.max(worst, Math.abs(held - e.mass) / e.mass);
    const down = g.fungus.hyphaeOn(CURTAIN);
    if (down && down.loaded > 0) curtainFed = true;
  }
  // < 7 %, not 6 %, since the 2026-12-11 digging default (PRD §103): the worst is still the round's lag at 30 s, 6.1 % (4.9 % under
  // the old digging); from 60 s it is 1.5-3.3 % either way, so no mass goes missing.
  assert.ok(worst < 0.07, `the hyphae held ${(worst * 100).toFixed(1)} % off the body's mass`);
  assert.ok(curtainFed, "no mass reached the curtain");
  const down = g.fungus.hyphaeOn(CURTAIN)!;
  // Past the hole's mouth: 21 cells at 150 s while the landing rooted three tips, 4 with six (owner, 2026-11-22: six tips share
  // the mass, so less of it goes down the hole; accepted after the progression comparison, PR #280). The test holds that tips
  // do grow on mass that reaches the curtain, not how many.
  assert.ok(down.length > 3, `the curtain's hyphae grew to ${down.length} cells`);
  // Mass flows out to the tips rather than sitting where it entered: most of the body is hypha, not load in transit
  // (with the patch's mass spread over cells no hypha grows from, two thirds of it sat stuck).
  const loaded = g.fungus.hyphaeOn(PLANE)!.loaded + down.loaded;
  assert.ok(loaded < 0.4 * e.mass, `${loaded.toFixed(1)} of ${e.mass.toFixed(1)} in transit`);
});

// A game feeds its colonised corpses to the tips (PRD §85, ja-vlla.4): with a policy that always answers thicken, a tip
// beside a colonised corpse puts out a mat, and with no corpse it puts out none. Run with the plain budget and with flow.
for (const flow of [false, true])
  test(`a tip beside a colonised corpse thickens into a mat, and none without a corpse (${flow ? "flow on" : "flow off"}; PRD §85)`, () => {
    const mat = (corpse: boolean): number => {
      const g = game(true, flow);
      g.fungus.bindPolicy("growth", () => "thicken");
      const plane = g.fungus.hyphaeOn(PLANE)!;
      if (corpse) {
        const tip = plane.tips[0]!;
        g.fungus.colonise(PLANE, nx(tip.x, tip.y, tip.heading), ny(tip.y, tip.heading));
        assert.equal(g.fungus.corpsesOn(PLANE).size, 1);
      }
      runFor(g, 20);
      const h = g.fungus.hyphaeOn(PLANE)!;
      // H4 in the game: thickening spends no more than the mycelium's mass.
      assert.ok(h.length * HYPHA_MASS <= g.fungus.evolution!.mass + HYPHA_MASS, "more hypha than mass");
      return h.mat.size;
    };
    assert.equal(mat(false), 0, "no corpse, no mat");
    assert.ok(mat(true) > 0, "no mat beside a colonised corpse");
  });

// A flower becomes a patch (PRD §85, ja-vlla.5): a tip that thickens at a colonised corpse far from every patch closes a
// flower (seven hyphae cells, a patch under the middle one only, 2026-11-24), which becomes a patch with no start of its own; at the landing's rim it makes none.

/** A plane cell at least `far` cells from `from`, with its six neighbours open: a place for a corpse. */
function openSpot(g: Game, from: { x: number; y: number }, far: number, also: { x: number; y: number }[] = []): [number, number] {
  const plane = g.world!.plane;
  for (let y = 5; y < 95; y++)
    for (let x = 5; x < 155; x++) {
      if (hexDistance(x, y, from.x, from.y) < far || also.some((o) => hexDistance(x, y, o.x, o.y) < far)) continue;
      let ok = rockAt(plane, x, y) === OPEN;
      for (let d = 0; d < 6 && ok; d++) ok = rockAt(plane, nx(x, y, d), ny(y, d)) === OPEN;
      if (ok) return [x, y];
    }
  throw new Error("no open spot");
}

test("thickening at a colonised corpse far from every patch closes a flower that becomes a patch, with no start of its own", () => {
  const g = game(true);
  g.fungus.bindPolicy("growth", () => "thicken");
  const e = g.fungus.evolution!;
  const tip = g.fungus.hyphaeOn(PLANE)!.tips[0]!;
  const [x, y] = openSpot(g, tip, 25);
  const patches = e.patches;
  const base = g.fungus.patchOn(PLANE).length / 2;
  g.fungus.colonise(PLANE, x, y);
  const mass = e.mass;
  // Tick to the round the flower closes, and look at once.
  for (let k = 0; k < 30 * 10 && g.fungus.flowers === 0; k++) g.tick(1 / 30);
  const h = g.fungus.hyphaeOn(PLANE)!;
  assert.equal(g.fungus.flowers, 1, "one flower closed");
  const inFlower = new Set([hyphaKey(x, y), ...[0, 1, 2, 3, 4, 5].map((d) => hyphaKey(nx(x, y, d), ny(y, d)))]);
  const there = h.tips.filter((t) => inFlower.has(hyphaKey(t.x, t.y))).length;
  // The flower roots no tips of its own (owner, 2026-11-23): only the corpse's own six can still stand in it.
  assert.ok(there <= 6, `no tip is rooted by the flower: at most the corpse's six stand in it (${there})`);
  assert.equal(e.patches, patches + 1, "one more patch, room to grow");
  // Only the middle is patch (owner 2026-11-24): its six neighbours are hyphae, and patch later if each closes a flower of its own.
  assert.equal(g.fungus.patchOn(PLANE).length / 2, base + 1, "its middle cell is base, and only that");
  assert.ok(h.sources.has(hyphaKey(x, y)), "the middle is a source");
  for (let d = 0; d < 6; d++) assert.ok(!h.sources.has(hyphaKey(nx(x, y, d), ny(y, d))), `neighbour ${d} is no source`);
  assert.ok(e.mass - mass < 1, `no start of 4 for a flower (mass ${mass.toFixed(2)} to ${e.mass.toFixed(2)})`);
  // A save keeps it.
  const saved = JSON.parse(JSON.stringify(g.save())) as GameSave;
  const back = game(true);
  back.load(JSON.parse(JSON.stringify(saved)) as GameSave);
  assert.equal(back.fungus.flowers, 1);
  assert.equal(back.fungus.evolution!.patches, patches + 1);
  assert.deepEqual(JSON.parse(JSON.stringify(back.save())), saved);
});

test("thickening beside the landing makes no flower: its cells are the landing's already", () => {
  const g = game(true);
  g.fungus.bindPolicy("growth", () => "thicken");
  const tip = g.fungus.hyphaeOn(PLANE)!.tips[0]!;
  g.fungus.colonise(PLANE, nx(tip.x, tip.y, tip.heading), ny(tip.y, tip.heading));
  const patches = g.fungus.evolution!.patches;
  runFor(g, 10);
  assert.equal(g.fungus.flowers, 0);
  assert.equal(g.fungus.evolution!.patches, patches);
});

test("a corpse with rock beside it: no flower takes a rock cell, and the corpse's own cell, with rock beside it, is no flower's middle", () => {
  const g = game(true);
  g.fungus.bindPolicy("growth", () => "thicken");
  const plane = g.world!.plane;
  const tip = g.fungus.hyphaeOn(PLANE)!.tips[0]!;
  let at: [number, number] | null = null;
  for (let y = 5; y < 95 && !at; y++)
    for (let x = 5; x < 155 && !at; x++) {
      if (hexDistance(x, y, tip.x, tip.y) < 25 || rockAt(plane, x, y) !== OPEN) continue;
      let rock = 0;
      for (let d = 0; d < 6; d++) if (rockAt(plane, nx(x, y, d), ny(y, d)) !== OPEN) rock++;
      if (rock >= 1 && rock <= 3) at = [x, y];
    }
  assert.ok(at, "no open cell with rock beside it");
  g.fungus.colonise(PLANE, ...at);
  runFor(g, 20);
  assert.ok(g.fungus.hyphaeOn(PLANE)!.mat.size > 0, "it did thicken");
  const patch = g.fungus.patchOn(PLANE);
  for (let i = 0; i < patch.length; i += 2) assert.equal(rockAt(plane, patch[i]!, patch[i + 1]!), OPEN, "no rock cell is base");
  const near = new Set<number>();
  for (let i = 0; i < patch.length; i += 2) near.add(hyphaKey(patch[i]!, patch[i + 1]!));
  assert.ok(!near.has(hyphaKey(...at)), "the corpse's own cell, with rock beside it, is in no flower");
});

test("a flower whose middle touches a patch extends it by that cell, and the patch count stays; one centred in a patch counts for nothing", () => {
  const g = game(true);
  g.fungus.bindPolicy("growth", () => "rest");
  const e = g.fungus.evolution!;
  const h = g.fungus.hyphaeOn(PLANE)!;
  const patch = g.fungus.patchOn(PLANE);
  const inPatch = (x: number, y: number) => {
    for (let i = 0; i < patch.length; i += 2) if (patch[i] === x && patch[i + 1] === y) return true;
    return h.sources.has(hyphaKey(x, y));
  };
  const [bx, by] = [patch[0]!, patch[1]!];
  const patches = e.patches;
  // A hex centred on a cell of the patch itself is no flower, however full its neighbours are.
  for (let d = 0; d < 6; d++) h.addCell(nx(bx, by, d), ny(by, d));
  runFor(g, 1);
  assert.equal(g.fungus.spread, 0, "a middle inside the patch spreads nothing");
  assert.equal(g.fungus.flowers, 0);
  // A hex centred on a cell just outside it, with some of its cells in the patch, spreads the patch over the rest.
  let mid: [number, number] | null = null;
  for (let d = 0; d < 6 && !mid; d++) {
    const x = nx(bx, by, d);
    const y = ny(by, d);
    if (!inPatch(x, y)) mid = [x, y];
  }
  assert.ok(mid, "a cell beside the patch is outside it");
  const before = g.fungus.patchOn(PLANE).length / 2;
  const [mx, my] = mid!;
  h.addCell(mx, my);
  for (let d = 0; d < 6; d++) h.addCell(nx(mx, my, d), ny(my, d));
  runFor(g, 1);
  const added = g.fungus.patchOn(PLANE).length / 2 - before;
  assert.ok(added > 0 && added < 7, `the patch took the cells that were not its own (${added})`);
  assert.equal(g.fungus.spread, added, "spread counts them");
  assert.equal(g.fungus.flowers, 0, "it is no new patch");
  assert.equal(e.patches, patches, "and the patch count stays");
  const saved = JSON.parse(JSON.stringify(g.save())) as GameSave;
  const back = game(true);
  back.load(JSON.parse(JSON.stringify(saved)) as GameSave);
  assert.equal(back.fungus.spread, added, "a save keeps the count");
});

for (const last of ["a neighbour", "the middle"] as const) {
  test(`a flower closes by whichever of its seven cells grows last: ${last}`, () => {
    const g = game(true);
    g.fungus.bindPolicy("growth", () => "rest");
    const e = g.fungus.evolution!;
    const h = g.fungus.hyphaeOn(PLANE)!;
    const tip = h.tips[0]!;
    const [x, y] = openSpot(g, tip, 25);
    const ring = [0, 1, 2, 3, 4, 5].map((d) => [nx(x, y, d), ny(y, d)] as [number, number]);
    const cells = last === "the middle" ? ring : [[x, y] as [number, number], ...ring.slice(0, 5)];
    const final = last === "the middle" ? [x, y] : ring[5]!;
    const patches = e.patches;
    for (const [cx, cy] of cells) h.addCell(cx, cy);
    // A settle round falls between the two additions: six of the seven cells are not a flower.
    runFor(g, 10);
    assert.equal(g.fungus.flowers, 0, "six of seven cells close nothing");
    h.addCell(final[0]!, final[1]!);
    runFor(g, 10);
    assert.equal(g.fungus.flowers, 1, `the seventh cell, ${last}, closes it`);
    assert.equal(e.patches, patches + 1, "a new patch");
  });
}

test("a neighbour of a flower's middle becomes patch when it is itself surrounded by hyphae, and extends that patch", () => {
  const g = game(true);
  g.fungus.bindPolicy("growth", () => "rest");
  const e = g.fungus.evolution!;
  const h = g.fungus.hyphaeOn(PLANE)!;
  const [x, y] = openSpot(g, h.tips[0]!, 25);
  const around = (cx: number, cy: number) => {
    h.addCell(cx, cy);
    for (let d = 0; d < 6; d++) h.addCell(nx(cx, cy, d), ny(cy, d));
  };
  const patches = e.patches;
  around(x, y);
  runFor(g, 10);
  assert.equal(g.fungus.flowers, 1);
  assert.equal(g.fungus.spread, 0);
  // The neighbour's own six are hyphae: it is a middle now, beside the patch, so the patch extends and the count stays.
  const [bx, by] = [nx(x, y, 0), ny(y, 0)];
  around(bx, by);
  runFor(g, 10);
  assert.equal(g.fungus.flowers, 1, "no new patch");
  assert.equal(g.fungus.spread, 1, "one cell added to the patch");
  assert.equal(e.patches, patches + 1, "the count stays");
  assert.ok(h.sources.has(hyphaKey(bx, by)), "the neighbour is a source");
  assert.ok(!h.sources.has(hyphaKey(nx(x, y, 3), ny(y, 3))), "the far neighbour is not");
});

test("an infected queen's founding roots one tile and still sets out six tips (ja-64xl)", () => {
  const g = game(true);
  g.fungus.bindPolicy("growth", () => "rest");
  const e = g.fungus.evolution!;
  const h = g.fungus.hyphaeOn(PLANE)!;
  const holes = g.world!.line.holes;
  const last = holes[holes.length - 1]!;
  const baseBefore = g.fungus.patchOn(PLANE).length / 2;
  const tipsBefore = h.tips.length;
  const patches = e.patches;
  g.addColony({ x: centreX(last.x, last.y) + 20, y: centreY(last.y), antCount: 200, odour: 0.5, fungus: { load: 0.4, strain: GARDEN } });
  assert.equal(e.patches, patches + 1, "it roots by her hole");
  assert.equal(g.fungus.patchOn(PLANE).length / 2, baseBefore + 1, "one tile");
  assert.equal(h.tips.length, tipsBefore + 6, "six tips set out from it");
});

test("with the Foci gate on, a closed flower is no patch until Foci is kept; a patch already formed stays (ja-icc4.2, PRD §92)", () => {
  const g = game(true, false, { fociGate: true });
  g.fungus.bindPolicy("growth", () => "rest");
  const e = g.fungus.evolution!;
  const h = g.fungus.hyphaeOn(PLANE)!;
  const around = (cx: number, cy: number) => {
    h.addCell(cx, cy);
    for (let d = 0; d < 6; d++) h.addCell(nx(cx, cy, d), ny(cy, d));
  };
  const [x, y] = openSpot(g, h.tips[0]!, 25);
  const patches = e.patches;
  around(x, y);
  runFor(g, 10);
  assert.equal(g.fungus.flowers, 0, "a closed flower is no patch without Foci");
  assert.equal(e.patches, patches, "and the count stays");
  assert.ok(!h.sources.has(hyphaKey(x, y)), "its middle is no source");
  // Foci needs Knots (which needs Mycelium): kept in that order, with the mutations to buy them at once.
  e.ground = 1e7;
  assert.ok(keep(g.fungus, "knots"), "Knots can be kept");
  const [kx, ky] = openSpot(g, { x, y }, 25);
  around(kx, ky);
  runFor(g, 10);
  assert.equal(g.fungus.flowers, 0, "Knots alone does not lift the gate");
  while (e.level("foci") < 1) assert.ok(keep(g.fungus, "foci"), "Foci can be kept once its path is paid for");
  // A flower closed after the buy is a patch, and a save keeps it and the level.
  const [x2, y2] = openSpot(g, { x: kx, y: ky }, 25, [{ x, y }]); // another place: the first was seen while gated, and its cells are not grown again
  around(x2, y2);
  runFor(g, 10);
  assert.equal(g.fungus.flowers, 1, "a flower closed after the buy makes a patch");
  assert.equal(e.patches, patches + 1);
  const saved = JSON.parse(JSON.stringify(g.save())) as GameSave;
  const back = game(true, false, { fociGate: true });
  back.load(JSON.parse(JSON.stringify(saved)) as GameSave);
  assert.equal(back.fungus.evolution!.level("foci"), 1, "a save keeps the level");
  assert.equal(back.fungus.flowers, 1);
});

test("with the Foci gate off, a closed flower is a patch as before, whatever is kept", () => {
  const g = game(true);
  g.fungus.bindPolicy("growth", () => "rest");
  const e = g.fungus.evolution!;
  const h = g.fungus.hyphaeOn(PLANE)!;
  const [x, y] = openSpot(g, h.tips[0]!, 25);
  h.addCell(x, y);
  for (let d = 0; d < 6; d++) h.addCell(nx(x, y, d), ny(y, d));
  const patches = e.patches;
  runFor(g, 10);
  assert.equal(g.fungus.flowers, 1);
  assert.equal(e.patches, patches + 1);
  assert.equal(e.level("foci"), 0, "Foci was never kept");
});

test("tips thickening in the curtain leave no list growing: every map's thickened cells are taken each round", () => {
  // Not hungry: a hungry body's plane web is big enough by then to close a flower of its own (PRD §93), which is not this test's subject.
  const g = game(true, false, { hungry: false, litter: false });
  g.fungus.bindPolicy("growth", () => "thicken");
  crossDown(g);
  const map = g.world!.curtain;
  let at: [number, number] | null = null;
  for (let y = 45; y < 80 && !at; y++) for (let x = 0; x < 40 && !at; x++) if (rockAt(map, x, y) === OPEN) at = [x, y];
  assert.ok(at);
  g.fungus.colonise(CURTAIN, ...at);
  runFor(g, 20);
  assert.deepEqual(g.fungus.hyphaeOn(CURTAIN)!.takeGrown(), [], "nothing left over from the rounds before");
  assert.equal(g.fungus.flowers, 0, "layer 0 only");
});
