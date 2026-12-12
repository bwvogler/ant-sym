import { test } from "node:test";
import assert from "node:assert/strict";
import { centreX, centreY, keyX, keyY } from "../../hex.ts";
import { CountGrid, occupancy } from "../../battle.ts";
import { Colony } from "../../colony.ts";
import {
  ANTS_START,
  BODY,
  canKeep,
  checkTree,
  Evolution,
  MUTATION,
  pathTo,
  price,
  QUEEN_TURNOVER,
  unmet,
  UPGRADES,
  upgrade,
  type Upgrade,
} from "../../evolution.ts";
import { Fungus, INFECTED, SPORE_LAYER_STATE, STRAINS, type Strain } from "../../fungus.ts";
import { fungalKey } from "../../fungusBrain.ts";
import { Game } from "../../game.ts";
import { hold, LEVERS } from "../../levers.ts";
import { mulberry32, type WorldMap } from "../../world.ts";
import { put } from "../hexmaps.ts";
import { readFileSync } from "node:fs";
import type { FungalSituation } from "../../fungalPolicy.ts";
import { arena, oneColony, smallOne } from "../builders.ts";

// The fungus's body and evolution (ja-lo8.12): reach holds levels where they take effect and nowhere else, mutations
// come with growth, the mycelium pays for its spores, a founded colony can get what the first colony got, and the
// minimum dose is a rate.

const GARDEN = STRAINS.findIndex((s) => s.id === "garden");

function placed(map: WorldMap, cells: [number, number][]): Colony {
  const c = new Colony(map, { antCount: cells.length, maxAnts: cells.length, nest: 0 }, mulberry32(1));
  cells.forEach((cell, i) => put(c, i, cell[0], cell[1]));
  return c;
}

function run(f: Fungus, colonies: Colony[], seconds: number, dt = 1 / 30): void {
  const grids = colonies.map(() => new CountGrid());
  for (let k = 0; k < Math.round(seconds / dt); k++) {
    colonies.forEach((c, j) => occupancy(c, grids[j] as CountGrid));
    f.step(colonies, grids, dt);
  }
}

const lever = (id: string) => LEVERS.find((v) => v.id === id)!;

/** Keep the next level of `id` through the fungus, keeping first whatever it needs (the tree, ja-52ui). */
function keep(f: Fungus, id: string): boolean {
  return pathTo(f.evolution!.save().levels, id).every((x) => f.upgrade(x));
}

test("hold: a level is pulled back toward as is until it is within reach; levers without a reach keep their range", () => {
  const food = lever("food"); // five levels, as is at 2
  const rival = lever("rival"); // three levels, as is at 0
  assert.deepEqual(hold({ food: 4, rival: 2 }, { food: 1, rival: 1 }), { food: 3, rival: 1 });
  assert.deepEqual(hold({ food: 0 }, { food: 1 }), { food: 1 }, "down as well as up");
  assert.deepEqual(hold({ food: 4, rival: 2 }, { food: 0, rival: 0 }), { food: food.asIs, rival: rival.asIs }, "reach 0: as is");
  const within = { food: 3, crown: 1 };
  assert.equal(hold(within, { food: 1 }), within, "nothing held back: the same object");
  assert.equal(hold(within, null), within);
  assert.deepEqual(hold({ crown: 1 }, { food: 0 }), { crown: 1 }, "a lever the reach leaves out keeps its range");
});

