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
  const bench0 = readFileSync(new URL("../LabBench.tsx", import.meta.url), "utf8");
  assert.match(bench0, /you see everything/, "and the Lab's header says so, at every width");
  assert.match(
    app,
    /knownCodexStats\(loop\.stats\(\), sensed\.fogMemory\(\)\.known\)/,
    "the Codex unlocks read what the fungus has sensed, not what the Lab shows",
  );
  assert.match(app, /known: sensed\.fogMemory\(\)\.known,\n\s*\}\);/, "and so does a flight's notice");
  assert.match(app, /useNotices\(loop, affordable, jevLock, jevPhase, sensed\.fogMemory\(\)\.known, news\)/, "and an ending's");
  const bench = readFileSync(new URL("../LabBench.tsx", import.meta.url), "utf8");
  assert.match(bench, /<Colonies known=\{null\} \/>/, "the Lab's table has no fog: every colony, live");
});

test("while the fog is suspended the readouts show everything but what tells the player something reads the fungus's memory (review of #459, S1)", async () => {
  const { SensedMap } = await import("../fungusSight.ts");
  const { knownCodexStats } = await import("../fog/knownView.ts");
  const { KnownColonies } = await import("../fog/known.ts");
  const sensed = new SensedMap();
  const known = new KnownColonies<never>(() => ({}) as never);
  sensed.known = known;
  assert.equal(sensed.known, known, "the fog on: the readouts know what the fungus knows");
  sensed.suspended = true;
  assert.equal(sensed.known, null, "suspended (the Lab or the builder): the readouts show everything");
  assert.equal(sensed.fogMemory().known, known, "and the fungus's memory is still there to tell the player by");
  // A death in a colony the fungus has not met is not news while the Lab is open: the Codex's numbers come from the memory.
  const stats = { sides: [{ id: 0 }, { id: 1 }], unity: { gap: 0.5 } } as never;
  assert.equal(knownCodexStats(stats, sensed.known as never), stats, "read through `known` it would show every colony's");
  const told = knownCodexStats(stats, sensed.fogMemory().known as never) as { sides: unknown[] };
  assert.equal(told.sides.length, 0, "read through the memory it shows none of the colonies the fungus has not met");
});
