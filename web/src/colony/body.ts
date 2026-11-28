// The body (docs/refactor.md S3.3): each ant's energy, hunger and age each tick, dying and what it leaves, feeding, workers aging out, and newborns placed in the nest. Moved out of class Colony as functions over the colony, verbatim but for `this` becoming `col`.

import type { Colony } from "./colony.ts";
import { antResets } from "./ants.ts";
import type { ColonyParams } from "./params.ts";
import { foodOf, isFed, LARVA } from "./brood.ts";
import { SOIL_DUG } from "./grid.ts";
import { CELL, cellKey, cellOf, discOffsets, hexDistance } from "./hex.ts";
import {
  ADULT_DRAIN,
  ADULT_DRAIN_OUT,
  EAT_BELOW,
  ENERGY_PER_FOOD,
  LARVA_ENERGY_PER_FOOD,
  NEED_FETCH,
  PASS,
  QUEEN_BEG,
  QUEEN_WAIT,
  SHARE_ABOVE,
  adultBegOf,
  begOf,
  feel,
} from "./hunger.ts";
import { SCENT_FADE, SCENT_HELD, SCENT_SHARE, SCENT_SUPPLY } from "./royal.ts";
import { BROOD_SMELL, CROP_FEED, CROP_FILL, CROP_OWED, CROP_PASS, EGG_FOOD, QUEEN_STOCK, YOUNG_TAU } from "./tuning.ts";
import { EXPLORE } from "./vocab.ts";
import { dropFood } from "./world.ts";
import { clearPellet } from "./pellets.ts";

/** The newborn's resets for one colony's parameters (ants.ts antResets), worked out once: a parameter a reset reads (tolerance, routeStep) is read at the first birth, so a colony does not change it afterwards (asIs reads tolerance live). */
const SPAWN_RESETS = new WeakMap<object, [string, number][]>();
const spawnResets = (params: ColonyParams): [string, number][] => {
  let r = SPAWN_RESETS.get(params);
  if (!r) SPAWN_RESETS.set(params, (r = antResets(params)));
  return r;
};

export function placeNewborn(col: Colony, i: number): void {
  const a = col.rng() * Math.PI * 2;
  const r = col.rng() * col.nest.r * 0.8;
  col.x[i] = col.nest.x + Math.cos(a) * r;
  col.y[i] = col.nest.y + Math.sin(a) * r;
  col.heading[i] = a;
  // Every field the table marks for a newborn goes back to its start (ants.ts `reset`): a newborn is clean, unprimed, nothing walked, nothing carried
  // and born underground, in the nest's own layer.
  const arrays = col as unknown as Record<string, { [i: number]: number }>;
  for (const [name, value] of spawnResets(col.params)) arrays[name]![i] = value;
  col.hand[i] = col.rng() < 0.5 ? -1 : 1;
  // A newborn smells of its colony as the colony smells now.
  for (let k = 0, K = col.odourAxes; k < K; k++) col.odour[i * K + k] = col.nestVec[k] as number;
  col.layer[i] = col.home; // born in the nest, on its layer
  col.lifespan[i] = col.housed || col.params.mortalWithoutQueen ? col.params.lifespan * (0.7 + 0.6 * col.rng()) : Infinity;
  col.gen[i] = (col.gen[i] + 1) >>> 0;
  col.alive[i] = 1;
}

/** spawn, with the home layer bound. */
export function spawnHome(col: Colony, x: number | undefined, y: number | undefined, age: number): boolean {
  const i = col.alive.indexOf(0);
  if (i < 0) return false;
  placeNewborn(col, i);
  if (x !== undefined && y !== undefined) {
    col.x[i] = x;
    col.y[i] = y;
  }
  if (age > 0) col.age[i] = age;
  col.births++;
  return true;
}

