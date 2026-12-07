import { DEFAULT_DAY, sunSeenBy } from "./heat.ts";
import { localResponses } from "./responses.ts";
import { MARKS } from "./pheromone.ts";
import { defineSchema, legendOf } from "./schema.ts";
import { SPECIES, type ModeRuleText, type Species } from "./species.ts";
import { MODES, type LaneWords, type Mode, type Policy, type SpeciesSituation } from "./vocab.ts";

// The desert ant, Cataglyphis (docs/desert-ant.md, PRD §60; ja-rf5.3): the first real species on the descriptor (docs/species.md), made only of
// its pieces. Modelled on C. fortis (Dillier & Wehner 2004, full text): one nest, about 200 workers. Its foragers work alone: no trail pheromone
// and no recruitment to a place (Razin et al. 2013, full text; Wolf & Wehner 2000, unverified), so it lays and reads no trail and no alarm, and
// has no follow mode; no corpse removal was found (desert-ant.md §5), so it leaves its dead. Built since: food odour in the air
// (ja-rf5.4), heat with the sun's height and the night (ja-rf5.5, ja-rf5.12; docs/desert-heat.md). Still to come: the invitation (ja-rf5.6).

/** Its mode lane's fields: what it does, whether it is tired, whether it feels hot (ja-rf5.5), what it sees of the sun (ja-rf5.12), whether strangers are near. No trails, alarm or stance to sense. */
export const DESERT_SCHEMA = defineSchema<SpeciesSituation>([
  { name: "mode", values: MODES },
  { name: "tired", values: [false, true], key: (v) => (v ? "tired" : "fresh") },
  { name: "hot", values: [false, true], key: (v) => (v ? "hot" : "cool") },
  { name: "sun", values: ["unseen", "low", "high", "down"] },
  { name: "enemy", values: ["none", "near"] },
]);

/** What Jev reads for the desert ant: a forager alone, by its own vector, with no scent of others to follow. */
export const DESERT_MODE_WORDS: LaneWords<Mode> = {
  legend: legendOf(DESERT_SCHEMA, {
    intro:
      "Each key in `ants` is the situation of one worker of a desert ant colony, empty-jawed, at a moment it chooses what to do. Desert ants forage alone: they lay no scent trail and follow none, and find their way home by counting their steps and the sun. ",
    fields: [
      ["mode", "mode is what it is doing: explore (out searching for food alone), return (home) or fight; follow does not apply to it. "],
      ["tired", "tired means it has searched long outside without finding food: a desert forager's trips are short. "],
      [
        "hot",
        "hot means its own body is near the heat that kills it: the ground heats over the day, an ant out in the open heats with it and cools only back in the nest, and one that stays out too hot dies. ",
      ],
      [
        "sun",
        "sun is how high the sun stands, as it sees the sky from the open ground or the top of its shaft; deeper in the nest it cannot see the sky (unseen), and goes up to look. high: the ground is at its hottest, and desert ants are made for it: their rivals and predators are in, and they forage then, coming home when their own body is hot. low: morning or evening, the time for other ants, not for them: they stay in. down: night, when a desert ant, which steers by the sky, cannot find food or its way in the dark. ",
      ],
      [
        "enemy",
        "enemy says whether ants of another colony are within a few steps: desert ant colonies are hostile to one another. With enemy none there is nobody to fight: an ant that fights then stands where it is and does nothing, and a fight that is over sends it home or back out. ",
      ],
    ],
    outro: "doctrine is how the colony wants its ants to behave: follow it.",
  }),
  criteria: {
    explore: "explore: go out, or keep searching, alone for food (only while the sun is high or unseen, and it is not hot)",
    return: "return: walk home",
    fight: "fight: attack a stranger within reach (only when enemy is near)",
  },
  // 2: fight only with a stranger near (review of #140 D1, owner 2026-11-13: v1 under Warlike fought with nobody near and stalled)
  // 3: the hot field (ja-rf5.5); 4: the sun field (ja-rf5.12); 5: the sun down at night (owner, 2026-11-13); 6: the sun's consequence spelled
  // out (v5's answers sent a fresh, cool explorer out at high sun and at night: owner, reword and re-ask)
  // 7: explore conditioned on a low sun and a cool body, as fight on a stranger near (v6's answers still sent foragers out at night: owner)
  // 8: the papers' direction (owner, review of #155 D1): out under a high sun, in at a low or set one; unseen deeper in, where it goes up to look
  version: 8,
  schema: DESERT_SCHEMA,
};

