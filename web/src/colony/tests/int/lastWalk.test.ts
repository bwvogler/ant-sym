import { test } from "node:test";
import assert from "node:assert/strict";
import { CURTAIN, PLANE } from "../../colony.ts";
import { STRAINS, type Fungus } from "../../fungus.ts";
import { pathTo } from "../../evolution.ts";
import { Game, gameRng, type GameSave } from "../../game.ts";
import { LAST_WALK, TAKEN } from "../../lastWalk.ts";
import { cellOf, CELL, centreX, centreY, DIR_ANGLE, nx, ny } from "../../hex.ts";
import { generateOneWorld } from "../../oneWorld.ts";
import { inBounds, OPEN, rockAt } from "../../world.ts";

// Last walk (docs/last-walk.md, PRD §94, ja-xolq.1.4): the fungus takes one dying host, which loosens, walks, holds and dies, and the fungus
// roots where it lies. These tests hold the rules: what may be taken, when, how far it can go, and what is left where it falls.

const GARDEN = STRAINS.findIndex((s) => s.id === "garden");
const OLD_LAW = { piErrorLaw: 0, searchScale: 0 };
const DT = 1 / 30;

/** Seed 7's small plane, hyphae on, the fungus landed by colony 0's hole and evolving (as the hyphae game tests build it). */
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

/** Keep `id` and everything it needs (the mutation tree). */
function keep(f: Fungus, id: string): boolean {
  return pathTo(f.evolution!.save().levels, id).every((x) => f.upgrade(x));
}

/** Fund both pools (hosts' growth for the ants' upgrades, the ground's for the free ones) and keep Last walk with all it needs. */
function unlock(g: Game): void {
  const e = g.fungus.evolution!;
  e.growth = 2e7;
  e.ground = 1e7;
  assert.ok(keep(g.fungus, "lastwalk"));
}

/** A live ant of colony 0 outside on the plane, carrying the player's fungus at `load`. */
function host(g: Game, load = 0.8): number {
  const c = g.colonies[0]!;
  const find = () => {
    for (let i = 0; i < c.n; i++) if (c.alive[i] && c.layer[i] === PLANE) return i;
    return -1;
  };
  let i = find();
  for (let t = 0; i < 0 && t < 60; t++) {
    runFor(g, 1);
    i = find();
  }
  assert.ok(i >= 0, "no ant outside on the plane");
  c.load[i] = load;
  c.strain[i] = g.fungus.evolution!.strain;
  return i;
}

test("nothing is taken without the upgrade; the upgrade needs Infectivity strong and a stalk (D2)", () => {
  const g = game();
  const i = host(g);
  assert.equal(g.lastWalkKept, false);
  assert.equal(g.takeHost(0, i), "Last walk is not kept");
  assert.equal(g.colonies[0]!.taken[i], TAKEN.none, "a refused host is left alone");
  const e = g.fungus.evolution!;
  assert.deepEqual(e.locked("lastwalk"), [
    { id: "infectivity", level: 2 },
    { id: "stalks", level: 1 },
  ]);
  unlock(g);
  assert.deepEqual(e.locked("lastwalk"), [], "nothing missing once its needs are kept");
  assert.equal(g.lastWalkKept, true);
});

