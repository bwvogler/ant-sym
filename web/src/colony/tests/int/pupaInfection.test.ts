import { test } from "node:test";
import assert from "node:assert/strict";
import { Game, gameRng, generateOneWorld } from "../../index.ts";
import { STRAINS } from "../../fungus.ts";
import { NEGLECTUS_ANT } from "../../neglectus.ts";
import { PUPA, type BroodItem } from "../../brood.ts";
import { T_PUPA } from "../../tuning/brood.ts";
import { centreX, centreY } from "../../hex.ts";

// Pupae catch the fungus (ja-gb3t.6, docs/odour-execution.md §3, PRD §97; owner, 2026-12-07): by the same rule as an ant, a pupa killed by it
// sporulates where it lies, and one that hatches first is a worker carrying it. Only where `pupaInfection` is on.

const BLOOM = STRAINS.findIndex((s) => s.id === "bloom");

// The invasive garden ant sets both pupaInfection and pupaCull (neglectus.ts); these tests are the infection alone, so the cull is off in them.
const game = (on: boolean) =>
  new Game(generateOneWorld(1), { species: NEGLECTUS_ANT }, gameRng(1), [
    { antCount: 60, colony: on ? { pupaInfection: true, pupaCull: 0 } : { pupaInfection: false } },
  ]);

/** Plays g until a pupa lies in the nest (at most 200 s), and returns it. */
function firstPupa(g: Game): BroodItem {
  for (let t = 0; t < 200 * 30; t++) {
    const b = g.colonies[0]!.brood.items.find((x) => x.stage === PUPA && x.held < 0);
    if (b) return b;
    g.tick(1 / 30);
  }
  throw new Error("no pupa in 200 s");
}

/** Dusts the cells round pupa b with Bloom's spores, then plays s seconds. */
function dust(g: Game, b: BroodItem, s: number): void {
  const c = g.colonies[0]!;
  g.fungus.paint([], centreX(b.x, b.y), centreY(b.y), 2, 3, 0, BLOOM, c.home);
  for (let t = 0; t < s * 30; t++) g.tick(1 / 30);
}

test("off (every species but where it is set): pupae on spores carry nothing and none dies of it", () => {
  const g = game(false);
  dust(g, firstPupa(g), 60);
  const c = g.colonies[0]!;
  assert.ok(
    c.brood.items.every((b) => b.load === undefined),
    "no brood item has a load",
  );
  assert.equal(c.pupaeKilled, 0);
});

test("on: pupae lying on spores catch the fungus, and some die of it", () => {
  const g = game(true);
  dust(g, firstPupa(g), 60);
  const c = g.colonies[0]!;
  assert.ok(c.pupaeKilled > 0, `pupae killed: ${c.pupaeKilled}`);
  assert.ok(
    c.brood.items.some((b) => (b.load ?? 0) > 0 && b.strain === BLOOM) || c.pupaeKilled > 1,
    "a pupa carries Bloom, or several have died of it",
  );
  assert.ok(
    c.brood.items.every((b) => b.stage === PUPA || b.load === undefined),
    "only pupae carry it",
  );
});

test("a pupa the fungus kills sporulates where it lies, a strain that sporulates (Bloom)", () => {
  const g = game(true);
  const c = g.colonies[0]!;
  const b = firstPupa(g);
  const at = g.fungus.sporesOn(c.home)!.spores;
  const before = at.get(b.x, b.y);
  c.onPupaDie!({ ...b, load: 0.6, strain: BLOOM });
  assert.ok(at.get(b.x, b.y) > before, "spores on its cell");
  const garden = STRAINS.findIndex((s) => s.id === "garden");
  const after = at.get(b.x, b.y);
  c.onPupaDie!({ ...b, load: 0.6, strain: garden });
  assert.equal(at.get(b.x, b.y), after, "a strain that does not sporulate leaves nothing");
});

test("a pupa that hatches carrying the fungus is a worker carrying it", () => {
  const g = game(true);
  const c = g.colonies[0]!;
  const b = firstPupa(g);
  b.t = T_PUPA;
  b.load = 0.3;
  b.strain = BLOOM;
  const births = c.births;
  g.tick(1 / 30);
  assert.equal(c.births, births + 1, "it hatched");
  assert.ok(c.load[c.lastBorn]! > 0.25, `the new worker's load: ${c.load[c.lastBorn]}`);
  assert.equal(c.strain[c.lastBorn], BLOOM);
});

test("played to a death: the chamber counts its brood still, and the dead pupa's cell has spores (nestLife to onPupaDie)", () => {
  const g = game(true);
  const c = g.colonies[0]!;
  const b = firstPupa(g);
  const at = g.fungus.sporesOn(c.home)!.spores;
  const dead: { x: number; y: number; spores: number }[] = [];
  const hook = c.onPupaDie!;
  c.onPupaDie = (p) => {
    const before = at.get(p.x, p.y);
    hook(p);
    if ((p.load ?? 0) >= 0.05) dead.push({ x: p.x, y: p.y, spores: at.get(p.x, p.y) - before });
  };
  const eaten = c.eaten;
  dust(g, b, 60);
  assert.ok(dead.length > 0, "a pupa died of it");
  assert.ok(
    dead.every((d) => d.spores > 0),
    "each infected pupa that died put spores on its cell",
  );
  assert.ok(c.eaten > eaten, "its food left the economy");
  const ch = c.map.chambers!;
  ch.list.forEach((room, k) =>
    assert.equal(
      room.brood,
      c.brood.items.filter((x) => x.chamber === k && x.held < 0).length,
      `chamber ${k}: its brood count is its items`,
    ),
  );
});
