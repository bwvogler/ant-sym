import { test } from "node:test";
import assert from "node:assert/strict";
import { CountGrid, occupancy, resolveFights } from "../../battle.ts";
import { Colony } from "../../colony.ts";
import { decayFoe, FOE_FLOOR, learnFoe } from "../../foe.ts";
import { CELL, cellOf, centreX, centreY, discOffsets } from "../../hex.ts";
import {
  binCentre,
  binOf,
  FOE_GAIN,
  FOE_RADIUS,
  foeBoundOk,
  hostCap,
  FOE_SHRINK,
  FOE_STRENGTH,
  foeReduction,
  foeWeight,
  Recognition,
  STRANGER_EPS,
  type RecognitionParams,
} from "../../recognition.ts";
import { enemyHeading } from "../../sense.ts";
import { ENEMY, TOLERANCE } from "../../vocab.ts";
import { mulberry32, worldFromArrays } from "../../world.ts";

// S4 of the odour space (ja-zg1u.6, docs/odour-space.md §5, PRD §91): the learned foe. Every number is design (recognition.ts FOE_*); what is tested is the
// mechanism: the cue (a fight with a plain stranger), the template, the decay, the lowered tolerance near it (never widened), and that a game without it is
// untouched. Each check is against a brute-force reading written out here, on random sequences.

const K = 4;
const map = worldFromArrays({ w: 64, h: 48 }, [
  { x: 6, y: 24, r: 2 },
  { x: 58, y: 24, r: 2 },
]);
const centre = (v: number): number => binCentre(binOf(v));
const dist = (a: ArrayLike<number>, ia: number, b: ArrayLike<number>, ib: number): number => {
  let s = 0;
  for (let k = 0; k < K; k++) s += ((a[ia + k] as number) - (b[ib + k] as number)) ** 2;
  return Math.sqrt(s);
};

function colony(nest: number, odour: number[], n: number, foeMemory?: number): Colony {
  const c = new Colony(
    map,
    { antCount: n, maxAnts: n, nest, odour, odourAxes: K, ...(foeMemory ? { foeMemory } : {}) },
    mulberry32(3 + nest),
  );
  c.alive.fill(1);
  return c;
}
function place(c: Colony, i: number, x: number, y: number): void {
  c.x[i] = centreX(x, y);
  c.y[i] = centreY(y);
}

test("foeReduction: shrink x strength x (1 - d / radius) inside the radius, nothing beyond, never negative (the foe never widens a tolerance)", () => {
  const rand = mulberry32(11);
  for (let t = 0; t < 2000; t++) {
    const d = rand() * 0.6;
    const s = rand();
    const shrink = 0.05 + rand() * 0.3;
    const radius = 0.05 + rand() * 0.5;
    const want = d < radius ? shrink * s * (1 - d / radius) : 0;
    assert.equal(foeReduction(d, s, shrink, radius), want);
    assert.ok(foeReduction(d, s, shrink, radius) >= 0);
    assert.ok(foeReduction(d, s, shrink, radius) <= shrink * s + 1e-15);
  }
  assert.equal(foeReduction(0, 0), 0, "strength 0 is no foe");
  assert.equal(foeReduction(FOE_RADIUS, 1), 0, "nothing at the radius");
  assert.equal(foeReduction(0, FOE_STRENGTH), FOE_SHRINK, "all of it on the template");
  // the floor of the tolerance: even the full pull leaves more than half a band's diagonal, so no ant is a stranger to its own band; the bound that protects hosts is foeBoundOk
  assert.ok(TOLERANCE - FOE_SHRINK > Math.sqrt(K) / 20);
  assert.ok(
    FOE_RADIUS < TOLERANCE,
    "design: the reach is under the tolerance (this alone does not protect a nestmate: foeBoundOk, hostCap, does)",
  );
});