test("who can be taken: an ant outside, carrying enough of the player's fungus, once, and one host at a time", () => {
  const g = game();
  unlock(g);
  const c = g.colonies[0]!;
  const i = host(g, LAST_WALK.load - 0.1);
  assert.match(g.takeHost(0, i)!, /enough of the fungus/, "a host with too little");
  c.load[i] = LAST_WALK.load;
  const strain = c.strain[i]!;
  c.strain[i] = strain + 1;
  assert.match(g.takeHost(0, i)!, /does not carry the fungus you play/, "another strain");
  c.strain[i] = strain;
  assert.equal(g.takeHost(0, 99), "that ant is gone");
  assert.equal(g.takeHost(5, i), "no such colony");
  assert.equal(g.takeHost(0, i), null, "taken at the least load");
  assert.equal(c.taken[i], TAKEN.loosen);
  assert.match(g.takeHost(0, i, true)!, /already/, "not twice, even forced");
  // A second host, soon after: the cooldown refuses it (one at a time). Let the game run a little so another ant is outside.
  const other = () => {
    for (let q = 0; q < c.n; q++) if (q !== i && c.alive[q] && c.layer[q] === PLANE && !c.taken[q]) return q;
    return -1;
  };
  let j = other();
  for (let t = 0; j < 0 && t < 10; t++) {
    runFor(g, 2);
    j = other();
  }
  assert.ok(j >= 0, "no second ant outside");
  c.load[j] = 0.9;
  c.strain[j] = strain;
  assert.match(g.takeHost(0, j)!, /a moment ago/);
  assert.equal(g.takeHost(0, j, true), null, "the lab and assays may force past the upgrade and the cooldown");
});

test("an ant underground is refused: the walk is outside", () => {
  const g = game();
  unlock(g);
  const c = g.colonies[0]!;
  let u = -1;
  for (let t = 0; u < 0 && t < 60; t++) {
    for (let i = 0; i < c.n; i++) if (c.alive[i] && c.layer[i] === CURTAIN) u = i;
    if (u < 0) runFor(g, 1);
  }
  assert.ok(u >= 0, "no ant underground");
  c.load[u] = 0.9;
  c.strain[u] = g.fungus.evolution!.strain;
  assert.match(g.takeHost(0, u)!, /underground/);
});

test("a taken host loosens, walks, holds and dies where it is, and the fungus is rooted there; it never leaves open ground or goes beyond its reach", () => {
  const g = game();
  const c = g.colonies[0]!;
  const i = host(g);
  const start = { x: c.x[i]!, y: c.y[i]! };
  assert.equal(g.takeHost(0, i, true), null);
  const takenAt = g.time;
  const lossesBefore = c.losses;
  const before = g.fungus.corpsesOn(PLANE).size;
  const seen = new Set<number>();
  let farthest = 0;
  let died = -1;
  const total = LAST_WALK.loosen + LAST_WALK.walk + LAST_WALK.hold;
  for (let t = 0; t < (total + 2) / DT; t++) {
    g.tick(DT);
    if (!c.alive[i]) {
      died = g.time - takenAt;
      break;
    }
    seen.add(c.taken[i]!);
    cellOf(c.x[i]!, c.y[i]!);
    assert.equal(rockAt(g.colonies[0]!.layers[PLANE]!.map, CELL[0]!, CELL[1]!), OPEN, "a taken host stays on open ground");
    farthest = Math.max(farthest, Math.hypot(c.x[i]! - start.x, c.y[i]! - start.y));
  }
  assert.ok(died > 0, "the host died within its phases");
  assert.deepEqual([...seen].sort(), [TAKEN.loosen, TAKEN.walk, TAKEN.grip], "it went through every phase");
  assert.ok(died >= total - 0.5 && died <= total + 0.5, `it died after ${died.toFixed(2)} s, not about the phases' ${total} s`);
  // The reach: the wander at half pace, then the walk at full pace, in a straight line at most.
  const speed = c.params.speed;
  const reach = speed * (LAST_WALK.loosen * LAST_WALK.loosenPace + LAST_WALK.walk) + 1;
  assert.ok(farthest <= reach, `it went ${farthest.toFixed(1)}, farther than its reach ${reach.toFixed(1)}`);
  assert.ok(farthest > 1, "it did walk (a host held in place would be no walk)");
  assert.equal(g.fungus.corpsesOn(PLANE).size, before + 1, "the fungus is rooted where it lay (a new start)");
  assert.equal(
    c.losses,
    lossesBefore,
    "a taken host is not a battle loss: it is not counted in the colony's losses (kill(i, false), as an age or hunger death)",
  );
});

