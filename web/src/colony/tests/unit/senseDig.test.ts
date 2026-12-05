import { test } from "node:test";
import assert from "node:assert/strict";
import { PERTURB, SENSE_BROOD, SENSE_DIG, SENSE_SPOIL, SENSE_START, DEFAULT_COLONY } from "../../params.ts";
import { CountGrid } from "../../battle.ts";
import { centreX, centreY, nx, ny } from "../../hex.ts";
import { CRUST } from "../../oneWorld.ts";
import { OPEN, rockAt, type WorldMap } from "../../world.ts";
import type { Colony } from "../../colony.ts";
import { oneColony } from "../builders.ts";
import { carryOut } from "../../crossing.ts";
import { newChamberWay } from "../../tunnel.ts";

// S1 of the sensed digging (params.ts SENSE_DIG, PRD §103, ja-ksqx.6.4): the digging gate from an ant's own encounter rate inside
// chambers. Off it is the colony's head count (`crowded`), so the defaults play as before (the golden masters hold that); on, it
// reads `encRate`, which `meet` keeps. Mutations checked when written: meet counting outside chambers, the walls dropped from
// the count, `needsRoom` ignoring `deafRoom`, `faceFull` firing with the gate off or with `faceFull` 0.

const on = (over: Partial<Record<keyof typeof SENSE_DIG, number>> = {}) => ({ senseDig: { ...SENSE_DIG, on: 1, ...over } });

/** The first cell of the colony's chambers and the first open cell below the ground that is in none (the shaft or a tunnel). */
function cells(map: WorldMap): { chamber: [number, number]; tunnel: [number, number] } {
  const ch = map.chambers!;
  let chamber: [number, number] | null = null;
  let tunnel: [number, number] | null = null;
  for (let y = CRUST + 1; y < map.size.h && !(chamber && tunnel); y++)
    for (let x = map.x0; x < map.x0 + map.size.w; x++) {
      if (rockAt(map, x, y) !== OPEN) continue;
      if (ch.at(x, y) >= 0) chamber ??= [x, y];
      else tunnel ??= [x, y];
    }
  assert.ok(chamber && tunnel, "the founding nest has a chamber and a shaft");
  return { chamber, tunnel };
}
const walls = (map: WorldMap, x: number, y: number) => {
  let n = 0;
  for (let d = 0; d < 6; d++) if (rockAt(map, nx(x, y, d), ny(y, d)) !== OPEN) n++;
  return n;
};

test("the sensed gate is off by default, and the lab's `--set colony.senseDig.on=1` turns it on", () => {
  assert.equal(DEFAULT_COLONY.senseDig, SENSE_DIG);
  assert.equal(SENSE_DIG.on, 0);
  assert.equal(SENSE_DIG.deafRoom, 0);
  assert.equal(SENSE_DIG.deafFace, 0);
  assert.equal(SENSE_DIG.faceFull, 0, "no face ceiling by default: it made soil carriers stall in the lab (PRD §103)");
});

test("meet: inside a chamber, the walls and nestmates round an ant, leaky over `span` cells; outside one, nothing", () => {
  const { map, c } = oneColony(3, on({ span: 10 }));
  const { chamber, tunnel } = cells(map);
  const [cx, cy] = chamber;
  // A whole span's step replaces the rate with the sample: the closed faces alone, with nobody near.
  c.meet(0, cx, cy, 10);
  assert.equal(c.encRate[0], walls(map, cx, cy));
  // Nestmates: two others in its cell and one in a neighbour (itself is one of the cell's count).
  const f = new CountGrid();
  f.add(cx, cy, 3);
  f.add(nx(cx, cy, 0), ny(cy, 0), 1);
  c.friends = f;
  c.meet(0, cx, cy, 10);
  assert.equal(c.encRate[0], walls(map, cx, cy) + 3);
  // Leaky: half a span moves it half way from where it was to the sample.
  c.encRate[1] = 0;
  c.meet(1, cx, cy, 5);
  assert.equal(c.encRate[1], (walls(map, cx, cy) + 3) / 2);
  // In the shaft or a tunnel it says nothing about the room a chamber offers.
  c.encRate[2] = 0;
  c.meet(2, tunnel[0], tunnel[1], 10);
  assert.equal(c.encRate[2], 0);
});