test("reach acts where levels take effect: Jev's question and cache key do not change, the host's gains do", () => {
  const map = arena();
  const c = placed(map, [[10, 6]]);
  c.strain[0] = GARDEN; // a host of the strain that evolves
  const f = new Fungus(map);
  const before = f.asked;
  const sit: FungalSituation = { arousal: "calm", touch: "none", place: "outside", task: "forager", carrying: "nothing", groomed: false };
  const key = fungalKey(sit, f.askedFor(sit));
  f.evolve(GARDEN);
  assert.deepEqual(f.asked, before, "every lever is still asked, on its full scale");
  assert.equal(fungalKey(sit, f.askedFor(sit)), key, "so the cache key is the same, and an upgrade re-asks nothing");
  // Jev wants food scent strongly boosted (×2.5); the fungus starts with Senses at one step (×1.5).
  f.expressLevels(c, 0, { food: 4 }, 1);
  assert.ok(Math.abs(c.gainFood[0] - 1.5) < 1e-9, `held to one step: ${c.gainFood[0]}`);
  assert.deepEqual(f.held({ food: 4, odour: 2 }, GARDEN), { food: 3, odour: 0 }, "and Recognition starts at none");
  const LOCKPICK = STRAINS.findIndex((x) => x.id === "lockpick");
  assert.deepEqual(f.held({ food: 4 }, LOCKPICK), { food: 4 }, "another strain's host (a lab brush) is not held (PR #43 review, N2)");
  const e = f.evolution!;
  e.replicate(1e6);
  assert.ok(keep(f, "senses"), "the mutations for the Senses' full range, and the first steps it needs");
  f.expressLevels(c, 0, { food: 4 }, 1);
  assert.ok(Math.abs(c.gainFood[0] - 2.5) < 1e-9, `the full range: ${c.gainFood[0]}`);
  // A lab helper runs a preset whatever the menu and the reach say.
  f.express(c, 0, 2, 1); // share: food 3
  assert.ok(Math.abs(c.gainFood[0] - 1.5) < 1e-9);
});

test("every lever has a reach, the lethal ones included: crown and odour weapon are held off until their upgrade (ja-lo8.16)", () => {
  const reach = new Evolution(GARDEN).reach();
  for (const v of LEVERS) assert.ok(reach[v.id] !== undefined, `${v.id}: some upgrade names it`);
  assert.equal(reach.weapon, 0, "the odour weapon starts held off");
  assert.equal(reach.crown, 0, "and so does crown");
  const { map, c } = oneColony(1, { maxAnts: 1 }, undefined, 1); // crown acts only where there is a nest
  c.strain[0] = GARDEN;
  const f = new Fungus(map);
  f.configure({ hide: false, cull: false }, ["weapon", "crown"]); // the player has put both on the menu
  f.evolve(GARDEN);
  assert.deepEqual(f.held({ weapon: 1, crown: 1 }, GARDEN), { weapon: 0, crown: 0 }, "on the menu, but not yet free");
  f.expressLevels(c, 0, { weapon: 1, crown: 1 }, 1);
  assert.equal(c.estrange[0], 0, "so the host smells like itself");
  assert.equal(c.regicide[0], 0, "and spares the queen");
  const e = f.evolution!;
  e.replicate(1e7);
  assert.ok(keep(f, "weapon"), "the mutations for the odour weapon, and what it needs");
  f.expressLevels(c, 0, { weapon: 1, crown: 1 }, 1);
  assert.ok(c.estrange[0] > 0, "freed: the host smells like nobody's");
  assert.equal(c.regicide[0], 0, "crown still held");
  assert.ok(keep(f, "crown"), "the mutations for crown, and what it needs");
  f.expressLevels(c, 0, { weapon: 1, crown: 1 }, 1);
  assert.ok(c.regicide[0] > 0, "freed: the host kills the queen it tends");
  // A game that doesn't evolve (the lab, the assays) has no reach: the lethal levers run as the menu says.
  const lab = new Fungus(map);
  lab.configure({ hide: false, cull: false }, ["crown"]);
  assert.deepEqual(lab.held({ crown: 1 }, GARDEN), { crown: 1 });
});

test("the game's step holds a lethal answer too: a policy that culls estranges no host until Odour weapon is kept (PR #51 review)", () => {
  const map = arena();
  const c = placed(map, [[10, 6]]);
  c.load[0] = 1;
  c.strain[0] = GARDEN;
  const f = new Fungus(map);
  f.configure({ hide: false, cull: true }, ["weapon"]);
  f.bindPolicy("fungus", () => "cull"); // every situation answered with the odour weapon, as the local rule does in a fight
  f.evolve(GARDEN);
  f.hosts = 1; // load set by hand: tell the step there is a host to step
  run(f, [c], 0.2);
  assert.ok(c.load[0] > 0.5, "still a host");
  assert.ok(c.fungal[0] >= 0, "the step read its situation and expressed its policy's answer");
  assert.equal(c.estrange[0], 0, "held off through the step");
  f.evolution!.replicate(1e7);
  assert.ok(keep(f, "weapon"));
  run(f, [c], 0.2);
  assert.ok(c.estrange[0] > 0, `freed: ${c.estrange[0]}`);
});