test("look with a foe counts the strangers by a tolerance lowered near the template, against a brute-force count, on random games", () => {
  const rand = mulberry32(21);
  for (let round = 0; round < 40; round++) {
    const a = colony(0, [0.2, 0.3, 0.4, 0.5], 80);
    const b = colony(1, [0.6, 0.5, 0.4, 0.3], 80);
    const cs = [a, b];
    for (const c of cs)
      for (let i = 0; i < c.n; i++) {
        place(c, i, 20 + Math.floor(rand() * 5), 20 + Math.floor(rand() * 5));
        for (let k = 0; k < K; k++) c.odour[i * K + k] = rand();
        if (rand() < 0.2) c.calm[i] = rand();
      }
    const w = round % 3 === 0 ? [1, 0.5, 0.25, 0.8] : null;
    const params: Partial<RecognitionParams> = {
      odourAxes: K,
      foeMemory: 300,
      ...(round % 2 ? { foeShrink: 0.12, foeRadius: 0.4, foeGain: 1.5 } : {}),
    };
    const rec = new Recognition(params);
    rec.build(cs);
    const shrink = params.foeShrink ?? FOE_SHRINK;
    const radius = params.foeRadius ?? FOE_RADIUS;
    const gain = params.foeGain ?? FOE_GAIN;
    for (let q = 0; q < 12; q++) {
      const me = Float64Array.from({ length: K }, rand);
      const foe = Float64Array.from({ length: K }, rand);
      const strength = q % 4 === 0 ? 0 : rand();
      const tol = 0.2 + rand() * 0.3;
      const cx = 20 + Math.floor(rand() * 5);
      const cy = 20 + Math.floor(rand() * 5);
      rec.look(me, 0, tol, w, foe, 0, strength);
      let want = 0;
      const o = discOffsets(1)[cy & 1] as Int16Array;
      for (const c of cs)
        for (let i = 0; i < c.n; i++) {
          cellOf(c.x[i], c.y[i]);
          const dx = CELL[0] - cx;
          const dy = CELL[1] - cy;
          let near = false;
          for (let k = 0; k < o.length; k += 2) if (o[k] === dx && o[k + 1] === dy) near = true;
          if (!near) continue;
          const bc = Array.from({ length: K }, (_, k) => centre(c.odour[i * K + k] as number));
          const wd = (u: number[], v: ArrayLike<number>) =>
            Math.sqrt(u.reduce((s, x, k) => s + (w ? (w[k] as number) : 1) * (x - (v[k] as number)) ** 2, 0));
          const eff = tol - (strength > 0 ? foeReduction(wd(bc, foe), strength, shrink, radius) : 0);
          if (wd(bc, me) > eff + STRANGER_EPS)
            want += (1 - c.calm[i]) * (strength > 0 ? foeWeight(wd(bc, foe), strength, gain, radius) : 1);
        }
      const got = rec.around(cx, cy, map);
      assert.ok(Math.abs(got - want) < 1e-4, `round ${round} look ${q}: ${got} against ${want}`);
      // the same look with no foe is the plain count, and never fewer strangers than... the foe only adds strangers
      rec.look(me, 0, tol, w);
      assert.ok(rec.around(cx, cy, map) <= got + 1e-4, "the foe never makes a stranger a friend");
    }
  }
});

test("a foe near the template makes a borderline kin a stranger; one far from it, or at strength 0, changes nothing; a plain stranger stays one", () => {
  const me = [0.25, 0.25, 0.25, 0.25];
  const kin = [0.45, 0.45, 0.35, 0.25]; // band centres 0.2, 0.2, 0.1, 0 from the perceiver: a gap of 0.3
  const others = colony(1, kin, 1);
  place(others, 0, 10, 10);
  const rec = new Recognition({ odourAxes: K, foeMemory: 60 });
  const bandKin = kin.map(centre);
  const gap = dist(me, 0, bandKin, 0);
  assert.ok(gap < TOLERANCE && gap > TOLERANCE - FOE_SHRINK, `a borderline gap (${gap})`);
  rec.build([others]);
  const count = (foe: ArrayLike<number> | null, s: number): number => {
    rec.look(me, 0, TOLERANCE, null, foe, 0, s);
    return rec.around(10, 10, map);
  };
  assert.equal(count(null, 0), 0, "kin to a perceiver with no foe");
  assert.equal(count(bandKin, 0), 0, "a template at strength 0 is no foe");
  assert.equal(count(bandKin, 1), 1 + FOE_GAIN, "a template right on the kin, full strength: a stranger, counted 1 + FOE_GAIN times");
  const faint = count(bandKin, 0.01);
  assert.equal(faint, 0, "a faint one leaves the benefit of the doubt");
  const far = bandKin.map((v) => v + 0.3);
  assert.equal(count(far, 1), 0, "a template beyond the radius changes nothing");
  // a plain stranger (gap well past the tolerance) is one with or without the foe
  const stranger = colony(1, [0.9, 0.9, 0.9, 0.9], 1);
  place(stranger, 0, 10, 10);
  rec.build([stranger]);
  assert.equal(count(null, 0), 1);
  assert.equal(count(bandKin, 1), 1);
});

