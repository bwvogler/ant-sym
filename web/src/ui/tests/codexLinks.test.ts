import assert from "node:assert/strict";
import { test } from "node:test";
import { linksHere, linkTargets, parseLinks, plain } from "../codexLinks.ts";
import { GUIDE } from "../guide.ts";

const ids = new Set(GUIDE.map((e) => e.id));
const text = (e: (typeof GUIDE)[number]) => [e.onScreen, e.realAnts, e.inGame];

test("parseLinks splits text into pieces and links, with or without words", () => {
  assert.deepEqual(parseLinks("a [[x]] b [[y-1|why]]."), [
    { text: "a " },
    { link: "x", label: null },
    { text: " b " },
    { link: "y-1", label: "why" },
    { text: "." },
  ]);
  assert.deepEqual(parseLinks("none"), [{ text: "none" }]);
  assert.deepEqual(parseLinks("[[x]]"), [{ link: "x", label: null }]);
  assert.equal(
    plain("see [[a]] and [[b|bee]]", (id) => id.toUpperCase()),
    "see A and bee",
  );
});

test("every [[id]] in the guide names a guide entry, and none names its own", () => {
  for (const e of GUIDE) {
    for (const t of linkTargets(e)) {
      assert.ok(ids.has(t), `${e.id} links to ${t}, which is not an entry`);
      assert.notEqual(t, e.id, `${e.id} links to itself`);
    }
  }
});

test("no stray brackets are left in the guide's text", () => {
  for (const e of GUIDE)
    for (const part of text(e)) assert.ok(!/\[\[|\]\]/.test(plain(part, () => "")), `${e.id} has an unmatched link mark`);
});

test("linksHere lists the entries that link to one, in guide order, and the guide is linked", () => {
  const from = linksHere(GUIDE, "food-trail").map((e) => e.id);
  assert.ok(from.length >= 2, `food-trail is linked from ${from.join(", ")}`);
  assert.deepEqual(
    from,
    GUIDE.filter((e) => from.includes(e.id)).map((e) => e.id),
  );
  assert.ok(GUIDE.filter((e) => linkTargets(e).length > 0).length >= 8, "the guide links its entries to each other");
});

test('a link with no words of its own never follows an article, which would print the title\'s capital and its own "The"', () => {
  for (const e of GUIDE)
    for (const part of text(e))
      assert.ok(!/\b[Tt]he \[\[[a-z0-9-]+\]\]/.test(part), `${e.id}: an unlabelled link after "the": give it words, [[id|words]]`);
});
