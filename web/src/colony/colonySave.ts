// A colony's save (docs/refactor.md S3.3, ja-fnd.4.12): its public fields, the private state COLONY_STATE lists, each other layer's own state, and back. Moved out of class Colony as functions over the colony, verbatim but for `this` becoming `c`; saveState and loadState stay the colony's methods and call these.

import type { Colony, Layer } from "./colony.ts";
import { checkOdourWeights } from "./recognition.ts";
import { decode as decodeSave, encode as encodeSave, fillLike, loadFields, saveFields } from "./save.ts";

/**
 * The Layer keys that carry state from tick to tick, which a save keeps for every layer but the bound one (whose values
 * are the colony's own fields, saved with them): its scent, the holes it sees and its cached way out. Every other key
 * is built again: the map, nest and entrance by the constructor and the world, the rest wired by the game (Game.wire,
 * aimAt). tests/save.test.ts holds every key to one list or the other.
 *
 * On today's plane only `ph` changes: it has no entrance, so `seeHoles` leaves its `holes` empty and its way out
 * (`outDist` … `outAt`) is never worked out. Those are saved for completeness, and no test reaches them (#63's review, N3).
 */
export const LAYER_STATE = ["ph", "holes", "outDist", "outCells", "outVersion", "outAt"] as const satisfies readonly (keyof Layer)[];

/** The colony's own state that is not a public field or an ants.ts array, saved by name in `private` (a field added to the colony that carries state between ticks is listed here, or in COLONY_SKIP when it is code or rebuilt on load; tests/soak/save.test.ts holds that). */
export const COLONY_STATE = [
  "cur",
  "ti",
  "alarmAnt",
  "alarmSmelt",
  "oddsNow",
  "t",
  "outDist",
  "outCells",
  "outVersion",
  "outAt",
  "layT",
  "inJaws",
  "inCrops",
  "belief",
  "entrance",
  "entranceCol",
  "entranceRow",
  "holes",
  "heaped",
  "goalX",
  "goalY",
  "holeX",
  "holeIn",
  "holeSeen",
  "s",
  "chamberNest",
  "goalCells",
  "want",
  "enRouteTo",
  "portViewAt",
] as const;

/** Colony fields a save leaves out: what the game wires (the map, the nest, other colonies' scent and grids, raid aims: Game saves those as indices), the layers (the maps and scents again) and the policies. */
export const COLONY_SKIP: ReadonlySet<string> = new Set([
  ...COLONY_STATE,
  "skyShift", // how far the game's clock is ahead of the colony's (a world day): the game sets it every tick (Game.#syncSky), never state
  "plumeTurn", // smellsFood's answer, read in the same tick
  "plumeBox", // an endless plane's plume window: derived from the nest at the first read (plume.ts plumeFrame)
  "foeVec", // the learned foe's arrays, saved under `foe` when the colony has them (S4)
  "foeStr",
  "odourW", // the checked odourWeights, derived from params at construction (S3, PRD §91): species config, not state
  "paints", // the builder's spray paint (looks only): Game saves and loads it as `paints`, only while any ant is painted
  "aphidOdour", // the game's, wired in and rebuilt from its saved clumps (aphids.ts)
  "policyDrew", // set and read within one ask (policyDraw)
  "policyDraw", // code: the draw handed to the mode policy
  "profile", // the game's tick profile while something times it (tickProfile.ts): handed in each tick, never state
  "scriptedReads", // the nest lab's counts (nestMetrics.ts, PRD §98): never read by the game, so a loaded game counts from 0
  "rng",
  "own",
  "map",
  "nest",
  "layers",
  "home",
  "lineIndex", // the game's: which line this colony's hole is on, set at construction (rebuilt by the game's own founding replay on load)
  "line",
  "holeCells",
  "policy",
  "steerPolicy",
  "responses",
  "onBury",
  "onDie",
  "onPupaDie",
  "lastBorn", // set and read within one hatching (spawnHome, nestLife)
  "enemies",
  "foreign",
  "friends",
  "nestmates",
  "raidTarget",
  "raidNest",
  "raidMarks",
  "others",
  "felt",
  "donors",
  "youngs",
  "broods",
  "cropDonors",
  "scentSum",
  "perceived",
]);

// ——— saving (save.ts, ja-lo8.6) ———