test("decay halves the strength every foeMemory seconds and forgets under the floor, against a closed form on random sequences", () => {
  const rand = mulberry32(5);
  for (let round = 0; round < 50; round++) {
    const half = 20 + rand() * 600;
    const c = colony(0, [0.2, 0.2, 0.2, 0.2], 6, half);
    const model = new Array<number>(c.n).fill(0);
    for (let step = 0; step < 40; step++) {
      if (rand() < 0.3) {
        const i = Math.floor(rand() * c.n);
        learnFoe(c, i, [0.55, 0.65, 0.75, 0.85]);
        model[i] = FOE_STRENGTH;
      }
      const dt = rand() * half * 0.4;
      decayFoe(c, dt);
      for (let i = 0; i < c.n; i++) {
        const v = (model[i] as number) * 2 ** (-dt / half);
        model[i] = v < FOE_FLOOR ? 0 : v;
        assert.ok(Math.abs((c.foeStr as Float32Array)[i]! - (model[i] as number)) < 1e-5, `round ${round} step ${step} ant ${i}`);
      }
    }
  }
  const c = colony(0, [0.2, 0.2, 0.2, 0.2], 2, 100);
  learnFoe(c, 0, [0.5, 0.5, 0.5, 0.5]);
  decayFoe(c, 100);
  assert.ok(Math.abs((c.foeStr as Float32Array)[0]! - 0.5) < 1e-6, "one half-life: half");
  decayFoe(c, 100 * 20);
  assert.equal((c.foeStr as Float32Array)[0], 0, "long gone");
});

test("a colony without foeMemory has no arrays and learns nothing; with it, the arrays are K floats and one strength an ant", () => {
  const off = colony(0, [0.2, 0.2, 0.2, 0.2], 5);
  assert.equal(off.foeVec, null);
  assert.equal(off.foeStr, null);
  learnFoe(off, 0, [0.5, 0.5, 0.5, 0.5]); // inert
  decayFoe(off, 10);
  const zero = colony(0, [0.2, 0.2, 0.2, 0.2], 5, 0);
  assert.equal(zero.foeVec, null, "foeMemory 0 is off");
  const on = colony(0, [0.2, 0.2, 0.2, 0.2], 5, 120);
  assert.equal(on.foeVec?.length, 5 * K);
  assert.equal(on.foeStr?.length, 5);
  learnFoe(on, 3, [0.1, 0.2, 0.3, 0.4]);
  assert.deepEqual(Array.from(on.foeVec!.subarray(3 * K, 4 * K)), [0.1, 0.2, 0.3, 0.4].map(Math.fround), "ant 3's own row");
  assert.ok(
    [0, 1, 2, 4].every((i) => on.foeStr![i] === 0 && on.foeVec!.subarray(i * K, (i + 1) * K).every((v) => v === 0)),
    "no other ant's",
  );
});

/** One fight tick between a (ants 0..) and b, with a death rate too small to kill: only the learning is read. */
function fight(cs: Colony[], rec: Recognition, ticks = 1): void {
  const grids = cs.map(() => new CountGrid());
  for (let t = 0; t < ticks; t++) {
    cs.forEach((c, k) => occupancy(c, grids[k] as CountGrid));
    rec.build(cs);
    resolveFights(cs, grids, 0.1, mulberry32(1), { rate: 1e-12, alarm: 0 }, rec);
  }
}

