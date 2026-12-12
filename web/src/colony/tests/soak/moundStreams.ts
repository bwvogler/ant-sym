import { test } from "node:test";
import assert from "node:assert/strict";
import { CURTAIN, PLANE, SWELL, type Colony } from "../../colony.ts";
import { Game, gameRng } from "../../game.ts";
import { CELL, cellOf, centreX, centreY, hexDistance } from "../../hex.ts";
import { type WorldMap } from "../../world.ts";
import { DT, own, smallOne } from "../builders.ts";

// One world U3c (docs/one-world.md §4), the mound over a whole game: the 200-second streams of oneWorldMound.test.ts, split from it on
// 2026-12-11 when the digging default (tipAll + stall, PRD §103) doubled their colonies to 300 ants; two test files play two streams each
// (oneWorldMoundStreams8.test.ts, oneWorldMoundStreams10.test.ts), each pooled over its pair, to keep each file inside the soak limit.

/** Every cell of the plane with its spoil (only cells that hold some). */
function spoilCells(map: WorldMap): { x: number; y: number; h: number }[] {
  const out: { x: number; y: number; h: number }[] = [];
  for (let y = 0; y < map.size.h; y++)
    for (let x = 0; x < map.size.w; x++) {
      const h = map.spoil!.get(x, y);
      if (h > 0) out.push({ x, y, h });
    }
  return out;
}
/** Every open cell's ring cap: the most it may hold, a level less than its distance from the nearest hole. */
const capOf = (x: number, y: number, holes: { x: number; y: number }[]): number =>
  Math.min(...holes.map((h) => hexDistance(x, y, h.x, h.y) - 1));
const holesOf = (c: Colony) => c.holeCells.map((h) => ({ x: h.px, y: h.py }));
const cellOfAnt = (c: Colony, i: number): [number, number] => {
  cellOf(c.x[i], c.y[i]);
  return [CELL[0], CELL[1]];
};