test("a taken host lays no trail and takes no task; the others do", () => {
  const g = game();
  const c = g.colonies[0]!;
  const i = host(g);
  c.carrying[i] = 0;
  assert.equal(g.takeHost(0, i, true), null);
  const mode = c.mode[i]!;
  let moved = 0;
  for (let t = 0; t < (LAST_WALK.loosen + LAST_WALK.walk) / DT - 5; t++) {
    const x = c.x[i]!;
    g.tick(DT);
    if (c.x[i] !== x) moved++;
    assert.equal(c.carrying[i], 0, "it picks nothing up");
    assert.equal(c.mode[i], mode, "it answers no policy");
  }
  assert.ok(moved > 10, "it moves on its own step");
});

// Two games that both contain this change: they show nobody is taken by chance and that play is deterministic; drift from main is the golden masters' job.
test("a game where nobody is taken leaves taken and takenT at 0 and two such games play alike", () => {
  const a = game();
  const b = game();
  runFor(a, 20);
  runFor(b, 20);
  const ca = a.colonies[0]!;
  const cb = b.colonies[0]!;
  assert.ok(ca.taken.every((v) => v === 0) && ca.takenT.every((v) => v === 0));
  for (let i = 0; i < ca.n; i++) assert.equal(ca.x[i], cb.x[i]);
});

test("a taken host facing rock is turned aside and never walks into it", () => {
  const g = game();
  const c = g.colonies[0]!;
  const map = c.layers[PLANE]!.map;
  // An open cell with rock beside it, and the way to the rock.
  let spot: { x: number; y: number; d: number } | null = null;
  for (let y = 2; y < map.size.h - 2 && !spot; y++)
    for (let x = map.x0 + 2; x < map.x0 + map.size.w - 2 && !spot; x++) {
      if (rockAt(map, x, y) !== OPEN) continue;
      for (let d = 0; d < 6; d++) {
        const ax = nx(x, y, d);
        const ay = ny(y, d);
        if (inBounds(map, ax, ay) && rockAt(map, ax, ay) !== OPEN) {
          spot = { x, y, d };
          break;
        }
      }
    }
  assert.ok(spot, "the plane has rock beside open ground");
  const i = host(g);
  c.x[i] = centreX(spot.x, spot.y);
  c.y[i] = centreY(spot.y);
  c.heading[i] = DIR_ANGLE[spot.d]!;
  assert.equal(g.takeHost(0, i, true), null);
  c.taken[i] = TAKEN.walk; // straight to the walk: no wander to turn it away from the rock first
  c.takenT[i] = LAST_WALK.walk;
  let turned = false;
  for (let t = 0; t < 2 * 30; t++) {
    const h = c.heading[i]!;
    g.tick(DT);
    if (c.heading[i] !== h) turned = true;
    cellOf(c.x[i]!, c.y[i]!);
    assert.equal(rockAt(map, CELL[0]!, CELL[1]!), OPEN, "it stepped into rock");
  }
  assert.ok(turned, "the rock turned it aside");
});

test("a taken host and the cooldown survive a save and a load: no second host may be taken at once", () => {
  const g = game();
  unlock(g);
  const c = g.colonies[0]!;
  const i = host(g);
  assert.equal(g.takeHost(0, i), null);
  runFor(g, 1);
  const saved = JSON.parse(JSON.stringify(g.save())) as GameSave;
  const back = game();
  back.load(JSON.parse(JSON.stringify(saved)) as GameSave);
  const bc = back.colonies[0]!;
  assert.equal(bc.taken[i], c.taken[i], "the host is still on its walk");
  assert.notEqual(bc.taken[i], TAKEN.none);
  assert.equal(back.lastWalkKept, true, "the upgrade came back");
  assert.deepEqual(JSON.parse(JSON.stringify(back.save())), saved, "and it saves again as it was");
  const other = (() => {
    for (let q = 0; q < bc.n; q++) if (q !== i && bc.alive[q] && bc.layer[q] === PLANE) return q;
    return -1;
  })();
  assert.ok(other >= 0, "a second ant is outside, so the cooldown check below runs");
  bc.load[other] = 0.9;
  bc.strain[other] = back.fungus.evolution!.strain;
  assert.match(back.takeHost(0, other)!, /a moment ago/, "the cooldown was saved, not reset by the load");
});
