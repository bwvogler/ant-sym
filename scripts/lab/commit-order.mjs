// Offline, no key: with several held corpses ripe at once, does it matter WHICH the player opens (Commit, PRD §104, ja-xolq.2.2)?
// The cooldown between openings is 20 s and a corpse opens itself, with half its spores, 30 s after it is ripe, so of three corpses
// laid together only two can be opened by hand (at +11 s and +32 s); the third dries. One seed: warm up, rank the cells outside the
// nests by ant-seconds, and lay three corpses at once, at least APART units from each other: the busiest cell, one with about a third
// of its traffic, one with about a tenth. Arms (the same game, deterministic, differing only in the openings):
//   control     no corpses
//   none        no opening by hand: all three open themselves at +40 s, dry
//   best        busy at +11 s, middle at +32 s; the quiet one dries
//   worst       quiet at +11 s, middle at +32 s; the busy one dries
//   busy-late   middle at +11 s, busy at +32 s; the quiet one dries (the same two as `best`, the other order)
// Outcome: the ants that carry load at some second from +11 s to +100 s and did not in the control over the same seconds. Every arm is
// scored over the same clock window (review of #504). A by-hand opening that is refused stops the script.
// The count ends 8 s after the second by-hand corpse runs out (12 spores at 0.2 a second: +32 to +92 s), the same in every by-hand arm.
//
// Run from the repo root:  node scripts/lab/commit-order.mjs [seeds=1-5] [ants per colony=120]
import { pathTo } from "../../web/src/colony/evolution.ts";
import { COMMIT, STRAINS } from "../../web/src/colony/fungus.ts";
import { Game, gameRng } from "../../web/src/colony/game.ts";
import { CELL, cellKey, cellOf, centreX, centreY } from "../../web/src/colony/hex.ts";
import { PLANE } from "../../web/src/colony/index.ts";
import { generateOneWorld } from "../../web/src/colony/oneWorld.ts";

const DT = 1 / 30;
const GARDEN = STRAINS.findIndex((s) => s.id === "garden");
const WARM = 150;
const END = 100; // s after the corpses are laid that the count ends
const APART = 10;
const FIRST = COMMIT.latency + 1; // the first second a corpse is ripe (300 ticks of 1/30 fall just short of the latency)
const SECOND = FIRST + COMMIT.cooldown + 1; // the cooldown ends a tick after the 20th second (the same float effect)

const parse = (s) => {
  const out = [];
  for (const part of s.split(",")) {
    const [a, b] = part.split("-").map(Number);
    for (let k = a; k <= (b ?? a); k++) out.push(k);
  }
  return out;
};
const seeds = parse(process.argv[2] ?? "1-5");
const ants = Number(process.argv[3] ?? 120);

function makeGame(seed) {
  const g = new Game(
    generateOneWorld(seed, { plane: { size: { w: 160, h: 100 } } }),
    { autoFound: false, fungus: { hyphae: true, fociGate: false } },
    gameRng(seed),
    [{ antCount: ants }, { antCount: ants }],
  );
  g.land(0, GARDEN, { evolve: true });
  const e = g.fungus.evolution;
  e.growth = 2e7;
  e.ground = 1e7;
  if (!pathTo(e.save().levels, "commit").every((x) => g.fungus.upgrade(x))) throw new Error("could not keep commit");
  return g;
}
const step = (g, seconds) => {
  for (let k = 0; k < Math.round(seconds / DT); k++) g.tick(DT);
};

