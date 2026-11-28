// Offline, no key (ja-zg1u.6, S4, PRD §91): the borderline-pair hysteresis assay of the learned foe. Two colonies of ants sit in contact (one of each to a cell,
// as scripts/lab/recognition-bench.mjs lays them) and the fight rule runs on them (battle.ts resolveFights, with a death rate too small to kill anyone, so
// the colonies keep their numbers and what is read is who counts whom as an enemy). Odours sit at band centres, so the judged gap is exactly
// sqrt(sum of squared band offsets) / 10 and the fight is the game's own rule.
//   NEVER  : the pair is brought together at gap G (colony B's odour at band offsets `m` from A's) and never fought before.
//   FOUGHT : the pair first meets at a gap well past the tolerance (offsets 3,3,2,2: gap 0.51) for FIGHT seconds, so each ant learns the other colony's band as
//            its foe, then B's odour moves to the same G (the nests drifting together, the fungus blending them: some way the gap closes), and the same
//            fight rule runs for TEST seconds (after `wait` seconds of nothing, the foe fading).
// Read: the share of ants (both colonies) that count the others as enemies (enemies >= ENEMY) at the end of TEST, and the learned foe's effect: where FOUGHT is
// hostile and NEVER is at peace is hysteresis.
// Usage, from the repo root: node scripts/lab/foe-hysteresis.mjs [--memory 300] [--wait 0,60,300,900] [--shrink 0.15] [--radius 0.25]
import {
  CELL,
  CountGrid,
  Colony,
  ENEMY,
  Recognition,
  TOLERANCE,
  decayFoe,
  cellOf,
  centreX,
  centreY,
  mulberry32,
  occupancy,
  resolveFights,
  worldFromArrays,
} from "../../web/src/colony/index.ts";

const arg = (name, dflt) => {
  const i = process.argv.indexOf("--" + name);
  return i < 0 ? dflt : process.argv[i + 1];
};
const MEMORY = Number(arg("memory", 300));
const WAITS = String(arg("wait", "0,60,300,900")).split(",").map(Number);
const SHRINK = arg("shrink", undefined);
const RADIUS = arg("radius", undefined);
const K = 4;
const N = 200; // ants a colony
const FIGHT = 3; // seconds of the first meeting
const TEST = 3; // seconds of the test
const DT = 0.1;
const OLD = [3, 3, 2, 2]; // band offsets of B from A at the first meeting: gap 0.51
const A = [2, 2, 2, 2]; // band index of colony A (centre 0.25)... plus offsets below
const map = worldFromArrays({ w: 128, h: 96 }, [
  { x: 8, y: 48, r: 2 },
  { x: 120, y: 48, r: 2 },
]);
const centre = (band) => (band + 0.5) / 10;
const odourOf = (offsets) => offsets.map((m, k) => centre((A[k] ?? 2) + m)); // B's bands: A's plus the offsets
const aOdour = A.map(centre);

function build(foeMemory) {
  const cs = [];
  for (let k = 0; k < 2; k++) {
    const c = new Colony(
      map,
      { antCount: N, maxAnts: N, nest: k, odour: k === 0 ? aOdour : odourOf(OLD), odourAxes: K, ...(foeMemory > 0 ? { foeMemory } : {}) },
      mulberry32(7 + k),
    );
    for (let a = 0; a < c.n; a++) {
      const slot = a * 2 + k;
      const x = 10 + (slot % 40);
      const y = 10 + Math.floor(slot / 40);
      c.alive[a] = 1;
      c.x[a] = centreX(x, y);
      c.y[a] = centreY(y);
    }
    cs.push(c);
  }
  return cs;
}
const setOdour = (c, vec) => {
  for (let a = 0; a < c.n; a++) for (let k = 0; k < K; k++) c.odour[a * K + k] = vec[k];
  for (let k = 0; k < K; k++) c.nestVec[k] = vec[k];
};
const params = {};
if (SHRINK !== undefined) params.foeShrink = Number(SHRINK);
if (RADIUS !== undefined) params.foeRadius = Number(RADIUS);
const run = (cs, seconds, rec, rng) => {
  const grids = cs.map(() => new CountGrid());
  for (let t = 0; t < seconds; t += DT) {
    cs.forEach((c, k) => occupancy(c, grids[k]));
    rec.build(cs);
    resolveFights(cs, grids, DT, rng, { rate: 1e-12, alarm: 0 }, rec);
    for (const c of cs) decayFoe(c, DT);
  }
};
const hostile = (cs, rec) => {
  rec.build(cs);
  let n = 0;
  let h = 0;
  for (const c of cs)
    for (let a = 0; a < c.n; a++) {
      rec.look(c.odour, a * K, rec.params.tolerance, c.odourW, c.foeVec, a * K, c.foeStr ? c.foeStr[a] : 0);
      cellOf(c.x[a], c.y[a]);
      n++;
      if (rec.around(CELL[0], CELL[1], map) >= ENEMY) h++;
    }
  return h / n;
};