/** kill, with ant i's layer bound. */
export function killOn(col: Colony, i: number, lost: boolean): void {
  if (!col.alive[i]) return;
  if (col.broodHeld[i]) dropBrood(col, i);
  if (col.carrying[i] && col.porter[i]) {
    // A porter's food is already home: it stays the colony's, in the chamber it was taking it to (on the floor, a
    // forager would bring it "home" a second time).
    const t = col.map.chambers?.list[col.portTo[i]];
    if (t) col.stock(t, 1);
    else col.feed(1);
    col.inJaws -= 1;
    col.carrying[i] = 0;
    col.porter[i] = 0;
    col.portTo[i] = -1;
  }
  if (col.crop[i] > 0) {
    // The food in its crop dies with it (ja-638i).
    col.eaten += col.crop[i];
    col.inCrops -= col.crop[i];
    col.crop[i] = 0;
  }
  if (col.carrying[i]) dropFood(col.map, col.x[i], col.y[i], 1, col.quality[i]);
  col.antCell(i);
  if (col.onDie) {
    const x = CELL[0];
    const y = CELL[1];
    col.onDie(i, col.layer[i] as number, x, y);
    CELL[0] = x;
    CELL[1] = y;
  }
  if (col.corpse[i]) {
    // The corpse it carried falls where it falls, with it (one world: on the layer it was on; on the plane it lies there and rots).
    for (const k of col.corpses) if (k.held === i) ((k.held = -1), (k.x = CELL[0]), (k.y = CELL[1]), (k.layer = col.layer[i]));
    col.corpse[i] = 0;
  } else if (col.pellet[i]) {
    if (col.soil[i] !== SOIL_DUG) col.looseLost++;
    else col.soilLost++;
  }
  // In the side view with a queen, the dead lie where they fall until an undertaker takes them out (slice 7). One world:
  // only underground, the nest's layer; the dead on the plane leave no corpse, as top-down (U3c: only the corpses
  // undertakers carry up go to the plane's midden).
  const bodies = col.housed && col.layer[i] === col.home ? col.corpses : col.remains;
  bodies.push({
    x: CELL[0],
    y: CELL[1],
    held: -1,
    died: col.time,
    heading: col.heading[i],
    load: col.load[i],
    strain: col.strain[i],
    layer: col.layer[i],
  });
  clearPellet(col, i);
  col.alive[i] = 0;
  col.carrying[i] = 0;
  col.digT[i] = 0;
  if (lost) {
    col.losses++;
  }
}

/** feed, with the home layer bound. */
export function feedHome(col: Colony, n: number): void {
  const ch = col.map.chambers;
  if (!col.housed || !ch) {
    col.larder += n;
    return;
  }
  // With a queen the larder is the food in the chambers: put anywhere else, the two would drift apart.
  const royal = ch.list.find((c) => c.colony === col.params.nest && c.role === "royal");
  if (!royal) throw new Error(`colony ${col.params.nest} has a queen but no royal chamber`);
  col.stock(royal, n);
}

/** Ant i puts down the brood it holds where it stands (in the chamber it was taking it to, or wherever it died). */
export function dropBrood(col: Colony, i: number, atX = NaN, atY = NaN): void {
  const ch = col.map.chambers;
  col.antCell(i);
  const cx = Number.isNaN(atX) ? CELL[0] : atX;
  const cy = Number.isNaN(atY) ? CELL[1] : atY;
  for (const b of col.brood.items)
    if (b.held === i) {
      b.held = -1;
      b.x = cx;
      b.y = cy;
      b.chamber = ch ? ch.at(cx, cy) : -1;
      if (b.chamber >= 0) ch!.list[b.chamber]!.brood++;
    }
  col.broodHeld[i] = 0;
  col.broodTo[i] = -1;
  col.holdT[i] = 0;
  col.mode[i] = EXPLORE;
  col.asked[i] = -1;
  col.question[i] = -1;
}

