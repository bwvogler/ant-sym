import { test } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_CHANNELS, Pheromones, type ChannelParams } from "../../pheromone.ts";
import { nx, ny } from "../../hex.ts";
import { mulberry32, ROCK, OPEN, rockAt, worldFromArrays } from "../../world.ts";

// The scent step (pheromone.ts #stepChannel) against the plain rule it implements (PRD §95, ja-xsqv.4): a cell becomes
// (v + k (mean of its six neighbours − v)) · keep, a neighbour that is rock or off the map counting as the cell itself, rock cells
// hold nothing, and a level under 1e-6 is zero. The speed-ups (a row's stencil bounded by the scent in it; no neighbour reads at all
// where nothing diffuses) must give the same field, step after step, across chunk borders.

const W = 150;
const H = 100;

function reference(read: (x: number, y: number) => number, rock: (x: number, y: number) => boolean, k: number, keep: number): number[] {
  const out: number[] = [];
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      if (rock(x, y)) {
        out.push(0);
        continue;
      }
      const v = read(x, y);
      let sum = 0;
      for (let d = 0; d < 6; d++) {
        const tx = nx(x, y, d);
        const ty = ny(y, d);
        sum += tx < 0 || ty < 0 || tx >= W || ty >= H || rock(tx, ty) ? v : read(tx, ty);
      }
      const nv = (v + k * (sum / 6 - v)) * keep;
      out.push(nv < 1e-6 ? 0 : nv);
    }
  return out;
}

for (const diffusion of [0, 0.4]) {
  test(`the scent step is the plain rule on random ground and scent, diffusion ${diffusion}, over several steps`, () => {
    const rng = mulberry32(5);
    const rockCells = new Uint8Array(W * H);
    for (let i = 0; i < rockCells.length; i++) rockCells[i] = rng() < 0.2 ? ROCK : OPEN;
    const map = worldFromArrays({ w: W, h: H }, [], { rock: rockCells, food: new Float32Array(W * H) });
    const params: ChannelParams = { ...DEFAULT_CHANNELS.food, diffusion, evaporation: 0.3 };
    const ph = new Pheromones(map, { food: params });
    // Scent in clumps (rows of zeros between, and across the chunk borders at 64 and 128), plus lone cells.
    for (let n = 0; n < 40; n++) {
      const x = Math.floor(rng() * W);
      const y = Math.floor(rng() * H);
      if (rockAt(map, x, y) === OPEN) ph.deposit("food", x, y, 0.5 + rng() * 5);
    }
    for (let x = 60; x < 68; x++) for (let y = 62; y < 66; y++) if (rockAt(map, x, y) === OPEN) ph.deposit("food", x, y, 3);
    // Cells at the evaporation floor (review of #450, S1): a level under 1e-6 is zero, so these read 0 after the first step. Lone open cells with
    // nothing on them, in the first chunk and past its border, so the kernels' flush is held for the interior and the diffusing path alike.
    for (const [x0, y0, level] of [
      [10, 10, 1.0e-6],
      [70, 70, 5.0e-7],
    ] as const) {
      let x = x0;
      while (rockAt(map, x, y0) !== OPEN || ph.fields.food.get(x, y0) !== 0) x++;
      ph.depositCell("food", x, y0, level);
    }
    const dt = 0.05;
    const k = Math.min(0.25, diffusion * dt);
    const keep = Math.max(0, 1 - params.evaporation * dt);
    const isRock = (x: number, y: number) => rockAt(map, x, y) !== OPEN;
    for (let step = 0; step < 6; step++) {
      const want = reference((x, y) => ph.fields.food.get(x, y), isRock, k, keep);
      ph.step(dt);
      let i = 0;
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++, i++) assert.equal(ph.fields.food.get(x, y), Math.fround(want[i]!), `step ${step} cell ${x},${y}`);
    }
  });
}
