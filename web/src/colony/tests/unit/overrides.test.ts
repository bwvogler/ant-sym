import { test } from "node:test";
import assert from "node:assert/strict";
import { withOverrides, type RunSpec } from "../../harness.ts";
import { DEFAULT_COLONY } from "../../params.ts";

// A partial group in an override keeps the group's other fields (PRD §103): before 2026-12-11 `--set colony.backfill.stallYoung=0`
// replaced `backfill` with `{ stallYoung: 0 }`, so the stall rule and every other backfill number fell to undefined.
// A value other than the default, so an override that lost to the base would show (the default changes with #553).
const flip = 1 - DEFAULT_COLONY.backfill.stallYoung;
const spec: RunSpec = { seconds: 1, colonies: [{ antCount: 1 }] } as RunSpec;

test("a partial group override keeps the group's defaults", () => {
  const c = withOverrides(spec, { colony: { backfill: { stallYoung: flip } } as never }).colonies![0]!.colony!;
  assert.deepEqual(c.backfill, { ...DEFAULT_COLONY.backfill, stallYoung: flip });
});

test("a partial group override keeps the spec's own values in that group", () => {
  const own = { seconds: 1, colonies: [{ antCount: 1, colony: { backfill: { ...DEFAULT_COLONY.backfill, stall: 30 } } }] } as RunSpec;
  const c = withOverrides(own, { colony: { backfill: { stallYoung: flip } } as never }).colonies![0]!.colony!;
  assert.equal(c.backfill!.stall, 30);
  assert.equal(c.backfill!.stallYoung, flip);
});

test("a number override and channels still merge as before, keeping a channel's own fields", () => {
  const own = { seconds: 1, colonies: [{ antCount: 1, colony: { channels: { food: { diffusion: 0.2 } } } }] } as RunSpec;
  const c = withOverrides(own, { colony: { deposit: 6, channels: { food: { evaporation: 0.5 } } } as never }).colonies![0]!.colony!;
  assert.equal(c.deposit, 6);
  assert.equal(c.channels!.food!.evaporation, 0.5);
  assert.equal(c.channels!.food!.diffusion, 0.2);
});