// every integer offset vector (non-increasing, to count a shape once) with a gap of 0.20 to 0.45
const shapes = [];
for (let a = 0; a <= 5; a++)
  for (let b = 0; b <= a; b++)
    for (let c = 0; c <= b; c++)
      for (let d = 0; d <= c; d++) {
        const S = a * a + b * b + c * c + d * d;
        if (S >= 4 && S <= 20) shapes.push({ m: [a, b, c, d], S });
      }
shapes.sort((x, y) => x.S - y.S);
const bySum = new Map();
for (const s of shapes) (bySum.get(s.S) ?? bySum.set(s.S, []).get(s.S)).push(s.m);

const rng = mulberry32(5);
console.log(
  `learned foe, borderline pair (tolerance ${TOLERANCE}; memory ${MEMORY} s half-life; ${N}+${N} ants in contact; fight ${FIGHT} s at gap 0.51, then B moves to the gap; share of ants counting the others as enemies)`,
);
console.log(
  "gap | shape (band offsets) | never met | fought, wait 0 s | " +
    WAITS.slice(1)
      .map((w) => `wait ${w} s`)
      .join(" | "),
);
for (const [S, list] of bySum) {
  for (const m of list) {
    const row = [];
    // NEVER
    {
      const cs = build(MEMORY);
      const rec = new Recognition({ odourAxes: K, foeMemory: MEMORY, ...params });
      setOdour(cs[0], aOdour);
      setOdour(cs[1], odourOf(m));
      run(cs, TEST, rec, rng);
      row.push(hostile(cs, rec));
    }
    // FOUGHT, after each wait
    for (const wait of WAITS) {
      const cs = build(MEMORY);
      const rec = new Recognition({ odourAxes: K, foeMemory: MEMORY, ...params });
      run(cs, FIGHT, rec, rng); // learn
      setOdour(cs[1], odourOf(m)); // the gap closes
      for (const c of cs) {
        for (let t = 0; t < wait; t += 1) decayFoe(c, 1);
      }
      run(cs, TEST, rec, rng);
      row.push(hostile(cs, rec));
    }
    console.log(`${(Math.sqrt(S) / 10).toFixed(3)} | ${m.join(",")} | ${row.map((x) => x.toFixed(2)).join(" | ")}`);
  }
}

