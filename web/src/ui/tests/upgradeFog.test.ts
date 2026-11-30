import { test } from "node:test";
import assert from "node:assert/strict";
import { UPGRADES, unmet } from "../../colony/index.ts";
import { revealedTo, shown } from "../upgradeFog.ts";
import { ANTS_TIP, FREE_TIP, MUTATION_TIP } from "../upgradeText.ts";

const none = Object.fromEntries(UPGRADES.map((u) => [u.id, 0]));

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
    assert.doesNotMatch(tip, /odour weapon|crown|royal|knots|stalks|senses|recognition|trails/i);
});
