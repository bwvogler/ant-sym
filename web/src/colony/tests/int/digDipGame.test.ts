import { test } from "node:test";
import assert from "node:assert/strict";
import { DIGGING } from "../../params.ts";
import { tunnelHeading } from "../../world.ts";
import { nestLabGame } from "../../nestLab.ts";
import { nestCells } from "../../nestMetrics.ts";

// digging.dip in a game (sensed-digging.md §8, PRD §103; review of #559, S1): the pure rule is held in unit/digDip.test.ts,
// and the goldens cannot see the setting at 0, so this plays the same seed with the slant off and on and counts the dug
// tunnel cells whose heading points upward. Measured when written (150 workers, 4 minutes, seeds 1–3): 34 %, 18 %, 19 % with
// it off; 11 %, 6 %, 6 % at 60°.
// What this does not hold: any one of the three use sites (tunnel.ts aim and hug, move.ts) removed or inverted leaves
// seed 1 between 5 % and 12 %, inside the spread of seeds, so it still passes; two removed gives 12–15 %. It fails when the
// setting does nothing. int/diggingReads.test.ts holds that each site reads the setting.

const WORKERS = 150;
const MINUTES = 4;

/** Dug cells of the nest with a tunnel heading, and how many of those headings point above level. */
function headings(dip: number): { up: number; all: number } {
  const g = nestLabGame({ seed: 1, workers: WORKERS, minutes: MINUTES, colony: { digging: { ...DIGGING, dip } } });
  for (let t = 0; t < MINUTES * 60 * 30; t++) g.tick(1 / 30);
  const map = g.world.curtain!;
  let up = 0;
  let all = 0;
  for (const key of nestCells(map, g.colonies[0]!.holeCells[0]!).keys()) {
    const [x, y] = key.split(",").map(Number) as [number, number];
    const h = tunnelHeading(map, x, y);
    if (Number.isNaN(h)) continue;
    all++;
    if (Math.sin(h) < -0.26) up++; // y grows downward: more than 15° above level
  }
  return { up, all };
}

test("with the slant on, far fewer of a nest's tunnel cells are dug upward", () => {
  const off = headings(0);
  const on = headings(60);
  assert.ok(off.all > 80 && on.all > 80, `both nests are dug: ${off.all} and ${on.all} tunnel cells`);
  assert.ok(off.up / off.all > 0.15, `off, tunnels run every way: ${off.up} of ${off.all} upward`);
  assert.ok(on.up / on.all < 0.5 * (off.up / off.all), `on: ${on.up} of ${on.all} upward, against ${off.up} of ${off.all} off`);
});
