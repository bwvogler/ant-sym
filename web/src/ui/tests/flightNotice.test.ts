import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { INFECTED, type Flight } from "../../colony/index.ts";
import { toldOf } from "../flight.ts";

const flight = (mother: number, load: number) => ({ mother, load }) as Flight;

test("a queen's flight is told only when the fungus is in her or knows her colony (PRD §94)", () => {
  const knowsAmber = (k: number) => k === 1;
  assert.equal(toldOf(flight(0, 0), knowsAmber), false, "a clean queen from a colony never sensed: no word");
  assert.equal(toldOf(flight(1, 0), knowsAmber), true, "a clean queen from a known colony: told");
  assert.equal(toldOf(flight(0, INFECTED), knowsAmber), true, "the fungus in her: told, whatever her colony");
  assert.equal(
    toldOf(flight(0, 0), () => true),
    true,
    "no fog: every flight",
  );
});

test("the page filters a flight's notice through toldOf, and only the notice (review of #457, S2)", () => {
  const hook = readFileSync(new URL("../useFlight.ts", import.meta.url), "utf8");
  assert.match(hook, /if \(r\.notice && told\) pushToast/, "a notice is pushed only when told");
  assert.match(
    hook,
    /foundOnMothers\(game, jev, jev\.snapshot\(\)\.doctrines, flight, gate\.reason\),\s*toldOf\(flight, \(k\) => isKnown\(known, k\)\)/,
    "the shut pen's founding is told by toldOf",
  );
  assert.match(hook, /if \(r\.resume\)/, "and play resumes whether told or not");
});

test("useFlight hands the loop its answer to a flight, over penGate, and the dev pen is read from a ref (PRD §94, ja-77si.10)", () => {
  const hook = readFileSync(new URL("../useFlight.ts", import.meta.url), "utf8");
  assert.match(hook, /loop\.settleFlights = \(\) =>\s*settleShut\(/);
  assert.match(hook, /\(f\) => toldOf\(f, \(k\) => isKnown\(knownNow\.current, k\)\),/, "the loop's foundings are told through toldOf too");
  assert.match(hook, /penGate\(f, game\.revealed, devPenNow\.current \? null : jev\.snapshot\(\)\.lock/);
  assert.match(hook, /loop\.settleFlights = null;/, "and takes it back when the loop goes");
  const loop = readFileSync(new URL("../gameLoop.ts", import.meta.url), "utf8");
  assert.match(loop, /game\.flights\.length && \(this\.settleFlights\?\.\(\) \?\? true\)/, "an unset answer stops play, as before");
});