/** Its local rule: home when hot or tired or a fight is over; otherwise out searching, alone (nothing to follow). Strangers in reach are its contact response's. */
export const desertPolicy: Policy = (s) => {
  if ((s as SpeciesSituation).hot) return "return";
  if ((s as SpeciesSituation).sun === "low" || (s as SpeciesSituation).sun === "down") return "return";
  // On its way home and deep in, where it can't see the sky: it keeps going home; only one setting out goes up to look (review of #155, S5).
  if (s.mode === "return" && (s as SpeciesSituation).sun === "unseen") return "return";
  if (s.tired) return "return";
  if (s.mode === "fight") return "return";
  return "explore";
};

/** desertPolicy in words, for Lab mode's Policy tab (ruleTextAgrees holds them equal over every situation of DESERT_SCHEMA). */
export const DESERT_RULE_TEXT: ModeRuleText = {
  rows: [
    { when: "it is hot (its body near the heat that kills it)", then: "return", test: (s) => (s as SpeciesSituation).hot === true },
    { when: "the sun is low (morning or evening: not its time)", then: "return", test: (s) => (s as SpeciesSituation).sun === "low" },
    { when: "the sun is down (night: it steers by the sky)", then: "return", test: (s) => (s as SpeciesSituation).sun === "down" },
    {
      when: "it is on its way home and cannot see the sky",
      then: "return",
      test: (s) => s.mode === "return" && (s as SpeciesSituation).sun === "unseen",
    },
    { when: "it is tired (searched long outside without finding food)", then: "return", test: (s) => s.tired },
    { when: "it was fighting", then: "return", test: (s) => s.mode === "fight" },
  ],
  otherwise: "Otherwise: go out, or keep searching, alone (there is no trail to follow).",
  otherwiseMode: () => "explore",
};

