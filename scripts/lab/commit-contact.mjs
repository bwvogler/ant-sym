// Offline, no key: does choosing WHEN to open a held corpse (Commit, PRD §104, ja-xolq.2.2) earn anything? The skill claim is that a
// player who watches a ripe corpse and opens it while foragers are about it puts more spores on more ants than one who opens it at a
// random moment, or lets it open by itself (half the spores, at the end of the window).
//
// One seed: a one-world game with Garden landed and Commit kept; warm up, take the busiest cell outside the nest (the corpse lies where
// the traffic is), colonise it, and play the same game several times from the start with the corpse opened at a different moment:
//   control  no corpse at all (the ants that load anyway, from the landed fungus)
//   ripe     opened the first second it is ripe (latency)           the verb with no timing skill
//   last     opened by hand in the last second it is still held: all its spores, as late as auto (splits the dry-out from the waiting)
//   auto     never opened by hand: it opens itself at latency+window, with `dry` of its spores
//   random   opened at a random second of the window (RANDOM_DRAWS draws)
//   causal   opened the first second the foragers within RADIUS reach CAUSAL_AT, else at the end of the window (what a player can do)
//   oracle   opened at the second with the most ants within RADIUS (knowing the future: the upper bound on timing)
// The games are deterministic and the same until the corpse opens (nothing a held corpse does reaches an ant), so the traffic read in
// the `auto` pass is the traffic every arm would see. Outcome: the ants that carry load in the 60 s after the opening and did not in the
// control over the same seconds ("attributable ants"). A held corpse moves no ant before it opens: every arm's per-second counts match the
// `auto` pass's up to its opening (review of #504: seeds 1, 2, 7, 8). The corpse is first ripe at second 11, not 10 (300 ticks of 1/30 add
// up to just under the latency), so an opening asked for at second 10 happens at 11; every by-hand arm must open, or the script stops.
//
// Run from the repo root:  node scripts/lab/commit-contact.mjs [seeds=1-5] [ants per colony=150]
import { pathTo } from "../../web/src/colony/evolution.ts";
import { COMMIT, STRAINS } from "../../web/src/colony/fungus.ts";
import { Game, gameRng } from "../../web/src/colony/game.ts";
import { PLANE } from "../../web/src/colony/index.ts";
import { CELL, cellOf, cellKey } from "../../web/src/colony/hex.ts";
import { centreX, centreY } from "../../web/src/colony/hex.ts";
import { generateOneWorld } from "../../web/src/colony/oneWorld.ts";

const DT = 1 / 30;
const GARDEN = STRAINS.findIndex((s) => s.id === "garden");
const WARM = 150; // s of play before the corpse is laid
const AFTER = 60; // s counted after the opening
const RADIUS = 3; // world units: "foragers about the corpse"
const CAUSAL_AT = 3; // ants within RADIUS that make a player open
const RANDOM_DRAWS = 8;

const parse = (s) => {
  const out = [];
  for (const part of s.split(",")) {
    const [a, b] = part.split("-").map(Number);
    for (let k = a; k <= (b ?? a); k++) out.push(k);
  }
  return out;
};
const seeds = parse(process.argv[2] ?? "1-5");
const ants = Number(process.argv[3] ?? 150);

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
// A second is exactly 30 ticks (a `while (g.time < end)` loop runs 31: thirty additions of 1/30 fall just short of 1; review of #504, S1).
const step = (g, seconds) => {
  for (let k = 0; k < Math.round(seconds / DT); k++) g.tick(DT);
};

/** The busiest cell outside every nest by ant-seconds over a warm-up, on a game of its own. */
function busiestCell(seed) {
  const g = makeGame(seed);
  const seen = new Map();
  for (let t = 0; t < WARM; t++) {
    step(g, 1);
    for (const c of g.colonies)
      for (let i = 0; i < c.n; i++) {
        if (!c.alive[i] || c.layer[i] !== PLANE) continue;
        cellOf(c.x[i], c.y[i]);
        const k = cellKey(CELL[0], CELL[1]);
        if (
          g.colonies.some(
            (o) => o.layers?.[PLANE]?.nest && Math.hypot(c.x[i] - o.layers[PLANE].nest.x, c.y[i] - o.layers[PLANE].nest.y) < 8,
          )
        )
          continue;
        const e = seen.get(k) ?? { n: 0, x: CELL[0], y: CELL[1] };
        e.n++;
        seen.set(k, e);
      }
  }
  let best = null;
  for (const e of seen.values()) if (!best || e.n > best.n) best = e;
  return best;
}

const near = (g, wx, wy) => {
  let n = 0;
  for (const c of g.colonies)
    for (let i = 0; i < c.n; i++) if (c.alive[i] && c.layer[i] === PLANE && Math.hypot(c.x[i] - wx, c.y[i] - wy) <= RADIUS) n++;
  return n;
};
const loaded = (g) => {
  const s = new Set();
  g.colonies.forEach((c, k) => {
    for (let i = 0; i < c.n; i++) if (c.alive[i] && c.load[i] > 0) s.add(k * 1e6 + i);
  });
  return s;
};

/**
 * Play one arm: warm up, lay the corpse (unless `cell` is null), and open it at `openAt(t, count)` (t seconds since it was laid, count the
 * foragers about it now) or never by hand. Returns what was seen each second and the ants loaded in the AFTER seconds from `from` on.
 */