test("an ant in a fight with a plain stranger keeps that stranger's band as its foe; the ant that is not, and the colony without the memory, do not", () => {
  const a = colony(0, [0.25, 0.25, 0.25, 0.25], 4, 300);
  const b = colony(1, [0.75, 0.65, 0.85, 0.75], 4, 300);
  const plain = colony(1, [0.75, 0.65, 0.85, 0.75], 3); // no memory
  // a0 and b0, b1 share a cell; a1 is alone far away; a2, a3 away too
  place(a, 0, 20, 20);
  place(b, 0, 20, 20);
  place(b, 1, 21, 20);
  for (const i of [1, 2, 3]) place(a, i, 50, 40);
  for (const i of [2, 3]) place(b, i, 5, 40);
  const rec = new Recognition({ odourAxes: K, foeMemory: 300 });
  fight([a, b], rec, 3);
  const want = [0.75, 0.65, 0.85, 0.75].map(Math.fround);
  assert.deepEqual(Array.from(a.foeVec!.subarray(0, K)), want, "a0 keeps b's band centre");
  assert.equal(a.foeStr![0], FOE_STRENGTH);
  assert.deepEqual(Array.from(b.foeVec!.subarray(0, K)), [0.25, 0.25, 0.25, 0.25].map(Math.fround), "and b0 keeps a's");
  for (const i of [1, 2, 3]) assert.equal(a.foeStr![i], 0, `a${i} was not in a fight`);
  for (const i of [2, 3]) assert.equal(b.foeStr![i], 0, `b${i} was not in a fight`);
  // a colony without the memory: a fight changes nothing in it (and nothing to allocate)
  const rec2 = new Recognition({ odourAxes: K });
  const a2 = colony(0, [0.25, 0.25, 0.25, 0.25], 4);
  place(a2, 0, 20, 20);
  place(plain, 0, 20, 20);
  fight([a2, plain], rec2, 2);
  assert.equal(plain.foeVec, null);
});

test("a fight with a borderline kin teaches no foe (the plain tolerance decides who is a stranger to learn from), nor a fight below the ENEMY threshold", () => {
  const a = colony(0, [0.25, 0.25, 0.25, 0.25], 2, 300);
  // a band at gap 0.3: kin by the plain tolerance. Calm so that only the foe could make it an enemy: it is not learned from either way.
  const kin = colony(1, [0.25 + 0.15, 0.25 + 0.15, 0.25 + 0.15, 0.25], 2);
  const g = dist(a.odour, 0, kin.odour, 0);
  assert.ok(g > 0.2 && g < TOLERANCE, `gap ${g}`);
  place(a, 0, 20, 20);
  place(kin, 0, 20, 20);
  place(kin, 1, 20, 21);
  place(a, 1, 50, 40);
  fight([a, kin], new Recognition({ odourAxes: K, foeMemory: 300 }), 3);
  assert.equal(a.foeStr![0], 0, "kin by the plain tolerance: no foe");
  // a stranger that is half-calm counts as half an enemy: ENEMY is 0.5, so it teaches; under half it does not
  const s = colony(1, [0.8, 0.8, 0.8, 0.8], 1);
  s.calm[0] = 0.6; // 0.4 of an enemy
  place(s, 0, 20, 20);
  fight([a, s], new Recognition({ odourAxes: K, foeMemory: 300 }), 2);
  assert.ok(0.4 < ENEMY);
  assert.equal(a.foeStr![0], 0, "under ENEMY: no foe");
});