/**
 * This colony's state for a save: its public data (not the references the game wires: the map, other colonies'
 * scent, the grids, its policies; its own scent saves itself), and the state COLONY_STATE lists, by name in `private` (not its random stream: the game saves that,
 * shared by every colony). tests/soak/save.test.ts holds the lists to the colony's own properties.
 */
export function saveColony(c: Colony): Record<string, unknown> {
  return {
    fields: saveFields(c, COLONY_SKIP),
    // The learned foe (S4): present only in a colony that has one, so a game without it saves as it always did.
    ...(c.foeVec && c.foeStr ? { foe: encodeSave({ vec: c.foeVec, str: c.foeStr }) } : {}),
    // One world (U4b): each layer's own state but the bound one's (null: in `fields` and `private`), by LAYER_STATE.
    ...(c.layers.length > 1
      ? {
          layers: c.layers.map((L, l) => (l === c.cur ? null : Object.fromEntries(LAYER_STATE.map((k) => [k, encodeSave(L[k])])))),
        }
      : {}),
    private: encodeSave(Object.fromEntries(COLONY_STATE.map((k) => [k, (c as unknown as Record<string, unknown>)[k]]))),
  };
}

/** A saved state back into this colony (saveState), in place where it can be: a fresh colony of the same world and params. */
export function loadColony(c: Colony, saved: Record<string, unknown>): void {
  const r = saved.private as Record<string, unknown>;
  // `fields` and the private fields hold the bound layer's scent, map state and way out: the same layer must be bound
  // here (between ticks it is home, so this only fails for another game's colony).
  if ("cur" in r && r.cur !== c.cur) throw new Error(`save: a colony saved with layer ${String(r.cur)} bound, here ${c.cur}`);
  // The learned foe is on in a save or a game, not both: refused, not misread (a save of foe state into a game without it would drop it, the other would leave every ant's foe empty).
  if ("foe" in saved !== (c.foeVec !== null))
    throw new Error(
      `save: a colony ${"foe" in saved ? "saved with" : "saved without"} the learned foe (foeMemory), and this game's is ${c.foeVec ? "on" : "off"}`,
    );
  // The axis weights a colony measured with are in its saved params; the game's own (species config) are what its ants would measure with now. A save of other
  // weights is refused, not loaded into a game that then plays differently from the colony's recorded params (ja-zg1u.13, owner's choice B).
  const savedParams = decodeSave((saved.fields as { params?: unknown }).params) as { odourWeights?: readonly number[] } | undefined;
  const sw = checkOdourWeights(savedParams?.odourWeights, c.odourAxes) as ArrayLike<number> | null;
  const gw = c.odourW ? [...c.odourW] : null;
  const same = sw === null || gw === null ? sw === gw : sw.length === gw.length && gw.every((x, i) => x === sw[i]);
  if (!same)
    throw new Error(
      `save: a colony saved with odour weights ${sw ? `[${Array.from(sw).join(", ")}]` : "none"}, and this game's are ${gw ? `[${gw.join(", ")}]` : "none"}`,
    );
  loadFields(c, saved.fields as Record<string, unknown>);
  if (c.foeVec && c.foeStr) {
    const f = decodeSave((saved as { foe: unknown }).foe) as { vec: Float32Array; str: Float32Array };
    if (f.vec.length !== c.foeVec.length || f.str.length !== c.foeStr.length)
      throw new Error("save: the learned foe's arrays are another size than this colony's");
    c.foeVec.set(f.vec);
    c.foeStr.set(f.str);
  }
  for (const k of COLONY_STATE) {
    if (k === "cur" || !(k in r)) continue;
    const own = c as unknown as Record<string, unknown>;
    own[k] = fillLike(own[k], r[k]);
  }
  // Every other layer's own state (one world), in place through its view: its slots, since it is not bound.
  const layers = saved.layers as (Record<string, unknown> | null)[] | undefined;
  if (layers) {
    if (layers.length !== c.layers.length) throw new Error(`save: a colony saved on ${layers.length} layers, here ${c.layers.length}`);
    layers.forEach((x, l) => {
      if (!x) return;
      const L = c.layers[l] as unknown as Record<string, unknown>;
      // In place where it can be (the scent loads itself; its view has no setter for it), else through the view's setter.
      for (const k of LAYER_STATE)
        if (k in x) {
          const v = fillLike(L[k], x[k]);
          if (v !== L[k]) L[k] = v;
        }
    });
  }
}