/** Three cells outside the nests, APART from each other: the busiest, one near a third of its ant-seconds, one near a tenth. */
function threeCells(seed) {
  const g = makeGame(seed);
  const seen = new Map();
  for (let t = 0; t < WARM; t++) {
    step(g, 1);
    for (const c of g.colonies)
      for (let i = 0; i < c.n; i++) {
        if (!c.alive[i] || c.layer[i] !== PLANE) continue;
        if (
          g.colonies.some(
            (o) => o.layers?.[PLANE]?.nest && Math.hypot(c.x[i] - o.layers[PLANE].nest.x, c.y[i] - o.layers[PLANE].nest.y) < 8,
          )
        )
          continue;
        cellOf(c.x[i], c.y[i]);
        const k = cellKey(CELL[0], CELL[1]);
        const e = seen.get(k) ?? { n: 0, x: CELL[0], y: CELL[1] };
        e.n++;
        seen.set(k, e);
      }
  }
  const ranked = [...seen.values()].sort((a, b) => b.n - a.n);
  const far = (a, b) => Math.hypot(centreX(a.x, a.y) - centreX(b.x, b.y), centreY(a.y) - centreY(b.y)) >= APART;
  const busy = ranked[0];
  const mid = ranked.find((e) => e.n <= busy.n / 3 && far(e, busy));
  const quiet = mid && ranked.find((e) => e.n <= busy.n / 10 && far(e, busy) && far(e, mid));
  if (!mid || !quiet) throw new Error(`seed ${seed}: no three cells apart`);
  return { busy, mid, quiet };
}

const loaded = (g) => {
  const s = new Set();
  g.colonies.forEach((c, k) => {
    for (let i = 0; i < c.n; i++) if (c.alive[i] && c.load[i] > 0) s.add(k * 1e6 + i);
  });
  return s;
};

/** Play one arm: `plan` is the cells to open by hand, the first at FIRST and the second at SECOND; null lays no corpses. */
function arm(seed, cells, plan) {
  const g = makeGame(seed);
  step(g, WARM);
  if (cells) for (const c of [cells.busy, cells.mid, cells.quiet]) g.fungus.colonise(PLANE, c.x, c.y);
  const ever = new Set();
  for (let t = 1; t <= END; t++) {
    step(g, 1);
    const at = t === FIRST ? 0 : t === SECOND ? 1 : -1;
    if (plan && at >= 0 && plan[at]) {
      if (!g.fungus.open(PLANE, plan[at].x, plan[at].y)) throw new Error(`seed ${seed}: opening ${at + 1} refused at +${t}s`);
    }
    if (t >= FIRST) for (const x of loaded(g)) ever.add(x);
  }
  return ever;
}

const rows = [];
for (const seed of seeds) {
  const cells = threeCells(seed);
  const control = arm(seed, null, null);
  const score = (plan) => {
    let n = 0;
    for (const x of arm(seed, cells, plan)) if (!control.has(x)) n++;
    return n;
  };
  const r = {
    seed,
    none: score(null),
    best: score([cells.busy, cells.mid]),
    worst: score([cells.quiet, cells.mid]),
    late: score([cells.mid, cells.busy]),
  };
  rows.push(r);
  console.log(
    `seed ${seed}: ant-seconds busy ${cells.busy.n}, mid ${cells.mid.n}, quiet ${cells.quiet.n}  attributable ants: none ${r.none}, best ${r.best}, worst ${r.worst}, busy-late ${r.late}`,
  );
}

const mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
const line = (name, f) => {
  const d = rows.map(f);
  console.log(
    `${name}: mean ${mean(d).toFixed(1)}, per seed [${d.join(", ")}], wins ${d.filter((x) => x > 0).length}, ties ${d.filter((x) => x === 0).length}, losses ${d.filter((x) => x < 0).length} of ${d.length}, worst ${Math.min(...d)}`,
  );
};
console.log(
  `\nmean over ${rows.length} seeds: none ${mean(rows.map((r) => r.none)).toFixed(1)}, best ${mean(rows.map((r) => r.best)).toFixed(1)}, worst ${mean(rows.map((r) => r.worst)).toFixed(1)}, busy-late ${mean(rows.map((r) => r.late)).toFixed(1)}`,
);
line("best - worst (which corpse dries)", (r) => r.best - r.worst);
line("best - busy-late (the order of the same two)", (r) => r.best - r.late);
line("worst - none (opening the two quieter ones at all)", (r) => r.worst - r.none);