test("the dominant stranger round an ant is the band with the most weight there, the lowest key on a tie; a band within the plain tolerance is no candidate", () => {
  const me = [0.25, 0.25, 0.25, 0.25];
  const x = colony(1, [0.85, 0.85, 0.85, 0.85], 3); // far
  const y = colony(1, [0.45, 0.85, 0.85, 0.85], 2);
  const kin = colony(1, [0.35, 0.35, 0.35, 0.35], 6); // 0.2 away: kin
  for (let i = 0; i < 3; i++) place(x, i, 30, 20);
  for (let i = 0; i < 2; i++) place(y, i, 31, 20);
  for (let i = 0; i < 6; i++) place(kin, i, 30, 20);
  const rec = new Recognition({ odourAxes: K });
  rec.build([x, y, kin]);
  const out = new Float64Array(K);
  assert.ok(rec.dominantStranger(30, 20, map, me, 0, TOLERANCE, null, out));
  assert.deepEqual(Array.from(out), [0.85, 0.85, 0.85, 0.85], "three of x beat two of y; the six kin do not count");
  // one more of y: now a tie of 3 and 3... y's key is lower on axis 0 (band 4 against 8) so y wins
  const y2 = colony(1, [0.45, 0.85, 0.85, 0.85], 1);
  place(y2, 0, 31, 20);
  rec.build([x, y, y2, kin]);
  assert.ok(rec.dominantStranger(30, 20, map, me, 0, TOLERANCE, null, out));
  assert.deepEqual(Array.from(out), [0.45, 0.85, 0.85, 0.85]);
  rec.build([kin]);
  assert.equal(rec.dominantStranger(30, 20, map, me, 0, TOLERANCE, null, out), false, "only kin round it: nobody to learn");
  rec.build([x]);
  assert.equal(rec.dominantStranger(5, 5, map, me, 0, TOLERANCE, null, out), false, "nobody near");
});

test("a newborn in a slot whose ant died with a foe carries none", () => {
  const c = colony(0, [0.2, 0.2, 0.2, 0.2], 4, 300);
  c.alive.fill(1);
  learnFoe(c, 2, [0.9, 0.9, 0.9, 0.9]);
  c.kill(2);
  assert.equal(c.alive[2], 0);
  assert.ok(c.spawn());
  assert.equal(c.alive[2], 1, "the newborn took slot 2");
  assert.equal(c.foeStr![2], 0, "its strength is cleared");
  assert.ok(
    c.foeVec!.subarray(2 * K, 3 * K).every((v) => v === 0),
    "and its template",
  );
});

test("hysteresis: a pair that fought stays hostile at a gap where a pair that never met makes peace, and the memory fades", () => {
  // Colony A at band 2 on every axis; colony B first at offsets (3, 3, 2, 2) (gap 0.51: strangers), later at offsets (2, 2, 1, 0) (gap 0.30: kin).
  const A = [0.25, 0.25, 0.25, 0.25];
  const far = [0.55, 0.55, 0.45, 0.45];
  const near = [0.45, 0.45, 0.35, 0.25];
  const pair = (bOdour: number[]) => {
    const a = colony(0, A, 6, 300);
    const b = colony(1, bOdour, 6, 300);
    for (let i = 0; i < 6; i++) {
      place(a, i, 20 + (i % 3), 20 + Math.floor(i / 3));
      place(b, i, 20 + (i % 3), 20 + Math.floor(i / 3));
    }
    return [a, b] as const;
  };
  const hostile = (cs: readonly [Colony, Colony], rec: Recognition): number => {
    rec.build([...cs]);
    let h = 0;
    for (const c of cs)
      for (let i = 0; i < c.n; i++) {
        rec.look(c.odour, i * K, TOLERANCE, null, c.foeVec, i * K, c.foeStr![i]!);
        cellOf(c.x[i]!, c.y[i]!);
        if (rec.around(CELL[0], CELL[1], map) >= ENEMY) h++;
      }
    return h / 12;
  };
  const move = (b: Colony, v: number[]) => {
    for (let i = 0; i < b.n; i++) for (let k = 0; k < K; k++) b.odour[i * K + k] = v[k]!;
    for (let k = 0; k < K; k++) b.nestVec[k] = v[k]!;
  };
  const never = pair(near);
  const recN = new Recognition({ odourAxes: K, foeMemory: 300 });
  fight([...never], recN, 30);
  assert.equal(hostile(never, recN), 0, "never met: at peace at gap 0.30");
  const fought = pair(far);
  const recF = new Recognition({ odourAxes: K, foeMemory: 300 });
  fight([...fought], recF, 30);
  assert.ok(hostile(fought, recF) > 0.9, "at 0.51 they fight");
  move(fought[1], near);
  assert.ok(
    hostile(fought, recF) >= 0.5,
    "after the gap closes to 0.30 the pair that fought is still hostile (B's ants, at least, remember A)",
  );
  for (let t = 0; t < 40; t++) for (const c of fought) decayFoe(c, 50);
  assert.equal(hostile(fought, recF), 0, "and after the memory has faded, at peace again");
});