// ——— the cascade check: a triangle (--triangle) ———
// A and B are strangers (gap 0.41); C is kin of B (gap 0.346, inside the tolerance) and sits 0.10 from A, so a foe template on A reaches C and lowers B's tolerance
// toward C below the gap. B's ants meet A and C all through phase 2 (A keeps B's foe fresh); then A goes away (phase 3) and only B and C stay in contact. Read: the
// share of B's ants that count C as an enemy, over time. The guard is that B's ants learn only from a plain stranger: C is kin of B, so C is never learned, and B's
// hostility to C lives only as long as A's contact feeds the foe (phase 2) plus the memory's tail.
if (process.argv.includes("--triangle")) {
  const off = (m) => odourOf(m);
  const cA = aOdour;
  const cB = A.map((_, k) => centre(A[k] + [3, 2, 2, 0][k]));
  const cC = A.map((_, k) => centre(A[k] + [1, 0, 0, 0][k]));
  const mk = (odour, nest, n, foeMemory) => {
    const c = new Colony(
      map,
      { antCount: n, maxAnts: n, nest, odour, odourAxes: K, ...(foeMemory > 0 ? { foeMemory } : {}) },
      mulberry32(11 + nest),
    );
    for (let a = 0; a < c.n; a++) {
      const slot = a * 3 + nest;
      c.alive[a] = 1;
      c.x[a] = centreX(10 + (slot % 40), 10 + Math.floor(slot / 40));
      c.y[a] = centreY(10 + (slot % 40), 10 + Math.floor(slot / 40));
    }
    return c;
  };
  void off;
  const dist4 = (u, v) => Math.sqrt(u.reduce((s, x, k) => s + (x - v[k]) ** 2, 0));
  console.log(
    `\ntriangle: gap A-B ${dist4(cA, cB).toFixed(3)}, B-C ${dist4(cB, cC).toFixed(3)} (kin of B), A-C ${dist4(cA, cC).toFixed(3)}; memory ${MEMORY} s half-life`,
  );
  console.log("seconds | phase | B's ants counting C as enemies | B's ants holding a foe | their mean strength");
  const a = mk(cA, 0, 100, MEMORY);
  const b = mk(cB, 1, 100, MEMORY);
  const c = mk(cC, 2, 100, MEMORY);
  const rec = new Recognition({ odourAxes: K, foeMemory: MEMORY, ...params });
  const bVsC = () => {
    const only = [b, c];
    rec.build(only);
    let h = 0;
    for (let i = 0; i < b.n; i++) {
      rec.look(b.odour, i * K, rec.params.tolerance, b.odourW, b.foeVec, i * K, b.foeStr[i]);
      cellOf(b.x[i], b.y[i]);
      if (rec.around(CELL[0], CELL[1], map) >= ENEMY) h++;
    }
    return h / b.n;
  };
  const armed = () => b.foeStr.reduce((s, v) => s + (v > 0 ? 1 : 0), 0) / b.n;
  let t = 0;
  const report = (phase) =>
    console.log(
      `${t.toFixed(0)} | ${phase} | ${bVsC().toFixed(2)} | ${armed().toFixed(2)} | ${(b.foeStr.reduce((x, v) => x + v, 0) / b.n).toFixed(3)}`,
    );
  report("before");
  run([a, b], 3, rec, rng); // A and B meet: B's ants learn A
  t += 3;
  report("A-B met");
  for (let k = 0; k < 6; k++) {
    run([a, b, c], 10, rec, rng); // all three in contact; A-B keeps the foe fresh
    t += 10;
  }
  report("A, B, C in contact 60 s");
  // A leaves: only B and C in contact, the memory fades
  for (let k = 0; k < 20; k++) {
    for (let s = 0; s < 150; s += 1) {
      for (const x of [a, b, c]) decayFoe(x, 1);
    }
    run([b, c], 1, rec, rng);
    t += 150;
    report("A gone");
  }
}

