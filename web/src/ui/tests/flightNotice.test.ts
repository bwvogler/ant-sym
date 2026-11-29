import assert from "node:assert/strict";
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
