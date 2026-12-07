// The queen-odour assays (ja-gb3t.2, docs/odour-execution.md "Assays", PRD §97), on the harness (harness.ts). ONE_ASSAYS lists them
// (experiment.ts). They land before the mechanic and change no behaviour: they read what the game does today, the baseline the queen's odour
// (ja-gb3t.3) and the bite (ja-gb3t.4) are measured against. The targets are design: no paper gives a kill time for a queen (the note's
// "What was not found"), so the aims below are the owner's to move.
//
//   q1  a plain game: how long a queen lives, how many ants stand at her side (the biters a bite rule would have)
//   q2  the nest's odour reference drifts toward the ants in the royal chamber (recognition.ts, nestDrift): how fast it leaves the queen's odour
//       when 1, 3 or 10 of those ants carry a shifted odour (the odour weapon's push, `estrange`). The queen has no odour of her own yet, so her
//       odour is the nest's at the start (what she would be, `docs/odour-execution.md` §1)

import { type Colony } from "./colony.ts";
import { Game } from "./game.ts";
import { CELL, cellOf, hexDistance } from "./hex.ts";
import { GAME_ODOUR_AXES, odourDistance, queenBand, queenStrangerAt } from "./recognition.ts";
import { generateOneWorld } from "./oneWorld.ts";
import { BITE_HARM } from "./tuning.ts";
import { TOLERANCE } from "./vocab.ts";

import { type Assay, type Probe, type RunSpec } from "./harness.ts";

/** Q1: seconds a plain game plays. */
export const Q1_SECONDS = 600;
/** Q1/Q2: ants in each colony. */
export const Q_ANTS = 60;
/** Q2: when the royal-chamber ants are shifted, and how long after it the drift is read (seconds). */
export const Q2_SHIFT_AT = 20;
export const Q2_READ_AFTER = 300;
/** Q2: how many royal-chamber ants carry the shifted odour, by trial (seeds 1–3 on world 1, 4–6 on world 2, …). */
export const Q2_SHIFTED = [1, 3, 10] as const;
/** The odour weapon's full push, in the odour space (recognition.ts: `estrange` × 0.5). */
export const SHIFT_PUSH = 0.5;

/** Whether ant i of colony c is in one of its own royal chambers now (as recognition.ts reads it for the nest's odour). */
export function inRoyalChamber(c: Colony, i: number): boolean {
  const ch = c.housed ? c.map.chambers : null;
  if (!ch || !c.alive[i] || c.layer[i] !== c.home) return false;
  c.antCell(i);
  const k = ch.at(CELL[0]!, CELL[1]!);
  const room = k >= 0 ? ch.list[k] : undefined;
  return !!room && room.role === "royal" && room.colony === c.params.nest;
}

/** The ants of colony c within one cell (hex distance 1) of its queen, on its home layer: the nurses at her side. 0 when she is dead or absent. */
export function atQueen(c: Colony): number {
  const q = c.queen;
  if (!q || !q.alive) return 0;
  cellOf(q.x, q.y);
  const qx = CELL[0]!;
  const qy = CELL[1]!;
  let n = 0;
  for (let i = 0; i < c.n; i++) {
    if (!c.alive[i] || c.layer[i] !== c.home) continue;
    c.antCell(i);
    if (hexDistance(qx, qy, CELL[0]!, CELL[1]!) <= 1) n++;
  }
  return n;
}

/**
 * Q1 — a queen in a plain game (no fungus): two colonies of Q_ANTS on one world play Q1_SECONDS on the local rule. Per colony `a` (0, 1):
 * `a.orphaned` (the queen dead at the end: 1), `a.deathAt` (seconds; NaN while she lives), `a.nearMean` and `a.nearMax` (ants within one cell of
 * her, sampled each second while she lives), `a.royalMean` (ants in a royal chamber, the same way). Today a queen dies of hunger or of a raid's
 * strangers at her side; no fungus kills her. Target (design): reported only; it is the baseline the biting nurses of docs/odour-execution.md
 * §Mechanic step 4 are scaled against (a few biters, "three or fewer", needs the ants at her side to number more than that).
 */