test("meet does nothing with the gate off", () => {
  const { map, c } = oneColony(1);
  const [cx, cy] = cells(map).chamber;
  c.meet(0, cx, cy, 100);
  assert.equal(c.encRate[0], 0);
});

test("needsRoom: the head count with the gate off; the ant's own rate on; deaf, always", () => {
  const read = (c: Colony, i: number) => c.needsRoom(i);
  const off = oneColony(1).c;
  off.inNest = 10;
  assert.equal(read(off, 0), off.crowded(), "off: Colony.crowded()");
  const sensed = oneColony(2, on({ roomAbove: 3 })).c;
  sensed.encRate[0] = 2.9;
  sensed.encRate[1] = 3.1;
  assert.equal(read(sensed, 0), false, "a roomy chamber: its encounters are under the line");
  assert.equal(read(sensed, 1), true, "a confined or crowded one: over it");
  const reads = sensed.scriptedReads.crowded;
  read(sensed, 0);
  assert.equal(sensed.scriptedReads.crowded, reads, "on, the digging gate is no scripted read");
  const deaf = oneColony(1, on({ roomAbove: 3, deafRoom: 1 })).c;
  deaf.encRate[0] = 0;
  assert.equal(read(deaf, 0), true, "deaf to the room cue: it always digs, as on the plane");
});

test("faceFull: the nestmates within two cells of the face reach `faceFull`; never off, with no ceiling, or deaf", () => {
  const { map, c } = oneColony(1, on({ faceFull: 2 }));
  const [x, y] = cells(map).chamber;
  const f = new CountGrid();
  f.add(x, y, 1); // the ant itself
  c.friends = f;
  assert.equal(c.faceFull(x, y), false, "alone at the face");
  f.add(x, y, 2); // two nestmates
  assert.equal(c.faceFull(x, y), true, "two nestmates fill a face that holds two");
  const none = oneColony(1, on({ faceFull: 0 })).c;
  none.friends = f;
  assert.equal(none.faceFull(x, y), false, "no ceiling");
  const deaf = oneColony(1, on({ faceFull: 2, deafFace: 1 })).c;
  deaf.friends = f;
  assert.equal(deaf.faceFull(x, y), false, "deaf to the face cue");
  const off = oneColony(1, { senseDig: { ...SENSE_DIG, faceFull: 2 } }).c;
  off.friends = f;
  assert.equal(off.faceFull(x, y), false, "the gate off");
});

// S4 (SENSE_SPOIL, PRD §103): the carrier's walk out. Off, it is drawn from the heap's size (counted as a scripted read); on, a
// short leg or, for a share, the long one, with no read of the heap. Mutations checked: the share ignored (always short),
// the read still counted when on.
test("carryOut: off draws the reach from the heap and counts the read; on draws a leg and reads nothing", () => {
  const { c } = oneColony(1, {});
  c.heaped = 5000;
  carryOut(c, 0);
  assert.equal(c.scriptedReads.moundReach, 1, "off: the heap's size is read");
  const on = oneColony(1, { senseSpoil: { ...SENSE_SPOIL, on: 1 } }).c;
  on.heaped = 5000;
  const legs = new Set<number>();
  for (let k = 0; k < 200; k++) {
    carryOut(on, 0);
    legs.add(on.spoilTo[0]);
  }
  assert.deepEqual(
    [...legs].sort((a, b) => a - b),
    [SENSE_SPOIL.leg, SENSE_SPOIL.legFar],
    "a short leg, or the long one for a share",
  );
  assert.equal(on.scriptedReads.moundReach, 0, "on: the heap is not read");
});

