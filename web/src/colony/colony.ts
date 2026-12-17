import type { AttackCue } from "./attackCue.ts";
import { combatObservers } from "./combatObservation.ts";
import { leaveRate } from "./invite.ts";
import { type AntArrays, makeAntArrays, NO_KEY } from "./ants.ts";
import type { OutField } from "./homing.ts";
import { type Channel, type Mark, Pheromones } from "./pheromone.ts";
import { Brood, type BroodItem } from "./brood.ts";
export { isFed, LARVA_FOOD } from "./brood.ts";
import { type Chamber, CHAMBER_HEIGHT, type Chambers } from "./chambers.ts";
import { heatStep } from "./heat.ts";
import { plumeAt, plumeFrame, updatePlume, type Frame } from "./plume.ts";
import { clumpAt, type AphidOdour } from "./aphids.ts";
import { CELL, cellOf, centreX, centreY, nx as stepX, ny as stepY, R } from "./hex.ts";
import {
  type CellCounts,
  MODES,
  type Mode,
  type Policy,
  type Situation,
  type SpeciesSituation,
  type Stance,
  type SteerPolicy,
  type Trail,
  FIGHT,
  RETURN,
  PLANE,
  CURTAIN,
} from "./vocab.ts";
import { type AntDraw, type Draw, FNV_START, fnvOn, unitFrom } from "./weighted.ts";
import type { Schema } from "./schema.ts";
import { DonorGrid, FeltGrid } from "./hunger.ts";
import { type Alate, scentShare, MeanGrid } from "./royal.ts";
import { type Item, localResponses, type Odds, type Responses, type Where, type Touch } from "./responses.ts";
import { blocked, groundTop, isSky, OPEN, rockAt, type Nest, type WorldMap } from "./world.ts";
import type { Transect } from "./transect.ts";
import { SITUATIONS, decodeSituation } from "./situation.ts";
import { BROOD_MET_MIN, CORPSE_ROT, ENTRANCE_R, ENTRANCE_ZONE, HOLE_SIGHT, RECEPTION_MIN, REVERT_BELOW } from "./tuning.ts";
import { NO_CELL, SOIL_DUG, SOIL_FILL, cellKey, climb, nestmatesNear, planeMoundReach } from "./grid.ts";
import { DEFAULT_COLONY, channelParams, type ColonyParams } from "./params.ts";
import { checkOdourWeights, odourVector } from "./recognition.ts";
import { middenSmell, nestLife } from "./nestWork.ts";
import { unbury } from "./dig.ts";
import { placeOn, touch } from "./sense.ts";
import { ageWorkers, body, feedHome, killOn, placeNewborn, spawnHome } from "./body.ts";
import { perceive } from "./perceive.ts";
import { layerView, loadLayer, seeHoles, SLOTS, storeLayer, type LayerSlots, type LayerView } from "./layers.ts";
import { loadColony, saveColony } from "./colonySave.ts";
export { COLONY_SKIP, COLONY_STATE, LAYER_STATE } from "./colonySave.ts";
import { stanceStep } from "./stance.ts";
import { decide } from "./decide.ts";
import { takenStep } from "./lastWalk.ts";
import { steer } from "./steer.ts";
import { moveDig } from "./move.ts";
import { arrive } from "./arrive.ts";
import { AntStep, gatesFor } from "./step.ts";
import { atGate, crossed } from "./crossing.ts";
import { localPolicy, localSteer } from "./localRules.ts";
import { speciesSituation } from "./colonySituation.ts";
import type { TickProfile } from "./tickProfile.ts";
export { localPolicy, localSteer } from "./localRules.ts";
export { SITUATIONS, decodeSituation, encodeSituation, packSituation } from "./situation.ts";
export {
  BY_VECTOR,
  CHAMBER_MIN_DEPTH,
  CORPSE_ROT,
  CROWD_HALF,
  CROWN_RATE,
  DIG_FACE,
  DIG_TIME,
  FLOOR_PER_ANT,
  FOES_HALF,
  FOLLOW_FLIP,
  FOLLOW_GIVE_UP,
  GLANCE,
  HOLE_SIGHT,
  LEAVE_NOW,
  LEAVE_SOON,
  MET_HALF,
  MIDDEN_MIN,
  NANITIC_AGE,
  NO_FACE,
  PI_DRIFT,
  REST,
  RETURNS_MANY,
  ROOMY_DIG,
  SENSE_STEPS,
  START_FACE,
  SWELL,
  THREAT_HALF,
  TUNNEL_STALL,
  T_EGG,
  T_LARVA,
  T_PUPA,
  WAIT_STEPS,
  WALL_LOST,
} from "./tuning.ts";
export {
  angleDiff,
  avoid,
  besideRefill,
  builtFloor,
  cellKey,
  choose,
  chooseDig,
  climb,
  crossedDir,
  digChance,
  diggable,
  tipFace,
  floorGround,
  handOnWall,
  inReach,
  keyX,
  keyY,
  moundRadius,
  narrow,
  planeMoundReach,
  refilled,
  soilFace,
  startable,
  stub,
  tunnel,
  tunnelEnd,
  turnToward,
  walkable,
  wallSide,
} from "./grid.ts";
export { BACKFILL, DEFAULT_COLONY, LIFESPAN, MIDDLE, YOUNG, channelParams, type BackfillTuning, type ColonyParams } from "./params.ts";

// A colony, pure. Ants are structure-of-arrays, with a
// fixed capacity and an `alive` flag: ants die in fights and are born from
// stored food. Each ant is in one behaviour mode and steers by that mode
// every frame for free:
//   explore — wander, lay home trail, walk to food it can see
//   follow  — climb the food trail, lay home trail
//   return  — go home: climb the home trail (and its own sense of where the
//             nest is: real ants path-integrate); carrying, lay food trail
//   fight   — go for enemies in sight, else up the colony's alarm trail,
//             else (raiding) toward the rival's nest
// Picking food up, carrying it home and putting it down are mechanics, not
// choices; so is shying away from alarm (unless fighting), and so is digging:
// underground, an explorer at the end of a tunnel digs it on, carries the
// soil home and drops it on the nest's mound. In a tunnel ants walk cell by
// cell with a hand on the wall (explorers) or by the scent at each branch
// (followers, homing ants); in open ground they steer freely as above. Which mode to be
// in is the one choice, asked only when a non-carrying ant's situation
// changes, never every frame. That choice is a `Policy`: the local rule, or
// Jev cached per situation (colonyBrain.ts, ui/colonyJev.ts). Above the
// ants, each ant's stance (forage, defend, raid) is its own, from what it
// senses (stance.ts): nobody chooses one for the colony.

/** A dead worker in the curtain (nest slice 7): the cell it lies in, who carries it (−1 none), when it died, and the fungus in it. */
export interface Corpse {
  x: number;
  y: number;
  held: number;
  died: number;
  /** The worker’s heading at death. Older saves may omit it. */
  heading?: number;
  load: number;
  strain: number;
  /** the layer it lies on (one world, U3c: carried up onto the plane, or dropped there by a carrier that died); absent, the colony's home */
  layer?: number;
}

export { swapBroodStore } from "./pheromone.ts";

/**
 * Each scripted read in the nest code that the gap table names (docs/vision.md): the digging gate's head count against the
 * colony's floor (`crowded`), the chamber table's spacing (`chamberRoom`), a new chamber's exact depth (`chamberDepth`), a
 * widened chamber's exact depth (`widenDepth`), the table's brood count pulling widening (`broodPull`), a new chamber's role
 * by rows from the royal one (`roleFor`), a chamber's centroid as a carrier's goal (`chamberGoal`), and the colony's total
 * soil out setting how far a carrier walks (`moundReach`).
 */
export interface ScriptedReads {
  crowded: number;
  chamberRoom: number;
  chamberDepth: number;
  widenDepth: number;
  broodPull: number;
  roleFor: number;
  chamberGoal: number;
  moundReach: number;
}

/**
 * A colony's queen (nest slice 4): where she lies, and the fungus in her (ja-lo8.7): her attendants infect her by
 * contact as they would any ant, her nestmates groom it off, and what the fungus does in her is her levers: how much
 * of it she shows, and how much of her royal mark she lays.
 */
export interface Queen {
  alive: boolean;
  x: number;
  y: number;
  /** the fungus in her, 0..1, its strain (an index into the fungus's strains), and her resistance */
  load: number;
  strain: number;
  resist: number;
  /** the share of her strain's visibility she shows her groomers (the showing lever) */
  show: number;
  /** her royal mark laid × this (the queen-signal lever) */
  signal: number;
  /**
   * how far the fungus in her has moved her odour from the nest's, 0 to 1 (the queen-odour lever, docs/odour-execution.md; 0 as she is):
   * an odour weapon's push (`estrange`) on a queen. Absent in a save from before it, and read as 0.
   */
  shift?: number;
  /** the harm her colony's bites have done her, 0 to 1 (ja-gb3t.4); she dies at 1. Absent in a save from before it, and read as 0. */
  harm?: number;
  /** her energy, 0..1 (ja-xu6.1): drained with time, refilled from the food in her chamber; at 0 she dies */
  energy: number;
  /** seconds since she last laid with no food in her chamber to lay with (ja-xu6.1): past QUEEN_WAIT she begs */
  unfed: number;
  /** her scent not yet passed on (ja-lo8.9, royal.ts): it builds while no ant touches her, up to SCENT_HELD seconds' worth */
  held: number;
}

/**
 * One map a colony lives on, and what goes with it (one world, docs/one-world.md §2, §4): the map, the colony's scent on
 * it, its nest there and the hole into it (the curtain's; none on the plane), every nest's hole column,
 * the cached way out to the hole (outField), and what the game wires per map: the strangers and nestmates per cell, the
 * other nests, the raid aims and the rival's scent. A colony on one map (every game but one world) has one.
 */
export interface Layer {
  readonly map: WorldMap;
  readonly ph: Pheromones;
  readonly nest: Nest;
  readonly entrance: Nest | null;
  readonly entranceCol: number;
  readonly entranceRow: number;
  holes: number[];
  outDist: OutField | null;
  outCells: number[];
  outVersion: number;
  outAt: number;
  enemies: CellCounts | null;
  nestmates: CellCounts | null;
  friends: CellCounts | null;
  foreign: Pheromones | null;
  raidMarks: Pheromones | null;
  raidTarget: Nest | null;
  raidNest: Nest | null;
  others: Nest[];
}

/** What the game wires into a colony per layer (Colony.wire). */
export type Wiring = Partial<
  Pick<Layer, "enemies" | "nestmates" | "friends" | "foreign" | "raidMarks" | "raidTarget" | "raidNest" | "others">