export const DESERT_ANT: Species = {
  id: "desert",
  name: "Desert ant",
  // Its odour region in a mixed world (species-mix.md §2.1): the fourth axis held near the middle, 0.4 or more from a start colony's 0 and 1 (design numbers)
  odour: { axis: 3, at: 0.5, spread: 0.05 },
  params: {
    maxAnts: 200,
    // No trail or alarm channel: only the nest's floor marks (it can tell its chambers apart: ja-fnd.5.14) and the brood's odour.
    channelSet: [...MARKS, "broodOdour"],
    homeTrail: 0,
    raidGate: 0,
    undertakes: false,
    // Food odour in the air (ja-rf5.4, docs/desert-ant.md §3): C. fortis turns in to food odour up to about 6 m (5.9 m the longest;
    // Buehlmann et al. 2014, a pre-publication draft: unverified). One world's nests are 140 cells apart against C. fortis's ~40 m,
    // about 3.5 cells a metre: 6 m is 21 cells. D3 (PRD §60.4): the first find comes sooner on every seed of 1–20.
    foodPlume: 21,
    // Aphids (docs/aphids.md "Not every ant in the game tends aphids"): Cataglyphis takes no honeydew, so it is deaf to aphid odour.
    aphidPlume: 0,
    tendDefend: 0,
    aphidPrey: 0,
    // Heat and the sun (ja-rf5.5, ja-rf5.12; docs/desert-heat.md, PRD §60.5): all design but the critical heat, 53.6 °C (C. bombycina, Gehring &
    // Wehner 1995, read through later papers: a borrowing, unverified; the params.ts default). A 20-minute day, a third of it night (owner,
    // 2026-11-13: 10 minutes; owner 2026-12-07, review of #531 D1: the world day's 20, so the page and the assays agree, PRD §107). The papers' direction (owner, review of #155 D1): out under the high sun, at the hottest hours, close to their limit; so the
    // air at ant height at noon, 52 °C, stays just under the critical heat (Cataglyphis forage on ground near 54 °C, the air 6–7 °C cooler:
    // desert-heat.md §1, partly unverified). The ground is 25 °C from sunset to sunrise; the nest 30 °C; the body closes on its surroundings in
    // about 30 s and feels hot from 45 °C until back under 34 °C; the sun counts as high from 0.2 of its noon height, and a game opens then,
    // two minutes after sunrise (one, on the 10-minute day). Chosen on D5 by the worst seed's colony (on the 10-minute day; re-measured on the 20).
    heatDay: DEFAULT_DAY.heatDay,
    heatNight: DEFAULT_DAY.heatNight,
    heatStart: DEFAULT_DAY.heatStart,
    heatNoon: 52,
    heatTau: 30,
    heatFelt: 45,
    heatSunHigh: 0.2,
    // The invitation (ja-rf5.6, PRD §60.6; Razin, Eckmann & Feinerman 2013, full text, C. niger): a finder coming down the shaft at 12 cm/s pulls
    // each nestmate waiting at the top 40 % of the way to its pace, and a crowd damps it back (paceCrowd); its own pace is what it leaves by
    // (the leave response below). Staged as Razin's chamber over the minute either side (D2c, seeds 1–20): at least 11× more leaving after a
    // finder in a group of 4 and 8.7× in 8 (sevenfold in the paper's nests of 4–8), and a lower rate in 13 (fewer exits as density rises).
    // A pull of 0.5 cost D5 2 seeds. paceGain and paceCrowd are design; 8 cm/s and the pace at rest are the paper's.
    invitePace: 12,
    paceGain: 0.4,
    // A lift falling back with a 40 s time constant (not the params.ts 20): Razin counted the minute after an entry (owner, review of #186 D1), and over a minute a
    // 20 s lift read 4–5×.
    paceTau: 40,
    paceCrowd: 0.25,
  },
  // Its channel set already keeps it from laying trail or alarm (review of #138: overriding those responses changed nothing). What differs is
  // contact: between Cataglyphis colonies aggression is at its maximum (C. iberica, C. niger: desert-ant.md §5, unverified), so an ant with
  // nothing in its jaws fights a stranger it touches, whatever the odds; a carrier takes its load home (owner, review of #138 D1).
  // It senses its own heat (the sense table's own-body row): hot near the heat that kills it.
  // It sees the sun's height where the sky is in view: out on the plane, or at the top of its own shaft; deeper in, unseen (desert-heat.md §2).
  sense: (c, i) => ({ hot: c.hot[i] === 1, sun: sunSeenBy(c, i) }),
  responses: {
    ...localResponses,
    contact: (t) => (t.carrying === "none" ? "fight" : "flee"),
    // The invitation (ja-rf5.6, Razin et al. 2013, full text): a waiting ant leaves by its own pace, which the finders passing it raise (its
    // returns, sense.ts); with none, it waits and only the odd scout goes. Not the generic ant's crowd rule: a crowded shaft with no returns
    // sent it out as a raid scout, and this species doesn't raid (it was most of its departures: 252 of 328 on seed 1).
    leave: (t) => (t.returns === "many" ? "now" : t.returns === "few" ? "soon" : "wait"),
  },
  lanes: { mode: DESERT_MODE_WORDS },
  policy: desertPolicy,
  ruleText: DESERT_RULE_TEXT,
};

// The page can play it (the start screen's species choice): a save names it by id (species.ts SPECIES).
(SPECIES as Record<string, Species>)[DESERT_ANT.id] = DESERT_ANT;
