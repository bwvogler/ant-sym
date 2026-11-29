import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { chapterOf, type ChapterState } from "../../colony/index.ts";
import { chapterToast, FurthestChapter, goalWords, heldGoal, readGoal } from "../goal.ts";

const state = (s: Partial<ChapterState>): ChapterState => ({
  landed: true,
  colony: "Amber",
  hosts: 0,
  share: 0,
  queenInfected: false,
  gynes: 0,
  daughters: 0,
  ...s,
});

test("the goal line keeps the furthest chapter and says when the last host is gone", () => {
  const spread = chapterOf(state({ hosts: 3, share: 0.1 }));
  const back = chapterOf(state({ hosts: 0 }));
  assert.equal(back.chapter, "host", "the game's own reading goes back to waiting for an ant");
  const held = heldGoal(back, spread);
  assert.equal(held.chapter.chapter, "spread");
  assert.equal(held.lostHost, true);
  assert.equal(held.chapter.progress, 0, "no stale percentage");
  assert.match(goalWords(held), /^3\. Spread through a quarter of the Amber colony\. No host now: wait for an ant\.$/);
});

test("a chapter further on is said as it is", () => {
  const spread = chapterOf(state({ hosts: 3, share: 0.1 }));
  const queen = chapterOf(state({ hosts: 40, share: 0.3 }));
  assert.deepEqual(heldGoal(queen, spread), { chapter: queen, lostHost: false });
  assert.equal(goalWords(heldGoal(spread, null)), "3. Spread through a quarter of the Amber colony. (40%)");
});

test("falling back below a quarter keeps the queen's chapter, without the lost-host words", () => {
  const queen = chapterOf(state({ hosts: 40, share: 0.3 }));
  const less = chapterOf(state({ hosts: 20, share: 0.2 }));
  const held = heldGoal(less, queen);
  assert.equal(held.chapter.chapter, "queen");
  assert.equal(held.lostHost, false);
});

test("FurthestChapter holds one best per game, and a new game starts afresh", () => {
  const f = new FurthestChapter();
  const a = {};
  const b = {};
  f.see(a, chapterOf(state({ hosts: 3, share: 0.1 })));
  assert.equal(f.see(a, chapterOf(state({ hosts: 0 }))).chapter.chapter, "spread");
  assert.equal(f.step(a), 3);
  assert.equal(f.see(b, chapterOf(state({ hosts: 0 }))).chapter.chapter, "host", "another game has its own");
  assert.equal(f.step(b), 2);
});

test("FurthestChapter raises its best as the game goes on, and holds it through a drop (review of #457, S1)", () => {
  const f = new FurthestChapter();
  const g = {};
  f.see(g, chapterOf(state({ landed: false })));
  f.see(g, chapterOf(state({ hosts: 0 })));
  f.see(g, chapterOf(state({ hosts: 3, share: 0.1 })));
  assert.equal(f.step(g), 3, "raised to spread");
  const held = f.see(g, chapterOf(state({ hosts: 0 })));
  assert.equal(held.chapter.step, 3, "a drop to 2 still says 3");
  assert.equal(held.lostHost, true);
});

test("a carried reading is said as it is and not remembered; the new game's first own reading floats no notice (review of #457, B1)", () => {
  const f = new FurthestChapter();
  const old = {};
  const fresh = {};
  const oldSpread = chapterOf(state({ hosts: 3, share: 0.1 }));
  readGoal(f, old, oldSpread, false);
  // The new game's loop shows the old game's stats until its first frame: carried.
  const carried = readGoal(f, fresh, oldSpread, true);
  assert.equal(carried.chapter, oldSpread);
  assert.equal(f.step(fresh), 0, "nothing remembered for the new game");
  const own = readGoal(f, fresh, chapterOf(state({ colony: "Ink", hosts: 0 })), false);
  assert.equal(goalWords(own), "2. Your spores lie by the Ink colony's hole: wait for an ant to walk through them.");
  // The notices: the old game's baseline, a carried reading, the first own reading (baseline, no toast), then a new furthest (toast).
  let seen = chapterToast(null, old, 3, false).seen;
  let r = chapterToast(seen, fresh, 3, true);
  assert.equal(r.toast, false, "carried: no notice");
  r = chapterToast(r.seen, fresh, 2, false);
  assert.equal(r.toast, false, "the new game's first own reading is its baseline");
  seen = r.seen;
  r = chapterToast(seen, fresh, 3, false);
  assert.equal(r.toast, true, "its own next chapter floats");
  assert.equal(chapterToast(r.seen, fresh, 3, false).toast, false, "the same step again: no notice");
  assert.equal(chapterToast(r.seen, fresh, 2, false).toast, false, "a drop: no notice");
});

test("a carried reading never floats a notice, even one past the old game's step (a load of a game further on; review of #457, S3)", () => {
  const old = {};
  const fresh = {};
  const seen = chapterToast(null, old, 2, false).seen;
  let r = chapterToast(seen, fresh, 2, true);
  assert.equal(r.toast, false);
  r = chapterToast(r.seen, fresh, 3, false);
  assert.equal(r.toast, false, "the loaded game's first own reading, at 3, is its baseline: no notice");
});

test("the page reads the goal and the notices through the carried flag (the lines the pure test cannot reach; review of #457, S3)", () => {
  const app = readFileSync(new URL("../../ColonyApp.tsx", import.meta.url), "utf8");
  assert.match(app, /readGoal\(FURTHEST, loop, stats\.chapter, loop\.carried\(\)\)/, "the goal line");
  assert.match(app, /const carried = loop\.carried\(\);/, "the notices");
  assert.match(app, /const own = useLoopStats\(loop, \(s\) => s !== null && !loop\.carried\(\)\);/);
  assert.match(app, /\}, \[chapter, own, loop, known\]\);/, "the notices' effect reruns when the loop's own stats arrive");
});