// ——— the runaway check: a cluster (--cluster N) ———
// N colonies (default 8) with odours drawn as the wild world draws them (uniform on each of four axes, the O1 setting where 4-5 % of neighbour pairs are kin), all
// in contact with each other all the time (the worst case: every plain stranger keeps teaching), the fight rule running for 3,600 s. Read, per seed and over seeds
// 1-20: the colony pairs that are enemies by the plain rule, the extra kin pairs the foe makes enemies (>= 5 % of one colony's ants count the other's as enemies), and
// the colonies at war with every other colony, plain and with the foe. "Hostile" is read as in the game: an ant counts the other colony's ants as enemies.
if (process.argv.includes("--cluster")) {
  const NC = Number(arg("cluster", 8));
  const SECONDS = Number(arg("cluster-seconds", 3600));
  const per = 20;
  const RATE = Number(arg("rate", 1e-12)); // fight deaths per second (the game's is 1.5): with a real rate the ants fall and the foe's extra weight shows as ants lost
  let lostT = 0;
  const SPREAD = Number(arg("spread", 1)); // the width of the box the odours are drawn from, centred (1: the whole cube)
  let plainT = 0;
  let madeT = 0;
  let kinT = 0;
  let warPlainT = 0;
  let warFoeT = 0;
  let nT = 0;
  console.log(
    `\ncluster: ${NC} colonies of ${per} ants, all in contact, ${SECONDS} s, random odours (box width ${SPREAD}), memory ${MEMORY} s half-life`,
  );
  console.log(
    "seed | strangers | kin pairs | kin pairs made enemies by the foe | at war with every other: plain / with the foe | share of ants holding a foe",
  );
  for (let seed = 1; seed <= 20; seed++) {
    const rnd = mulberry32(1000 + seed);
    const cs = [];
    for (let j = 0; j < NC; j++) {
      const odour = Array.from({ length: K }, () => centre(Math.min(9, Math.floor((0.5 - SPREAD / 2 + rnd() * SPREAD) * 10)))); // at band centres: the judged gap is the nest gap
      const c = new Colony(
        map,
        { antCount: per, maxAnts: per, nest: j % 2, odour, odourAxes: K, ...(MEMORY > 0 ? { foeMemory: MEMORY } : {}) },
        mulberry32(seed * 7 + j),
      );
      for (let a = 0; a < per; a++) {
        const slot = a * NC + j;
        c.alive[a] = 1;
        c.x[a] = centreX(10 + (slot % 20), 10 + Math.floor(slot / 20));
        c.y[a] = centreY(10 + (slot % 20), 10 + Math.floor(slot / 20));
      }
      cs.push(c);
    }
    const rec = new Recognition({ odourAxes: K, foeMemory: MEMORY, ...params });
    const r2 = mulberry32(seed);
    const grids = cs.map(() => new CountGrid());
    for (let t = 0; t < SECONDS; t += 1) {
      cs.forEach((c, k) => occupancy(c, grids[k]));
      rec.build(cs);
      resolveFights(cs, grids, 1, r2, { rate: RATE, alarm: 0 }, rec);
      for (const c of cs) decayFoe(c, 1);
    }
    // a's ants against b's ants alone
    const share = (a, b) => {
      rec.build([cs[a], cs[b]]);
      let h = 0;
      const c = cs[a];
      for (let i = 0; i < c.n; i++) {
        rec.look(c.odour, i * K, rec.params.tolerance, c.odourW, c.foeVec, i * K, c.foeStr ? c.foeStr[i] : 0);
        cellOf(c.x[i], c.y[i]);
        if (rec.around(CELL[0], CELL[1], map) >= ENEMY) h++;
      }
      return h / c.n;
    };
    const gap = (a, b) => Math.sqrt(cs[a].nestVec.reduce((s, x, k) => s + (x - cs[b].nestVec[k]) ** 2, 0));
    let plain = 0;
    let made = 0;
    let kin = 0;
    const warPlain = new Set();
    const warFoe = new Set();
    for (let a = 0; a < NC; a++) {
      let allPlain = true;
      let allFoe = true;
      for (let b = 0; b < NC; b++) {
        if (a === b) continue;
        const stranger = gap(a, b) > TOLERANCE + 1e-6;
        const hostile = stranger || share(a, b) >= 0.05 || share(b, a) >= 0.05;
        if (!stranger) allPlain = false;
        if (!hostile) allFoe = false;
        if (b > a) {
          if (stranger) plain++;
          else {
            kin++;
            if (hostile) made++;
          }
        }
      }
      if (allPlain) warPlain.add(a);
      if (allFoe) warFoe.add(a);
    }
    const armed = cs.reduce((s, c) => s + (c.foeStr ?? []).reduce((x, v) => x + (v > 0 ? 1 : 0), 0), 0) / (NC * per);
    const lost = cs.reduce((x, c) => x + c.alive.reduce((y, v) => y + (v ? 0 : 1), 0), 0);
    lostT += lost;
    plainT += plain;
    madeT += made;
    kinT += kin;
    warPlainT += warPlain.size;
    warFoeT += warFoe.size;
    nT += NC;
    console.log(`${seed} | ${plain} | ${kin} | ${made} | ${warPlain.size} / ${warFoe.size} | ${armed.toFixed(2)} | ${lost}`);
  }
  console.log(
    `total over 20 seeds: strangers ${plainT}, kin pairs ${kinT}, made enemies by the foe ${madeT}, colonies at war with all others ${warPlainT} plain / ${warFoeT} with the foe, of ${nT}; ants lost ${lostT} of ${nT * per}`,
  );
}