function arm(seed, cell, openAt, window) {
  const g = makeGame(seed);
  step(g, WARM);
  const wx = cell ? centreX(cell.x, cell.y) : 0;
  const wy = cell ? centreY(cell.y) : 0;
  if (cell) g.fungus.colonise(PLANE, cell.x, cell.y);
  const counts = [];
  let opened = null;
  const ever = new Map(); // second -> Set of loaded ants
  for (let t = 1; t <= COMMIT.latency + COMMIT.window + AFTER + 1; t++) {
    step(g, 1);
    const count = cell ? near(g, wx, wy) : 0;
    counts[t] = count;
    if (cell && opened === null && t >= COMMIT.latency && openAt && openAt(t, count) && g.fungus.open(PLANE, cell.x, cell.y)) opened = t;
    ever.set(t, loaded(g));
  }
  // an arm that never opened by hand opens itself at the end of the window
  const from = opened ?? COMMIT.latency + COMMIT.window;
  return { g, counts, opened: opened ?? null, from, ever, cell };
}

const attributable = (a, control) => {
  const mine = new Set();
  const theirs = new Set();
  for (let t = a.from; t < a.from + AFTER; t++) {
    for (const x of a.ever.get(t) ?? []) mine.add(x);
    for (const x of control.ever.get(t) ?? []) theirs.add(x);
  }
  let n = 0;
  for (const x of mine) if (!theirs.has(x)) n++;
  return n;
};

const rng = (seed) => {
  let s = seed >>> 0 || 1;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32;
};

const rows = [];
for (const seed of seeds) {
  const cell = busiestCell(seed);
  const control = arm(seed, null, null);
  const auto = arm(seed, cell, null);
  // the traffic every arm sees up to its opening: the auto pass held the corpse until the window ended
  const lo = COMMIT.latency;
  const hi = COMMIT.latency + COMMIT.window - 1;
  let peak = lo;
  for (let t = lo; t <= hi; t++) if (auto.counts[t] > auto.counts[peak]) peak = t;
  const r = rng(seed);
  const randoms = [];
  for (let d = 0; d < RANDOM_DRAWS; d++) randoms.push(lo + Math.floor(r() * (hi - lo + 1)));
  let causalAt = null;
  const run = (open, name) => {
    const a = arm(seed, cell, open);
    // a refused opening would be scored as `auto` without a word (review of #504, S1): stop instead
    if (a.opened === null) throw new Error(`seed ${seed}: the ${name} arm never opened by hand`);
    if (name === "causal") causalAt = a.opened;
    return attributable(a, control);
  };
  const result = {
    seed,
    traffic: auto.counts.slice(lo, hi + 1).reduce((a, b) => a + b, 0) / (hi - lo + 1),
    peakCount: auto.counts[peak],
    auto: attributable(auto, control),
    ripe: run((t) => t >= lo, "ripe"),
    last: run((t) => t >= hi, "last"),
    random: randoms.map((at) => run((t) => t >= at, "random")),
    causal: run((t, n) => n >= CAUSAL_AT || t >= hi, "causal"),
    oracle: run((t) => t >= peak, "oracle"),
  };
  rows.push(result);
  const m = result.random.reduce((a, b) => a + b, 0) / result.random.length;
  console.log(
    `seed ${seed}: traffic ${result.traffic.toFixed(1)} ants (peak ${result.peakCount} at +${peak}s)  attributable ants: auto ${result.auto}, ripe ${result.ripe}, last ${result.last}, random ${m.toFixed(1)} (${Math.min(...result.random)}-${Math.max(...result.random)}), causal ${result.causal} (opened at +${causalAt}s), oracle ${result.oracle}`,
  );
}

const mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
const rm = rows.map((r) => mean(r.random));
const line = (name, f) => {
  const d = rows.map(f);
  console.log(
    `${name}: mean ${mean(d).toFixed(1)}, per seed [${d.map((x) => x.toFixed(1)).join(", ")}], wins ${d.filter((x) => x > 0).length}, ties ${d.filter((x) => x === 0).length}, losses ${d.filter((x) => x < 0).length} of ${d.length}, worst ${Math.min(...d).toFixed(1)}`,
  );
};
console.log(
  `\nmean over ${rows.length} seeds: auto ${mean(rows.map((r) => r.auto)).toFixed(1)}, ripe ${mean(rows.map((r) => r.ripe)).toFixed(1)}, last ${mean(rows.map((r) => r.last)).toFixed(1)}, random ${mean(rm).toFixed(1)}, causal ${mean(rows.map((r) => r.causal)).toFixed(1)}, oracle ${mean(rows.map((r) => r.oracle)).toFixed(1)}`,
);
line("ripe - auto", (r) => r.ripe - r.auto);
line("last - auto (the dry-out alone)", (r) => r.last - r.auto);
line("ripe - last (the waiting alone)", (r) => r.ripe - r.last);
line("oracle - ripe", (r) => r.oracle - r.ripe);
line("oracle - random", (r, i) => r.oracle - rm[i]);
line("causal - random", (r, i) => r.causal - rm[i]);
line("causal - ripe", (r) => r.causal - r.ripe);
