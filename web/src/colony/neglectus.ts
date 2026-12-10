// The invasive garden ant, Lasius neglectus (ja-e668.3, docs/lasius-neglectus.md, PRD §64.2): the generic ant's senses, lanes and
// responses, with one supercolony's tolerance and its own words for the mode lane. Its grooming, brood disinfection, queens and budding
// come later (ja-e668.4–.6); its graded aggression between populations is ja-e668.10.

import { COLONY_LEGEND, MODE_CRITERIA } from "./colonyBrain.ts";
import { localPolicy } from "./localRules.ts";
import { localResponses } from "./responses.ts";
import { SPECIES, type Species } from "./species.ts";
import { PUPA_CULL } from "./tuning/brood.ts";
import { TOLERANCE, type LaneWords, type Mode, type Policy } from "./vocab.ts";

/**
 * Its tolerance: one supercolony (owner, 2026-11-15). Within one *L. neglectus* population nests don't fight at all, and nestmates are
 * unrelated (r = 0.02), so tolerance is not kinship (Cremer et al. 2008; Ugelvig et al. 2008, both full text). The game's colonies start as
 * far apart as odours go (0 and 1 on every axis: sqrt(K) apart in K axes), so a tolerance of the space's diameter keeps them one population: they never
 * fight, and their nests already smell alike. That is 1 with one axis (this constant) and sqrt(K) in a game of K, which `neverStranger` has the Game
 * set (S2 of the odour space, PRD §91: at K = 4 the start colonies are 2 apart, and a tolerance of 1 would make them fight).
 */
export const NEGLECTUS_TOLERANCE = 1;

/**
 * Its mode lane's words: the generic ant's legend, with no `fight` (owner, 2026-11-15: realistic). Within one population nests show no
 * aggression at all (Cremer et al. 2008; Ugelvig et al. 2008, full text), and a game of one species is one population here, so an ant has no
 * one to fight. Fighting comes back with rival populations (ja-e668.10) or other species in a mixed world (ja-e668.11).
 */
export const NEGLECTUS_MODE_WORDS: LaneWords<Mode> = {
  legend: COLONY_LEGEND,
  criteria: { explore: MODE_CRITERIA.explore, follow: MODE_CRITERIA.follow, return: MODE_CRITERIA.return },
  version: 2,
};

/** Its local rule: the generic ant's, offering only its words' modes (species.ts): a `fight` it would choose is read as explore (review of #244, N4). */
export const neglectusPolicy: Policy = (s) => {
  const m = localPolicy(s);
  return m === "fight" ? "explore" : m;
};

export const NEGLECTUS_ANT: Species = {
  id: "neglectus",
  name: "Invasive garden ant",
  // The queen is judged by the ordinary tolerance: a supercolony's nestmates never take each other for strangers, but the queen's odour is another cue (docs/odour-execution.md).
  // Its pupae catch the fungus, and its nurses destroy the sick ones: the colony's social immunity, measured only in this species (Pull et al. 2018, PRD §97).
  params: { tolerance: NEGLECTUS_TOLERANCE, queenTolerance: TOLERANCE, pupaInfection: true, pupaCull: PUPA_CULL },
  neverStranger: true,
  queenTurnover: true,
  responses: localResponses,
  lanes: { mode: NEGLECTUS_MODE_WORDS },
  policy: neglectusPolicy,
};

// The page can play it (the start screen's species choice): a save names it by id (species.ts SPECIES).
(SPECIES as Record<string, Species>)[NEGLECTUS_ANT.id] = NEGLECTUS_ANT;