test("an ant whose foe makes a borderline kin an enemy does not learn the kin as a foe: only a plain stranger is taught (so the foe cannot spread by itself)", () => {
  const a = colony(0, [0.25, 0.25, 0.25, 0.25], 2, 300);
  const kin = colony(1, [0.45, 0.45, 0.35, 0.25], 2); // gap 0.3: kin by the plain tolerance
  place(a, 0, 20, 20);
  place(kin, 0, 20, 20);
  place(kin, 1, 20, 21);
  place(a, 1, 50, 40);
  const template = [0.45, 0.45, 0.35, 0.25]; // a0's foe sits right on that kin
  for (let k = 0; k < K; k++) (a.foeVec as Float32Array)[k] = template[k]!;
  (a.foeStr as Float32Array)[0] = 0.5;
  const rec = new Recognition({ odourAxes: K, foeMemory: 300 });
  fight([a, kin], rec, 3);
  // the foe made the kin an enemy (a fight ran: the ant is in it) but it taught nothing: strength and template are as they were
  assert.equal(a.foeStr![0], 0.5);
  assert.deepEqual(Array.from(a.foeVec!.subarray(0, K)), template.map(Math.fround));
});

test("the fight rule itself uses the foe: an ant with a live foe on a borderline kin is hurt by it (resolveFights deaths), an ant with none, or in a colony without the memory, is not", () => {
  const deaths = (foe: number, memory: number | undefined): number[] => {
    const a = colony(0, [0.25, 0.25, 0.25, 0.25], 3, memory);
    const kin = colony(1, [0.45, 0.45, 0.35, 0.25], 3); // gap 0.3: kin by the plain tolerance
    for (let i = 0; i < 3; i++) {
      place(a, i, 20, 20 + i);
      place(kin, i, 20, 20 + i);
    }
    if (a.foeVec && a.foeStr)
      for (let i = 0; i < 3; i++) {
        a.foeStr[i] = foe;
        for (let k = 0; k < K; k++) a.foeVec[i * K + k] = [0.45, 0.45, 0.35, 0.25][k]!;
      }
    const rec = new Recognition({ odourAxes: K, ...(memory ? { foeMemory: memory } : {}) });
    const grids = [a, kin].map(() => new CountGrid());
    [a, kin].forEach((c, k) => occupancy(c, grids[k] as CountGrid));
    rec.build([a, kin]);
    return resolveFights([a, kin], grids, 0.1, mulberry32(1), { rate: 500, alarm: 0 }, rec);
  };
  assert.deepEqual(deaths(1, 300), [3, 0], "with a foe on them, A's ants die of the kin (B's, who have no foe, do not)");
  assert.deepEqual(deaths(0, 300), [0, 0], "memory on and no foe: at peace");
  assert.deepEqual(deaths(1, undefined), [0, 0], "no memory: at peace");
});

test("what the ant senses uses the foe too: enemyHeading points at a borderline kin only for an ant with a live foe on it", () => {
  const make = (strength: number): number | null => {
    const a = colony(0, [0.25, 0.25, 0.25, 0.25], 1, 300);
    const kin = colony(1, [0.45, 0.45, 0.35, 0.25], 2);
    place(a, 0, 20, 20);
    place(kin, 0, 22, 20);
    place(kin, 1, 22, 21);
    for (let k = 0; k < K; k++) (a.foeVec as Float32Array)[k] = [0.45, 0.45, 0.35, 0.25][k]!;
    (a.foeStr as Float32Array)[0] = strength;
    const rec = new Recognition({ odourAxes: K, foeMemory: 300 });
    rec.build([a, kin]);
    (a as unknown as { enemies: Recognition }).enemies = rec;
    return enemyHeading(a, 0);
  };
  assert.equal(make(0), null, "no foe: kin, nothing to charge");
  assert.notEqual(make(1), null, "a foe on them: strangers to charge");
});