test("mutations: a fixed share of growth in two pools, each level costs its pool's price, which rises with each level kept in that pool (ja-52ui, PRD §85 M3)", () => {
  const e = new Evolution(GARDEN);
  assert.equal(e.mutations, ANTS_START, "it lands with the ants' first two levels' worth, and nothing else");
  assert.equal(e.pools.free, 0);
  assert.equal(e.cost("infectivity"), price(0), "the ants' first level costs the base price");
  assert.equal(e.cost("mycelium"), price(0), "so does the fungus's own first level: its own pool, its own count");
  e.replicate((price(0) + price(1)) / MUTATION);
  assert.ok(
    Math.abs(e.pools.ants - (ANTS_START + price(0) + price(1))) < 1e-9,
    "growth in hosts × MUTATION, and the start, is the ants' pool",
  );
  assert.equal(e.pools.free, 0, "and none of the free pool's");
  assert.ok(Math.abs(e.mutations - (ANTS_START + price(0) + price(1))) < 1e-9, "the total is both");
  assert.ok(e.buy("infectivity"), "a root: Infectivity fair");
  assert.equal(e.cost("persistence"), price(1), "one ants level kept: the next ants level costs the second price");
  assert.equal(e.cost("mycelium"), price(0), "the free pool's count has not moved");
  assert.ok(price(1) > price(0) && price(10) > price(9), "the price rises");
  assert.ok(e.buy("persistence"));
  assert.ok(Math.abs(e.pools.ants - ANTS_START) < 1e-9, "both prices paid, the start left");
  assert.equal(e.buy("mycelium"), false, "the ants' mutations do not pay for the fungus's own level");
  e.feed(price(0) / MUTATION);
  assert.ok(Math.abs(e.pools.free - price(0)) < 1e-9, "growth on the ground and corpses is the free pool's");
  assert.ok(e.buy("mycelium"), "paid from the free pool");
  assert.ok(Math.abs(e.pools.free) < 1e-9, "and the free pool is down by its price");
  assert.equal(e.cost("knots"), price(1), "one free level kept: the next free level costs the second price");
  assert.equal(e.cost("senses"), price(2), "and the ants' count is two");
  assert.equal(e.traits().transmission, upgrade("infectivity").values![1]);
  e.replicate(1e7);
  e.feed(1e7);
  e.setFlag(QUEEN_TURNOVER, 1); // a species with the queen-turnover story: its whole tree can be reached
  for (let moved = true; moved;) {
    moved = false;
    for (const u of UPGRADES) while (e.buy(u.id)) moved = true;
  }
  for (const u of UPGRADES) assert.equal(e.cost(u.id), null, `${u.id} at its last level: every level can be reached`);
  assert.equal(e.buy("infectivity"), false);
  const back = Evolution.load(JSON.parse(JSON.stringify(e.save())));
  assert.deepEqual(back.save(), e.save(), "a save round-trips");
  assert.deepEqual(back.pools, e.pools, "and keeps both pools");
});

test("a save from the one-pool days loads: every mutation it earned counts as the ants', and its kept levels stay kept", () => {
  const e = new Evolution(GARDEN);
  e.replicate(1e5);
  assert.ok(e.buy("infectivity"), "kept before the save");
  const old = e.save();
  delete (old as { ground?: number }).ground;
  delete (old as { spentFree?: number }).spentFree;
  const back = Evolution.load(JSON.parse(JSON.stringify(old)));
  assert.equal(back.ground, 0);
  assert.equal(back.spentFree, 0);
  assert.equal(back.pools.free, 0);
  assert.ok(Math.abs(back.pools.ants - back.mutations) < 1e-9, "all of it is the ants'");
});

