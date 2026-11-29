import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { antCardView } from "../antCardView.ts";

test("in play the card of an ant the fungus is not in shows nothing of its insides or its choices", () => {
  const v = antCardView(false, false);
  assert.deepEqual([v.internals, v.provenance, v.situation, v.fungal], [false, false, false, false]);
  assert.match(v.note ?? "", /Not one of your hosts/);
});

test("in play a host's card shows what it perceives and what the fungus does, not where the choices came from", () => {
  const v = antCardView(true, false);
  assert.deepEqual([v.internals, v.provenance, v.situation, v.fungal, v.note], [false, false, true, true, null]);
});

test("with the Lab open the card shows everything, host or not", () => {
  for (const host of [true, false]) {
    const v = antCardView(host, true);
    assert.deepEqual([v.internals, v.provenance, v.situation, v.fungal, v.note], [true, true, true, true, null]);
  }
});

test("the page gives the card its full view only while the Lab is open (the line the pure test cannot reach; review of #457, S2)", () => {
  const app = readFileSync(new URL("../../ColonyApp.tsx", import.meta.url), "utf8");
  assert.match(app, /const lab = useLab\(\) !== null;/);
  assert.match(app, /<AntCard[\s\S]*?full=\{lab\}[\s\S]*?\/>/);
});