export const queenBaseline: Assay = {
  id: "q1",
  title: "Q1 a queen in a plain game: how long she lives, and the ants at her side (one world)",
  target:
    "reported only (design): orphaned share, death time, and the ants within one cell of the queen (the biters a bite rule would draw on); the literature gives no kill time",
  seconds: Q1_SECONDS,
  spec: (seed): RunSpec => {
    const near: number[][] = [[], []];
    const royal: number[][] = [[], []];
    const died: number[] = [NaN, NaN];
    let next = 1;
    const probe: Probe = {
      tick(game: Game) {
        for (let a = 0; a < 2; a++) {
          const c = game.colonies[a];
          if (!c?.queen) continue;
          if (!c.queen.alive && Number.isNaN(died[a]!)) died[a] = game.time;
        }
        if (game.time < next) return;
        next += 1;
        for (let a = 0; a < 2; a++) {
          const c = game.colonies[a];
          if (!c?.queen?.alive) continue;
          near[a]!.push(atQueen(c));
          let r = 0;
          for (let i = 0; i < c.n; i++) if (inRoyalChamber(c, i)) r++;
          royal[a]!.push(r);
        }
      },
      summary(game: Game) {
        const out: Record<string, number> = {};
        for (let a = 0; a < 2; a++) {
          const c = game.colonies[a];
          const mean = (v: number[]) => (v.length ? v.reduce((s, x) => s + x, 0) / v.length : NaN);
          out[`${a}.orphaned`] = c?.queen && !c.queen.alive ? 1 : 0;
          out[`${a}.deathAt`] = died[a]!;
          out[`${a}.nearMean`] = mean(near[a]!);
          out[`${a}.nearMax`] = near[a]!.length ? Math.max(...near[a]!) : NaN;
          out[`${a}.royalMean`] = mean(royal[a]!);
        }
        return out;
      },
    };
    return {
      seed,
      seconds: Q1_SECONDS,
      map: (s) => generateOneWorld(s),
      colonies: [{ antCount: Q_ANTS }, { antCount: Q_ANTS }],
      probes: [probe],
    };
  },
  score: () => ({}),
};

/** The trial seed s plays: how many ants are shifted, on which world. */
export function q2Trial(seed: number): { shifted: number; world: number } {
  const k = Math.max(0, seed - 1);
  return { shifted: Q2_SHIFTED[k % Q2_SHIFTED.length]!, world: 1 + Math.floor(k / Q2_SHIFTED.length) };
}

/**
 * Q2 — the nest's odour follows the royal chamber (recognition.ts: the nest's reference drifts toward the mean odour of the ants in its royal
 * chambers at `nestDrift`, 0.03 a second). At Q2_SHIFT_AT, `shifted` ants (1, 3 or 10 by seed) that stand in the royal chamber are given the odour
 * weapon's full push (`estrange` 1: their odour moves SHIFT_PUSH from the nest's). The queen has no odour yet, so the nest's odour at that moment
 * stands for hers. Reported over Q2_READ_AFTER seconds: `drift` (the distance the nest's odour has moved from where it was, at the end),
 * `crossAt` (seconds after the shift until that distance passes the tolerance, 0.35: a queen left unchanged would then smell like a stranger to
 * the nest; NaN if never), `shiftedHere` (the mean share of the shifted ants still in a royal chamber), `hereMean` (the mean count of all ants
 * there) and `picked` (how many were found there to shift). Target (design): none from the literature; with these numbers the note's "one shifted
 * host does not orphan a colony in ten game minutes" is checked for this route.
 */
export const queenRoyalDrift: Assay = {
  id: "q2",
  title: "Q2 royal-chamber drift: how fast the nest's odour leaves the queen's when 1, 3 or 10 ants there smell shifted (one world)",
  target:
    "reported only (design): seconds until the nest's odour has moved past the tolerance, by the number of shifted ants; the note wants one host not to do it in ten minutes",
  seconds: Q2_SHIFT_AT + Q2_READ_AFTER,
  spec: (seed): RunSpec => {
    const { shifted, world } = q2Trial(seed);
    const K = GAME_ODOUR_AXES;
    let start: Float64Array | null = null;
    let picked = 0;
    const chosen: number[] = [];
    let crossAt = NaN;
    let drift = 0;
    const here: number[] = [];
    const hereAll: number[] = [];
    let next = 1;
    const probe: Probe = {
      tick(game: Game) {
        const c = game.colonies[0]!;
        if (!start) return;
        const d = odourDistance(K, c.nestVec, 0, start, 0);
        drift = d;
        if (Number.isNaN(crossAt) && d > TOLERANCE) crossAt = game.time - Q2_SHIFT_AT;
        if (game.time < Q2_SHIFT_AT + next) return;
        next += 1;
        here.push(chosen.length ? chosen.filter((i) => inRoyalChamber(c, i)).length / chosen.length : 0);
        let r = 0;
        for (let i = 0; i < c.n; i++) if (inRoyalChamber(c, i)) r++;
        hereAll.push(r);
      },
      summary() {
        const mean = (v: number[]) => (v.length ? v.reduce((s, x) => s + x, 0) / v.length : NaN);
        return { shifted, world, picked, drift, crossAt, shiftedHere: mean(here), hereMean: mean(hereAll) };
      },
    };
    return {
      seed,
      seconds: Q2_SHIFT_AT + Q2_READ_AFTER,
      map: () => generateOneWorld(world),
      // Two colonies, as the game has: odours move only while there are two or more (game.ts, `recognition.advance`).
      colonies: [{ antCount: Q_ANTS }, { antCount: Q_ANTS }],
      events: [
        {
          at: Q2_SHIFT_AT,
          kind: "call",
          run: (g: Game) => {
            const c = g.colonies[0]!;
            start = Float64Array.from(c.nestVec);
            for (let i = 0; i < c.n && chosen.length < shifted; i++) {
              if (!inRoyalChamber(c, i)) continue;
              c.estrange[i] = 1;
              chosen.push(i);
            }
            picked = chosen.length;
          },
        },
      ],
      probes: [probe],
    };
  },
  score: () => ({}),
};

