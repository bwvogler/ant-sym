import { readFileSync } from "node:fs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { closeLab, labTarget, openLab, toggleLab } from "../labStore.ts";
import { closeLearn, learnTarget, openLearn } from "../learn.ts";

// Lab mode's store (PRD §69.8): l toggles it at History; a "?" on the policy opens its Policy tab instead of the Codex.

test("l opens the Lab at History and closes it again", () => {
  closeLab();
  toggleLab();
  assert.deepEqual(labTarget(), { tab: "history" });
  toggleLab();
  assert.equal(labTarget(), null);
});

test("a “?” on the policy opens the Lab's Policy tab at its section, and closes the Codex that would cover it", () => {
  closeLab();
  openLearn({ tab: "guide", id: "trail-food" });
  openLearn({ tab: "policy", id: "fungus" });
  assert.equal(learnTarget(), null, "the Codex is closed");
  assert.deepEqual(labTarget(), { tab: "policy", id: "fungus" });
  const first = labTarget();
  openLearn({ tab: "policy", id: "fungus" });
  assert.notEqual(labTarget(), first, "pressed again: a new target, so its section opens again");
  openLearn({ tab: "nest" });
  assert.deepEqual(learnTarget(), { tab: "nest" }, "the Codex's own tabs still open the Codex");
  assert.deepEqual(labTarget(), { tab: "policy", id: "fungus" }, "and leave the Lab as it was");
  closeLearn();
  const levers = { tab: "levers" } as const;
  openLab(levers);
  openLab(levers);
  assert.deepEqual(labTarget(), { tab: "levers" });
  assert.notEqual(labTarget(), levers, "a copy each call: the same target opened twice still reads as a new press");
  closeLab();
});

test("the Lab's Colonies tab opens by its name, and the page lifts the fog while the Lab or the builder is open (PRD §94 D1)", () => {
  closeLab();
  openLab({ tab: "colonies" });
  assert.deepEqual(labTarget(), { tab: "colonies" });
  closeLab();
  const app = readFileSync(new URL("../../ColonyApp.tsx", import.meta.url), "utf8");
  assert.match(app, /sensed\.suspended = building \|\| lab;/, "the fog is suspended for the Lab as for the builder");
  assert.match(app, /Lab · you see everything/, "and the HUD says so");
  const bench = readFileSync(new URL("../LabBench.tsx", import.meta.url), "utf8");
  assert.match(bench, /<Colonies known=\{null\} \/>/, "the Lab's table has no fog: every colony, live");
});