test("the tree: a level that needs another can't be kept before it, and says what it needs (ja-52ui)", () => {
  const e = new Evolution(GARDEN);
  e.replicate(1e7);
  const roots = UPGRADES.filter((u) => e.locked(u.id).length === 0).map((u) => u.id);
  assert.deepEqual(roots, ["infectivity", "persistence", "mycelium", "fruiting", "stealth", "recognition", "trails"], "seven roots");
  assert.deepEqual(e.locked("crown"), [
    { id: "royal", level: 2 },
    { id: "weapon", level: 1 },
  ]);
  assert.equal(e.affordable("crown"), false, "locked: not affordable, however many mutations");
  assert.equal(e.buy("crown"), false, "and not kept");
  assert.equal(e.level("crown"), 0);
  assert.ok(e.buy("infectivity"), "fair: a root");
  assert.deepEqual(e.locked("infectivity"), [{ id: "persistence", level: 1 }], "strong needs Persistence: clears slowly");
  assert.equal(e.buy("infectivity"), false);
  assert.ok(e.buy("persistence") && e.buy("infectivity"), "kept once its need is");
  assert.deepEqual(e.locked("senses"), [
    { id: "recognition", level: 1 },
    { id: "trails", level: 1 },
  ]);
  assert.ok(e.buy("recognition"));
  assert.deepEqual(e.locked("senses"), [{ id: "trails", level: 1 }], "one need met, one still missing");
  assert.deepEqual(unmet(e.save().levels, "senses"), e.locked("senses"), "the pure form the page uses agrees");
  assert.equal(canKeep(e.save().levels, e.pools, "senses"), false);
  const c = e.cost("trails")!;
  assert.equal(canKeep(e.save().levels, { ants: c, free: 0 }, "trails"), true, "exactly the price is enough");
  assert.equal(canKeep(e.save().levels, { ants: c - 1, free: 0 }, "trails"), false, "one short is not");
  assert.equal(canKeep(e.save().levels, { ants: 0, free: 1e6 }, "infectivity"), false, "the free pool does not pay an ants level");
  assert.equal(canKeep(e.save().levels, { ants: 1e6, free: 0 }, "mycelium"), false, "the ants pool does not pay a free level");
  assert.ok(e.buy("trails") && e.buy("senses"));
  assert.deepEqual(
    pathTo({}, "crown"),
    ["recognition", "recognition", "royal", "trails", "trails", "royal", "infectivity", "persistence", "infectivity", "weapon", "crown"],
    "crown's path: what it needs, then it",
  );
});

test("mutations come as fast as the fungus grows: the panel's rate settles at MUTATION × growth a second", () => {
  const e = new Evolution(GARDEN);
  for (let k = 0; k < 2000; k++) {
    e.replicate(0.4 * 0.1);
    e.pace(0.4 * 0.1, 0.1);
  }
  assert.ok(Math.abs(e.rate - MUTATION * 0.4) < 1e-3, `rate ${e.rate}`);
  for (let k = 0; k < 2000; k++) e.pace(4 * 0.1, 0.1);
  assert.ok(Math.abs(e.rate - MUTATION * 4) < 1e-2, "ten times the growth, ten times the mutations");
});

test("the mycelium grows on its patches and pays for its spores out of its mass; it settles below what they hold", () => {
  const e = new Evolution(GARDEN);
  assert.equal(e.grow(1), 0, "no patch, no mycelium");
  e.root();
  assert.equal(e.mass, BODY.start);
  let spores = 0;
  let mass = e.mass;
  for (let k = 0; k < 6000; k++) {
    const before = e.mass;
    const s = e.grow(0.1);
    spores += s;
    assert.ok(s >= 0 && e.mass > 0);
    mass = e.mass;
    if (k > 5900) assert.ok(Math.abs(e.mass - before) < 1e-3, "settled");
  }
  const t = e.traits();
  assert.ok(Math.abs(mass - t.capacity * (1 - t.spores / BODY.growth)) < 0.05, `where growth meets sporulation: ${mass.toFixed(2)}`);
  assert.ok(spores > 0);
  assert.ok(e.mutations > 0, "its growth on the ground mutates too");
  e.root();
  for (let k = 0; k < 6000; k++) e.grow(0.1);
  assert.ok(Math.abs(e.mass - 2 * t.capacity * (1 - t.spores / BODY.growth)) < 0.1, `two patches hold twice as much: ${e.mass.toFixed(2)}`);
});

