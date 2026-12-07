import assert from "node:assert/strict";
import test from "node:test";
import { LEVERS, UPGRADES } from "../../colony/index.ts";
import { levelTexts, nextLevelTip, upgradeTip, UPGRADE_IDS_WITH_WHY } from "../upgradeText.ts";
import { EDGE, GAP, place } from "../tipPosition.ts";

test("every upgrade has a 'why it matters' line, and no line is left for an upgrade that is gone", () => {
  assert.deepEqual([...UPGRADE_IDS_WITH_WHY].sort(), UPGRADES.map((u) => u.id).sort());
  for (const u of UPGRADES) assert.ok(upgradeTip(u).why.length > 40, `${u.id}: why is too short to explain anything`);
});

test("every level of every upgrade is explained, in words that carry its number or its reach", () => {
  for (const u of UPGRADES) {
    const levels = levelTexts(u);
    assert.equal(levels.length, u.steps.length, `${u.id}: one line per level`);
    levels.forEach((l, k) => {
      assert.equal(l.step, u.steps[k]);
      assert.ok(l.line.length > 15, `${u.id} level ${k} has no explanation`);
    });
  }
  // The spread levels quote the table's own values, so the text can't drift from what the game does.
  const infectivity = levelTexts(UPGRADES.find((u) => u.id === "infectivity")!);
  assert.match(infectivity[0]!.line, /12 %.*scaled by how many of the ants around carry it/);
  assert.match(infectivity[3]!.line, /30 %/);
  const persistence = levelTexts(UPGRADES.find((u) => u.id === "persistence")!);
  assert.match(persistence[0]!.line, /3 %.*about 23 s/);
  assert.match(persistence[2]!.line, /never clears it on its own/);
  const fruiting = levelTexts(UPGRADES.find((u) => u.id === "fruiting")!);
  assert.match(fruiting[0]!.line, /^0\.6 % of the mycelium's mass becomes spores/);
  assert.match(fruiting[2]!.line, /^2 % of the mycelium's mass/);
  const mycelium = levelTexts(UPGRADES.find((u) => u.id === "mycelium")!);
  // A hungry body on litter is not bounded by the capacity (PRD §93), so the lines name the form, not a limit (review of #512, S3).
  assert.match(mycelium[1]!.line, /Knots can follow/);
  assert.match(mycelium[2]!.line, /cords/);
  for (const l of mycelium) assert.doesNotMatch(l.line, /holds up to/);
  const evasion = levelTexts(UPGRADES.find((u) => u.id === "evasion")!);
  assert.match(evasion[1]!.line, /35 %/);
});

test("a reach upgrade's tooltip lists every lever it widens, each with its words, and says reach costs no tokens", () => {
  for (const u of UPGRADES.filter((x) => x.kind === "reach")) {
    const t = upgradeTip(u);
    assert.deepEqual(
      t.levers.map((l) => l.id),
      u.levers,
      `${u.id}: its levers`,
    );
    for (const l of t.levers) {
      assert.ok(l.blurb.length > 10 && l.words.length >= 2, `${l.id} is unexplained`);
      assert.equal(LEVERS.find((x) => x.id === l.id)?.name, l.name);
    }
    assert.match(t.reachNote ?? "", /costs no tokens/);
  }
  // Each lever carries its kind, so the panel colours it as every other place does (LeverName), the lethal ones in the danger colour.
  assert.deepEqual(
    upgradeTip(UPGRADES.find((u) => u.id === "weapon")!).levers.map((l) => l.kind),
    ["lethal"],
  );
  for (const u of UPGRADES) for (const l of upgradeTip(u).levers) assert.equal(l.kind, LEVERS.find((x) => x.id === l.id)?.kind, l.id);
});

test("a lethal reach upgrade reads as off or free, a graded one as none, one step or the full range", () => {
  const weapon = levelTexts(UPGRADES.find((u) => u.id === "weapon")!);
  assert.equal(weapon[0]!.step, "held off");
  assert.match(weapon[0]!.line, /runs as is/);
  assert.equal(weapon[1]!.step, "free");
  assert.match(weapon[1]!.line, /takes effect/);
  const senses = levelTexts(UPGRADES.find((u) => u.id === "senses")!);
  assert.match(senses[0]!.line, /one step/);
  assert.match(senses[1]!.line, /takes effect at any level/);
  const trails = levelTexts(UPGRADES.find((u) => u.id === "trails")!);
  assert.match(trails[0]!.line, /held at as is/);
});

test("the next level's tooltip carries its price, its meaning and what it still needs, and is absent at the top", () => {
  const u = UPGRADES.find((x) => x.id === "infectivity")!;
  const n = nextLevelTip(u, {})!;
  assert.equal(n.cost, 1);
  assert.equal(n.step, "fair");
  assert.match(n.line, /15 %/);
  assert.deepEqual(n.needs, []);
  assert.deepEqual(nextLevelTip(u, { infectivity: 1 })!.needs, ["Persistence: clears slowly"]);
  assert.equal(nextLevelTip(u, { infectivity: u.steps.length - 1 }), null);
});

test("a tooltip goes below its anchor, flips above without room, and stays inside the window", () => {
  const view = { width: 1000, height: 600 };
  const tip = { width: 288, height: 120 };
  const anchor = { left: 100, top: 100, right: 180, bottom: 120 };
  assert.deepEqual(place(anchor, tip, view), { left: 100, top: 120 + GAP, above: false });
  const low = { left: 100, top: 560, right: 180, bottom: 580 };
  const flipped = place(low, tip, view);
  assert.equal(flipped.above, true);
  assert.equal(flipped.top, 560 - GAP - 120);
  const right = place({ left: 950, top: 100, right: 990, bottom: 120 }, tip, view);
  assert.equal(right.left, 1000 - EDGE - 288);
  // Room nowhere: it is kept inside the window rather than off it.
  const tall = place({ left: 0, top: 300, right: 10, bottom: 320 }, { width: 100, height: 590 }, view);
  assert.equal(tall.top, EDGE);
});

test("the drawer's branches hold every upgrade once, Infectivity first (ja-52ui)", async () => {
  const { BRANCHES } = await import("../upgradeBranches.ts");
  const ids = BRANCHES.flatMap((b) => b.ids);
  assert.deepEqual([...ids].sort(), UPGRADES.map((u) => u.id).sort());
  assert.equal(ids[0], "infectivity", "the e2e check opens the first row's next level: Infectivity fair");
});

test("the tree's tiers, left to right: 7 roots, then 13, 9, 1 and 2 (owner 2026-11-16, ja-52ui.8; Foci and Last walk, tier-2 levels, 2026-11-25 and 28; Commit, tier 2, 2026-12-04; Fever, tier 1 after Recognition, 2026-12-06; Queen odour shift, tier 4 with Crown, 2026-12-07)", async () => {
  const { tierOf, TIER_COUNT } = await import("../upgradeBranches.ts");
  const count = new Array(TIER_COUNT).fill(0);
  for (const u of UPGRADES) for (let k = 1; k < u.steps.length; k++) count[tierOf(u.id, k)]++;
  assert.deepEqual(count, [7, 13, 9, 1, 2]);
  assert.equal(tierOf("infectivity", 1), 0, "a root");
  assert.equal(tierOf("infectivity", 3), 2, "virulent follows strong and Immune evasion: some, a tier each");
  assert.equal(tierOf("crown", 1), 4, "the last level in the game, after Queen's odour and the Odour shift");
  assert.equal(tierOf("queenshift", 1), 4, "the queen's own odour: after the queen's signal and scent levels, a species flag adds no tier");
  for (const u of UPGRADES)
    for (let k = 2; k < u.steps.length; k++)
      assert.ok(tierOf(u.id, k) > tierOf(u.id, k - 1), `${u.id}: a level sits right of the one before it`);
});