// The second body pass reads two stable neighbourhood fields. Nearby ants can
// share the readings, with a fixed-size scratch cache cleared for each pass.
const BODY_CELLS = 512;
const bodyKeys = new Float64Array(BODY_CELLS);
const bodyMean = new Float64Array(BODY_CELLS);
const bodyHunger = new Float64Array(BODY_CELLS);
// Young ants and unheld brood contribute binary presence, fixed during this pass.
const bodyYoung = new Int8Array(BODY_CELLS);
const bodyBrood = new Int8Array(BODY_CELLS);

/**
 * Energy and felt hunger, once a tick before the ants move (the side view; ja-xu6.1, hunger.ts). Every ant uses energy
 * (twice as fast out on the ground). Once below EAT_BELOW it eats from food lying in its own nest within two cells, not
 * in a brood chamber (that food is the larvae's; nurses there are fed by mouth) nor the queen's stock (a chamber a cell wide is passed by more often than stood in, as for porters), or takes food by mouth from the best-fed
 * nestmate it touches (trophallaxis, above SHARE_ABOVE); at 0 it dies of hunger. Then what can be felt by touch: a
 * begging larva, a hungry adult, a queen who can't lay for want of food, and what each ant felt last tick, passed on at
 * PASS; each ant's need moves toward the strongest it feels within one cell.
 */