test("the minimum dose is a rate: a clean ant exposed above it is infected at any step, below it at none", () => {
  const map = arena();
  for (const [transmission, infected] of [
    [0.06, true],
    [0.01, false],
  ] as const)
    for (const dt of [0.1, 0.02]) {
      const strain: Strain = { ...(STRAINS[GARDEN] as Strain), transmission, decay: 0 };
      const f = new Fungus(map, { grooming: 0, priming: 0 }, [strain]);
      const c = placed(map, [
        [10, 6],
        [11, 6],
      ]);
      c.load[0] = 1;
      f.hosts = 1;
      run(f, [c], 3, dt);
      assert.equal(c.load[1] > 0, infected, `transmission ${transmission} at a ${dt} s step: ${c.load[1]}`);
    }
});

test("the game's landing: an evolving fungus roots by the hole, keeps sporulating there, and mutates as it grows", () => {
  const g = new Game(smallOne(1), {}, mulberry32(7919), [{ antCount: 200 }, { antCount: 200 }]);
  g.land(0, GARDEN, { evolve: true });
  const f = g.fungus;
  assert.ok(f.evolution && f.base.length > 0);
  assert.equal(f.strains[GARDEN]!.transmission, upgrade("infectivity").values![0], "Garden starts weak");
  assert.equal(STRAINS[GARDEN]!.transmission, 0.3, "the listed strain is untouched");
  const onBase = () => f.base.reduce((n, key) => n + f.spores.get(keyX(key), keyY(key)), 0);
  for (let k = 0; k < 30 * 120; k++) g.tick(1 / 30);
  assert.ok(onBase() > 0, "two minutes on, its patch still holds spores (the landing's alone fade at 3 % a second)");
  assert.ok(f.evolution.mutations >= 1, `mutations from its growth: ${f.evolution.mutations}`);
  // A lab or test landing keeps the strain as listed, with no body.
  const lab = new Game(smallOne(1), {}, mulberry32(1), [{ antCount: 50 }, { antCount: 50 }]);
  lab.land(0, GARDEN);
  assert.equal(lab.fungus.evolution, null);
  assert.equal(lab.fungus.base.length, 0);
});

test("a colony the world starts with has nothing a founded one can't get", () => {
  const g = new Game(smallOne(1), {}, mulberry32(7919), [{ antCount: 200 }, { antCount: 200 }]);
  g.land(0, GARDEN, { evolve: true });
  for (let k = 0; k < 30 * 5; k++) g.tick(1 / 30);
  // Foundings beyond the line's two ends (one world grows its line from its ends).
  const holes = g.world!.line.holes;
  const beyond = (v: { x: number; y: number }, by: number) => ({ x: centreX(v.x, v.y) + by, y: centreY(v.y) });
  const clean = g.colonies[g.addColony({ ...beyond(holes[0]!, -20), antCount: 200, odour: 0.5 })]!;
  const first = g.colonies[0]!;
  // The same colony: params but identity, a queen, chambers, policies, responses and the game's wiring.
  const own = (c: typeof first) =>
    Object.fromEntries(Object.entries(c.params).filter(([k]) => !["nest", "odour", "antCount", "maxAnts"].includes(k)));
  assert.deepEqual(own(clean), own(first));
  assert.equal(clean.params.maxAnts, first.params.maxAnts);
  assert.ok(clean.queen?.alive && first.queen?.alive);
  assert.equal(clean.policy, first.policy);
  assert.equal(clean.responses, first.responses);
  for (const wire of ["friends", "enemies", "nestmates", "onBury", "raidMarks"] as const)
    assert.equal(Boolean(clean[wire]), Boolean(first[wire]), wire);
  assert.equal(clean.others.length, first.others.length);
  // The fungus: a clean founding gets no patch; one whose queen carries the evolving fungus gets what the landing gave.
  const patches = g.fungus.base.length;
  assert.equal(g.fungus.evolution!.patches, 1);
  const carried =
    g.colonies[g.addColony({ ...beyond(holes[holes.length - 1]!, 20), antCount: 200, odour: 0.5, fungus: { load: 0.4, strain: GARDEN } })]!;
  assert.equal(carried.queen!.load, 0.4);
  assert.equal(g.fungus.evolution!.patches, 2, "it roots by her hole");
  assert.equal(g.fungus.base.length, patches + 1, "one tile, where the landing has a few (owner 2026-11-24)");
  assert.ok(patches > 1, "the landing has more than one");
  // On the plane by her hole, as the landing is by the first colony's: every cell of her patch nearer her hole than any other.
  const dist = (key: number, c: typeof first) => {
    const h = c.holeCells[c.params.nest]!;
    return Math.hypot(keyX(key) - h.px, keyY(key) - h.py);
  };
  for (const key of g.fungus.base.slice(patches))
    for (const other of g.colonies)
      if (other !== carried) assert.ok(dist(key, carried) < dist(key, other), `cell ${keyX(key)},${keyY(key)}: nearer her hole`);
  for (const key of g.fungus.base.slice(0, patches)) assert.ok(dist(key, first) < dist(key, carried), "and the landing's by the first");
});