/** Q3: when the queen's odour is fully shifted, and how long the game plays after it (seconds): the design target is a death in 10 to 40 minutes. */
export const Q3_SHIFT_AT = 20;
export const Q3_SECONDS = 2700;

/** The ants beside colony c's queen that bite her: within one cell, not themselves strangers to the colony, and taking her for a stranger. */
export function biters(c: Colony): number {
  const q = c.queen;
  if (!q?.alive) return 0;
  cellOf(q.x, q.y);
  const qx = CELL[0]!;
  const qy = CELL[1]!;
  const key = queenBand(c);
  let n = 0;
  for (let i = 0; i < c.n; i++) {
    if (!c.alive[i] || c.layer[i] !== c.home || c.estrange[i] > 0) continue;
    c.antCell(i);
    if (hexDistance(qx, qy, CELL[0]!, CELL[1]!) <= 1 && queenStrangerAt(c, i, key)) n++;
  }
  return n;
}

/**
 * Q3 — the bite (ja-gb3t.4, docs/odour-execution.md §2). Two colonies of Q_ANTS play Q3_SECONDS on the local rule; at Q3_SHIFT_AT the first colony's
 * queen's odour is fully shifted (`Queen.shift` 1: what the queen-odour lever will do, ja-gb3t.5), so her nurses take her for a stranger and bite her.
 * Reports `deathAt` (seconds after the shift until she dies; NaN while she lives at the end), `died` (1 if she is dead at the end: the survivors are the runs with 0), `harm` and `bites` (harm over a bite's) at the end, `bitersMean` and `bitersMax` (ants
 * beside her that take her for a stranger, sampled each second while she lives) and `other` (the second colony's queen alive at the end, 1: untouched).
 * Target (design): a death in 10 to 40 minutes (600 to 2400 s) of the shift, by at most a handful of biters; `QUEEN_BITE` is set by it.
 */
export const queenBite: Assay = {
  id: "q3",
  title: "Q3 the bite: how long a queen lives once her colony takes her for a stranger (one world)",
  target:
    "design: dead 600-2400 s after the shift, by a handful of biters at most (the literature gives no kill time: a few workers, even one, bite a fire-ant queen, Zeng et al. 2025)",
  seconds: Q3_SECONDS,
  spec: (seed): RunSpec => {
    let diedAt = NaN;
    const here: number[] = [];
    let next = 1;
    const probe: Probe = {
      tick(game: Game) {
        const c = game.colonies[0]!;
        if (game.time < Q3_SHIFT_AT) return;
        if (!c.queen!.alive && Number.isNaN(diedAt)) diedAt = game.time - Q3_SHIFT_AT;
        if (game.time < Q3_SHIFT_AT + next) return;
        next += 1;
        if (c.queen!.alive) here.push(biters(c));
      },
      summary(game: Game) {
        const c = game.colonies[0]!;
        const mean = here.length ? here.reduce((x, y) => x + y, 0) / here.length : NaN;
        return {
          deathAt: diedAt,
          harm: c.queen!.harm ?? 0,
          bitersMean: mean,
          bitersMax: here.length ? Math.max(...here) : NaN,
          // bites: her harm over a bite's (each bite is BITE_HARM of her life); died: 1 if she is dead at the end
          bites: Math.round((c.queen!.harm ?? 0) / BITE_HARM),
          died: c.queen!.alive ? 0 : 1,
          other: game.colonies[1]!.queen!.alive ? 1 : 0,
        };
      },
    };
    return {
      seed,
      seconds: Q3_SECONDS,
      map: (sd) => generateOneWorld(sd),
      colonies: [{ antCount: Q_ANTS }, { antCount: Q_ANTS }],
      events: [
        {
          at: Q3_SHIFT_AT,
          kind: "call",
          run: (g: Game) => {
            g.colonies[0]!.queen!.shift = 1;
          },
        },
      ],
      probes: [probe],
    };
  },
  score: () => ({}),
};
