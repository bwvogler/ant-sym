import { test } from "node:test";
import assert from "node:assert/strict";
import { Game, gameRng, generateOneWorld } from "../../index.ts";
import { STRAINS } from "../../fungus.ts";
import { NEGLECTUS_ANT } from "../../neglectus.ts";
import { GENERIC_ANT } from "../../species.ts";
import { GYNE, PUPA, type BroodItem } from "../../brood.ts";
import { PUPA_CUE, PUPA_NURSES } from "../../tuning/brood.ts";
import { pupaCullChance } from "../../nestWork.ts";

// The nurses' cull of sick pupae (ja-gb3t.6, docs/odour-execution.md §3, PRD §97; owner, 2026-12-07): by the pupa's load, worker pupae only, off unless a
// species sets it (the invasive garden ant does: Pull et al. 2018).

const BLOOM = STRAINS.findIndex((s) => s.id === "bloom");

const game = (colony: Record<string, unknown> = {}) =>
  new Game(generateOneWorld(1), { species: NEGLECTUS_ANT }, gameRng(1), [{ antCount: 60, colony }]);

/** Plays g until `n` pupae lie in the nest (at most 300 s), and returns them. */
function pupae(g: Game, n: number): BroodItem[] {
  for (let t = 0; t < 300 * 30; t++) {
    const lying = g.colonies[0]!.brood.items.filter((x) => x.stage === PUPA && x.held < 0 && x.t < 5);
    if (lying.length >= n) return lying.slice(0, n);
    g.tick(1 / 30);
  }
  throw new Error("too few pupae in 300 s");
}

test("the invasive garden ant's colony culls sick pupae and its pupae catch the fungus; the generic ant's does not", () => {
  const neglectus = new Game(generateOneWorld(1), { species: NEGLECTUS_ANT }, gameRng(1), [{ antCount: 20 }]).colonies[0]!.params;
  assert.equal(neglectus.pupaInfection, true);
  assert.ok((neglectus.pupaCull ?? 0) > 0);
  const generic = new Game(generateOneWorld(1), { species: GENERIC_ANT }, gameRng(1), [{ antCount: 20 }]).colonies[0]!.params;
  assert.ok(!generic.pupaInfection && !(generic.pupaCull ?? 0), "off everywhere else");
});

test("a worker pupa carrying the fungus is destroyed by its nurses, and sporulates nothing", () => {
  const g = game({ pupaCull: 1000 });
  const c = g.colonies[0]!;
  const [sick, clean] = pupae(g, 2) as [BroodItem, BroodItem];
  let sporulated = 0;
  c.onPupaDie = () => sporulated++;
  const eaten = c.eaten;
  sick.load = 0.4;
  sick.strain = BLOOM;
  for (let t = 0; t < 30; t++) g.tick(1 / 30);
  assert.equal(sick.fate, "culled");
  assert.ok(!c.brood.items.includes(sick), "gone from the brood");
  assert.equal(c.pupaeCulled, 1);
  assert.equal(sporulated, 0, "a destroyed pupa does not sporulate");
  assert.equal(c.pupaeKilled, 0, "and does not also die of the fungus in the same tick");
  assert.ok(c.eaten > eaten, "its food left the economy");
  assert.ok(c.brood.items.includes(clean) || clean.fate === undefined, "a pupa with no load is not culled");
  assert.equal(clean.fate, undefined);
  const ch = c.map.chambers!;
  ch.list.forEach((room, k) =>
    assert.equal(
      room.brood,
      c.brood.items.filter((x) => x.chamber === k && x.held < 0).length,
      `chamber ${k}: its brood count is its items`,
    ),
  );
});

test("below the cue nothing is culled; a queen pupa is never culled; off, nothing is", () => {
  const g = game({ pupaCull: 1000 });
  const c = g.colonies[0]!;
  const [faint, gyne] = pupae(g, 2) as [BroodItem, BroodItem];
  faint.load = PUPA_CUE / 2;
  faint.strain = BLOOM;
  gyne.caste = GYNE;
  gyne.load = 0.4;
  gyne.strain = BLOOM;
  for (let t = 0; t < 10; t++) g.tick(1 / 30);
  assert.equal(c.pupaeCulled, 0, "nothing culled: under the cue, or a queen pupa");
  assert.notEqual(gyne.fate, "culled");

  const off = game({ pupaCull: 0 });
  const [p] = pupae(off, 1) as [BroodItem];
  p.load = 0.4;
  p.strain = BLOOM;
  for (let t = 0; t < 30; t++) off.tick(1 / 30);
  assert.equal(off.colonies[0]!.pupaeCulled, 0, "pupaCull 0: no cull");
});

test("the cull's chance: by the rate, the nurses up to the cap, the load up to a full one and the time step", () => {
  const p = (rate: number, nurses: number, load: number, dt: number) => pupaCullChance(rate, nurses, load, dt);
  const one = p(1, 1, 0.4, 0.1);
  assert.ok(Math.abs(one - (1 - Math.exp(-0.04))) < 1e-12, "1 - exp(-rate × nurses × load × dt)");
  assert.ok(p(1, 2, 0.4, 0.1) > one && p(1, 3, 0.4, 0.1) > p(1, 2, 0.4, 0.1), "more nurses, more chance");
  assert.equal(p(1, PUPA_NURSES + 5, 0.4, 0.1), p(1, PUPA_NURSES, 0.4, 0.1), "no more than the cap count");
  assert.equal(p(1, 1, 3, 0.1), p(1, 1, 1, 0.1), "a load past full counts as full");
  assert.ok(p(1, 1, 0.8, 0.1) > p(1, 1, 0.4, 0.1), "a heavier load, more chance (Pull: the dose)");
  assert.ok(p(2, 1, 0.4, 0.1) > one && p(1, 1, 0.4, 0.2) > one, "a faster rate or a longer step, more chance");
  assert.equal(p(0, 3, 1, 1), 0, "rate 0: none");
});