test("a weak start loses in the nest: Garden as listed takes a quarter of the colony in seconds, the evolving one does not", () => {
  const share = (evolve: boolean) => {
    // Stream 1, not 7919, since the 2026-12-11 digging default (PRD §103). Listed Garden taking the colony is one stream's trajectory
    // either way: under the old digging it took it on 7919 and stream 2 of streams 2-5; under the new on stream 1 of 1-6 (evolving: 0.02).
    // Stream 3, not 1, since forks and tunnel starts went to a fifth (2026-12-12, PRD §103): over streams 1-12 listed Garden's most is
    // 0.02 0.30 1.00 0.02 0.01 0.00 0.01 0.02 0.01 0.03 0.01 0.01 (the evolving one's 0.02-0.04 on all twelve).
    const g = new Game(smallOne(1), {}, mulberry32(3), [{ antCount: 300 }, { antCount: 300 }]);
    g.land(0, GARDEN, { evolve });
    let most = 0;
    // 120 s: the seven-cell landing (PRD §85) takes listed Garden to a quarter at ~75 s and 0.93 of the colony at 100 s.
    for (let k = 0; k < 30 * 120; k++) {
      g.tick(1 / 30);
      if (k % 30) continue;
      const f = g.fungus.census(g.colonies[0]!);
      most = Math.max(most, f.infected / f.living);
    }
    return most;
  };
  const listed = share(false);
  const weak = share(true);
  assert.ok(listed > 0.9, `listed Garden: ${listed.toFixed(2)}`);
  assert.ok(weak < 0.5, `evolving, choosing nothing: ${weak.toFixed(2)}`);
  void INFECTED;
});

test("the queen's levels are held too: Stealth decides how far she can hide (PR #43 review, T1)", () => {
  const g = new Game(smallOne(1), {}, mulberry32(7919), [{ antCount: 100 }, { antCount: 100 }]);
  g.land(0, GARDEN, { evolve: true });
  const f = g.fungus;
  const q = g.colonies[0]!.queen!;
  f.bindPolicy("fungus", () => "dormant"); // hide: showing at its lowest level
  const settle = () => {
    q.load = 0.5;
    q.strain = GARDEN;
    f.hosts = Math.max(1, f.hosts);
    for (let k = 0; k < 4; k++) g.tick(1 / 30);
  };
  settle();
  assert.equal(q.show, 1, "Stealth at none: she shows as she is");
  // Stealth's second level needs Fruiting's first, which the free pool pays for (PRD §85 M3): give both pools mutations.
  f.evolution!.growth += 2e6;
  f.evolution!.ground += 1e6;
  assert.ok(keep(f, "stealth") && keep(f, "stealth"));
  settle();
  assert.equal(q.show, 0.25, "Stealth at its most: hidden");
});

test("mutations from hosts: load passed on by contact counts, spores picked up from the ground do not (PR #43 review, S2, T2)", () => {
  const map = arena();
  // Contact: a full host beside a clean ant, no ground spores, no mycelium.
  const f = new Fungus(map, { grooming: 0, priming: 0 });
  f.evolve(GARDEN);
  f.strains[GARDEN]!.decay = 0; // so the load it ends with is all it took on
  const c = placed(map, [
    [10, 6],
    [11, 6],
  ]);
  c.load[0] = 1;
  c.strain[0] = GARDEN;
  f.hosts = 1;
  run(f, [c], 3);
  assert.ok(c.load[1] > 0.05);
  assert.ok(Math.abs(f.evolution!.growth - c.load[1]) < 1e-6, `what contact passed on: ${f.evolution!.growth} vs ${c.load[1]}`);
  // Ground: a lone ant on spores takes load, and nothing new is made.
  const g = new Fungus(map, { grooming: 0, priming: 0 });
  g.evolve(GARDEN);
  const d = placed(map, [[20, 6]]);
  g.paint([d], d.x[0], d.y[0], 1, 3, 0, GARDEN); // spores under it, no dose
  run(g, [d], 3);
  assert.ok(d.load[0] > 0.05, `it took load off the ground: ${d.load[0]}`);
  assert.equal(g.evolution!.growth, 0, "moved, not made");
});