test("foeBoundOk: the defaults keep a host's nest odour out of a template's pull at K = 4 (shrink x (1 - g / radius) <= g, g = 0.10), a larger pull or a K = 1 game with them is refused with a clear error", () => {
  assert.ok(foeBoundOk(FOE_SHRINK, FOE_RADIUS, 4));
  assert.ok(
    Math.abs(FOE_SHRINK * (1 - 0.1 / FOE_RADIUS) - 0.09) < 1e-12,
    "the review's figure: 0.09 at the nest's nearest, a tolerance of 0.26 left",
  );
  assert.ok(!foeBoundOk(0.2, 0.4, 4));
  assert.ok(!foeBoundOk(0.15, 0.6, 4));
  assert.ok(foeBoundOk(0.15, 0.1, 4), "a radius no wider than g reaches no host at all");
  assert.ok(!foeBoundOk(FOE_SHRINK, FOE_RADIUS, 1), "at K = 1 hostCap leaves g = 0.05: the defaults pull too far there");
  assert.throws(() => new Recognition({ odourAxes: K, foeMemory: 300, foeShrink: 0.2, foeRadius: 0.4 }), /foeShrink 0.2 and foeRadius 0.4/);
  assert.throws(() => new Recognition({ odourAxes: 1, foeMemory: 300 }), /foeShrink/);
  assert.doesNotThrow(() => new Recognition({ odourAxes: 1 }), "no foe, no check");
  assert.doesNotThrow(() => new Recognition({ odourAxes: K, foeMemory: 300 }));
  // the bound itself, by brute force: an unmasked or displaced host (true distance from the nest at most hostCap) is never a stranger to its own nest's learner
  // while the bound holds, whatever plain-stranger template the learner holds (random draws; band rounding not counted, see FOE_RADIUS)
  const rand = mulberry32(77);
  const cap = hostCap(K);
  for (let t = 0; t < 20000; t++) {
    const nest = Array.from({ length: K }, rand);
    const dir = Array.from({ length: K }, () => rand() - 0.5);
    const len = Math.sqrt(dir.reduce((s, x) => s + x * x, 0));
    const host = nest.map((x, k) => x + (dir[k]! / len) * cap * rand());
    const tpl = Array.from({ length: K }, rand);
    if (dist(tpl, 0, nest, 0) <= TOLERANCE) continue;
    const d = dist(host, 0, nest, 0);
    const eff = TOLERANCE - foeReduction(dist(host, 0, tpl, 0), 1);
    assert.ok(d <= eff + 1e-9, `host ${d} against tolerance ${eff}`);
  }
});

test("foeWeight: 1 + gain x strength x (1 - d / radius) inside the radius, 1 beyond it and at strength 0, never below 1 (oracle on random draws)", () => {
  const rand = mulberry32(8);
  for (let t = 0; t < 2000; t++) {
    const d = rand() * 0.6;
    const s = rand();
    const gain = rand() * 5;
    const radius = 0.05 + rand() * 0.5;
    const want = d < radius ? 1 + gain * s * (1 - d / radius) : 1;
    assert.equal(foeWeight(d, s, gain, radius), want);
    assert.ok(foeWeight(d, s, gain, radius) >= 1);
  }
  assert.equal(foeWeight(0, 0), 1);
  assert.equal(foeWeight(0, 1), 1 + FOE_GAIN);
  assert.equal(foeWeight(FOE_RADIUS, 1), 1);
});

