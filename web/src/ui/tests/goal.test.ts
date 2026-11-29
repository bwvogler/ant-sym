import assert from "node:assert/strict";
import { test } from "node:test";
import { chapterOf, type ChapterState } from "../../colony/index.ts";
import { FurthestChapter, goalWords, heldGoal } from "../goal.ts";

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