test("spores a full patch can't hold stay mycelium (PR #43 review, N3)", () => {
  // A ground that holds no spores at all: every spore the mycelium puts out is one it can't lay.
  const g = new Game(smallOne(1), { fungus: { maxSpores: 0 } }, mulberry32(7919), [{ antCount: 50 }, { antCount: 50 }]);
  g.land(0, GARDEN, { evolve: true });
  const e = g.fungus.evolution!;
  e.mass = 50; // above what one patch holds: it does not grow, so its mass moves only by spores
  for (let k = 0; k < 90; k++) g.tick(1 / 30);
  assert.ok(Math.abs(e.mass - 50) < 1e-9, `nothing paid for spores that could not be laid: ${e.mass}`);
});

test("a load with no evolution puts every strain back as listed (PR #43 review, N4)", () => {
  const map = arena();
  const f = new Fungus(map);
  f.evolve(GARDEN);
  assert.notEqual(f.strains[GARDEN]!.transmission, STRAINS[GARDEN]!.transmission);
  f.loadState(new Fungus(map).saveState());
  assert.equal(f.evolution, null);
  assert.equal(f.strains[GARDEN]!.transmission, STRAINS[GARDEN]!.transmission);
  assert.equal(f.strains[GARDEN]!.decay, STRAINS[GARDEN]!.decay);
});

