import { test } from "node:test";
import assert from "node:assert/strict";
import { CHAPTERS } from "../../colony/index.ts";
import { SEEN_KEY, saveSeen } from "../codex.ts";
import {
  type Era,
  ERAS,
  PROFILE_KEY,
  WORDS_CLOSED,
  WORDS_ERA,
  eraInfo,
  eraOf,
  eraOfStep,
  loadProfile,
  nextEraLine,
  raiseEra,
  wordsOpen,
} from "../profile.ts";
import type { KeyStore } from "../storage.ts";
import { markTutorialDone } from "../tutorial.ts";

// The profile and the eras (docs/campaign.md, ja-xolq.10): a view of what a browser has earned. It never goes back, keeps the Codex's notebook and the tutorial flag where they
// were, and the chapter-to-era map is pinned here so a change of it is a decision.

function memory(broken = false) {
  const m = new Map<string, string>();
  const store: KeyStore = {
    getItem: (k) => (broken ? null : (m.get(k) ?? null)),
    setItem: (k, v) => void m.set(k, v),
    removeItem: (k) => void m.delete(k),
  };
  return { m, at: () => (broken ? null : store) };
}

test("five eras, in order, each with a name and what opens it", () => {
  assert.deepEqual(
    ERAS.map((e) => [e.n, e.name]),
    [
      [1, "Spores"],
      [2, "The host"],
      [3, "The colony"],
      [4, "The queen"],
      [5, "The wild"],
    ],
  );
  for (const e of ERAS) assert.ok(e.opens.length > 10 && eraInfo(e.n) === e);
});

test("the chapter step to era map is pinned: an era opens on the milestone that ends a chapter (first host, a quarter infected, the queen infected); the fifth is not reached by chapters", () => {
  const steps = CHAPTERS.map((_, i) => i + 1);
  assert.deepEqual(
    steps.map((s) => [CHAPTERS[s - 1], eraOfStep(s)]),
    [
      ["land", 1],
      ["host", 1], // landed, waiting for the first host: not yet the host's era
      ["spread", 2], // a host exists
      ["queen", 3], // a quarter of the colony is infected
      ["newQueen", 4], // the queen is infected
      ["daughter", 4],
      ["open", 4],
    ],
  );
  assert.ok(
    steps.every((s) => eraOfStep(s) <= 4),
    "never 5: the chapters do not reach it; a wake does (eraOf)",
  );
  assert.equal(eraOfStep(0), 1, "before any reading: the first era");
});

test("the fifth era opens on the first wild colony woken and on nothing else: no clock, no chapter (PRD §102.6)", () => {
  for (const step of CHAPTERS.map((_, i) => i + 1)) {
    assert.equal(eraOf(step, 0), eraOfStep(step), "no wake: the chapter's era, however long the game runs");
    assert.equal(eraOf(step, 1), 5, "one wake opens it from any chapter, before the queen too");
  }
  assert.equal(eraOf(0, 0), 1);
  assert.equal(eraOf(7, 3), 5);
});

test("the era only ever goes up: a new game, a fallen colony or a load reading an earlier chapter keeps the furthest", () => {
  const s = memory();
  assert.equal(loadProfile(s.at).era, 1, "a new browser starts in the first era");
  assert.equal(raiseEra(s.at, 3), 3);
  assert.equal(loadProfile(s.at).era, 3, "kept in the browser");
  assert.equal(raiseEra(s.at, 2), 3, "an earlier era does not lower it");
  assert.equal(raiseEra(s.at, 1), 3);
  assert.equal(raiseEra(s.at, 4), 4);
  assert.equal(loadProfile(s.at).era, 4);
});

test("the profile reads the Codex's notebook and the tutorial flag where they are kept, so the era and the Codex outlive each other's changes", () => {
  const s = memory();
  saveSeen(s.at, new Set(["fungus", "host"]));
  markTutorialDone(s.at());
  raiseEra(s.at, 2);
  const p = loadProfile(s.at);
  assert.deepEqual([...p.seen].sort(), ["fungus", "host"]);
  assert.equal(p.tutorialDone, true);
  assert.equal(p.era, 2);
  // the notebook forgotten (the player's reset) leaves the era; the era record does not hold the notebook
  s.m.delete(SEEN_KEY);
  assert.equal(loadProfile(s.at).seen.size, 0);
  assert.equal(loadProfile(s.at).era, 2);
  assert.deepEqual(Object.keys(JSON.parse(s.m.get(PROFILE_KEY)!)).sort(), ["era", "version"]);
});

test("a record of another version, or garbage, reads as the first era; blocked storage keeps the era for the page only", () => {
  const s = memory();
  s.m.set(PROFILE_KEY, JSON.stringify({ version: 99, era: 4 }));
  assert.equal(loadProfile(s.at).era, 1);
  s.m.set(PROFILE_KEY, "{not json");
  assert.equal(loadProfile(s.at).era, 1);
  for (const era of [0, 6, 2.5, "3", null]) {
    s.m.set(PROFILE_KEY, JSON.stringify({ version: 1, era }));
    assert.equal(loadProfile(s.at).era, 1, `era ${String(era)} is not an era`);
  }
  const blocked = memory(true);
  assert.equal(raiseEra(blocked.at, 3), 3, "the page can say it");
  assert.equal(loadProfile(blocked.at).era, 1, "but nothing remembers it past the page");
});

test("the chip's update never lowers the shown era, even when storage is blocked", () => {
  const blocked = () => null;
  let shown: Era = 1;
  const seen: Era[] = [];
  for (const step of [3, 4, 3, 2]) {
    shown = Math.max(shown, raiseEra(blocked, eraOfStep(step))) as Era;
    seen.push(shown);
  }
  assert.deepEqual(seen, [2, 3, 3, 3]);
});

test("the aim's own words open in era 4, The queen (ja-xolq.9, owner 2026-12-04)", () => {
  assert.equal(WORDS_ERA, 4);
  assert.deepEqual(
    [1, 2, 3, 4, 5].map((e) => wordsOpen(e as Era)),
    [false, false, false, true, true],
  );
  assert.match(WORDS_CLOSED, /era 4, The queen/);
  assert.deepEqual(
    [1, 2, 3, 4].map((e) => wordsOpen(e as Era, true)),
    [true, true, true, true],
    "the Lab sees all",
  );
});

test("each era but the last says what opens the next, so the wait for the fifth is a goal", () => {
  assert.match(nextEraLine(4), /era 5 \(The wild\) opens with the first wild colony woken/);
  assert.match(nextEraLine(1), /era 2 \(The host\)/);
  assert.equal(nextEraLine(5), "");
});