>;

export { CURTAIN, PLANE } from "./vocab.ts";

/**
 * One nest's hole on both layers (one world): its cell in the curtain (the crust's open cell, under the line) and the
 * plane cell over it, P(s) for that column s. The only way between the layers (one-world §2).
 */
export interface HoleCell {
  col: number;
  row: number;
  px: number;
  py: number;
}

/** The per-ant arrays of ants.ts are the colony's own properties. */
// The arrays are allocated in the constructor (makeAntArrays), which the compiler cannot see: that is the point of the merge.
// eslint-disable-next-line typescript/no-unsafe-declaration-merging
export interface Colony extends AntArrays {}

export class Colony {
  /**
   * The builder's spray paint (builder.ts, docs/builder.md): ant slot -> the colour it wears and the generation it was put on. Looks only:
   * nothing in a tick reads it. Paint belongs to the ant, not its slot: a slot's next ant (a new `gen`) is unpainted. Saved by the game.
   */
  readonly paints = new Map<number, { gen: number; colour: number }>();
  /** the map, the colony's scent and its nest on the layer being stepped; between ticks, the home layer's */
  map: WorldMap;
  ph: Pheromones;
  nest: Nest;
  /**
   * The maps this colony lives on (Layer): one, but in one world two (the plane and the curtain). The bound layer's state
   * (the one being stepped; between ticks, home) lives in the colony's own fields, which every step reads (this.map,
   * this.entrance, this.enemies, …); each other layer's lives in its slots, where bind put it on leaving. Each entry is
   * a view that reads and writes whichever holds the value now, so a field set either way (wire, or `c.enemies = …` as
   * tests do) is never stale on the other: at any moment each value has one copy. On one layer nothing is ever swapped,
   * and the view only reads and writes the colony's own fields.
   */
  readonly layers: Layer[];
  /** the layer the nest is on (the queen, brood and chambers; where ants are born): 0, but the curtain in one world */
  home = 0;
  /** one world: the index of the line this colony's hole is on (its curtain is the game's layer `home`) */
  lineIndex = 0;
  /** the layer bound now (bind): `home` between ticks */
  cur = 0;
  /** one world's line (transect.ts): the plane cell over each curtain column; null on any other game's one map. The game sets it again when the line grows (Game.addColony) */
  line: Transect | null = null;
  /** one world: every nest's hole on both layers (HoleCell), indexed by colony as the maps' nests are; empty elsewhere */
  holeCells: HoleCell[] = [];
  params: ColonyParams;
  /** what an ant of this colony does in a situation: read here, set through `bindPolicy` (the lane's answers: the local rule, Jev's cached answers, a test's) */
  readonly policy: Policy;
  /** the weights an ant out exploring or following steers by (ja-ykmu; asked only with params.steerLane): set through `bindPolicy("steer", …)` */
  readonly steerPolicy: SteerPolicy = localSteer;
  /** the ant's small responses: pick food up, what to do carrying, put it down, which trail and how much, shy from alarm, raise it (responses.ts) */
  responses: Responses = localResponses;
  /**
   * whether a rival lives, as the game last found (review of #53, S1): where each ant's stance is its own, nobody raids without one. An
   * interim rule until the world grows a new neighbour when none is left (ja-5hm). The game sets it every rival check (`rivalEvery`).
   */
  raidable = true;
  /** Where this colony's ticks' time goes, when the game is being profiled (tickProfile.ts): the game hands its own to each colony it steps; null otherwise. */
  profile: TickProfile | null = null;
  /** the situation handed to a response, refilled for each call (touchProbe): a response reads it and does not keep it */
  /** the ant the shared Touch describes */
  ti = 0;
  /** The shared Touch. Its `place` is worked out only when a response reads it: the local ones never do, and working it out for every ant's trail every step cost the side view ~5 % a tick (then the only view) (review of #35). */
  /** the ant whose sensors were last read this tick, and the alarm they smelt (touch() reads it; other ants: none) */
  alarmAnt = -1;
  alarmSmelt: Trail = "none";
  /** the odds the ant whose sensors were last read met, with strangers in reach (else none) */
  oddsNow: Odds = "none";
  t: Touch = Object.defineProperty(
    {
      mode: "explore",
      carrying: "none",
      porter: false,
      digging: false,
      place: "out",
      offered: "none",
      enemy: false,
      stance: "forage",
      quality: "fair",
      alarm: "none",
      odds: "none",
      returns: "none",
      crowd: "few",
      sun: "unseen",
      deliveryAttempt: "none",
      deliveryTarget: "none",
      deliveryPlace: "none",
    } as Touch,
    "place",
    { get: () => this.place(this.ti), enumerable: true },
  );
  /** capacity: every per-ant array has this length; `alive` says which slots hold an ant */
  readonly n: number;
  /** the curtain: steps to this colony's hole through its tunnels, per cell (see outField), the cells it reached, and the ground's version and time it was built at */
  outDist: OutField | null = null;
  outCells: number[] = [];
  outVersion = -1;
  outAt = -Infinity;
  /** ants underground last tick (the curtain): with the chambers' floor, how crowded the nest is */
  inNest = 0;
  /** ants out on the ground last tick (the curtain) */
  outside = 0;
  // The queen and brood (nest slice 4; the curtain only: elsewhere the larder still becomes ants directly).
  /** the colony's queen, in its royal chamber (null on the plane); a colony whose queen is dead is orphaned */
  queen: Queen | null = null;
  /**
   * Whether the colony lives in a nest: chambers with brood and stores, its workers zoned by age (the curtain, where the queen lies on the
   * royal chamber's floor; a bare colony on a field has none). The nest-life gate (docs/nest-kind.md): every read that asks "is there a nest
   * to live in" asks this, and a read of the queen herself (her cell, her load, whether she is alive) asks `queen`. Today the two are the same
   * boolean.
   */
  get housed(): boolean {
    return this.queen !== null;
  }
  readonly brood = new Brood();
  /** seconds owed toward the queen's next egg */
  layT = 0;
  /** workers that died of age */
  diedOld = 0;
  /** workers that died of hunger (ja-xu6.1) */
  diedHungry = 0;
  /** workers that died of heat (ja-rf5.5, heat.ts) */
  diedHot = 0;
  /** larvae that died of hunger */
  broodStarved = 0;
  /** food eaten: by adults and the queen, by larvae for their energy, and the food in larvae that starved (it leaves the economy) */
  eaten = 0;
  /** larvae reared as gynes (ja-lo8.9, royal.ts); gyne larvae culled by nurses who perceived the queen's scent strong */
  gynes = 0;
  gynesCulled = 0;
  /** winged virgin queens in the nest, from gyne pupae: they wait, then walk out to fly (royal.ts) */
  alates: Alate[] = [];
  /** alates that have flown from the hole since the game last took them (Game.tick), and how many have, ever */
  flown: Alate[] = [];
  flights = 0;
  /**
   * A queen founding alone (ja-lo8.9: a daughter colony, Game.found): she feeds her first brood herself, from the reserve
   * in her chamber, until her first worker ecloses. Such a colony isn't beaten while she lives (Game.beaten).
   */
  founding = false;
  /**
   * A young colony (ja-lo8.10): from her founding until the first worker her workers reared (not a nanitic) ecloses, the
   * queen still feeds the brood by her, as her nanitics are out foraging.
   */
  incipient = false;
  /** brood killed by the fungus's crown */
  broodKilled = 0;
  /** porters' trips (food moved between chambers) */
  portTrips = 0;
  /** foragers that found food waiting at reception and carried theirs on to where it was wanted */
  handedOn = 0;
  /** food porters are carrying between chambers: still the colony's (the queen's reserve counts it) */
  inJaws = 0;
  /** food in the crops of the colony's ants (cropFeed, ja-638i): still the colony's, like inJaws */
  inCrops = 0;
  // The midden (nest slice 7): corpses lie where workers die until an undertaker carries them out to the midden.
  /** the colony's dead not yet on the midden: where each lies (a cell), who carries it (−1 none), when it died, its fungus */
  readonly corpses: Corpse[] = [];
  /** Surface deaths and recent midden deposits retained for visual decay only; never offered to undertakers or counted twice. Saved with public state. */
  readonly remains: Corpse[] = [];
  /** the midden: corpses buried per cell (cellKey), a count rather than a list growing all game (review of #26) */
  readonly midden = new Map<number, number>();
  /** called with each corpse as it is put on the midden (the game: a sporulating strain's spores there), and the layer it lies on (absent: layer 0) */
  onBury: ((k: Corpse, layer?: number) => void) | null = null;
  /** called with a pupa the fungus killed (`pupaInfection`, ja-gb3t.6), on the home layer, before it is dropped: the game sporulates it where it lies */
  onPupaDie: ((b: BroodItem) => void) | null = null;
  /** pupae the fungus killed (`pupaInfection`) */
  pupaeKilled = 0;
  /** pupae its nurses destroyed for the fungus in them (`pupaCull`) */
  pupaeCulled = 0;
  /** the slot the last ant born took (spawnHome), so a hatching pupa's load can follow it */
  lastBorn = -1;
  /**
   * called as ant i dies, with the layer and cell it dies on, before its slot is cleared (its load and strain still
   * read): the game's fungus grows out of a host dead on the plane, where no corpse is kept (ja-2bw.7, owner 2026-11-12)
   */
  onDie: ((i: number, layer: number, x: number, y: number) => void) | null = null;
  /** Whether ant i carries a corpse (drawn as one, not as soil). */
  carriesCorpse(i: number): boolean {
    return this.corpse[i] === 1;
  }
  /** Whether ant i carries food between chambers (a porter), not home from outside (a forager). */
  porting(i: number): boolean {
    return this.porter[i] === 1;
  }
  /** corpses carried to the midden (one world: buried at the hole, on the plane) */
  buried = 0;
  /** one world: ants that climbed out onto the plane, and went down into the curtain */
  crossedUp = 0;
  crossedDown = 0;
  /** one world: food carried down a hole (home), and food carried up one (a carrier lost in a rival's tunnels, climbing out) */
  carriedDown = 0;
  carriedUp = 0;
  /** where this ant believes its goal is, this tick (a scratch: no allocation per ant) */
  belief: Nest = { x: 0, y: 0, r: 0 };
  /** the curtain: the entrance as a small nest to head for (null on the plane) */
  entrance: Nest | null = null;
  /** the curtain: the entrance's column, where the mound's crater is, and its row (the hole's cell) */
  entranceCol = 0;
  entranceRow = 0;
  /** the curtain: every nest's entrance column (no mound buries a hole, the rival's included) */
  holes: number[] = [];
  /** the curtain: cells of soil brought out that found no room on the mound (the sky's top on both sides; never seen in play) */
  moundLost = 0;
  /** the curtain: loose pellets picked up off the mound, dropped on it again, put into unused space underground, and lost with ants that died */
  loosePicked = 0;
  looseDropped = 0;
  looseFilled = 0;
  /** the curtain: loose pellets taken down to backfill, and of them, carried back out having found nowhere to fill */
  looseDown = 0;
  looseBack = 0;
  looseLost = 0;
  /** the curtain: cells of mound heaped so far, or tried (no room at the sky's top): ⌊pellets out × SWELL⌋ once caught up */
  heaped = 0;
  /** the point the current ant is homing to (see homeGoal): the m-line runs to it */
  goalX = 0;
  goalY = 0;
  /** the curtain: where the ant being stepped believes the hole is, across the ground (see believe, towardHole) */
  holeX = 0;
  /**
   * One world (ja-web): carriers that came down the colony's hole with food this tick, and last tick's, which every ant
   * held at the top of the shaft meets (each carrier walks down past all of them). Not by cell: the returns above are
   * keyed by cell with no layer. A count for the whole hole stands for an encounter only while the gate is the top
   * WAIT_STEPS cells of one shaft; if the gate grows, or a side tunnel opens near the top, key it by cell (PR #68 N3).
   */
  holeIn = 0;
  holeSeen = 0;
  /** one world (ja-web): ants held at the gate at the top of the shaft, last tick */
  gateHeld = 0;
  /** raid scouts sent out (`leave` answered "raid", or a scout on a broadcast raid stance), finders that went home to tell, and ants a raid trail recruited: counters, read by the assays */
  raidScouts = 0;
  finds = 0;
  recruits = 0;
  /** enemy ants per cell, kept by the game each tick; null when there is no rival */
  enemies: CellCounts | null = null;
  /** how many numbers an odour is (params.odourAxes): ant i's odour is odour[i × odourAxes ..] */
  readonly odourAxes: number;
  /** the weights this colony's ants measure an odour distance with (params.odourWeights, checked): null is every axis at 1, the plain distance; every comparison an ant of this colony makes passes it (S3, PRD §91) */
  readonly odourW: Float64Array | null;
  /**
   * The learned foe (S4, foe.ts): each ant's foe template (K axes interleaved, as `odour`) and its strength 0..1 (0: none). Both null unless params.foeMemory is above 0,
   * so a game without it allocates, saves and reads nothing of the kind.
   */
  readonly foeVec: Float32Array | null;
  readonly foeStr: Float32Array | null;
  /** the colony's odour, one number per axis: the nest's gestalt, which ants at the nest relax toward and newborns take */
  readonly nestVec: Float64Array;
  /** where a daughter colony's nest odour drifts to from her mother's (ja-lo8.9.1, recognition.ts driftAimVec), per axis; NaN: it doesn't drift */
  readonly aimVec: Float64Array;
  /** the nest odour's first axis: the whole odour while the game has one axis, and what the page colours a colony by */
  get nestOdour(): number {
    return this.nestVec[0] as number;
  }
  set nestOdour(v: number) {
    this.nestVec[0] = v;
  }
  /** the drift aim's first axis (NaN: none) */
  get odourAim(): number {
    return this.aimVec[0] as number;
  }
  set odourAim(v: number) {
    this.aimVec[0] = v;
  }
  /** ant i's odour on one axis (the page reads axis 0 for colour) */
  odourAt(i: number, axis = 0): number {
    return this.odour[i * this.odourAxes + axis] as number;
  }
  /** another colony's scent, for ants whose perception reads it: the one this colony would raid, its nearest rival (set by the game; null with no rival) */
  foreign: Pheromones | null = null;
  /** what can be felt by touch on each cell this tick (hunger.ts): begging larvae, a hungry queen, need passed on; rebuilt every tick, not saved */
  felt = new FeltGrid();
  /** where the young (age band 0) are underground this tick, for youngMet (task reversion, ja-7r7x); filled only with revert on */
  youngs = new FeltGrid();
  /** where brood lies this tick, for broodMet (task reversion, ja-7r7x); filled only with revert on */
  broods = new FeltGrid();
  /** the fullest crop on each cell this tick (cropFeed, ja-638i) */
  cropDonors = new DonorGrid();
  /** the best-fed ant on each cell this tick, for food shared by mouth (hunger.ts); rebuilt every tick, not saved */
  donors = new DonorGrid();
  /** what the ants on each cell carry of the queen's scent, for the mean they share by contact (royal.ts); rebuilt every tick, not saved */
  scentSum = new MeanGrid();
  /** the strongest queen's scent perceived on each cell this tick (scent × scentGain): what nurses rear gynes by; rebuilt every tick, not saved */
  perceived = new FeltGrid();
  /** Free the chunks the colony's per-tick grids hold nothing in (an endless game's housekeeping: they would keep every chunk the ants have been over). */
  trimScratch(): void {
    for (const g of [this.felt, this.youngs, this.broods, this.perceived]) g.trim();
    this.cropDonors.trim();
    this.donors.trim();
    this.scentSum.trim();
  }