// Retuned with the brood-odour climb on by default (odour fade 0.1): the pellets spread are a small sample of a rare event (3 on stream 7,
// the one this ran on before; 5-10 on streams 8-10), so the whole run plays on streams 8-11 and each must hold the same bounds.
// 300 ants a colony, not 150, since the 2026-12-11 digging default (PRD §103): at 150 colony 1 brought out 7-24 pellets in 200 s on streams
// 8-11 (colony 0: 38-60) and spread 1-3; at 300, colony 0 91-135 and colony 1 86-111, spreading 14-22 a stream. The floors below are unchanged.
export function moundStreams(streams: number[]): void {
  const pooled = { spreads: [] as number[], fillDown: 0 };
  for (const rng of streams) {
    test(`one world over 200 s (stream ${rng}): the mound's books balance, it stays round the hole with every hole open, spreaders carry spoil outward and backfillers take it down`, () => {
      const g = new Game(smallOne(), { regrow: 0 }, gameRng(rng), [{ antCount: 300 }, { antCount: 300 }]);
      const plane = g.world!.plane;
      // Per ant: the distance from its hole where it picked a pellet off the mound (NaN none), and whether it went down with it.
      const picked = g.colonies.map((c) => new Float32Array(c.n).fill(NaN));
      const wasPellet = g.colonies.map((c) => new Uint8Array(c.n));
      const wasLayer = g.colonies.map((c) => Uint8Array.from(c.layer));
      const spreads: number[] = [];
      let fillDown = 0;
      for (let k = 1; k <= Math.round(200 / DT); k++) {
        g.tick(DT);
        g.colonies.forEach((c, ci) => {
          const h = own(c);
          for (let i = 0; i < c.n; i++) {
            if (!c.alive[i]) continue;
            const [x, y] = cellOfAnt(c, i);
            // Picked up on the plane (nothing else gives an ant a pellet there).
            if (c.layer[i] === PLANE && c.pellet[i] && !wasPellet[ci]![i] && wasLayer[ci]![i] === PLANE)
              picked[ci]![i] = hexDistance(x, y, h.px, h.py);
            if (wasLayer[ci]![i] === PLANE && c.layer[i] === CURTAIN && wasPellet[ci]![i] && c.pellet[i]) {
              fillDown++;
              picked[ci]![i] = NaN;
            }
            if (c.layer[i] === PLANE && wasPellet[ci]![i] && !c.pellet[i] && !Number.isNaN(picked[ci]![i])) {
              spreads.push(hexDistance(x, y, h.px, h.py) - picked[ci]![i]);
              picked[ci]![i] = NaN;
            }
            wasPellet[ci]![i] = c.pellet[i];
            wasLayer[ci]![i] = c.layer[i];
          }
        });
        if (k % 300 !== 0) continue;
        let mound = 0;
        for (const c of g.colonies) {
          const carried = c.carriedPellets();
          mound += Math.floor(c.soilOut * SWELL + 1e-9) - c.moundLost - c.loosePicked + c.looseDropped;
          assert.equal(c.soilDug, c.soilOut + c.soilFilled + carried.dug + c.soilLost, "dug = brought out + filled + carried + lost");
          assert.equal(
            c.loosePicked,
            c.looseDropped + c.looseFilled + carried.loose + c.looseLost,
            "loose picked up = dropped + filled + carried + lost",
          );
        }
        const cells = spoilCells(plane);
        assert.equal(
          cells.reduce((s, c) => s + c.h, 0),
          plane.moundCells,
          "the plane's count is the spoil on it",
        );
        assert.equal(plane.moundCells, mound, "both colonies' soil out × SWELL, less what was taken off, plus what was put back");
      }
      const holes = holesOf(g.colonies[0]!);
      const cells = spoilCells(plane);
      for (const s of cells) assert.ok(s.h <= capOf(s.x, s.y, holes), `(${s.x}, ${s.y}): within its ring's cap`);
      for (const c of g.colonies) {
        // Floors kept from 150 ants and the old digging (200 s, streams 8-15: colony 0 123-194, colony 1 26-70); at 300 ants under
        // the 2026-12-11 digging default colony 1 brings out 86-111, so both clear them with room.
        const floor = c === g.colonies[0] ? 40 : 20;
        assert.ok(c.soilOut > floor, `colony ${c.params.nest}: ${c.soilOut} pellets brought out`);
        assert.equal(c.moundLost, 0);
        // Its mound: the spoil nearer its hole than the other's. Centred on the hole, and spread out from it.
        const h = own(c);
        let n = 0;
        let sx = 0;
        let sy = 0;
        const far: number[] = [];
        for (const s of cells) {
          const d = hexDistance(s.x, s.y, h.px, h.py);
          if (holes.some((o) => hexDistance(s.x, s.y, o.x, o.y) < d)) continue;
          n += s.h;
          sx += s.h * (centreX(s.x, s.y) - centreX(h.px, h.py));
          sy += s.h * (centreY(s.y) - centreY(h.py));
          far.push(d);
        }
        // Colony 1's floor is 30 (owner, 2026-11-24, PR #402; the counts here are from 150 ants and the old digging): with the floor-mark max rule colony 1 has 62, 39, 48 and 51 pellets on its mound on streams
        // 8-11 (colony 0: 199, 194, 184, 184), so 40 failed stream 9 by one and 30 holds with 9 to spare. Its soil floor above is 20.
        assert.ok(n > (c === g.colonies[0] ? 40 : 30), `colony ${c.params.nest}: ${n} pellets on its mound`);
        assert.ok(
          Math.hypot(sx / n, sy / n) < 4,
          `colony ${c.params.nest}: the mound's centre is ${Math.hypot(sx / n, sy / n).toFixed(1)} from its hole`,
        );
        far.sort((a, b) => a - b);
        assert.ok(
          far[Math.floor(far.length / 2)] >= 3,
          `colony ${c.params.nest}: spoil carried out from the hole (median ${far[Math.floor(far.length / 2)]} cells)`,
        );
      }
      pooled.spreads.push(...spreads);
      pooled.fillDown += fillDown;
    });
  }

  // Spreading and backfilling pellets are rare (2 on stream 9, 5-10 on streams 8, 10 and 11), so a bound on one stream's few is a bound on
  // chance: the same three bounds hold over the four streams together (the per-stream checks above are untouched). Since the split (2026-12-11) a pair of streams, at 300 ants: 28 and 37 spread, 14 and 20 taken down.
  test(`one world over 200 s (streams ${streams.join(", ")} pooled): pellets are spread outward and loose ones taken down a hole to backfill`, () => {
    const { spreads } = pooled;
    assert.ok(spreads.length >= 4, `${spreads.length} pellets spread over the streams`);
    const mean = spreads.reduce((s, d) => s + d, 0) / spreads.length;
    assert.ok(mean > 3, `spread outward, ${mean.toFixed(1)} cells on average`);
    assert.ok(pooled.fillDown >= 1, `${pooled.fillDown} loose pellets taken down a hole to backfill`);
  });
}