export function body(col: Colony, dt: number): void {
  const ch = col.map.chambers;
  const { felt, donors, energy, scent, scentSum, perceived, youngs } = col;
  // Task reversion (ja-7r7x): where the young are, so each old ant at home senses whether it meets any.
  const revert = col.params.revert > 0 && col.housed;
  const broods = col.broods;
  if (revert) {
    youngs.reset();
    broods.reset();
    // Brood lying in the nest only: an item in a nurse's jaws is on its way somewhere and rarely so for long.
    for (const b of col.brood.items) if (b.held < 0) broods.put(b.x, b.y, 1);
  }
  // Larval feeding by mouth (ja-638i): crops filled at the stores, passed to the needy, fed to larvae.
  const cap = col.params.cropFeed;
  const crops = cap > 0 && col.housed && !!ch;
  const crop = col.crop;
  const cropDonors = col.cropDonors;
  if (crops) cropDonors.reset();
  felt.reset();
  donors.reset();
  scentSum.reset();
  perceived.reset();
  // A larva begs when it is hungry, and (owedBeg, ja-rvli) a little while it is still owed the food it grows on.
  const owedBeg = col.params.owedBeg;
  for (const b of col.brood.items)
    if (b.stage === LARVA && b.held < 0) felt.put(b.x, b.y, Math.max(begOf(b.energy), isFed(b) ? 0 : owedBeg));
  const q = col.queen;
  // Her cell, when she lives in a nest: a column can be negative (one world's curtain), so whether there is one is its own flag.
  let queenHere = false;
  let qx = 0;
  let qy = 0;
  let touching = 0; // ants within one cell of the queen: her scent is split among them
  if (q && q.alive && ch) {
    queenHere = true;
    cellOf(q.x, q.y);
    qx = CELL[0];
    qy = CELL[1];
    // She begs once she has gone QUEEN_WAIT without laying for want of food in her chamber (the death spiral's mark),
    // not whenever her chamber is briefly bare (early on she lays two eggs a second: begging then jammed the tunnels
    // with porters, A8 and G, PRD §50.18).
    const royal = ch.list[ch.at(qx, qy)];
    q.unfed = !royal || royal.food < EGG_FOOD ? q.unfed + dt : 0;
    felt.put(qx, qy, QUEEN_BEG * Math.min(1, Math.max(0, (q.unfed - QUEEN_WAIT) / QUEEN_WAIT)));
  }
  for (let i = 0; i < col.n; i++) {
    if (!col.alive[i]) continue;
    col.antCell(i);
    const cx = CELL[0];
    const cy = CELL[1];
    const under = col.under[i] === 1;
    let e = energy[i] - (under ? ADULT_DRAIN : ADULT_DRAIN_OUT) * dt;
    if (e < EAT_BELOW && crop[i] > 0) {
      // Hungry, it eats from its own crop first (ja-638i).
      const bite = Math.min(crop[i], (1 - e) / ENERGY_PER_FOOD);
      crop[i] -= bite;
      col.inCrops -= bite;
      col.eaten += bite;
      e += bite * ENERGY_PER_FOOD;
    }
    if (e < EAT_BELOW && under && ch) {
      const o = discOffsets(2)[cy & 1] as Int16Array;
      for (let k = 0; k < o.length; k += 2) {
        const c = ch.list[ch.at(cx + o[k], cy + o[k + 1])];
        if (!c || c.colony !== col.params.nest || c.role === "brood") continue; // the brood's food is the larvae's
        // The queen's stock is hers (a crowd resting in her chamber ate it, and she stopped laying): only what is beyond it.
        const spare = c.role === "royal" ? c.food - QUEEN_STOCK : c.food;
        if (spare <= 0) continue;
        const bite = Math.min(spare, (1 - e) / ENERGY_PER_FOOD);
        col.stock(c, -bite);
        col.eaten += bite;
        e += bite * ENERGY_PER_FOOD;
        break;
      }
    }
    if (e <= 0) {
      energy[i] = 0;
      col.kill(i, false);
      col.diedHungry++;
      continue;
    }
    energy[i] = e;
    if (!under) continue;
    if (revert && col.band(i) === 0) youngs.put(cx, cy, 1);
    scentSum.add(cx, cy, scent[i]);
    if (queenHere && hexDistance(cx, cy, qx, qy) <= 1) touching++;
    felt.put(cx, cy, Math.max(PASS * col.feltLast[i], adultBegOf(e)));
    if (e > SHARE_ABOVE) donors.put(cx, cy, i, energy);
    if (crops) {
      // Feeling some need, it fills its crop from a stocked store or reception within reach.
      if (col.need[i] >= NEED_FETCH && crop[i] < cap) {
        const o = discOffsets(2)[cy & 1] as Int16Array;
        for (let k = 0; k < o.length; k += 2) {
          const c = ch!.list[ch!.at(cx + o[k], cy + o[k + 1])];
          if (!c || c.colony !== col.params.nest || (c.role !== "store" && c.role !== "reception") || c.food <= 0) continue;
          const take = Math.min(CROP_FILL * dt, cap - crop[i], c.food);
          col.stock(c, -take);
          crop[i] += take;
          col.inCrops += take;
          break;
        }
      }
      if (crop[i] > 0) cropDonors.put(cx, cy, i, crop);
    }
  }
  // The queen's scent (ja-lo8.9, royal.ts): it fades; underground it moves toward the mean the ants within one cell
  // carry, and the ants touching her share her supply, × her signal.
  const fade = Math.exp(-dt / SCENT_FADE);
  const youngStep = 1 - Math.exp(-dt / YOUNG_TAU);
  const share = 1 - Math.exp(-dt / SCENT_SHARE);
  let supply = 0;
  if (q && q.alive && queenHere) {
    q.held = Math.min(SCENT_SUPPLY * q.signal * SCENT_HELD, q.held + SCENT_SUPPLY * q.signal * dt);
    if (touching > 0) {
      supply = q.held / touching;
      q.held = 0;
    }
  }
  bodyKeys.fill(-1);
  for (let i = 0; i < col.n; i++) {
    if (!col.alive[i]) continue;
    let now = 0;
    let sc = scent[i] * fade;
    if (col.under[i] === 1) {
      col.antCell(i);
      const cx = CELL[0];
      const cy = CELL[1];
      const key = cellKey(cx, cy);
      const slot = (Math.imul(cx, 0x9e3779b1) ^ Math.imul(cy, 0x85ebca6b)) & (BODY_CELLS - 1);
      if (bodyKeys[slot] !== key) {
        bodyKeys[slot] = key;
        bodyYoung[slot] = -1;
        bodyMean[slot] = scentSum.mean(cx, cy);
        bodyHunger[slot] = felt.near(cx, cy);
      }
      const m = bodyMean[slot]!;
      if (!Number.isNaN(m)) sc += (m - sc) * share;
      if (supply > 0 && hexDistance(cx, cy, qx, qy) <= 1) sc += supply;
      perceived.put(cx, cy, sc * col.scentGain[i]);
      const e = energy[i];
      if (e < EAT_BELOW) {
        // Food by mouth from the best-fed nestmate it touches: half the gap between them, keeping the giver above SHARE_ABOVE.
        const d = donors.near(cx, cy, energy);
        if (d >= 0 && d !== i) {
          const give = Math.min(energy[d] - SHARE_ABOVE, (energy[d] - e) / 2);
          if (give > 0) {
            energy[d] = energy[d] - give;
            energy[i] = e + give;
          }
        }
      }
      now = bodyHunger[slot]!;
      // Mouth to mouth (ja-638i): feeling need, it takes from the fullest crop it touches, if that nestmate feels less.
      if (crops && col.need[i] >= NEED_FETCH && crop[i] < cap) {
        const d = cropDonors.near(cx, cy, crop);
        if (d >= 0 && d !== i && crop[d] > crop[i] && col.need[d] < col.need[i]) {
          const give = Math.min(CROP_PASS * dt, (crop[d] - crop[i]) / 2, cap - crop[i]);
          crop[d] -= give;
          crop[i] += give;
        }
      }
      // Meeting young nestmates (within a cell) and brood (smelt within BROOD_SMELL cells; ja-7r7x): the share of recent
      // time one was there, read by the old only.
      if (revert && col.band(i) === 2) {
        if (bodyYoung[slot] < 0) {
          bodyYoung[slot] = youngs.near(cx, cy);
          bodyBrood[slot] = broods.near(cx, cy, BROOD_SMELL);
        }
        col.youngMet[i] = col.youngMet[i] + (bodyYoung[slot] - col.youngMet[i]) * youngStep;
        col.broodMet[i] = col.broodMet[i] + (bodyBrood[slot] - col.broodMet[i]) * youngStep;
      }
    }
    scent[i] = sc;
    col.feltLast[i] = now;
    col.need[i] = feel(col.need[i], now, dt);
  }
  // Nurses feed larvae by mouth (ja-638i, Cassill & Tschinkel 1995: small doses, more often for a hungrier larva): a larva
  // that begs, or is still owed the food it grows on, is fed from the fullest crop within a cell, to its energy first.
  if (crops)
    for (const b of col.brood.items) {
      if (b.stage !== LARVA || b.held >= 0) continue;
      const strength = Math.max(begOf(b.energy), isFed(b) ? 0 : CROP_OWED);
      if (strength <= 0) continue;
      const d = cropDonors.near(b.x, b.y, crop);
      if (d < 0 || crop[d] <= 0) continue;
      const lack = Math.max(0, (1 - b.energy) / LARVA_ENERGY_PER_FOOD);
      const take = Math.min(crop[d], CROP_FEED * strength * dt, foodOf(b) - b.fed + lack);
      if (take <= 0) continue;
      const toEnergy = Math.min(take, lack);
      b.energy += toEnergy * LARVA_ENERGY_PER_FOOD;
      col.eaten += toEnergy;
      b.fed += take - toEnergy;
      crop[d] -= take;
      col.inCrops -= take;
    }
}

/** Workers age and die of it (the colony's life cycle; a colony with no queen runs it only if its species is `mortalWithoutQueen`). */
export function ageWorkers(col: Colony, dt: number): void {
  for (let i = 0; i < col.n; i++) {
    if (!col.alive[i]) continue;
    if ((col.age[i] = col.age[i] + dt) > col.lifespan[i]) {
      col.kill(i, false);
      col.diedOld++;
    }
  }
}