  /** this colony's own ants per cell, kept by the game each tick underground; null on its own */
  friends: CellCounts | null = null;
  /** this colony's ants per cell (the game's occupancy), for the odds an ant senses by touch on meeting strangers (MR 4) */
  nestmates: CellCounts | null = null;
  /** where raiders go: the nest of the colony raided (in the curtain, its hole); set by the game, the nearest rival of any number */
  raidTarget: Nest | null = null;
  /** the curtain: the raided colony's chamber, where raiders go once in at its hole (set by the game) */
  raidNest: Nest | null = null;
  /** the raided colony's marks: its midden, which raiders shy from (set by the game with raidTarget) */
  raidMarks: Pheromones | null = null;
  /** every other colony's nest, however many (set by the game): whose ground a column is, and which way the midden faces */
  others: Nest[] = [];
  time = 0;
  /**
   * What the game's clock is ahead of this colony's own by (a world day, GameParams.day): a colony's `time` starts at 0 when it is built and stops while it sleeps, but the sky is the
   * game's. The game sets it each tick when it has a day; 0 otherwise, so `sky` is `time` exactly.
   */
  skyShift = 0;
  /** The clock the day is read on: the game's, so every colony of a world shares one sky (heat.ts). */
  get sky(): number {
    return this.time + this.skyShift;
  }
  /** food units brought home */
  stored = 0;
  /** stored food not yet turned into ants */
  larder = 0;
  /** soil cells this colony dug open, and pellets of it dropped on the mound at the nest */
  soilDug = 0;
  soilOut = 0;
  /** pellets put back into unused space on the way home (backfill), and pellets lost with ants that died carrying them */
  soilFilled = 0;
  soilLost = 0;
  /**
   * How often the nest code decided from something an ant can't sense (docs/vision.md, the gap table's rows for digging,
   * chambers and the mound): the nest lab's measure of how scripted the nest still is (nestMetrics.ts, PRD §98). Counts
   * only: never saved, never read by the game.
   */
  readonly scriptedReads: ScriptedReads = {
    crowded: 0,
    chamberRoom: 0,
    chamberDepth: 0,
    widenDepth: 0,
    broodPull: 0,
    roleFor: 0,
    chamberGoal: 0,
    moundReach: 0,
  };
  /** ants lost */
  losses = 0;
  births = 0;
  /** mode choices made by the policy */
  decisions = 0;
  /** which of the SITUATIONS the policy has been asked about: what a cached Jev policy would pay for */
  seen = new Uint8Array(SITUATIONS);
  /** the species' own mode-lane situation (ja-fnd.5.10, setSituation), or null: the generic one, encoded by packSituation */
  own: {
    schema: Schema<SpeciesSituation>;
    sense: ((c: Colony, i: number) => Readonly<Record<string, unknown>>) | null;
    modeStride: number;
    /** the values each of its fields may take, by name: a sensed value outside them is refused (it would encode as another situation) */
    allowed: ReadonlyMap<string, readonly unknown[]>;
  } | null = null;
  rng: () => number;
  /** whether the mode policy drew its answer just now (policyDraw): set in the call, read by decide right after it */
  policyDrew = false;
  /**
   * The `draw` decide hands the mode policy (ja-nan3): the colony's own rng, noting that it was used. A policy
   * draws only from an answer with Jev's probabilities (weighted.ts), so a game that never meets one draws as before.
   */
  readonly policyDraw: Draw = Object.defineProperty(
    (): number => {
      this.policyDrew = true;
      return this.rng();
    },
    "temperature",
    { get: () => this.params.sampleTemp },
  ) as Draw;
  /**
   * What makes the response draws this game's (antDraw): a uniform from the colony's rng, taken the first time a response is
   * drawn; −1 until then, so a game that never meets a weighted response draws nothing more than it did (the golden masters).
   */
  drawSalt = -1;
  /** the ant antDraw is handing out draws for */
  #drawAnt = 0;
  /** each ant's part of its draws' hash (antDraw): the FNV state of `${drawSalt}|${i}|${gen}`, its phase, the generation and salt it is for */
  #drawPartGen: Float64Array;
  #drawPartHash: Int32Array;
  #drawPartPhase: Float64Array;
  /** each ant's FNV state after `${drawSalt}|${i}|${gen}|${epoch}|` and the epoch it is for (NaN: none yet): a draw then hashes only its salt */
  #drawEpoch: Float64Array;
  #drawEpochHash: Int32Array;
  #drawPartSalt = -1;
  readonly #antDraw: AntDraw = Object.defineProperty(
    (salt: string): number => {
      if (this.drawSalt < 0) this.drawSalt = this.rng();
      const i = this.#drawAnt;
      // The ant's part of the hash, `${drawSalt}|${i}|${gen}`, is the same for every draw of its life: hashed once per ant and generation
      // (PRD §95; the draw was the hash of the whole string each time). A load may set drawSalt: then every ant's part is made again.
      if (this.#drawPartSalt !== this.drawSalt) {
        this.#drawPartSalt = this.drawSalt;
        this.#drawPartGen.fill(-1);
      }
      if (this.#drawPartGen[i] !== this.gen[i]) {
        const h = fnvOn(FNV_START, `${this.drawSalt}|${i}|${this.gen[i]}`);
        this.#drawPartGen[i] = this.gen[i]!;
        this.#drawPartHash[i] = h;
        this.#drawPartPhase[i] = unitFrom(h);
        this.#drawEpoch[i] = NaN;
      }
      // Its own clock: an ant draws afresh every `reroll` seconds, each ant at its own phase (not the whole colony at once).
      const r = this.params.reroll;
      const epoch = r > 0 ? Math.floor(this.time / r + this.#drawPartPhase[i]!) : 0;
      // The hash of `|${epoch}|${salt}` from the ant's part, in two pieces (FNV runs left to right): the epoch's piece is kept until the
      // epoch turns, so a draw hashes its salt alone and builds no string (PRD §95).
      if (this.#drawEpoch[i] !== epoch) {
        this.#drawEpoch[i] = epoch;
        this.#drawEpochHash[i] = fnvOn(this.#drawPartHash[i]!, `|${epoch}|`);
      }
      return unitFrom(fnvOn(this.#drawEpochHash[i]!, salt));
    },
    "temperature",
    { get: () => this.params.sampleTemp },
  ) as AntDraw;

  /**
   * The draw ant `i`'s response hooks are handed (ja-m7rr; weighted.ts AntDraw): the same uniform for the same hook and
   * situation while the ant holds it, until its next `reroll`. One object for every ant, so handing it out allocates nothing; a
   * draw itself hashes two strings (a game whose six hooks all draw ran 10–14 % slower, review of #223: cache the ant's part of
   * the hash if a response lane is ever asked on the page).
   */
  antDraw(i: number): AntDraw {
    this.#drawAnt = i;
    return this.#antDraw;
  }
  /** sensor readings for the ant being stepped: food, home, alarm × left, front, right */
  s = new Float64Array(9);

  /**
   * A colony on `map`. In one world (`world`, docs/one-world.md §2) `map` is the curtain, its home, where its nest, queen
   * and brood are and every ant starts; the plane is its second layer, where it forages (layers: PLANE, CURTAIN).
   */
  constructor(
    map: WorldMap,
    params: Partial<ColonyParams> = {},
    rng: () => number = Math.random,
    policy: Policy = localPolicy,
    world: {
      plane: WorldMap;
      line: Transect;
      /** the game layer of this colony's curtain (its line's), 1 for the first line */ layer?: number;
      /** the index of its line in the world */ lineIndex?: number;
      /** the colony's index among the plane's nests, when it differs from `params.nest` (its index among its curtain's) */ planeNest?: number;
    } | null = null,
  ) {
    this.map = map;
    this.params = { ...DEFAULT_COLONY, ...params };
    // Its own copy: a save loads into it, and a sweep changes it, for this colony alone.
    this.params.backfill = { ...this.params.backfill };
    this.params.digging = { ...this.params.digging };
    this.params.senseDig = { ...this.params.senseDig };
    this.params.senseSpoil = { ...this.params.senseSpoil };
    this.params.senseBrood = { ...this.params.senseBrood };
    this.params.perturb = { ...this.params.perturb };
    this.params.senseStart = { ...this.params.senseStart };
    if (params.maxAnts === undefined) this.params.maxAnts = Math.max(this.params.antCount, Math.round(this.params.antCount * 1.5));
    this.nest = map.nests?.[this.params.nest] ?? map.nest;
    if (map.sky && this.nest.entrance) {
      this.entrance = { x: this.nest.entrance.x, y: this.nest.entrance.y, r: ENTRANCE_R };
      cellOf(this.nest.entrance.x, this.nest.entrance.y);
      this.entranceCol = CELL[0];
      this.entranceRow = CELL[1];
    }
    this.policy = policy;
    this.rng = rng;
    // On the plane, the food trail holds up to foodCapPlane (behaviour MR 3): under main's cap a busy trail sat at it near the
    // nest, and a follower couldn't tell a strong trail from a weak (unless the colony's params set a cap of their own).
    const chans = channelParams(this.params.channels);
    if (this.onPlane && this.params.channels.food?.max === undefined) chans.food = { ...chans.food, max: this.params.foodCapPlane };
    this.ph = new Pheromones(map, chans, this.params.channelSet);
    const slots = {} as LayerSlots;
    if (world) {
      // One world: home is the curtain, bound now and between ticks.
      this.home = world.layer ?? CURTAIN;
      this.cur = this.home;
      this.lineIndex = world.lineIndex ?? 0;
    }
    storeLayer(this, slots);
    if (world) {
      // The plane: its nest is the disc round the hole (no entrance: the hole is the way in, not a nest to dig), and the
      // colony's scent there has the plane's food cap, as on any open ground. Its Pheromones draws no random numbers.
      const top = channelParams(this.params.channels);
      if (this.params.channels.food?.max === undefined) top.food = { ...top.food, max: this.params.foodCapPlane };
      const planeNest = world.planeNest ?? this.params.nest;
      const nest = world.plane.nests[planeNest];
      if (!nest) throw new Error(`one world: the plane has no nest ${planeNest}`);
      const plane: LayerSlots = {
        map: world.plane,
        ph: new Pheromones(world.plane, top, this.params.channelSet),
        nest,
        entrance: null,
        entranceCol: 0,
        entranceRow: 0,
        holes: [],
        outDist: null,
        outCells: [],
        outVersion: -1,
        outAt: -Infinity,
        enemies: null,
        nestmates: null,
        friends: null,
        foreign: null,
        raidMarks: null,
        raidTarget: null,
        raidNest: null,
        others: [],
      };
      // Indexed by the game's layer: the plane, and this colony's own curtain. On a later line's curtain the ones between are holes (a colony is on no
      // other line's curtain): read them as `colony.layers[l]` with a guard, never by walking `layers` expecting an entry for each.
      this.layers = [];
      this.layers[PLANE] = layerView(this, PLANE, plane);
      this.layers[this.home] = layerView(this, this.home, slots);
      this.line = world.line;
    } else this.layers = [layerView(this, 0, slots)];
    seeHoles(this);
    const n = this.params.maxAnts;
    this.n = n;
    this.#drawPartGen = new Float64Array(n).fill(-1);
    this.#drawPartHash = new Int32Array(n);
    this.#drawPartPhase = new Float64Array(n);
    this.#drawEpoch = new Float64Array(n).fill(NaN);
    this.#drawEpochHash = new Int32Array(n);
    this.odourAxes = this.params.odourAxes;
    this.odourW = checkOdourWeights(this.params.odourWeights, this.odourAxes);
    const foe = (this.params.foeMemory ?? 0) > 0;
    this.foeVec = foe ? new Float32Array(n * this.odourAxes) : null;
    this.foeStr = foe ? new Float32Array(n) : null;
    this.nestVec = odourVector(this.params.odour, this.odourAxes);
    this.aimVec = new Float64Array(this.odourAxes).fill(NaN);
    Object.assign(this, makeAntArrays(n, this.params));
    // The queen lies on the royal chamber's floor: its bottom row, in the cell nearest the chamber's centre.
    if (this.entrance && map.chambers)
      this.queen = {
        alive: true,
        ...this.royalFloor(map.chambers),
        load: 0,
        strain: 0,
        resist: 0,
        show: 1,
        signal: 1,
        shift: 0,
        harm: 0,
        energy: 1,
        unfed: 0,
        held: 0,
      };
    // Colonies step their fields on different ticks, so a tick never pays for every colony's at once.
    this.ph.phase((this.params.nest % 2) * 0.5);
    if (world) (this.layers[PLANE] as Layer).ph.phase((this.params.nest % 2) * 0.5);
    for (let k = 0; k < this.params.antCount; k++) placeNewborn(this, k);
    // The founders carry the colony's steady share of the queen's scent (else every nurse perceives none at the start).
    if (this.housed) this.scent.fill(scentShare(this.params.antCount), 0, this.params.antCount);
    // The founding workers are of all ages (from birth to half a lifespan), so they don't all die at once.
    if (this.housed) for (let k = 0; k < this.params.antCount; k++) this.age[k] = this.rng() * 0.5 * this.lifespan[k];
  }

  /**
   * Bind layer l: the colony's fields become l's (its map, scent, nest, hole, cached way out, wiring), the bound layer's
   * put back in its slots first. Every switch on the map's kind then reads the layer of the ant being stepped. A colony on
   * one layer never swaps: it returns at once.
   */
  bind(l: number): void {
    if (this.layers.length === 1 || l === this.cur) return;
    storeLayer(this, (this.layers[this.cur] as LayerView)[SLOTS]);
    this.cur = l;
    loadLayer(this, (this.layers[l] as LayerView)[SLOTS]);
  }

  /** The game's wiring for layer l (Game.wire, aimAt): into the colony's fields while l is bound, else into l's slots. */
  wire(l: number, patch: Wiring): void {
    Object.assign(this.layers[l] as Layer, patch);
  }

  /** Where the queen lies (world position): the royal chamber's floor row, the cell on it nearest the founding chamber's centre. */
  royalFloor(ch: Chambers): { x: number; y: number } {
    const royal = ch.list.find((c) => c.colony === this.params.nest && c.role === "royal");
    if (!royal) return { x: this.nest.x, y: this.nest.y };
    const y = royal.floorRow;
    let best = { x: this.nest.x, y: this.nest.y };
    let bestD = Infinity;
    for (let x = royal.x0; x <= royal.x1; x++) {
      if (ch.at(x, y) !== royal.id) continue;
      const d = Math.abs(centreX(x, y) - this.nest.x);
      if (d < bestD) {
        bestD = d;
        best = { x: centreX(x, y), y: centreY(y) };
      }
    }
    return best;
  }

  /** The cell ant i is in, into CELL (cached for its current position). */
  antCell(i: number): void {
    const x = this.x[i];
    const y = this.y[i];
    if (x !== this.cellAtX[i] || y !== this.cellAtY[i]) {
      cellOf(x, y);
      this.cellX[i] = CELL[0];
      this.cellY[i] = CELL[1];
      this.cellAtX[i] = x;
      this.cellAtY[i] = y;
      return;
    }
    CELL[0] = this.cellX[i];
    CELL[1] = this.cellY[i];
  }

  /**
   * Bind a lane's policy to this colony (the one place a policy is set after the constructor: the page's Jev client, the assays and the tests go through it,
   * not a field). "mode": an ant's choice in its situation; "steer": its steering weights.
   */
  bindPolicy(lane: "mode", fn: Policy): void;
  bindPolicy(lane: "steer", fn: SteerPolicy): void;
  bindPolicy(lane: "mode" | "steer", fn: Policy | SteerPolicy): void {
    if (lane === "steer") {
      (this as { steerPolicy: SteerPolicy }).steerPolicy = fn as SteerPolicy;
      return;
    }
    (this as { policy: Policy }).policy = fn as Policy;
  }

  /** Ant i as a healthy ant: it perceives the world as it is, gives off no calming cue, and smells of its nest alone (from the next odour step). */
  asIs(i: number): void {
    this.gainFood[i] = 1;
    this.gainHome[i] = 1;
    this.gainAlarm[i] = 1;
    this.foreignFood[i] = 0;
    this.clock[i] = 1;
    this.tolerance[i] = this.params.tolerance;
    this.calm[i] = 0;
    this.rouse[i] = 0;
    this.mask[i] = 0;
    this.layGain[i] = 1;
    this.crossLay[i] = 0;
    this.quiet[i] = 0;
    this.estrange[i] = 0;
    this.gainMarks[i] = 1;
    this.swapMarks[i] = 0;
    this.regicide[i] = 0;
    this.show[i] = 1;
    this.scentGain[i] = 1;
  }

  /** Whether ant i holds brood in its jaws (a nurse carrying an egg, larva or pupa): what the fungus in it senses as `carrying`. */
  holdsBrood(i: number): boolean {
    return this.broodHeld[i] === 1;
  }

  /** What ant i holds, as a response sees it. */
  item(i: number): Item {
    return this.carrying[i] ? "food" : this.pellet[i] ? (this.corpse[i] ? "corpse" : "soil") : this.broodHeld[i] ? "brood" : "none";
  }

  /**
   * Where ant i is, as it can tell (responses.ts: Where). Underground (curtain): in one of its own chambers, in its own
   * tunnels, or "out" in a stranger's; on the ground or the plane: at its hole (within the nest's radius) or out.
   * Leaves the shared CELL as it found it.
   */
  place(i: number): Where {
    const l = this.layer[i];
    if (l === this.cur) return placeOn(this, i);
    const was = this.cur;
    this.bind(l);
    try {
      return placeOn(this, i);
    } finally {
      this.bind(was);
    }
  }

  /** Whether ant i is tired: past its patience, or not yet fully rested since it was (ja-q47). */
  isTired(i: number): boolean {
    return this.tired[i] === 1 || this.fatigue[i] > this.patience(i);
  }

  /** The fatigue at which ant i tires: the colony's patience, shortened by planePatience on one world's plane (ja-lp4.15). */
  patience(i: number): number {
    return this.line !== null && this.layer[i] === PLANE ? this.params.patience * this.params.planePatience : this.params.patience;
  }

  /** Whether ant i stands in its own nest (not a stranger's), by its cell. Leaves the shared CELL as it found it. */
  ownNestHere(i: number): boolean {
    const keepX = CELL[0];
    const keepY = CELL[1];
    this.antCell(i);
    const own = this.inOwnNest(CELL[0], CELL[1]);
    CELL[0] = keepX;
    CELL[1] = keepY;
    return own;
  }

  /** Living ants. */
  get population(): number {
    let s = 0;
    for (const v of this.alive) s += v;
    return s;
  }

  /** A new ant at the nest, in the first free slot (at world (x, y) if given: where its pupa lay); false when the colony is at its cap. */
  spawn(x?: number, y?: number, age = 0): boolean {
    if (this.cur === this.home) return spawnHome(this, x, y, age);
    const was = this.cur;
    this.bind(this.home);
    try {
      return spawnHome(this, x, y, age);
    } finally {
      this.bind(was);
    }
  }

  /**
   * Food at home that won't become ants (a full larder). On the plane the larder
   * becomes ants at once while there is room, so it is all of it. With a queen (the curtain) the larder also holds
   * what her brood will be fed, and fills while the colony grows: only food beyond that, at the cap, is spare.
   */
  spare(): number {
    if (!this.housed) return this.larder;
    if (!this.orphaned && this.population + this.brood.size < this.params.maxAnts) return 0; // orphaned, it will never grow: its food is spare
    return this.larder + this.inJaws + this.inCrops - this.brood.owed();
  }

  /** The queen dies (a raider at her side; later, the fungus): the colony is orphaned, it lays no more eggs. */
  killQueen(): void {
    if (this.queen) this.queen.alive = false;
  }

  /**
   * Ant i's age band (nest slice 6, Tschinkel's zoning by age): 0 young (nurses, deep with the queen and brood),
   * 1 middle-aged (dig and carry inside), 2 old (forage). Shares of the mean lifespan; on the plane every ant is old.
   */
  band(i: number): 0 | 1 | 2 {
    if (!this.housed) return 2;
    const a = this.age[i] / this.params.lifespan;
    return a < this.params.youngShare ? 0 : a < this.params.middleShare ? 1 : 2;
  }

  /** Whether ant i may go out onto the ground: the young never (they nurse); the rest may. */
  mayGoOut(i: number): boolean {
    // The young never; the rest may (the middle-aged dig and carry inside, the old climb out to forage: outbound). A hard
    // limit on the middle-aged (out only while foragers were short) kept a crowd of them at the hole being put back.
    // An old ant reverted to nursing (ja-7r7x) stays in like the young.
    return this.band(i) !== 0 && !this.reverts(i);
  }

  /**
   * Whether old ant i has reverted to nursing (task reversion, ja-7r7x, docs/task-reversion.md): at home underground, it
   * has met almost no young nestmates lately (`youngMet` below REVERT_BELOW) but has met brood (`broodMet` at least
   * BROOD_MET_MIN), and it is among the share `revert` of the
   * old that revert at all (its own threshold, drawn from its index). It then nurses as the young do.
   */
  reverts(i: number): boolean {
    const share = this.params.revert;
    if (share <= 0 || !this.housed || this.under[i] !== 1 || this.youngMet[i] >= REVERT_BELOW || this.broodMet[i] < BROOD_MET_MIN)
      return false;
    if (this.band(i) !== 2) return false;
    return ((i + 1) * 0.6180339887498949) % 1 < share;
  }

  /** The other colonies' holes (or nests, on the plane), and the raid target if the game set no others. */
  otherHoles(): { x: number; y: number }[] {
    const out: { x: number; y: number }[] = this.others.map((o) => o.entrance ?? o);
    if (this.raidTarget && !out.some((o) => Math.abs(o.x - this.raidTarget!.x) < 1)) out.push(this.raidTarget);
    return out;
  }

  /** Whether cell (cx, cy) is nearer this colony's hole than any other colony's (raiding: still at home, or already at theirs). */
  inOwnNest(cx: number, cy: number): boolean {
    if (!this.entrance) return true; // the plane: everywhere is home ground
    const x = centreX(cx, cy);
    const own = Math.abs(x - this.entrance.x);
    // The same holes as otherHoles, without building its array: this runs for every carrier every step (Touch.place).
    let raidListed = !this.raidTarget;
    for (const n of this.others) {
      const o = n.entrance ?? n;
      if (Math.abs(x - o.x) < own) return false;
      if (!raidListed && Math.abs(o.x - this.raidTarget!.x) < 1) raidListed = true;
    }
    return raidListed || Math.abs(x - this.raidTarget!.x) >= own;
  }

  /** The hole of the nearest other colony (the midden faces it), or null alone. */
  neighbour(): { x: number; y: number } | null {
    if (!this.entrance) return null; // the plane has no hole to face
    let best: { x: number; y: number } | null = null;
    for (const o of this.otherHoles()) if (!best || Math.abs(o.x - this.entrance.x) < Math.abs(best.x - this.entrance.x)) best = o;
    return best;
  }

  /** The aphids' odour in the air (aphids.ts, ja-nzkg.3): the game's, shared by its colonies; null until a clump is put down. */
  aphidOdour: AphidOdour | null = null;
  /**
   * Whether ant i, heading h, smells aphids in the air (docs/aphids.md, ja-nzkg.3) on any of its three sensors, within its
   * species' aphidPlume; if so, the turn of at most `max` toward the strongest is left in plumeTurn. Leaves CELL as it found it.
   */
  smellsAphids(i: number, h: number, a: number, max: number): boolean {
    const dist = this.aphidOdour?.dist;
    if (!dist) return false;
    const frame = this.aphidOdour?.frame ?? undefined;
    const keepX = CELL[0];
    const keepY = CELL[1];
    const range = this.params.aphidPlume;
    const d = this.params.sensorDistance;
    const read = (b: number) => {
      cellOf(this.x[i] + Math.cos(b) * d, this.y[i] + Math.sin(b) * d);
      return plumeAt(dist, this.map, range, CELL[0], CELL[1], frame);
    };
    const l = read(h - a);
    const f = read(h);
    const r = read(h + a);
    CELL[0] = keepX;
    CELL[1] = keepY;
    if (Math.max(l, f, r) <= 0) return false;
    this.plumeTurn = climb(l, f, r, max);
    return true;
  }

  /**
   * Whether ant i touches a living aphid clump (docs/aphids.md finding 5, ja-nzkg.4): on the plane, on an aphid cell or one of
   * the six beside it, by contact (the plume's first step). The clump in contact is a cuticular cue the sense table has.
   */
  atAphids(i: number): boolean {
    const dist = this.aphidOdour?.dist;
    if (!dist || (!this.onPlane && (this.line === null || this.cur !== PLANE))) return false;
    const keepX = CELL[0];
    const keepY = CELL[1];
    cellOf(this.x[i], this.y[i]);
    const frame = this.aphidOdour?.frame;
    const { w, h } = frame ?? this.map.size;
    const col = CELL[0] - (frame ? frame.x0 : this.map.x0);
    const row = CELL[1] - (frame ? frame.y0 : 0);
    CELL[0] = keepX;
    CELL[1] = keepY;
    if (col < 0 || row < 0 || col >= w || row >= h) return false;
    const d = dist[row * w + col]!;
    return d >= 0 && d <= 1;
  }

  /**
   * Whether an ant taking food at cell (cx, cy) takes an aphid instead (docs/aphids.md finding 6, ja-nzkg.5): on a living aphid
   * cell, with the chance aphidPrey; the clump loses the aphid and the honeydew stays. Draws a number only on an aphid cell.
   */
  preyAphid(cx: number, cy: number): boolean {
    const o = this.aphidOdour;
    if (this.params.aphidPrey <= 0 || !o?.dist) return false;
    const frame = o.frame;
    const { w, h } = frame ?? this.map.size;
    const col = cx - (frame ? frame.x0 : this.map.x0);
    const row = cy - (frame ? frame.y0 : 0);
    if (col < 0 || row < 0 || col >= w || row >= h || o.dist[row * w + col] !== 0) return false;
    const clump = clumpAt(o.clumps, cx, cy);
    if (!clump || this.rng() >= this.params.aphidPrey) return false;
    clump.eaten += 1;
    this.map.foodTotal += 1; // food the map never held, counted as honeydew is, so the stats' share stays a share (review of #243, N4)
    return true;
  }

  /** The turn up the food plume (smellsFood's answer, radians), read by the caller at once. */
  plumeTurn = 0;
  /** The food plume on the plane (ja-rf5.4, plume.ts PlumeState): built only for a species with foodPlume. */
  plume: Int16Array | null = null;
  plumeEpoch = -1;
  plumeFood = -1;
  /** On an endless plane the cells the plume covers (a window round the hole, plume.ts plumeFrame), made at the first read from the nest; null on a bounded map. Not saved: derived from the nest. */
  plumeBox: Frame | null = null;
  /**
   * Whether ant i, heading h, smells food in the air (ja-rf5.4, plume.ts) on any of its three sensors (h − a, h, h + a); if so, the
   * turn of at most `max` toward the strongest is left in plumeTurn. Leaves the shared CELL as it found it.
   */
  smellsFood(i: number, h: number, a: number, max: number): boolean {
    const keepX = CELL[0];
    const keepY = CELL[1];
    const range = this.params.foodPlume;
    let frame: Frame | undefined;
    if (this.map.endless) {
      if (this.plumeBox === null) {
        cellOf(this.nest.x, this.nest.y);
        this.plumeBox = plumeFrame(CELL[0], CELL[1]);
      }
      frame = this.plumeBox;
    }
    const plume = updatePlume(this, this.map, range, this.time, frame);
    const d = this.params.sensorDistance;
    const read = (b: number) => {
      cellOf(this.x[i] + Math.cos(b) * d, this.y[i] + Math.sin(b) * d);
      return plumeAt(plume, this.map, range, CELL[0], CELL[1], frame);
    };
    const l = read(h - a);
    const f = read(h);
    const r = read(h + a);
    CELL[0] = keepX;
    CELL[1] = keepY;
    if (Math.max(l, f, r) <= 0) return false;
    this.plumeTurn = climb(l, f, r, max);
    return true;
  }

  /** Whether ant i, exploring, is a forager on its way out: the old (in the curtain with a queen). */
  outbound(i: number): boolean {
    return this.housed && this.band(i) === 2 && !this.forageDigs(i) && !this.reverts(i);
  }

  /** Whether ant i is an inside worker now: underground, carrying nothing, not allowed out (zoned by age). */
  staysIn(i: number): boolean {
    return this.housed && this.under[i] === 1 && !this.carrying[i] && !this.pellet[i] && !this.mayGoOut(i);
  }

  /** Whether ant i digs: in the curtain with a queen, the middle-aged (the young nurse, the old forage); elsewhere, any explorer. */
  digs(i: number): boolean {
    return !this.housed || this.band(i) === 1 || this.forageDigs(i);
  }

  /**
   * Whether ant i is on a foraging dig (forageDig, ja-16rp, docs/foraging-tunnels.md): an old forager home from a trip
   * with nothing, digging out from the nest at tunnels' ends while its bout lasts. At walkTunnel's dead ends and forks it
   * digs alone and whatever the nest's room (move.ts and hug's start still damp it); it builds no chambers.
   */
  forageDigs(i: number): boolean {
    return this.params.forageDig > 0 && this.digBout[i] > 0 && this.housed && this.band(i) === 2 && !this.reverts(i);
  }

  /** Whether the colony has lost its queen (a curtain colony; a bare field's has none to lose). */
  get orphaned(): boolean {
    return this.queen !== null && !this.queen.alive;
  }

  /**
   * Whether the colony has died out for good (ja-ko75): no ant, no brood, no alate and no living queen. A colony with a queen is never extinct; an
   * orphaned one is once its last ant, pupa and alate are gone (it never grows again: its brood was its last chance). A bare field's colony (no queen at
   * all) is not while its larder can still become ants. The awake rule counts an extinct colony out of the cap and freezes it for good.
   */
  get extinct(): boolean {
    return (
      this.population === 0 &&
      this.brood.size === 0 &&
      this.alates.length === 0 &&
      !this.queen?.alive &&
      (this.queen !== null || this.larder <= 0)
    );
  }

  /** Ant i dies where it stands; food it carried drops on that cell (a soil pellet is just lost; brood it carried lies there). `lost`: a loss (a fight), not old age. */
  kill(i: number, lost = true): void {
    const l = this.layer[i];
    if (l === this.cur) return killOn(this, i, lost);
    const was = this.cur;
    this.bind(l);
    try {
      killOn(this, i, lost);
    } finally {
      this.bind(was);
    }
  }

  /** Pellets in jaws now: dug ones (on their way out, or to fill) and loose ones off the mound (curtain). */
  carriedPellets(): { dug: number; loose: number } {
    let dug = 0;
    let loose = 0;
    for (let i = 0; i < this.n; i++)
      if (this.alive[i] && this.pellet[i] && !this.corpse[i]) {
        if (this.soil[i] !== SOIL_DUG) loose++;
        else dug++;
      }
    return { dug, loose };
  }

  /** Food left on the map; in one world, on both its layers: the plane's piles and the curtain's buried pockets (the strip's food is the plane's, counted there). */
  get foodLeft(): number {
    if (this.layers.length === 1) return this.map.foodLeft;
    let s = 0;
    for (const L of this.layers) if (L) s += L.map.foodLeft; // a hole is a curtain of another line
    return s;
  }

  /** Every ant asks its policy again on its next tick: a new doctrine, or fresh answers from Jev, take effect at once. */
  reconsider(): void {
    this.asked.fill(-1);
  }

  /** The fungus's brush: lay `amount` of a trail on every open cell within `radius` of (x, y), on layer `layer` (home by default). */
  paint(channel: Channel, x: number, y: number, radius: number, amount: number, layer: number = this.home): void {
    if (layer === this.cur) return this.paintOn(channel, x, y, radius, amount);
    const was = this.cur;
    this.bind(layer);
    try {
      this.paintOn(channel, x, y, radius, amount);
    } finally {
      this.bind(was);
    }
  }

  /** paint, with its layer bound. */
  paintOn(channel: Channel, x: number, y: number, radius: number, amount: number): void {
    const { size, x0 } = this.map;
    // An endless plane has no edge (PRD §66 E6.0.2): the whole disc, any row.
    const open = this.map.endless === true;
    for (
      let cy = open ? Math.floor((y - radius) / R - 1) : Math.max(0, Math.floor((y - radius) / R - 1));
      cy <= (open ? Math.ceil((y + radius) / R) : Math.min(size.h - 1, Math.ceil((y + radius) / R)));
      cy++
    )
      for (
        let cx = open ? Math.floor(x - radius - 1) : Math.max(x0, Math.floor(x - radius - 1));
        cx <= (open ? Math.ceil(x + radius) : Math.min(x0 + size.w - 1, Math.ceil(x + radius)));
        cx++
      ) {
        const px = centreX(cx, cy);
        const py = centreY(cy);
        if (rockAt(this.map, cx, cy) || Math.hypot(px - x, py - y) > radius) continue;
        this.ph.deposit(channel, px, py, amount);
      }
  }

  /** The situation ant i was in when its policy last chose its mode, or null if it never chose (a carrier going home is not asked). */
  lastQuestion(i: number): Situation | null {
    const q = this.question[i];
    return this.alive[i] && q >= 0 ? decodeSituation(q) : null;
  }

  /** Distinct situations the policy has been asked about. */
  get situationsSeen(): number {
    let s = 0;
    for (const v of this.seen) s += v;
    return s;
  }

  /** Living ants in each mode. */
  counts(): Record<Mode, number> {
    const c = { explore: 0, follow: 0, return: 0, fight: 0 };
    for (let i = 0; i < this.n; i++) if (this.alive[i]) c[MODES[this.mode[i]] as Mode]++;
    return c;
  }

  /**
   * Ant i starts a trip home (it picked up food, or its policy sent it home): a detour or a wall left
   * over from foraging would otherwise switch its home vector off, and bumps would keep renewing it.
   */
  homeAfresh(i: number): void {
    this.chamberCell[i] = NO_KEY; // a chamber face it was walking up to is no longer its business (review of slice 2)
    this.search[i] = 0; // a search left over from the last trip home
    this.searchA[i] = 0;
    this.groundMin[i] = NaN;
    this.detour[i] = 0;
    this.bumps[i] = 0;
    this.wall[i] = 0;
    this.mx[i] = NaN;
    this.untouched[i] = 0;
    this.bestD[i] = Infinity;
    this.stallT[i] = 0;
  }

  /** Whether the straight way from (x, y) to (tx, ty) is open, felt every half cell: the nest in plain view (or smell) down a clear passage. */
  clearTo(x: number, y: number, tx: number, ty: number): boolean {
    const steps = Math.ceil(Math.hypot(tx - x, ty - y) * 2);
    for (let k = 1; k < steps; k++) if (blocked(this.map, x + ((tx - x) * k) / steps, y + ((ty - y) * k) / steps)) return false;
    return true;
  }

  /**
   * One world's plane (ja-lp4.11): whether world (x, y), `d` from this colony's hole, is on its own mound: within the
   * mound's reach as dug (the farthest a pellet is carried out now, carryOut's 2 + reach; at least HOLE_SIGHT) and on
   * spoil underfoot, which an ant feels (as an undertaker does, onMiddenRing). The reach keeps it colony-specific: the
   * rival's mound smells of strangers. With the plane bound; CELL is left as it was.
   */
  onOwnMound(x: number, y: number, d: number): boolean {
    if (d >= Math.max(HOLE_SIGHT, 2 + planeMoundReach(this.heaped))) return false;
    const spoil = this.map.spoil;
    if (!spoil) return false;
    const c0 = CELL[0];
    const c1 = CELL[1];
    cellOf(x, y);
    const on = spoil.get(CELL[0], CELL[1]) > 0;
    CELL[0] = c0;
    CELL[1] = c1;
    return on;
  }

  /** The role of this colony's chamber at cell (x, y) (a role-less or another colony's chamber reads as tunnel), or null if in none. */
  placeAt(x: number, y: number): Mark | null {
    const ch = this.map.chambers;
    const id = ch ? ch.at(x, y) : -1;
    if (id < 0) return null;
    const c = ch!.list[id]!;
    return c.colony === this.params.nest && c.role !== "none" ? c.role : null;
  }

  /**
   * The chamber ant i, carrying food, takes it to: a porter's chosen one; a forager's, reception once it is a chamber of
   * RECEPTION_MIN cells or more, else the royal chamber. (A reception one or two cells wide, which may never widen, choked
   * colonies: 800–1,900 food piled up in it while the larvae starved, with no idle ant near it to carry it on: review of
   * slice 5, and the F2 fix-up's runs to 3,600 s.)
   */
  foodTo(i: number): number {
    const to = this.portTo[i];
    if (to >= 0) return to;
    const ch = this.map.chambers!;
    let royal = -1;
    for (const c of ch.list) {
      if (c.colony !== this.params.nest || c.cells === 0) continue;
      if (c.role === "reception" && c.cells >= RECEPTION_MIN) return c.id;
      if (c.role === "royal") royal = c.id;
    }
    return royal;
  }

  /**
   * Scratch: chamber `id` as a goal, the colony's nest if it has none: the cell of it nearest its centre (cached while it
   * keeps its size). Its mean position alone can lie in the soil, for a chamber widened round a bend or off one end.
   */
  chamberNest: Nest = { x: 0, y: 0, r: 1.5 };
  goalCells = new Map<number, { cells: number; x: number; y: number }>();
  /** Food wanted per chamber, and food on its way to each (porters carrying it there): for port, worked out once a tick. */
  want = new Map<number, number>();
  enRouteTo = new Map<number, number>();
  portViewAt = -1;
  /** Put `n` food at home: in the royal chamber (with a queen: food lies in chambers), else in the larder. */
  feed(n: number): void {
    if (this.cur === this.home) return feedHome(this, n);
    const was = this.cur;
    this.bind(this.home);
    try {
      feedHome(this, n);
    } finally {
      this.bind(was);
    }
  }

  /** Food into (or, negative, out of) chamber `c`: the larder is the food in the colony's chambers. */
  stock(c: { food: number }, d: number): void {
    c.food += d;
    this.larder += d;
  }

  /**
   * Whether the nest is crowded (the curtain, nest slice 2): fewer floor cells in the colony's chambers than
   * FLOOR_PER_ANT for each ant underground. A crowded nest digs (chambers first); a roomy one barely digs at all
   * (Odontomachus keeps ~2 cm² of floor per worker whatever its size; Rasse & Deneubourg's digging that stops with room).
   * The plane has no chambers: always as before.
   */
  crowded(): boolean {
    const ch = this.map.chambers;
    if (!ch || this.onPlane) return true;
    this.scriptedReads.crowded++;
    return this.inNest * this.params.digging.floorPerAnt > (ch.floorOf[this.params.nest] ?? 0);
  }

  /**
   * Whether ant `i` reads the nest as needing room: the digging gate. With SENSE_DIG off it is `crowded()` (the colony's head
   * count against its floor, a scripted read). On, it is the ant's own encounter rate inside chambers (`encRate`, kept by
   * `meet`): nestmates within a cell and walls round it per cell walked, high in a confined or crowded chamber and low in a
   * roomy one, so a founding queen in a tiny chamber reads confined with no head count. The plane has no chambers: always, as
   * before. `deafRoom` makes the ant deaf to the cue (it always reads "needs room"), for the ablation.
   */
  needsRoom(i: number): boolean {
    const s = this.params.senseDig;
    if (!s.on) return this.crowded();
    if (!this.map.chambers || this.onPlane || s.deafRoom) return true;
    return this.encRate[i] * this.gain(i, this.params.perturb.room) > s.roomAbove;
  }

  /** Whether ant `i` is a host of the sense-manipulation probe (PERTURB.share): a fixed hash of its slot, the same slots in every colony and seed (a host is a slot, not an ant: one born into a dead host's slot is a host). */
  host(i: number): boolean {
    const share = this.params.perturb.share;
    return share > 0 && ((Math.imul(i + 1, 2654435761) >>> 0) % 1000) / 1000 < share;
  }

  /** `g` for a host, 1 for any other ant: the gain a probe puts on the cue an ant reads. */
  gain(i: number, g: number): number {
    return g !== 1 && this.host(i) ? g : 1;
  }

  /**
   * The brood ant `i` counts at its place for the widening pull, 0 to 10 (`hug`; `chamber` is the id of the chamber it stands in, or −1): with SENSE_BROOD off the chamber table's count
   * (`brood`, a colony-wide read, counted as `broodPull`); on, the brood odour at its own cell, `per` to a brood. Deaf: none.
   */
  broodHere(i: number, chamber: number): number {
    const s = this.params.senseBrood;
    if (!s.on) {
      if (chamber < 0) return 0;
      this.scriptedReads.broodPull++;
      return this.map.chambers!.list[chamber]!.brood;
    }
    if (chamber < 0 || s.deaf || !this.ph.has("broodOdour")) return 0;
    return Math.min(10, (Math.max(0, this.ph.read("broodOdour", this.x[i], this.y[i])) * this.gain(i, this.params.perturb.brood)) / s.per);
  }

  /**
   * Update ant `i`'s encounter rate after a step of `step` cells at cell (cx, cy): inside a chamber only (a shaft or tunnel
   * says nothing about the room a chamber offers), the nestmates within one cell (`friends`, itself not counted) plus the
   * closed faces round it (walls), averaged over the last `span` cells walked. The rate is held while the ant is in a tunnel, so a tunnel face reads the last chamber's rate, and an ant that has not yet been in a chamber reads 0 ("roomy"). A no-op with the gate off.
   */
  meet(i: number, cx: number, cy: number, step: number): void {
    const s = this.params.senseDig;
    const ch = this.map.chambers;
    if (!s.on || !ch || this.onPlane || ch.at(cx, cy) < 0) return;
    let n = 0;
    const f = this.friends;
    if (f) {
      n = f.get(cx, cy) - 1;
      for (let d = 0; d < 6; d++) n += f.get(stepX(cx, cy, d), stepY(cy, d));
      if (n < 0) n = 0;
    }
    for (let d = 0; d < 6; d++) if (rockAt(this.map, stepX(cx, cy, d), stepY(cy, d)) !== OPEN) n++;
    const a = Math.min(1, step / s.span);
    this.encRate[i] += (n - this.encRate[i]) * a;
  }

  /**
   * Whether the dig face at (x, y) is full of diggers: the nestmates within two cells (the ant itself not counted) reach
   * `faceFull` (saturation: Toffin et al. 2009, 2010; a model assumption per ant). Never with the gate off or `deafFace` set.
   */
  faceFull(x: number, y: number): boolean {
    const s = this.params.senseDig;
    if (!s.on || !s.faceFull || s.deafFace || !this.friends) return false;
    return nestmatesNear(this.friends, x, y) >= s.faceFull;
  }

  /**
   * Whether cell (x, y) may be part of chamber `c` (null: a new one there): within its rows (CHAMBER_HEIGHT up from its
   * floor), at least CHAMBER_MIN_DEPTH below the ground (as dug, not the mound heaped on it: soilTop), and touching no
   * other chamber. Widening once checked only the rows, from the mound's top: a chamber widened to 4 rows under the ground
   * beside the shaft (review of slice 2), where one started 5 rows down had trapped the pellet carriers.
   */
  chamberSpot(c: Chamber | null, x: number, y: number): boolean {
    if (c && (y > c.floorRow || y <= c.floorRow - CHAMBER_HEIGHT)) return false;
    if (y - this.soilTop(x) < this.params.digging.chamberMinDepth) return false;
    return !this.joinsChamber(x, y, c ? c.id : -1);
  }

  /** The curtain: the ground's top in column x as dug, under any mound heaped on it (the first row that is not sky). */
  soilTop(x: number): number {
    return groundTop(this.map, x);
  }

  /**
   * Whether digging soil cell (x, y) open for chamber `own` (−1: a new one) would join it to another chamber, this
   * colony's or another's. The tunnel rules' spacing check (startable) is bypassed for chamber faces; opening onto a
   * tunnel is fine (a junction), but two chambers dug into one another lose their roles and their floors run together.
   */
  joinsChamber(x: number, y: number, own: number): boolean {
    const ch = this.map.chambers!;
    for (let d = 0; d < 6; d++) {
      const id = ch.at(stepX(x, y, d), stepY(y, d));
      if (id >= 0 && id !== own) return true;
    }
    return false;
  }

  /** Whether a new chamber may start at row cy near column cx: no chamber (of any colony) within the gap for that depth. */
  chamberRoom(cx: number, cy: number, depth: number): boolean {
    const ch = this.map.chambers!;
    this.scriptedReads.chamberRoom++;
    const { chamberGap, chamberGapGrowth, chamberSpread } = this.params.digging;
    const gap = chamberGap + depth * chamberGapGrowth;
    for (const c of ch.list) {
      if (c.cells === 0) continue; // any colony's: a chamber is not started inside or against another nest's
      if (Math.abs(c.floorRow - cy) < gap && cx >= c.x0 - chamberSpread && cx <= c.x1 + chamberSpread) return false;
    }
    return true;
  }

  /**
   * Whether an ant at cell (cx, cy) may dig from there: underground, yes; on the ground line (curtain), no: the
   * hole is the way in (and every face there is crust: see crust), or explorers would pock the ground with holes.
   */
  mayDig(cx: number, cy: number): boolean {
    return this.onPlane || !isSky(this.map, cx, cy);
  }

  /** Whether ant i is in a cell it hasn't looked round yet this trip (leaves its cell in CELL; the cell it looked from before goes in cameFrom). */
  enteredCell(i: number): boolean {
    this.antCell(i);
    const packed = cellKey(CELL[0], CELL[1]);
    if (this.looked[i] === packed) return false;
    this.cameFrom[i] = this.looked[i];
    this.looked[i] = packed;
    return true;
  }

  /** The curtain: whether cell (x, y) is within ENTRANCE_ZONE of any nest's entrance (a rival's hole is no space to fill either). */
  byAnEntrance(x: number, y: number): boolean {
    for (const n of this.map.nests ?? [this.nest])
      if (n.entrance && Math.hypot(centreX(x, y) - n.entrance.x, centreY(y) - n.entrance.y) < ENTRANCE_ZONE) return true;
    return false;
  }

  /** A wall-follower not round after FOLLOW_GIVE_UP: wander a good while, then try afresh. */
  giveUp(i: number): void {
    this.wall[i] = 0;
    this.gx[i] = NO_CELL;
    this.mx[i] = NaN;
    this.bumps[i] = 5;
    this.detour[i] = 8 + 16 * this.rng();
  }

  /** The heading from ant i to the centre of its target cell. */
  towardTarget(i: number): number {
    return Math.atan2(centreY(this.gy[i]) - this.y[i], centreX(this.gx[i], this.gy[i]) - this.x[i]);
  }

  /**
   * A rested forager waiting at home with empty jaws: does it go out this step (behaviour MR 5, docs/activation.md)? Its
   * `leave` response says how soon, from the returns it has felt; "wait" still lets a scout go at `scoutRate`.
   */
  leaves(i: number, dt: number, enemy: boolean): boolean {
    const mode = RETURN;
    // On a raid stance, where the colony recruits by trail, every ant at home is a raider to be: asked in mode fight, so its
    // answer rests on the raid trail and not on food returns (review of #41).
    // (One world, ja-web: at the gate at the top of its shaft too, where the stance is the ant's own.)
    const own = this.onPlane || this.line !== null;
    const asked = this.params.raidGate > 0 && own && this.stanceOf(i) === "raid" ? FIGHT : mode;
    const answer = this.responses.leave(touch(this, i, enemy, asked, "none"), this.antDraw(i));
    // "raid" goes at raidScout: scouts are few (behaviour MR 5.2), and their trail brings the rest.
    const rate = leaveRate(this.params, answer);
    if (!(this.rng() < 1 - Math.exp(-rate * dt))) return false;
    // "raid" (docs/stance.md): it goes out as a raid scout. Recruited, its stance is raid, and its mode policy is asked afresh as one (it
    // starts exploring: see the callers). Where it can't be recruited (the curtain, raidGate
    // 0, or no living rival: N3, S1) "raid" is a wait: it goes at raidScout, a scout like any other.
    if (answer === "raid" && this.params.raidGate > 0 && own && this.raidable) {
      this.recruited[i] = 1;
      this.gone[i] = 0;
      this.raidScouts++;
    }
    return true;
  }

  /** How many living ants act on each stance now (the HUD, where each ant's stance is its own). */
  stanceCounts(): Record<Stance, number> {
    const n: Record<Stance, number> = { forage: 0, defend: 0, raid: 0 };
    for (let i = 0; i < this.n; i++) if (this.alive[i]) n[this.stanceOf(i)]++;
    return n;
  }

  /**
   * The stance ant i acts on (docs/stance.md): its own, from what it senses. Defend while it senses a threat on home ground, raid once
   * recruited, else forage; a raid stance is a bias and not an order. In one world on both layers (the owner's choice, ja-lp4.3): a
   * raider keeps its stance down a rival's shaft. Nobody chooses a stance for the colony.
   */
  stanceOf(i: number): Stance {
    return this.defending[i] ? "defend" : this.recruited[i] ? "raid" : "forage";
  }

  /** Whether ant i is within its nest's radius on the plane. */
  atNestTop(i: number): boolean {
    const dx = this.x[i] - this.nest.x;
    const dy = this.y[i] - this.nest.y;
    return dx * dx + dy * dy < this.nest.r * this.nest.r;
  }

  // ——— one world: crossing at the holes (docs/one-world.md §2, ja-lp4.3) ———

  /**
   * Whether ant i, in `mode`, is going in: carrying food, or homing (the owner's choice: every returner goes down its own
   * hole, as harvester ants do; docs/activation.md). Its own load and mode only. Not one carrying spoil or a corpse out
   * (U3c: on the plane every carrier is returning, and they went straight back down at the hole they came up): only a
   * loose pellet taken home to backfill goes in.
   */
  wantsIn(i: number, mode: number): boolean {
    return this.carrying[i] === 1 || (mode === RETURN && (this.pellet[i] === 0 || this.soil[i] === SOIL_FILL));
  }

  /** Whether ant i is one world's, on the plane, and going in (wantsIn): false at once on any other game. */
  inbound(i: number, mode: number): boolean {
    return this.line !== null && this.cur === PLANE && this.wantsIn(i, mode);
  }

  /** The colony (an index into holeCells) whose hole is plane cell (px, py), or −1. */
  holeAt(px: number, py: number): number {
    const hs = this.holeCells;
    for (let k = 0; k < hs.length; k++) if ((hs[k] as HoleCell).px === px && (hs[k] as HoleCell).py === py) return k;
    return -1;
  }

  /**
   * Put living ant i on layer `layer` at world (x, y), as if it had crossed there (tests: one world's crossings). Out of
   * the nest's layer it is on the surface (`under` 0), on it underground.
   */
  /** crossing.ts atGate, for sense.ts (importing crossing.ts there would close a cycle through homing.ts). */
  atGate(i: number): boolean {
    return atGate(this, i);
  }

  putAnt(i: number, layer: number, x: number, y: number): void {
    this.layer[i] = layer;
    this.x[i] = x;
    this.y[i] = y;
    this.under[i] = layer === this.home && this.entranceOf(layer) ? 1 : 0;
    this.goalKind[i] = 1;
    crossed(this, i);
  }

  /** Whether the bound layer is the plane: no hole into it (the way in is a nest's hole, and a Colony on one field is a plane layer). */
  get onPlane(): boolean {
    return this.entrance === null;
  }

  /** Whether layer l has a hole into it (one world's curtain). */
  entranceOf(l: number): boolean {
    return (this.layers[l] as Layer).entrance !== null;
  }

  /** Advance by dt seconds: ants decide (when their situation changed), steer, lay trail, move; then the fields evaporate and spread, and stored food becomes ants. */
  tick(dt: number, attackCue?: AttackCue): void {
    // Timing on demand (tickProfile.ts): null unless the game is being profiled; it reads the clock only.
    const prof = this.profile;
    const tStart = prof ? prof.now() : 0;
    const p = this.params;
    const rng = this.rng;
    // The layer being stepped (between ticks, and here, home): rebound below for each ant on another layer.
    let { map, ph } = this;
    let home = this.nest;
    const multi = this.layers.length > 1;
    const a = p.sensorAngle;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    this.time += dt;
    // The gates (raids by trail and each ant's own stance on open ground, where there is no hole into the layer; the curtain's
    // hold at the top of the shaft: gatesFor). A colony on two layers works them out for each layer once a tick, and each ant takes its own's.
    const one = this.line !== null;
    const layerGates = multi ? this.layers.map((L) => gatesFor(p, L.entrance === null, one, dt)) : null;
    let { hold, leak, metLeak, rgate, foeLeak, sgate, threatLeak, crowdKeep } =
      layerGates?.[this.cur] ?? gatesFor(p, this.onPlane, one, dt);
    // One world (ja-web): last tick's carriers down the hole are what the ants held at its top meet this tick.
    if (layerGates?.some((g) => g.hold)) {
      this.holeSeen = this.holeIn;
      this.holeIn = 0;
    }
    // Energy and felt hunger (ja-xu6.1): the curtain, where there is a queen and brood.
    if (this.housed) body(this, dt);
    // Heat (ja-rf5.5): only a species with a day of heat.
    if (this.params.heatDay > 0 && this.params.heatBody) heatStep(this, dt);
    const s = new AntStep();
    s.heldNow = 0; // the ants held at the gate this tick (stanceStep counts them)
    // What every stage reads and no stage writes: the tick's own values once, and the bound layer's (again at each layer switch).
    s.p = p;
    s.rng = rng;
    s.dt = dt;
    s.a = a;
    s.ca = ca;
    s.sa = sa;
    s.map = map;
    s.ph = ph;
    s.home = home;
    s.hold = hold;
    s.leak = leak;
    s.metLeak = metLeak;
    s.rgate = rgate;
    s.foeLeak = foeLeak;
    s.sgate = sgate;
    s.threatLeak = threatLeak;
    s.crowdKeep = crowdKeep;
    const combatObserver = combatObservers.get(this);
    const tAnts = prof ? prof.now() : 0;
    for (let i = 0; i < this.n; i++) {
      if (!this.alive[i]) continue;
      // An ant on another layer than the one bound: bind its own (a colony on one layer never does).
      if (multi && this.layer[i] !== this.cur) {
        this.bind(this.layer[i]);
        ({ map, ph } = this);
        home = this.nest;
        ({ hold, leak, metLeak, rgate, foeLeak, sgate, threatLeak, crowdKeep } = layerGates![this.cur]!);
        s.map = map;
        s.ph = ph;
        s.home = home;
        s.hold = hold;
        s.leak = leak;
        s.metLeak = metLeak;
        s.rgate = rgate;
        s.foeLeak = foeLeak;
        s.sgate = sgate;
        s.threatLeak = threatLeak;
        s.crowdKeep = crowdKeep;
      }
      // A host the fungus has taken for its last walk leaves the stages for its own step (lastWalk.ts); nobody is taken until Game.takeHost.
      if (this.taken[i]) {
        takenStep(this, i, s);
        continue;
      }
      if (map.sky) unbury(this, i);
      const pr = prof !== null && prof.samples(i) ? prof : null;
      const t0 = pr ? pr.now() : 0;
      perceive(this, i, s);
      const t1 = pr ? pr.now() : 0;
      stanceStep(this, i, s);
      decide(this, i, s, combatObserver, attackCue);
      const t2 = pr ? pr.now() : 0;
      steer(this, i, s);
      const t3 = pr ? pr.now() : 0;
      // An ant that dug, entered or left a layer, or arrived somewhere has set its own heading.
      const done = moveDig(this, i, s) || arrive(this, i, s);
      if (pr) pr.ant(t0, t1, t2, t3, pr.now());
      if (!done) this.heading[i] = s.h;
    }
    const tAfter = prof ? prof.now() : 0;
    this.gateHeld = s.heldNow;
    // Colony-wide work from here on is the home layer's (the nest, its count of ants in and out, its brood).
    if (multi) this.bind(this.home);
    if (this.entrance) {
      let under = 0;
      let out = 0;
      for (let k = 0; k < this.n; k++) if (this.alive[k]) this.under[k] ? under++ : out++;
      this.inNest = under;
      this.outside = out;
    }
    // Every layer's fields evaporate and spread (on one layer, `ph`'s).
    const tScent = prof ? prof.now() : 0;
    for (const L of this.layers) if (L) L.ph.advance(dt);
    const tScentEnd = prof ? prof.now() : 0;
    for (let j = this.remains.length - 1; j >= 0; j--) if (this.time - this.remains[j]!.died > CORPSE_ROT) this.remains.splice(j, 1);
    // Growth: the queen and brood (nestLife). A colony with no queen (a bare one on a field) grows no more, and ages only if its species is mortal.
    if (this.housed) {
      nestLife(this, dt);
      middenSmell(this, dt);
    } else if (p.mortalWithoutQueen) ageWorkers(this, dt);
    if (prof) {
      prof.part("ants", tAfter - tAnts);
      prof.part("scent", tScentEnd - tScent);
      prof.part("upkeep", tAnts - tStart + (tScent - tAfter) + (prof.now() - tScentEnd));
    }
  }

  /** This colony's state for a save (colonySave.ts saveColony). */
  saveState(): Record<string, unknown> {
    return saveColony(this);
  }

  /** A saved state back into this colony, in place (colonySave.ts loadColony). */
  loadState(saved: Record<string, unknown>): void {
    loadColony(this, saved);
  }

  /** Ask the mode policy about the species' own situation (colonySituation.ts speciesSituation). Null: the generic one. */
  setSituation(
    own: { schema: Schema<SpeciesSituation>; sense?: (c: Colony, i: number) => Readonly<Record<string, unknown>> } | null,
  ): void {
    speciesSituation(this, own);
  }
}