test("the extra weight changes how much a stranger counts, never who is one: the same cells hold strangers at any foeGain, and gain 0 is the S4 count", () => {
  const rand = mulberry32(31);
  for (let round = 0; round < 25; round++) {
    const cs = [colony(0, [0.2, 0.3, 0.4, 0.5], 60), colony(1, [0.6, 0.5, 0.4, 0.3], 60)];
    for (const c of cs)
      for (let i = 0; i < c.n; i++) {
        place(c, i, 20 + Math.floor(rand() * 4), 20 + Math.floor(rand() * 4));
        for (let k = 0; k < K; k++) c.odour[i * K + k] = rand();
      }
    const me = Float64Array.from({ length: K }, rand);
    const foe = Float64Array.from({ length: K }, rand);
    const strength = 0.3 + rand() * 0.7;
    const at = (gain: number) => {
      const rec = new Recognition({ odourAxes: K, foeMemory: 300, foeGain: gain });
      rec.build(cs);
      rec.look(me, 0, 0.3, null, foe, 0, strength);
      return rec;
    };
    const none = at(0);
    const big = at(6);
    for (let x = 19; x < 25; x++)
      for (let y = 19; y < 25; y++) {
        assert.equal(big.get(x, y) > 0, none.get(x, y) > 0, "the same strangers");
        assert.ok(big.get(x, y) >= none.get(x, y) - 1e-6, "never fewer");
      }
    rec0: {
      const plain = new Recognition({ odourAxes: K, foeMemory: 300 });
      plain.build(cs);
      plain.look(me, 0, 0.3, null, foe, 0, strength);
      const s4 = new Recognition({ odourAxes: K, foeMemory: 300, foeGain: 0 });
      s4.build(cs);
      s4.look(me, 0, 0.3, null, foe, 0, strength);
      assert.ok(Math.abs(s4.around(21, 21, map) - none.around(21, 21, map)) < 1e-9);
      assert.ok(plain.around(21, 21, map) >= s4.around(21, 21, map) - 1e-9);
      break rec0;
    }
  }
});

test("the fight hurts more near the foe: a stranger on the template kills 1 + gain times as fast (expected hazard), a stranger far from it and an ant with no foe as before", () => {
  const hazard = (foeStr: number, template: number[]): number => {
    const a = colony(0, [0.25, 0.25, 0.25, 0.25], 1, 300);
    const s = colony(1, [0.85, 0.85, 0.85, 0.85], 1);
    place(a, 0, 20, 20);
    place(s, 0, 20, 20);
    for (let k = 0; k < K; k++) (a.foeVec as Float32Array)[k] = template[k]!;
    (a.foeStr as Float32Array)[0] = foeStr;
    const rec = new Recognition({ odourAxes: K, foeMemory: 300 });
    rec.build([a, s]);
    rec.look(a.odour, 0, TOLERANCE, null, a.foeVec, 0, foeStr);
    return rec.around(20, 20, map);
  };
  assert.equal(hazard(0, [0.85, 0.85, 0.85, 0.85]), 1, "no foe: one stranger, one enemy");
  assert.ok(Math.abs(hazard(1, [0.85, 0.85, 0.85, 0.85]) - (1 + FOE_GAIN)) < 1e-5, "on the template at full strength");
  assert.ok(Math.abs(hazard(0.5, [0.85, 0.85, 0.85, 0.85]) - (1 + 0.5 * FOE_GAIN)) < 1e-6, "half strength, half the extra");
  assert.equal(hazard(1, [0.25, 0.25, 0.25, 0.25]), 1, "a template far from the stranger: weight 1");
});

test("the sense weighs the foe too: a calmed stranger (0.4 of an enemy, under ENEMY) near the template is charged by an ant that holds the foe, and ignored by one that does not", () => {
  const heading = (strength: number): number | null => {
    const a = colony(0, [0.25, 0.25, 0.25, 0.25], 1, 300);
    const s = colony(1, [0.85, 0.85, 0.85, 0.85], 1);
    s.calm[0] = 0.6;
    place(a, 0, 20, 20);
    place(s, 0, 22, 20);
    for (let k = 0; k < K; k++) (a.foeVec as Float32Array)[k] = 0.85;
    (a.foeStr as Float32Array)[0] = strength;
    const rec = new Recognition({ odourAxes: K, foeMemory: 300 });
    rec.build([a, s]);
    (a as unknown as { enemies: Recognition }).enemies = rec;
    return enemyHeading(a, 0);
  };
  assert.equal(heading(0), null);
  assert.notEqual(heading(1), null);
});