// S2a (SENSE_BROOD, PRD §103): the widening pull's brood. Off, the chamber table's count (and the scripted read); on, the odour at
// the ant's own cell, `per` odour to a brood up to 10; deaf, none. Mutations checked: the table's count used when on, `per`
// ignored, deaf ignored, the read still counted when on.
test("broodHere: off is the table's count and counts the read; on reads the odour at the ant's cell; deaf reads none", () => {
  const { c } = oneColony(1, {});
  const id = c.map.chambers!.list.findIndex((k) => k.colony === c.params.nest);
  assert.ok(id >= 0, "the founding nest has a chamber");
  c.map.chambers!.list[id]!.brood = 7;
  assert.equal(c.broodHere(0, id), 7, "off: the table's count");
  assert.equal(c.scriptedReads.broodPull, 1);
  assert.equal(c.broodHere(0, -1), 0);
  assert.equal(c.scriptedReads.broodPull, 1, "not in a chamber: no read");
  const on = oneColony(1, { senseBrood: { ...SENSE_BROOD, on: 1 } }).c;
  on.ph.deposit("broodOdour", on.x[0], on.y[0], 6);
  on.map.chambers!.list[id]!.brood = 99;
  assert.equal(on.broodHere(0, id), 3, "6 odour at 2 a brood, whatever the table says");
  on.ph.deposit("broodOdour", on.x[0], on.y[0], 100);
  assert.equal(on.broodHere(0, id), 10, "capped at 10 brood");
  assert.equal(on.broodHere(0, -1), 0, "outside a chamber, none");
  assert.equal(on.scriptedReads.broodPull, 0, "on: the table is not read");
  on.ph.read = () => -1; // off a bounded map the field reads -1
  assert.equal(on.broodHere(0, id), 0, "a negative reading (off a bounded map) counts as none");
  const deaf = oneColony(1, { senseBrood: { ...SENSE_BROOD, on: 1, deaf: 1 } }).c;
  deaf.ph.deposit("broodOdour", deaf.x[0], deaf.y[0], 20);
  assert.equal(deaf.broodHere(0, id), 0, "deaf");
});

// M3 (PERTURB, PRD §103): a share of ants read a cue wrongly. Mutations checked: every ant a host, no ant a host, the gain
// ignored in `needsRoom` or in `broodHere`, `spoil` 0 not read in arrive.ts (that one by the lab run, not here).
test("perturb: hosts are a fixed share of the ants and only they read the cue with a gain", () => {
  const none = oneColony(1, { senseDig: { ...SENSE_DIG, on: 1 } }).c;
  assert.equal(none.host(3), false, "share 0: nobody is a host");
  const half = oneColony(1, { senseDig: { ...SENSE_DIG, on: 1 }, perturb: { ...PERTURB, share: 0.3, room: 0 } }).c;
  let hosts = 0;
  for (let i = 0; i < 1000; i++) if (half.host(i)) hosts++;
  assert.ok(hosts > 250 && hosts < 350, `about 30 % are hosts: ${hosts}`);
  const h = [...Array(50).keys()].find((i) => half.host(i))!;
  const o = [...Array(50).keys()].find((i) => !half.host(i))!;
  half.encRate[h] = 99;
  half.encRate[o] = 99;
  assert.equal(half.needsRoom(o), true, "a non-host reads its high rate");
  assert.equal(half.needsRoom(h), false, "a host with room gain 0 reads roomy");
  assert.equal(half.gain(h, 0), 0, "a host reads the gain");
  assert.equal(half.gain(o, 0), 1, "any other ant reads 1");
  const some = oneColony(1, { senseBrood: { ...SENSE_BROOD, on: 1 }, perturb: { ...PERTURB, share: 0.3, brood: 0 } }).c;
  const sid = some.map.chambers!.list.findIndex((k) => k.colony === some.params.nest);
  some.ph.deposit("broodOdour", some.x[o], some.y[o], 20);
  some.ph.deposit("broodOdour", some.x[h], some.y[h], 20);
  assert.ok(some.broodHere(o, sid) > 0, "a non-host smells the brood");
  assert.equal(some.broodHere(h, sid), 0, "a host with brood gain 0 smells none");
  const all = oneColony(1, { senseBrood: { ...SENSE_BROOD, on: 1 }, perturb: { ...PERTURB, share: 1, brood: 0 } }).c;
  const id = all.map.chambers!.list.findIndex((k) => k.colony === all.params.nest);
  all.ph.deposit("broodOdour", all.x[0], all.y[0], 20);
  assert.equal(all.broodHere(0, id), 0, "a host with brood gain 0 smells none");
  const loud = oneColony(1, { senseBrood: { ...SENSE_BROOD, on: 1 }, perturb: { ...PERTURB, share: 1, brood: 4 } }).c;
  loud.ph.deposit("broodOdour", loud.x[0], loud.y[0], 4);
  assert.equal(loud.broodHere(0, id), 8, "gain 4: 4 odour at 2 a brood × 4");
});

