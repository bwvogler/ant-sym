import type { Colony, ColonyParams } from "./colony.ts";
import { MODE_WORDS } from "./colonyBrain.ts";
import { localResponses, type Responses } from "./responses.ts";
import type { LaneWords, Mode, Policy, Situation } from "./vocab.ts";

// A species (docs/species.md, ja-fnd.5.3): what one kind of ant is, as data the Game hands its colonies. Step 1 of the order of work holds
// the physiology (parameter overrides) and the local rule set; the lane words, undertaking and the names came with the next beads (.2-.4). The Game hands a species' params and responses to its colonies (Colony stays free of the idea). GameParams.species is code, so the save leaves it out until step 3 saves its id. A game has one species (owner, 2026-11-12); mixed worlds are ja-fnd.5.4.

/**
 * Where a species' colonies smell, in a mixed world (docs/species-mix.md §2.1, ja-xolq.14.3): one odour axis held near `at` (within `spread`), the others free. The
 * region is placed more than the tolerance from the other species' (a design number: no source measures how far apart species' hydrocarbon profiles are against
 * a conspecific stranger's), so the other species is always a stranger and one's own kind is a stranger or not as odour distance says, as today.
 */
export interface SpeciesOdour {
  axis: number;
  at: number;
  spread: number;
}

export interface Species {
  id: string;
  name: string;
  /** Its odour region when it shares a map with another species (a game of one species never reads it) */
  odour?: SpeciesOdour;
  /** Overrides of DEFAULT_COLONY for every colony of the species (speed, patience, maxAnts, deposit rates, per-channel params). Explicit settings of a game (a `ColonySpec`'s `colony`) win over it; a founded colony takes `nest`, `odour`, `tolerance` and `antCount` from its founding, and `maxAnts` from the founding, else from here, else from the game's size. */
  params: Partial<ColonyParams>;
  /** The local rule set: what it lays, how it answers contact, leaving, alarm. The generic ant reuses `localResponses` itself (Colony compares its functions by identity). */
  responses: Responses;
  /**
   * One population: no two odours in the space are ever strangers (L. neglectus, neglectus.ts). The Game then sets the tolerance to the space's diameter,
   * sqrt(K) for K odour axes (1 with one axis, the `params.tolerance` it names), so a game of more axes keeps one population. With `params.odourWeights` (S3) it is the weighted
   * diameter, sqrt(sum w), so the species keeps one population on the axes it smells.
   */
  neverStranger?: boolean;
  /**
   * A queen-turnover story (owner, 2026-12-07; docs/odour-execution.md, PRD §97): workers of the species are known to kill their own queens (fire ants,
   * Argentine ants), so the fungus may shift a queen's odour there (the lever `queenOdour`, and the upgrade `queenshift`). Absent: the lever is not on
   * its menu and its upgrade cannot be kept. *L. neglectus* has it by analogy with the Argentine ant (many queens, one supercolony): DESIGN, no source shows
   * queen execution in it. Where nestmates never take each other for strangers (`neverStranger`), the queen is judged by `params.queenTolerance` instead.
   */
  queenTurnover?: boolean;
  /**
   * The words the species asks Jev under, by lane (vocab.ts LaneWords: legend, criteria, version), so its answers are cached under its own
   * contexts (the lane rows take them as their `lane` argument). The fungus's lane has none yet (its words by host come with the fungus levers,
   * ja-rf5.7). A lane absent here is one the species does not have. The rows' `lane` argument is not that: absent there it means the generic ant's words, so a caller checks `lanes.mode` before it asks.
   */
  lanes: { mode?: LaneWords<Mode> };
  /**
   * Its local mode rule (ja-fnd.5.9): what its ants do while Jev has no answer, and the rule the client's mode lane stands in with. Absent means
   * the generic `localPolicy`. It should offer only the modes its words allow; a `follow` from a species with none is read as explore anyway
   * (`ColonyParams.follows`, which the Game derives from the words).
   */
  policy?: Policy;
  /**
   * The fields of its own its ants sense for the mode lane (ja-fnd.5.10), by name, for ant i of colony c; its mode words' schema
   * (`lanes.mode.schema`) names which of these and of the generic fields it asks. It reads the colony, never draws from the game's random stream.
   */
  sense?: (c: Colony, i: number) => Readonly<Record<string, unknown>>;
  /**
   * Its local rule in words, for Lab mode's Policy tab (ja-fnd.5.13): rows read top to bottom, the first that holds decides, then `otherwise`. Kept
   * honest by a test that walks every situation its schema has and checks the rows give what `policy` gives (ui/policyText.ts ruleTextAgrees).
   * Absent with a `policy` of its own: the tab says it plays its own rule and shows no generic rows.
   */
  ruleText?: ModeRuleText;
}

/** A local mode rule in words: the same shape as the generic ant's (ui/policyText.ts LOCAL_MODE_RULES), so the drawer shows either. */
export interface ModeRuleText {
  rows: readonly { when: string; then: Mode; test: (s: Situation) => boolean }[];
  /** what the rule does when no row holds, in words, and as a function */
  otherwise: string;
  otherwiseMode: (s: Situation) => Mode;
}

/** Whether a species has a follow mode: its mode words offer `follow`, or it has no mode words of its own (ColonyParams.follows, ja-fnd.5.9). */
export function speciesFollows(s: Species): boolean {
  return !s.lanes.mode || "follow" in s.lanes.mode.criteria;
}

/**
 * The species a save or a page names by id (Species.id; GameSettings.species): code cannot be saved, so a record keeps the id and the page builds the
 * game with the species it names. Add a species' row here when the page can play it.
 */
export const SPECIES: Readonly<Record<string, Species>> = {};

/** The species with this id, or an error for one this build does not know. */
export function speciesById(id: string): Species {
  const s = Object.hasOwn(SPECIES, id) ? SPECIES[id] : undefined;
  if (!s) throw new Error(`species: no "${id}" here (known: ${Object.keys(SPECIES).join(", ")})`);
  return s;
}

/** The ant the game has always had: no overrides, the local responses. A game plays it unless it names another species. */
export const GENERIC_ANT: Species = {
  id: "generic",
  name: "Ant",
  params: {},
  responses: localResponses,
  lanes: { mode: MODE_WORDS },
};
(SPECIES as Record<string, Species>)[GENERIC_ANT.id] = GENERIC_ANT;
