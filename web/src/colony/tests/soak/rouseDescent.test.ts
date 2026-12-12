import { test } from "node:test";
import assert from "node:assert/strict";
import { DESERT_ANT } from "../../desertAnt.ts";
import { DEFAULT_MENU, STRAINS } from "../../fungus.ts";
import { Game, gameRng } from "../../game.ts";
import { encodeLevels } from "../../levers.ts";
import { generateOneWorld } from "../../oneWorld.ts";

// Split out of rouse.test.ts (ja-k4k.15.5): three 480 s games twice over took that file to 121 s, past the soak tier's 120 s limit.

const GARDEN = STRAINS.findIndex((s) => s.id === "garden");

/** A one-world desert game with the fungus landed in the player's colony, its hosts pulling rouse at `level`, on game stream `rng`; passes the waiting ants met. */
function passes(level: number, seconds: number, rng: number): { met: number; took: boolean } {
  const g = new Game(generateOneWorld(1), { species: DESERT_ANT }, gameRng(rng), [{ antCount: 60 }]);
  g.fungus.configure({ hide: false, cull: false }, [...DEFAULT_MENU, "rouse"]);
  g.land(0, GARDEN);
  g.fungus.bindPolicy("fungus", (s) => encodeLevels({ rouse: s.task === "queen" ? 0 : level }, g.fungus.asked));
  let met = 0;
  let took = false;
  for (let k = 0; k < seconds * 30; k++) {
    g.tick(1 / 30);
    met += g.colonies[0]!.holeSeen;
    if (!took && k % 30 === 0) took = g.fungus.census(g.colonies[0]!).infected > 0;
  }
  return { met, took };
}

// Retuned with the brood-odour climb on by default (odour fade 0.1): with the odour channel running, the fungus infects only one or two hosts, and on
// most streams (1-3, 6, 7, 9, 10: also with the odour off) none of them comes down its shaft, so rouse changes nothing there (equal, never fewer). The
// property (a roused host coming down adds finders) holds where one does, so it played 480 s on streams 4 and 5 (a third, 8, was left out to keep the file under the soak limit: it shows 384 and 417), each of which must show more passes roused.
// Streams 5 and 6, not 4 and 5, since the 2026-12-11 digging default (PRD §103): whether the landing takes is a stream's luck, and under the
// new digging it takes on 5 and 6 of streams 1-10 (about 180 infected where it does), not on 4, where roused and not tie at 561 (review of #553).
// The test now checks the landing took, so a retune that moves it fails with that, not a tie.
// Streams 14 and 24 since forks and tunnel starts went to a fifth (2026-12-12, PRD §103): of streams 1-40 the landing now spreads (about 185
// infected) on those two only (on six before); they show 583 roused to 563 not, and 616 to 577. Where it infects one to three (5, 6, 8, 10
// of 1-12) roused and not tie or differ by 0.05.
for (const rng of [14, 24]) {
  test(`a roused desert host coming down its shaft counts as a finder to the ants waiting at the top: more passes than with rouse none (stream ${rng})`, () => {
    const off = passes(0, 480, rng);
    const on = passes(2, 480, rng);
    assert.ok(on.took, `stream ${rng}: the landing took (some ant infected), so there is a host to rouse`);
    assert.ok(
      on.met > off.met,
      `stream ${rng}: passes the waiting ants met over eight minutes: ${on.met.toFixed(1)} roused, ${off.met.toFixed(1)} not`,
    );
  });
}
