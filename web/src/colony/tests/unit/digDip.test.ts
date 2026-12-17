import { test } from "node:test";
import assert from "node:assert/strict";
import { DIR_ANGLE } from "../../hex.ts";
import { angleDiff, descend, upward } from "../../grid.ts";
import { DIGGING } from "../../params.ts";

// digging.dip (sensed-digging.md §8, PRD §103): a tunnel's heading turned toward a downward slant by gravity. These hold
// the pure rule; the lab measures what it does to a nest. Down is +y, so a heading's sine is how steeply it descends.
// Mutations checked when written, each failing a test here: the turn not capped; the slant taken on the far side; a
// heading steeper than the slant pulled back up to it; way 0 or 3 (level) counted as upward.

const deg = (d: number) => (d * Math.PI) / 180;
const near = (a: number, b: number, what: string) => assert.ok(Math.abs(angleDiff(a, b)) < 1e-9, `${what}: ${a} against ${b}`);

test("the default leaves a tunnel's heading alone (dip 0 is off)", () => {
  assert.equal(DIGGING.dip, 0);
  for (const a of [0, 1, 2.5, -1, 4]) assert.equal(descend(a, 0, 0.35), a);
});

test("a level heading turns down by at most the turn a cell, on the side it already leans", () => {
  near(descend(0, 45, 0.35), 0.35, "level, heading right: down and right");
  near(descend(Math.PI, 45, 0.35), Math.PI - 0.35, "level, heading left: down and left");
  near(descend(deg(30), 45, 0.35), deg(45), "within a turn of the slant: at the slant, not past it");
  near(descend(deg(150), 45, 0.35), deg(135), "the same on the left");
});

test("an upward heading comes round through level to the slant, cell by cell", () => {
  let a = deg(-60);
  for (let k = 0; k < 20; k++) a = descend(a, 45, 0.35);
  near(a, deg(45), "up and right ends down and right");
  a = deg(-120);
  for (let k = 0; k < 20; k++) a = descend(a, 45, 0.35);
  near(a, deg(135), "up and left ends down and left");
  near(descend(deg(-60), 45, 0.35), deg(-60) + 0.35, "one cell: one turn");
});

test("a heading at the slant or steeper is kept: shafts may run steeper than the slant", () => {
  for (const d of [45, 60, 90, 120, 135]) assert.equal(descend(deg(d), 45, 0.35), deg(d));
});

test("upward ways are the two above level; level and downward ways are not", () => {
  assert.deepEqual(
    DIR_ANGLE.map((_, d) => upward(d)),
    [false, false, false, false, true, true],
  );
});
