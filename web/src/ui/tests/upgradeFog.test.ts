import { test } from "node:test";
import assert from "node:assert/strict";
import { EVOLUTION_FLAGS, QUEEN_TURNOVER, UPGRADES, unmet } from "../../colony/index.ts";
import { levelsShown, revealedTo, rowsShown, shown } from "../upgradeFog.ts";
import { ANTS_TIP, FREE_TIP, MUTATION_TIP } from "../upgradeText.ts";

// A species that has every flag a need may name (the queen-turnover one): the whole tree can be reached.
const none: Record<string, number> = {
  ...Object.fromEntries(UPGRADES.map((u) => [u.id, 0])),
  ...Object.fromEntries(EVOLUTION_FLAGS.map((f) => [f, 1])),
};

/** Every level the fog shows at these levels, as "id:k". */
const shownSet = (levels: Record<string, number>) =>
  UPGRADES.flatMap((u) =>
    u.steps
      .slice(1)
      .map((_, j) => j + 1)
      .filter((k) => shown(levels, u.id, k))
      .map((k) => `${u.id}:${k}`),
  );

test("a fresh fungus sees its roots and nothing else (PRD §96 D1)", () => {
  assert.deepEqual(shownSet(none).sort(), [
    "fruiting:1",
    "infectivity:1",
    "mycelium:1",
    "persistence:1",
    "recognition:1",
    "stealth:1",
    "trails:1",
  ]);
  for (const late of ["weapon", "crown", "royal", "senses", "foci", "lichen"])
    assert.ok(!shownSet(none).some((s) => s.startsWith(late + ":")), late);
});

test("the shown levels are the levels held and the next one to keep, at every point of a greedy game", () => {
  const levels = { ...none };
  for (let step = 0; step < 40; step++) {
    const want = UPGRADES.flatMap((u) =>
      u.steps
        .slice(1)
        .map((_, j) => j + 1)
        .filter((k) => k <= levels[u.id]! || (k === levels[u.id]! + 1 && unmet(levels, u.id).length === 0))
        .map((k) => `${u.id}:${k}`),
    );
    assert.deepEqual(shownSet(levels), want);
    // a level to keep: the first buyable one
    const next = UPGRADES.find((u) => levels[u.id]! < u.steps.length - 1 && unmet(levels, u.id).length === 0);
    if (!next) break;
    levels[next.id]!++;
  }
  assert.ok(
    UPGRADES.every((u) => levels[u.id] === u.steps.length - 1),
    "the greedy game reaches the top, so every level is reachable through shown ones",
  );
});

test("a tooltip reads up to the held level and the next one only when it can be kept", () => {
  assert.equal(revealedTo(none, "infectivity", 3), 1, "infectivity 1 is a root: held 0, next 1");
  assert.equal(revealedTo(none, "weapon", 1), 0, "locked: nothing past the start step");
  assert.equal(revealedTo({ ...none, infectivity: 2 }, "infectivity", 3), 2, "held 2, the next (virulent) still needs evasion");
});

test("the header tips name no upgrade that is ahead", () => {
  for (const tip of [MUTATION_TIP, ANTS_TIP, FREE_TIP])
    assert.doesNotMatch(tip, /odour weapon|odour shift|crown|royal|queen|lethal|knots|stalks|foci|lichen|senses|recognition|trails/i);
});

const lastOf = (id: string) => UPGRADES.find((u) => u.id === id)!.steps.length - 1;
const ids = UPGRADES.map((u) => u.id);

test("what the tree draws: under the fog the shown levels and the rows that have one; in the Lab every level of every upgrade", () => {
  const rows = rowsShown(none, ids, lastOf, true);
  assert.deepEqual(rows.sort(), ["fruiting", "infectivity", "mycelium", "persistence", "recognition", "stealth", "trails"]);
  assert.deepEqual(levelsShown(none, "infectivity", 3, true), [1], "one level of infectivity at the start");
  assert.deepEqual(levelsShown(none, "crown", 1, true), [], "a locked upgrade has no level");
  // the Lab: no fog, whole tree
  assert.deepEqual(rowsShown(none, ids, lastOf, false), ids);
  for (const u of UPGRADES) assert.equal(levelsShown(none, u.id, lastOf(u.id), false).length, lastOf(u.id), u.id);
  // keeping a root's level shows the next one and nothing else of that upgrade
  assert.deepEqual(levelsShown({ ...none, persistence: 1 }, "persistence", 2, true), [1, 2]);
  assert.ok(rowsShown({ ...none, persistence: 1 }, ids, lastOf, true).includes("evasion"), "its dependant now has a row");
});

test("a species without a queen-turnover story never sees the queen odour shift, however far along the tree it is", () => {
  const without = { ...none, [QUEEN_TURNOVER]: 0 };
  const far = { ...without, recognition: 2, trails: 2, royal: 2 };
  assert.ok(unmet(far, "queenshift").length > 0, "its flag is missing");
  assert.ok(!shownSet(far).includes("queenshift:1"), "so it is not shown");
  const has = { ...far, [QUEEN_TURNOVER]: 1 };
  assert.deepEqual(unmet(has, "queenshift"), [], "with the flag it is only the queen's own levels that gate it");
  assert.ok(shownSet(has).includes("queenshift:1"), "and then it is shown");
});
