import { test } from "node:test";
import assert from "node:assert/strict";
import { Game } from "../../game.ts";
import { generateOneWorld } from "../../oneWorld.ts";
import { mulberry32 } from "../../world.ts";
import { ANT_STAGES, TICK_PARTS, TickProfile } from "../../tickProfile.ts";
import { hashGame } from "../saveHash.ts";

// The tick profile (ja-xsqv.1) only reads a clock: a profiled game plays as an unprofiled one, and its parts add up to the tick.

const make = () =>
  new Game(generateOneWorld(1, { plane: { size: { w: 120, h: 80 } } }), {}, mulberry32(3), [{ antCount: 40 }, { antCount: 40 }]);

test("a profiled game hashes as an unprofiled one after the same ticks", () => {
  const plain = make();
  const timed = make();
  // A clock that runs forward on every read: if anything read it to decide, the games would part.
  let t = 0;
  timed.profile = new TickProfile(() => (t += 0.25));
  for (let k = 0; k < 90; k++) {
    plain.tick(1 / 30);
    timed.tick(1 / 30);
  }
  assert.equal(hashGame(timed), hashGame(plain));
  assert.equal(timed.profile.report().ticks, 90);
});

test("the parts sum to the tick, the ant stages split the ant loop, and some ants are sampled", () => {
  const g = make();
  let t = 0;
  g.profile = new TickProfile(() => (t += 0.1));
  for (let k = 0; k < 32; k++) g.tick(1 / 30);
  const r = g.profile.report();
  const parts = TICK_PARTS.reduce((s, p) => s + r.parts[p], 0);
  assert.ok(Math.abs(parts - r.tickMs) < 1e-9, `parts ${parts} vs tick ${r.tickMs}`);
  // Under a clock that moves on every read, a pass that is timed takes time: a dropped or mis-bracketed pass or stage reads 0 (review of #449, S1).
  for (const p of TICK_PARTS) assert.ok(r.parts[p] > 0, `${p} ${r.parts[p]}`);
  for (const a of ANT_STAGES) assert.ok(r.stages[a] > 0, `${a} ${r.stages[a]}`);
  const stages = ANT_STAGES.reduce((s, a) => s + r.stages[a], 0);
  assert.ok(Math.abs(stages - r.parts.ants) < 1e-9, `stages ${stages} vs ants ${r.parts.ants}`);
  // 80 ants, one in 16 a tick, over 32 ticks: each index is sampled twice.
  assert.equal(r.sampled, 2 * 80);
});

test("with the profile taken off, the game times nothing more", () => {
  const g = make();
  let reads = 0;
  const p = new TickProfile(() => (reads++, 0));
  g.profile = p;
  g.tick(1 / 30);
  const after = reads;
  assert.ok(after > 0);
  g.profile = null;
  for (let k = 0; k < 5; k++) g.tick(1 / 30);
  assert.equal(reads, after);
});