test("the fungus's save holds every private field it declares, or the field is derived or scratch (PR #43 review, N1)", () => {
  // As save.test.ts does for Colony: a new #field must be saved, or named here as derived on load or per-step scratch.
  const src = readFileSync(new URL("../../fungus.ts", import.meta.url), "utf8");
  const body = src.slice(src.indexOf("export class Fungus "));
  const declared = new Set<string>();
  for (const m of body.matchAll(/^ {2}(?:readonly )?#(\w+)(?!\w|\()/gm)) declared.add(m[1]!);
  // Each map's hyphae and the corpses it grows out of, with their ages (ja-2bw, stalks ja-2bw.10), are saved; the spore spots under its hyphae are rebuilt each round.
  const saved = {
    evolution: "evolution",
    menu: "menu",
    clock: "clock",
    hyphae: "hyphae",
    corpses: "corpses",
    corpseAge: "corpseAges",
    links: "links",
  } as Record<string, string>;
  // menuSeq counts menu changes for readers caching the menu (ja-d87): a load sets the menu, which bumps it.
  // queenTurnover is the species' (Species.queenTurnover): the Game sets it on a new Fungus, so a load has it already (PRD §97).
  const derived = ["reach", "evade", "listed", "menuSeq", "queenTurnover"];
  // marks: the player's growth marks (ja-xolq.4.2); nothing in the game sets one yet, and ja-xolq.4.5 saves them when it does.
  const scratch = ["made", "marks", "nb", "pupa", "seen", "sporeSpots"];
  // The lichen (ja-vlla.11.3) is saved as `lichen` (with `elapsed` inside it) only once the fungus has kept the upgrade, so a game without it saves as it always has (the goldens hash the save).
  // The corpses opened under Commit, and when the player last opened one, are saved (`corpseOpened`, `openedAgo`) only once a corpse has been opened (PRD §104), for the same reason.
  // The litter drawn down and its clock (PRD §93, ja-a2no.10) are saved only once a hungry fungus on litter has drawn some.
  const conditional = ["lichen", "elapsed", "corpseOpen", "openedAt", "litter", "litterClock"];
  // Each map's spores, base and step grids (ja-lp4.3): layer 0's spore cells and base are saved; its grids are per-step scratch.
  const layered = { layers: ["sporeCells", "base"] } as Record<string, string[]>;
  assert.deepEqual(
    [...declared].sort(),
    [...Object.keys(saved), ...Object.keys(layered), ...derived, ...scratch, ...conditional].sort(),
    "every declared #field is accounted for",
  );
  const keys = Object.keys(new Fungus(arena()).saveState());
  for (const [field, key] of Object.entries(saved)) assert.ok(keys.includes(key), `#${field} is saved as ${key}`);
  for (const [field, ks] of Object.entries(layered)) for (const key of ks) assert.ok(keys.includes(key), `#${field} is saved as ${key}`);
  // Each map past the first (one world, U4b): every SporeLayer key is saved per map (SPORE_LAYER_STATE), or is the map
  // itself or a step's scratch, built again every step.
  const start = src.indexOf("interface SporeLayer {");
  const layerKeys = [...src.slice(start, src.indexOf("\n}\n", start)).matchAll(/^ {2}(?:readonly )?(\w+):/gm)].map((m) => m[1]!);
  const perStep = ["map", "all", "visible", "taken", "shown"]; // shown: counted again by each fade and on load
  assert.deepEqual(
    [...layerKeys].sort(),
    [...SPORE_LAYER_STATE, ...perStep].sort(),
    "every SporeLayer key is saved per map or built again",
  );
  const two = new Fungus([arena(), arena()]).saveState();
  assert.deepEqual(Object.keys((two.layers as Record<string, unknown>[])[0]!).sort(), [...SPORE_LAYER_STATE].sort(), "a second map's keys");
  assert.ok(!("layers" in new Fungus(arena()).saveState()), "one map: no layers, the shape as it was");
});

test("the tree's check refuses a cycle, a level out of reach and a need that names no level (ja-52ui)", () => {
  const up = (id: string, needs: { id: string; level: number }[][]): Upgrade => ({
    id,
    kind: "spread",
    name: id,
    blurb: "",
    steps: ["none", ...needs.map((_, k) => `level ${k + 1}`)],
    needs,
  });
  assert.doesNotThrow(() => checkTree([up("a", [[]]), up("b", [[{ id: "a", level: 1 }]])]), "b after a");
  assert.throws(() => checkTree([up("a", [[{ id: "b", level: 1 }]]), up("b", [[{ id: "a", level: 1 }]])]), /can't reach/, "a cycle");
  assert.throws(() => checkTree([up("a", [[]]), up("b", [[{ id: "a", level: 2 }]])]), /no such level/, "a level that isn't there");
  assert.throws(() => checkTree([up("a", [[], [{ id: "c", level: 1 }]])]), /no such level/, "an upgrade that isn't there");
  assert.throws(() => checkTree([up("a", [[], [{ id: "a", level: 1 }]])]), /no such level/, "a level that needs its own upgrade");
  assert.throws(() => checkTree([up("a", [[]]), up("b", [[{ id: "a", level: 0 }]])]), /no such level/, "a need for level 0");
  assert.doesNotThrow(() => checkTree(UPGRADES), "the game's own table");
});

test("the tree's edges are the design note's table (docs/mutation-tree.md, ja-52ui)", () => {
  const edges = UPGRADES.flatMap((u) => u.needs.flatMap((ns, k) => ns.map((n) => `${u.id}${k + 1}<${n.id}${n.level}`)));
  assert.deepEqual(edges, [
    "infectivity2<persistence1",
    "infectivity3<evasion1",
    "knots1<mycelium1",
    "knots2<mycelium2",
    "foci1<knots1",
    "lastwalk1<infectivity2",
    "fever1<recognition1",
    "stalks1<fruiting1",
    "stalks2<fruiting2",
    "commit1<stalks1",
    "lichen1<mycelium1",
    "evasion1<persistence1",
    "evasion2<persistence2",
    "stealth2<fruiting1",
    "senses1<recognition1",
    "senses1<trails1",
    "royal1<recognition2",
    "royal2<trails2",
    "queenshift1<royal2",
    "queenshift1<species:queenTurnover1",
    "weapon1<infectivity2",
    "crown1<royal2",
    "crown1<weapon1",
  ]);
});

test("a flower becoming a patch adds room to grow but no start of its own (PRD §85)", () => {
  const e = new Evolution(GARDEN);
  e.root();
  const mass = e.mass;
  e.settle();
  assert.equal(e.patches, 2);
  assert.equal(e.mass, mass, "the seven cells' mass is the hyphae's already");
  const before = e.mass;
  e.grow(0.1);
  assert.ok(e.mass !== before, "the body grows on both patches' room");
});