// S2b (SENSE_START, PRD §103): a chamber starts at a quiet tunnel wall, with no read of the depth or of the chamber table.
// Mutations checked: the quiet gate dropped, `deafQuiet` ignored, the depth read still counted when on, the brood term
// zeroed, `deafBrood` ignored, the quiet line off by one.
test("newChamberWay: on, a quiet tunnel wall starts a chamber and a busy one does not; no depth or table read", () => {
  const { map, c } = oneColony(1, { senseStart: { ...SENSE_START, on: 1, chance: 1 } });
  const quiet = new CountGrid();
  c.friends = quiet;
  // A tunnel cell where a chamber may start (deep enough, soil beside it): the first the rule accepts with nobody about.
  let at: [number, number] | null = null;
  for (let y = CRUST + 1; y < map.size.h && !at; y++)
    for (let x = map.x0; x < map.x0 + map.size.w && !at; x++)
      if (rockAt(map, x, y) === OPEN && map.chambers!.at(x, y) < 0 && newChamberWay(c, x, y) >= 0) at = [x, y];
  assert.ok(at, "a quiet tunnel wall starts a chamber");
  assert.equal(c.scriptedReads.chamberDepth, 0, "no depth read");
  assert.equal(c.scriptedReads.chamberRoom, 0, "no chamber-table read");
  const busy = new CountGrid();
  busy.add(at[0], at[1], 1 + SENSE_START.quiet + 1); // itself and one more nestmate than a quiet wall has
  c.friends = busy;
  assert.equal(newChamberWay(c, at[0], at[1]), -1, "a busy wall starts none");
  const edge = new CountGrid();
  edge.add(at[0], at[1], 1 + SENSE_START.quiet); // itself and exactly as many nestmates as a quiet wall may have
  c.friends = edge;
  assert.ok(newChamberWay(c, at[0], at[1]) >= 0, "at the line the wall is still quiet");
  // The brood term: a draw just over the bare chance starts a chamber only where brood is smelt (and not when deaf to it).
  const smell = (deafBrood: number, odour: number) => {
    const k = oneColony(1, { senseStart: { ...SENSE_START, on: 1, deafBrood } }).c;
    k.friends = quiet;
    if (odour > 0) k.ph.deposit("broodOdour", centreX(at![0], at![1]), centreY(at![1]), odour);
    k.rng = () => SENSE_START.chance * 1.5; // over the bare chance, under it × (1 + 0.5 × 2 brood)
    return newChamberWay(k, at![0], at![1]);
  };
  assert.equal(smell(0, 0), -1, "no brood smelt: the draw is over the bare chance");
  assert.ok(smell(0, 4) >= 0, "brood smelt raises the chance");
  assert.equal(smell(1, 4), -1, "deaf to brood odour");
  const deaf = oneColony(1, { senseStart: { ...SENSE_START, on: 1, chance: 1, deafQuiet: 1 } }).c;
  deaf.friends = busy;
  assert.ok(newChamberWay(deaf, at[0], at[1]) >= 0, "deaf to the quiet wall, it starts one anyway");
});
