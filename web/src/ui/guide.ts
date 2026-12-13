import type { Channel, Game } from "../colony/index.ts";
import { BROOD_RGB, css, HOME_RGB, ROLE_RGB } from "./palette.ts";

// The Learn drawer's field guide: one entry per thing on screen, in three
// parts. What you see, what real ants do (from the research notes in docs/,
// each claim the note's own), and how the game models it. Where a behaviour
// is still a script that reads something an ant can't sense, the entry says
// so and names the vision gap's bead. Sources link the notes on GitHub (the
// Pages build has no server to serve them). tests/guide.test.ts checks every
// cited note and heading exists and every gap bead is still open in
// docs/vision.md, so the guide fails loudly when the docs move on.

export const REPO = "https://github.com/bwvogler/ant-sym";
export const docUrl = (note: string, anchor = "") => `${REPO}/blob/main/docs/${note}.md${anchor ? `#${anchor}` : ""}`;

export interface Source {
  /** a note in docs/, without .md */
  note: string;
  /** a heading's GitHub anchor in it ("" for the top) */
  anchor: string;
  label: string;
}

export interface GuideEntry {
  id: string;
  title: string;
  /** CSS colours that stand for it on the field */
  swatch?: string[];
  onScreen: string;
  realAnts: string;
  inGame: string;
  /** the trail this entry is about: a species that lays no such trail (the desert ant) doesn't see the entry (owner, ja-rf5.11) */
  trail?: Channel;
  /** a species' own entry: shown only to a game of that species (Species.id); every species' when absent */
  species?: string;
  /** still scripted: a vision gap (docs/vision.md "Where the code is today"), its bead and what the script reads */
  scripted?: { bead: string; reads: string };
  sources: Source[];
}

const HEAT = "rgb(var(--heat))";

export const GUIDE: GuideEntry[] = [
  {
    id: "food-trail",
    trail: "food",
    title: "Food trail",
    swatch: [HEAT],
    onScreen:
      "The green wash (Trails: “to food”). Ants carrying food home lay it, so it leads out to food. You see any colony's trails only where your hosts are smelling them right now: it shows around the paths infected ants walk and is gone from the map when they leave.",
    realAnts:
      "Recruitment trails last minutes, about as long as a trip; long-lived “route memory” trails last hours to days. Black garden ants (Lasius niger) lay about 43 % more trail marks for rich sugar than for weak, and that alone lets a colony pick the richer of two sources.",
    inGame:
      "Laid by carriers on the way home, more for richer food. It fades in about 12 s, a short-lived recruitment trail: the game has no long-lived memory trail.",
    sources: [
      { note: "ant-communication", anchor: "2-distance-and-time-scales", label: "Distance and time scales" },
      { note: "trails", anchor: "trail-amount-follows-food-quality", label: "Trail amount follows food quality" },
    ],
  },
  {
    id: "home-trail",
    trail: "home",
    title: "Home trail",
    swatch: [css(HOME_RGB)],
    onScreen:
      "The orange wash (Trails: “to home”). Ants walking out lay it, so it leads carriers back. Like the food trail, it shows only where your hosts have smelled it lately.",
    realAnts:
      "Some ants mark the ground while exploring as well as on the way home with food (Argentine ants; unverified). Whatever the trail, a forager also has its own sense of where home is (see [[way-home|The way home]]).",
    inGame:
      "Ants walking out lay the home trail; on the surface a carrier follows the food trail where it agrees with its home vector, and the vector otherwise. The way back with food is the [[way-home|way home]]; the trail to food is the [[food-trail|food trail]].",
    sources: [{ note: "trails", anchor: "which-journeys-lay-trail", label: "Which journeys lay trail" }],
  },
  {
    // The desert ant's own (ja-rf5.8): shown only in a desert game.
    id: "desert-ant",
    species: "desert",
    title: "Desert ants",
    onScreen:
      "Lone runners: no trails on the ground, each ant out on its own. A warm wash deepens over the ground toward noon and a dark one covers the night; the HUD shows the sun as they see it and the ground's heat. They pour out as the sun climbs, come in to cool, and stay in at a low sun and at night; when a finder comes home with food, the ants waiting at the top of the shaft go out soon after.",
    realAnts:
      "Cataglyphis forage alone in the hottest hours, close to the heat that kills them, steering home by step-counting and the sky. They find food by its smell in the air. In one species (C. floricola) the sun's height seen at the nest's entrance, not the ground's heat, set when the nest opened and closed (unverified: abstract only). A finder coming home fast speeds up the ants it meets inside, and an ant leaves by its own speed (C. niger): no trail, no location.",
    inGame:
      "Each ant senses its own heat and sees the sun from the open ground or the top of its shaft; it comes home when hot, or when the sun is low or down (that a low sun keeps it in is the game's design). Its body heat follows the ground's out there and cools in the nest. It climbs the smell of food within about 21 cells. A finder coming down the shaft raises the pace of the ants waiting at the top; a crowd damps it; each leaves by its own pace.",
    sources: [
      { note: "desert-ant", anchor: "1-foragers-work-alone-no-trail-no-recruitment-to-a-place", label: "Foragers work alone" },
      {
        note: "desert-heat",
        anchor: "2-the-suns-height-seen-at-the-entrance-sets-when-the-nest-opens-and-closes",
        label: "The sun's height sets the day",
      },
    ],
  },
  {
    // Every species' (owner, ja-rf5.11): how a forager gets home without a trail, which is all a desert ant has.
    id: "way-home",
    title: "The way home",
    onScreen: "A forager heading back with food walks a fairly straight line toward its hole, whether or not any trail is there.",
    realAnts:
      "Outside, home is a small hole. A forager keeps a running home vector from its steps and a sky compass, with an error of roughly 10 % of the distance walked; landmarks and an odour at the entrance correct it near home, and the vector resets only inside the nest.",
    inGame:
      "On the surface each ant keeps its own home vector, which drifts with the distance it walks. Where the vector runs out with no hole in sight, it searches in a widening spiral round that point; on its own mound's spoil it steers for its hole.",
    sources: [
      { note: "nest-and-home", anchor: "outside-home-is-the-hole", label: "Outside: home is the hole" },
      {
        note: "nest-search",
        anchor: "near-the-nest-an-ant-whose-vector-has-run-out-follows-the-nests-own-smell",
        label: "Near the nest, the nest's own smell",
      },
    ],
  },
  {
    id: "food-quality",
    trail: "food",
    title: "Tasting food",
    swatch: ["var(--accent)"],
    onScreen: "A jade crumb at an ant's head: it is carrying food. Food on the map varies in how good it is.",
    realAnts: "An ant tastes the food in its jaws (sugar strength) when it picks it up: a contact sense. Richer food gets more trail.",
    inGame:
      "Each food cell has a quality (poor, fair or rich). The ant tastes it at pickup and lays its food trail 0.83×, 1× or 1.2× as strongly. Its trail is the [[food-trail|food trail]].",
    sources: [{ note: "trails", anchor: "trail-amount-follows-food-quality", label: "Trail amount follows food quality" }],
  },
  {
    id: "double-bridge",
    trail: "food",
    title: "Choosing a branch",
    onScreen: "Where trails fork, traffic piles onto one branch.",
    realAnts:
      "Argentine ants given a bridge with a short and a long branch end up almost all on the short one: the ants that took it come back first, so its trail grows first. Offered two equal food sources, a colony usually concentrates on one of them.",
    inGame:
      "A follower picks among the trails ahead by strength, more than in proportion to it (Deneubourg's choice), so a small lead grows. On the bridge assay the colony settles on the short branch. The trails it chooses between are the [[food-trail|food trail]].",
    sources: [{ note: "trails", anchor: "the-double-bridge", label: "The double bridge" }],
  },
  {
    id: "no-entry",
    trail: "noEntry",
    title: "The “no entry” mark",
    onScreen: "Not drawn: the mark is built, but switched off.",
    realAnts:
      "Pharaoh's ants lay a repellent at forks leading to nothing: facing a marked branch, 71 % took the other one. It lasts about twice as long as the attractive trail. It helps a colony leave an emptied source sooner.",
    inGame:
      "An ant that follows a food trail to its end and finds no food can lay it. It ships switched off: the marks landed on live trails and cost the colony more than they saved (bead ja-4n1). Today only tiredness breaks a mill round emptied food.",
    sources: [{ note: "trails", anchor: "the-no-entry-mark", label: "The “no entry” mark" }],
  },
  {
    id: "alarm",
    trail: "alarm",
    title: "Alarm",
    swatch: ["var(--warn)"],
    onScreen: "Brown haze where ants fight, shown, like the trails, only where your hosts have smelled it lately.",
    realAnts:
      "Alarm is volatile: it reaches a few centimetres and fades fast, so it calls the nearby ants, not the colony. Its meaning depends on strength: faint attracts, strong triggers attack or digging.",
    inGame:
      "It fades in about 3 s and reaches about 5 cells, and its meaning is graded: a strong alarm repels every ant but fighters and diggers, and on the surface a faint one draws an explorer with empty jaws to look (underground the drawn explorers crowded the tunnels, so it doesn't there). Ants in a fight lay it, and so does an ant that meets a stranger. A colony that defends sends fighters to it.",
    sources: [
      { note: "ant-communication", anchor: "tldr", label: "Ant communication: TL;DR" },
      { note: "combat", anchor: "graded-alarm-a-little-draws-a-lot-repels-or-enrages", label: "Graded alarm" },
      { note: "fungus-policy", anchor: "a-perception-what-the-host-senses", label: "Fungus levers: perception" },
    ],
  },
  {
    id: "strangers",
    title: "Strangers and battles",
    swatch: ["var(--ink)", "var(--warn)"],
    onScreen:
      "Every colony's ants and nest are drawn in one colour made from its four odour numbers. The two start colonies are Ink (dark) and Amber (the warn tone), at opposite corners of the odour space; the colonies of the wider map are the other hues, and a colony the fungus has brought to the middle of the space is the middle tone, between them. At the start of a map, two colonies in clearly different colours are strangers nearly always; once the fungus has drawn colonies together, colour shows how far apart their smells are, not whether they are strangers. Two in one colour usually smell alike, but not always: four numbers cannot all show in one colour (in the real map's wild colonies, about nine in ten strangers differ in colour clearly, so about one in ten does not; it is least visible to a colour-blind eye). For the numbers, follow an ant (its card shows the four, its nest's, and the distance against the tolerance) or open the Lab's Numbers tab (the Odour card: every colony's four, and how far it is from each other). Fights break out where strangers meet.",
    realAnts:
      "Colony identity is a blend of cuticular hydrocarbons (waxy compounds on the body), read by touch: an ant knows a stranger only on contact. The blend is many compounds, but a few that matter most: in one wood ant (Formica exsecta) most of the difference was in a short series of alkenes, and in Argentine ants whole groups of related compounds move together; no source gives a number of independent axes. An ant compares what it feels with a template of its own colony's blend and attacks when the difference passes a threshold; the template adjusts slowly, over hours (abstract only: unverified). What moves a colony's smell is separation, a different diet and shared nest material, over days to weeks. No source read shows a fight shifting a colony's smell: what a fight teaches, in the one study that tests it, is the ant that was attacked (it is more aggressive to that colony a day later). At food, the ant that didn't start an encounter usually retreats. Fire-ant battles follow a roughly linear law, not Lanchester's square law; narrow, cluttered ground lets a few strong defenders hold off many attackers, open ground favours numbers.",
    inGame:
      "A colony's odour is four numbers, each from 0 to 1 (four is a design choice: no source gives the count). The distance between two odours is the straight-line distance across the four, and an ant whose odour is further than 0.35 from its own nest's is a stranger. The start colonies sit at opposite corners (0 on every axis, and 1 on every axis, 2 apart), each wild colony's odour is fixed by where it lies, a daughter colony drifts away from its mother's in a fixed direction, and the fungus's own odour is the centre of the space. A host's odour is moved toward the fungus's, by at most 0.25 from its nest's, so a host is never a stranger to its own nest; to make two colonies one, the fungus has to bring both nests' odours within 0.35 of each other, which takes longer across four axes than it did across one. A fight does not change anyone's smell here. Meeting a stranger, an ant senses the odds by touch (outnumbered, even or outnumbering) and chooses to fight, flee, drop its load and run, or ignore it. Without Jev: a carrier takes its load home, raiders and defenders fight, and foragers turn away. On the surface an ant defends only while it senses a threat near its own nest; far out it forages. By default, nearby strangers create combat pressure even when they retreat. The experimental directed-combat rules count only ants choosing to attack: mutual peace is safe, but ignoring an attacker gives no protection. Both use the odds in the cells around. What brings a fight on is the [[alarm|alarm]] one ant gives off.",
    scripted: {
      bead: "ja-k4k.6",
      reads:
        "on the side view (a lab map; the page plays one world, where each ant's stance is its own and a scout's trail leads the raiders) the colony's stance (forage, defend, raid) comes from colony totals and is broadcast to every ant, and raids aim at the rival's hole by its coordinates",
    },
    sources: [
      { note: "ant-communication", anchor: "3-rival-colonies", label: "Rival colonies" },
      {
        note: "odour-space",
        anchor: "1-a-colonys-odour-is-a-blend-of-cuticular-hydrocarbons-a-point-in-a-many-dimensional-space",
        label: "A colony's odour is a blend: a point in a space",
      },
      {
        note: "odour-space",
        anchor: "2-similarity-is-a-template-to-label-distance-against-a-threshold-not-an-identity-match",
        label: "A distance against a threshold",
      },
      {
        note: "odour-space",
        anchor: "5-aggression-teaches-the-perceiver-an-enemy-template-the-sources-do-not-show-it-moving-the-colonys-odour",
        label: "What a fight teaches",
      },
      { note: "combat", anchor: "meeting-a-stranger-fight-flee-or-drop-and-run", label: "Meeting a stranger" },
      { note: "combat", anchor: "terrain-narrow-ground-lets-the-few-hold-off-the-many", label: "Terrain" },
    ],
  },
  {
    id: "fatigue",
    title: "Tiredness and rest",
    onScreen: "On the follow card: fatigue against patience. A tired ant heads home.",
    realAnts:
      "A harvester forager's trip is set by how long it searched, not how far it went: it goes home as soon as it finds a seed. Foragers rest inside between trips, and 25–50 % of workers may be inactive at any moment, a reserve.",
    inGame:
      "Fatigue grows only while an ant searches outside with empty jaws, is cleared by finding food, and falls while it rests inside. Going home tired is what stops ants circling a trail to food that is gone.",
    sources: [
      { note: "tiredness", anchor: "what-ends-a-foraging-trip", label: "What ends a foraging trip" },
      { note: "tiredness", anchor: "rest-between-bouts", label: "Rest between bouts" },
    ],
  },
  {
    id: "forager-trips",
    title: "Forager trips",
    onScreen:
      "Nothing yet: both are built and switched off (PRD §58). Switched on, foragers on one world's plane fan out each to its own patch and come back to it trip after trip, short straight lines between the hole and the food, and fewer wander far with food in their jaws.",
    realAnts:
      "A harvester forager's trip ends on how long it searched, not how far the seed was. Desert ants that found food head the same way next time and search round where the feeder was, even after it is gone; they keep only the latest such vector.",
    inGame:
      "On the plane a forager's way home is only as good as its home vector, whose error grows with every cell it walks, so a long search ends sooner there than on a top-down map. A forager that picks up food keeps where it believes the food was (its home vector at that moment); on its next trip it walks that vector straight and searches round the spot when it gets there. A food trail it meets takes over; it forgets the spot when it tires there with nothing, and replaces it at its next find. The fungus's time-out lever scales how long a host searches either way.",
    sources: [
      { note: "forager-trips", anchor: "1-a-trip-ends-on-search-time", label: "A trip ends on search time" },
      {
        note: "forager-trips",
        anchor: "3-foragers-go-back-to-where-they-last-found-food",
        label: "Foragers go back to where they last found food",
      },
      { note: "tiredness", anchor: "what-ends-a-foraging-trip", label: "What ends a foraging trip" },
    ],
  },
  {
    id: "route-memory",
    title: "Route memory",
    onScreen:
      "A forager with food whose way home is blocked by rock stops pushing at the rock face: it turns and walks back out along its own way out, round the band's end, and then in to its hole. Fewer sit against a wall with food in their jaws for minutes.",
    realAnts:
      "Desert ants keep route memories beside their path integrator, and a local memory can override the vector. Lost ants, displaced onto unfamiliar ground, backtrack opposite to the path they had just travelled, which raises the chance of reaching familiar ground. Their route memories are one way, and detours round an obstacle are learnt slowly and by trial. No paper shows an ant reversing a whole outward walk point by point after one trip.",
    inGame:
      "On the plane a forager stores its own position every 3 cells on its way out (at most 64 places; it keeps every second one and doubles the spacing when full) and forgets them at its next trip. A carrier whose home vector stalls (no nearer its belief for 3 s) walks back through them, taking the earliest place it comes within 3 cells of, as a stand-in for a familiar view, and the one before as its next goal; the hole's sight or smell takes over at any moment. It retraces once a trip, and searches as before when the places run out. One trip, its own past only: it holds no coordinate of the hole or a map. Steering only: Jev's cost is unchanged. A design: stronger than the biology shows. It stands beside the short-lived [[food-trail|food trail]] and the [[way-home|way home]].",
    sources: [
      {
        note: "route-memory",
        anchor: "1-ants-have-route-memories-beside-path-integration-and-they-cooperate",
        label: "Route memories beside path integration",
      },
      {
        note: "route-memory",
        anchor: "3-a-blocked-ant-walks-along-the-barrier-and-a-lost-ant-goes-back-the-way-it-was-going",
        label: "A lost ant goes back the way it was going",
      },
      { note: "route-memory", anchor: "what-was-built", label: "What was built" },
    ],
  },
  {
    id: "chambers",
    title: "Chambers",
    swatch: (["royal", "brood", "store", "reception"] as const).map((r) => css(ROLE_RGB[r]!)),
    onScreen:
      "Below: tinted rooms off the shafts. Violet is the queen's, rose brood, gold store, teal reception (where food comes in). Turn on Labels on the field to name them.",
    realAnts:
      "A nest is shafts with chambers off them (Tschinkel's “shish-kebab”). Chambers are about 1 cm high whatever their area, largest near the top, with gaps that grow with depth; there is about 2 cm² of floor per worker. Brood, not CO₂, decides where ants dig.",
    inGame:
      "Ants dig chambers two rows high off the shafts. A new chamber's role comes from its depth against the queen's: reception above it, store below, brood otherwise. What happens in them is [[inside|how ants find the way inside]]; the egg-layer is the [[queen|queen]].",
    scripted: { bead: "ja-k4k.3", reads: "the colony's total floor per ant, every chamber of every colony, and a role fixed at founding" },
    sources: [{ note: "nest-and-home", anchor: "nest-structure", label: "Nest structure" }],
  },
  {
    id: "inside",
    title: "Finding the way inside",
    onScreen: "Underground, the follow card's “home” chip names the chamber the ant stands in.",
    realAnts:
      "In the dark nest ants use gravity, memories of places, and chemical “road signs” laid on the floor at decision points. Each chamber's floor smells different, so its role can be read from its smell.",
    inGame:
      "An ant underground senses the role of the chamber it stands in (stand-in for floor smell). How it steers to the queen or the hole is still scripted.",
    scripted: { bead: "ja-k4k.2", reads: "the queen's exact position, a whole-nest distance field and the true way home" },
    sources: [{ note: "nest-and-home", anchor: "inside-gravity-memory-and-road-signs", label: "Inside: gravity, memory and road signs" }],
  },
  {
    id: "queen",
    title: "The queen",
    swatch: ["var(--ink)"],
    onScreen: "Below: the large oval in the royal chamber. Hollow and crossed out when dead.",
    realAnts:
      "Her pheromone draws workers to tend and rescue her; it says where she is, not where home is. In a single-queen species, losing her means no more workers are ever made: the colony is doomed, but not ended at once.",
    inGame:
      "She lays eggs while the colony has food. A colony that loses her is orphaned: no more eggs, and its workers age out. Her eggs become the [[brood|brood]], which the [[jobs|jobs by age]] look after.",
    sources: [
      { note: "nest-and-home", anchor: "the-queen", label: "The queen" },
      { note: "nest-and-home", anchor: "losing-the-queen", label: "Losing the queen" },
      { note: "queens-and-merging", anchor: "2-what-ants-do", label: "Queens and merging: what ants do" },
    ],
  },
  {
    id: "brood",
    title: "Brood",
    swatch: BROOD_RGB,
    onScreen: "Small squares in the chambers: eggs pale, larvae cream, pupae tan. The youngest ants gather on them.",
    realAnts:
      "Workers move brood to the queen, and up and down the nest to the best temperature. Where brood lies is where ants dig. Young workers keep to the brood by its smell, not the queen's position, and bodies limit how many can sit on it.",
    inGame:
      "Eggs hatch into larvae; nurses feed larvae in brood chambers; pupae become workers. Brood gives off an odour the young climb; a young ant stops climbing where three nestmates already share its cell (a design limit). The [[queen|queen]] lays it; the [[jobs|jobs by age]] feed and move it.",
    scripted: { bead: "ja-k4k.4", reads: "the least-tended brood chamber colony-wide and every chamber's need" },
    sources: [
      { note: "nest-and-home", anchor: "places-with-jobs", label: "Places with jobs" },
      { note: "brood-odour", anchor: "workers-are-drawn-to-brood-odour-over-a-short-distance", label: "Brood odour" },
      { note: "nurse-crowding", anchor: "the-mechanic", label: "Nurse crowding: the mechanic" },
    ],
  },
  {
    id: "jobs",
    title: "Jobs by age",
    onScreen: "Young ants stay below, middle-aged ones dig and carry, the old forage.",
    realAnts:
      "The youngest workers sit deep with the queen and brood and move up as they age; only the oldest forage, from the top chambers. Food goes in at the top and is stored deep.",
    inGame: "Each ant's age sets its work: nurse, dig and carry, or forage.",
    scripted: { bead: "ja-k4k.1", reads: "fixed age thresholds, not response thresholds over sensed signals" },
    sources: [{ note: "nest-and-home", anchor: "places-with-jobs", label: "Places with jobs" }],
  },
  {
    id: "midden",
    title: "Mound and midden",
    swatch: ["var(--mound)"],
    onScreen: "The ring of dug soil round each nest, and grey crosses: the dead, carried out to the midden.",
    realAnts:
      "Harvester ants put refuse at the edge of the cleared disc round the nest, and the midden also deters other ants: a boundary.",
    inGame: "Diggers carry soil up to the mound; the dead are carried past it to the midden.",
    scripted: { bead: "ja-k4k.5", reads: "the rival's hole position, every nest and entrance, and a scan of every ant" },
    sources: [{ note: "nest-and-home", anchor: "places-with-jobs", label: "Places with jobs" }],
  },
  {
    id: "fungus",
    title: "The fungus",
    swatch: ["var(--spore)"],
    onScreen:
      "Purple: spores on the ground and a dot on infected ants (brighter for a heavy load). Purple lines are its hyphae, a dot at each growing tip: faint above, just under the surface round where it landed; below, along the shaft's and tunnels' walls. They slide along stones, split against them, and turn from each other; once you keep the borer, they push into undug soil. They are drawn as wandering curves, and the fine twigs off them, seen close up, are only for looks: the fungus's cells are the main lines. You are the fungus.",
    realAnts:
      "Real parasites change what an ant perceives, gives off and can do, not its plans. Rickia makes its hosts carry more of one alkane, and they are attacked less by strangers. Ophiocordyceps hosts lose their daily rhythm and communicate less. Grooming off Metarhizium passes low doses that immunise nestmates.",
    inGame:
      "The fungus never chooses for an ant: each ant's policy decides from what it senses, and the fungus bends those senses and what the ant gives off (see [[fungus-senses|what the fungus senses]]). The game's fungus is modelled on Metarhizium, a soil fungus that kills insects; the strain you play is Garden (named after the leafcutter's garden), whose hosts carry its own odour, a trait taken from the leafcutter's garden, not from Metarhizium. Two more strains exist in the code for experiments: Lockpick (after Rickia) hides and calms, and Bloom spreads fast and is groomed off, as Metarhizium is by grooming ants. Nothing in the game lays them.",
    sources: [
      { note: "fungus-policy", anchor: "3-what-real-parasites-do-to-ants", label: "What real parasites do to ants" },
      {
        note: "fungus-policy",
        anchor: "2-two-policies-and-the-perceived-state-between-them",
        label: "Two policies, and the perceived state between them",
      },
    ],
  },
  {
    id: "fog",
    title: "What you can see",
    swatch: ["var(--spore)"],
    onScreen:
      'The map shows three kinds of ground. Plain grey is ground your fungus and its hosts have never been near: nothing is known of it. Ground in full colour is ground a host or your own body is sensing right now: ants, brood and trails show there. Ground in a duller colour, with no ants or trails, is ground remembered from the last time a host was near: it shows what it held then (the lens says how long ago). A colony\'s name appears once the fungus has found its nest, and its numbers once a host has been in it; they are marked "as of" when no host is in it now.',
    realAnts:
      "Nothing found shows a fungus seeing through its hosts, so this is the game's design and not biology (the two cells the body sees round itself are design too). What is real is that a parasite meets the world through its host's body: Ophiocordyceps cells spread through a host's body (not its brain), and an entomopathogen's first contact with a host is by touch on its cuticle.",
    inGame:
      "Your hosts are your eyes, each at the reach of its antennae, and your own mycelium sees two cells round itself. Spores on the ground and colonised corpses see nothing. Ants, brood and queens are drawn only where something senses them now, so the map never shows you an ant you could not know about. The Lab (Menu, or the key l) lifts the fog while it is open, and the builder has none: they are for looking, not part of play.",
    sources: [
      { note: "fog-of-war", anchor: "3-can-a-fungus-see", label: "Can a fungus see?" },
      { note: "fog-of-war", anchor: "42-three-states-per-cell", label: "Three states per cell" },
    ],
  },
  {
    id: "aim",
    title: "Your aim",
    swatch: ["var(--spore)"],
    onScreen:
      "The aim bar along the bottom of the map (in The fungus drawer on a narrow screen): presets, and a line of your own words (they open in era 4, The queen; the presets are the aim until then). It says what you want the fungus to do. It is locked, with the reason, while Jev can't read new words.",
    realAnts:
      "No parasite is given a goal. This is the game's way of steering a fungus, a design and not biology: what real parasites do to a host, changing what it perceives and gives off, is what the aim ends up bending (see [[fungus|the fungus]] and [[fungus-senses|what the fungus senses]]).",
    inGame:
      'Jev reads your words and, for each situation the fungus senses inside a host, sets a level for each lever (see [[fungus-senses|"What the fungus senses, and its levers"]]). An answer Jev has already given is kept and played for nothing; only new words need Jev, which is why the aim locks when Jev is off. The Lab (the key l, or the palette) has a Policy tab with the exact words Jev is sent: that screen sees everything, fog or no, so it is a place to look when you want to know why, not part of play.',
    sources: [
      {
        note: "fungus-policy",
        anchor: "2-two-policies-and-the-perceived-state-between-them",
        label: "Two policies, and the perceived state between them",
      },
    ],
  },
  {
    id: "fungus-senses",
    title: "What the fungus senses, and its levers",
    swatch: ["var(--spore)"],
    onScreen:
      "Follow an infected ant: its card lists what the fungus senses inside it (arousal, touch, place, task, carrying, groomed) and the levers it pulls there, each at a level. Until Jev answers a new aim, the fungus plays its default there; dimmed levers are an earlier aim's, played only while Jev can't answer.",
    realAnts:
      "A fungus lives in and on its host's body. What it could read there is the host's body: amines that rise with fighting, the cuticle it touches, the juvenile hormone that tracks a worker's task. That a fungus reads these is the game's design; what parasites do with them, changing what a host perceives and gives off, is real (Rickia's alkane, Ophiocordyceps's lost rhythm).",
    inGame:
      "Your aim, in words, is read by Jev, which sets a level for every lever in each situation the fungus senses: perception levers (food, rival trails, home, alarm, stranger scent, floor marks, time out) and emission levers (trail laid, trail leaked, alarm laid, calming cue, fungal odour, showing). Levers that act on others stay off until you turn them on, and in the game even then do nothing until your fungus has kept what lets them act. The ant still decides, from what it now perceives.",
    sources: [
      {
        note: "fungus-policy",
        anchor: "11-what-the-fungus-senses-inside-an-ant-and-its-levers",
        label: "What the fungus senses inside an ant, and its levers",
      },
      { note: "new-queens", anchor: "4-where-the-fungus-comes-in", label: "Where the fungus comes in (queen birth)" },
    ],
  },
  {
    id: "mass-flow",
    title: "How the mycelium feeds its tips",
    swatch: ["var(--spore)"],
    onScreen:
      "A soft glow along the purple hyphae is mass on its way out to the growing tips: bright near where the fungus feeds (its patch by the hole, a colonised corpse) and along the thick cords, dim out at the far tips. A front the ants have cut off goes dim and stops once it has used what it held.",
    realAnts:
      "A growing mycelium draws its mass toward its tips: each tip is a sink, and the flow in a hypha follows the tips it feeds (Heaton et al. 2010; Roper et al. 2013). Cords carry it 10 to 100 times faster than thin hyphae (up to 13 mm an hour in Serpula, Tlalka et al. 2008), and fusion is what brings it to the edge: a Neurospora that cannot fuse kept its tracer by the inoculum (Simonin et al. 2012).",
    inGame:
      "Mass enters at the patch and at colonised corpses and moves along the hyphae, 3 cells a round through thin hypha and 30 along a cord, split by the tips each branch feeds; a loop is a second way round. A tip grows only from what has reached it, so a web of cords feeds a far front, and a cut cord starves what lies beyond it.",
    sources: [
      {
        note: "mycelial-transport",
        anchor: "cords-carry-mass-10100-faster-than-thin-hyphae",
        label: "Cords carry mass faster than thin hyphae",
      },
    ],
  },
  {
    id: "evolution",
    title: "The fungus's body, and its mutations",
    swatch: ["var(--spore)"],
    onScreen:
      "The Mutations drawer: its mycelium by the hole and the fungus in its hosts, mutations to keep and how fast they come, and what each upgrade does next. On a followed ant's card, a lever your fungus can't yet pull as far as Jev wants shows what it gets and what it wanted.",
    realAnts:
      "Metarhizium lives for months in soil and around roots without an insect. Passed through groups of grooming ants for ten cycles, it evolved to make more spores and to carry less of the cue groomers detect. In experimental evolution, more replication buys far less than proportionally faster adaptation.",
    inGame:
      "The fungus lands weak: it passes on slowly, clears from a host on its own, and nestmates groom it out of the nest. Its mycelium by the hole grows and turns some of its mass into spores, so foragers keep walking through them. Spores left out on the open plane, off its patch, die in the sun twice as fast as in the soil (the game's number: full sun kills Metarhizium spores within an hour). Every bit of new fungus can mutate, as its mycelium grows and as it passes from ant to ant, so the faster it grows the faster mutations come (the game's licence: real mutations are random, and selection keeps what works). You choose which to keep. They form a tree: some levels need others kept first, and every level costs the same price, which rises with each one you keep. Its body or its reach, how far each group of levers may go, the ones that act on others included: such a lever you put on the menu stays held off until you keep its upgrade. Jev is asked every lever on its full scale either way, so a new level re-asks nothing.",
    sources: [
      { note: "fungus-body", anchor: "1-growth-without-a-host", label: "Growth without a host" },
      { note: "fungus-body", anchor: "3-adapting-to-hosts", label: "Adapting to hosts" },
      { note: "fungus-body", anchor: "4-grooming-and-the-queen", label: "Grooming and the queen" },
    ],
  },
  {
    id: "last-walk",
    title: "Last walk",
    onScreen:
      "Once you keep Last walk, the followed ant's card has a button, \u201cTake for its last walk\u201d, and a choice beside it of where the host goes: to a trail, to the nest's mound, to rock, away from trails, or straight on. The ant stops what it was doing and wanders off, walks to that place, holds still and dies, and the fungus grows out of it where it lies. It works on a host outside, carrying a lot of the fungus, one at a time, with a short wait between. The card says how far the host is from its own nest and whether it is the farthest host outside: the farther out it is when it is taken, the farther the fungus is carried, and a colony the fungus comes near wakes.",
    realAnts:
      "Some fungi that kill ants send the host somewhere to die. Ants killed by Ophiocordyceps die biting the underside of a leaf vein about 25 cm up, near midday, and a body left in the nest does not make the fungus's spore-bearing stalk. The fungus in this game is modelled on Metarhizium, and nobody has shown Metarhizium doing this: its sick ants leave the nest on their own to die. So Last walk is borrowed from other fungi, a game idea and not a fact about Metarhizium.",
    inGame:
      "The host wanders at half pace, then walks, steered by what it senses and nothing more: up the trails it smells (to a trail), towards where its own sense of the way home puts its hole and stopping when it feels its colony's mound underfoot (to the nest's mound), on until it touches rock (to rock), or down the trails and out of the network (away from trails). Then it holds still and dies; the fungus roots where it lies, as for any host that dies outside. Hosts already die in fights and the fungus roots wherever they fall, usually far from its web, so what Last walk adds is where and when. It needs Infectivity (strong).",
    sources: [
      {
        note: "last-walk",
        anchor: "1-in-the-specialist-fungi-the-host-is-taken-somewhere-and-the-place-matters",
        label: "In the specialist fungi the host is taken somewhere",
      },
      {
        note: "last-walk",
        anchor: "2-the-games-fungus-metarhizium-is-not-shown-to-do-this",
        label: "The game's fungus is not shown to do this",
      },
    ],
  },
  {
    id: "commit",
    title: "Commit: holding a corpse",
    onScreen:
      "Once you keep Commit, a corpse the [[fungus|fungus]] has grown into is held shut and puts out no spores. A faint ring marks it while the fungus grows inside, and the ring turns bright when it is ripe, a little over ten seconds later. Tap a ripe corpse to open it: all its spores come out over the next minute, at the corpse and, once its stalk stands, on the ground round it. You can open one corpse, then must wait about twenty seconds before the next. A ripe corpse you leave dries, and after thirty seconds it opens by itself with half its spores. Without Commit a corpse opens the moment the fungus takes it.",
    realAnts:
      "Metarhizium is not shown to choose when. The fungus grows inside the dead ant for a day or more and then grows out through the body and covers it in spores, when the air is warm and wet; on locust cadavers, a body that dried out between wet spells made fewer (from a paper's summary only). No study found shows the fungus holding its spores back for a better moment, and none describes it shooting them out: ants pick them up by touching the body. Ants work against that clock: Lasius niger queens bit and buried a dead nestmate within a day or two, mostly before it sporulated, yet nearly every such corpse sporulated anyway. The fungi that do launch their spores, like Entomophthora on flies, time it by when and where the host dies; on flies a touch may also set them off, but none is shown to hold its spores for a visitor.",
    inGame:
      "The wait before a corpse is ripe and the loss when it dries are taken from the real fungus, with days shrunk to seconds. Choosing the moment is the game's idea, borrowed as the [[last-walk|Last walk]] is. Measured in the game: opening a corpse as soon as it is ripe put spores on about a third more ants than letting it dry; waiting for a busy moment was not shown to do better than opening at once; and when more corpses are ripe than you can open, which ones you leave to dry matters (leave the quiet ones, open the ones ants pass), while the order you open the rest in was not shown to. In a real game more corpses ripen than you can open, so most dry anyway. Nothing in the game moves or buries a held corpse. Commit needs Stalks.",
    sources: [
      { note: "sporulate-here", anchor: "1-outgrowth-waits-for-death-and-takes-days", label: "Outgrowth waits for death and takes days" },
      {
        note: "sporulate-here",
        anchor:
          "3-heat-and-water-decide-whether-and-when-drying-interrupts-no-trigger-by-light-or-food-was-found-and-the-fungus-is-not-shown-to-choose",
        label: "Heat and water decide; the fungus is not shown to choose",
      },
      {
        note: "sporulate-here",
        anchor: "5-metarhizium-does-not-burst-the-fungi-that-do-are-other-fungi-and-their-timing-is-the-hosts",
        label: "Metarhizium does not burst",
      },
      {
        note: "sporulate-here",
        anchor: "4-the-nest-races-the-clock-corpses-are-bitten-buried-or-removed-before-outgrowth",
        label: "The nest races the clock",
      },
    ],
  },
  {
    id: "fever",
    title: "Fever: bending one host's senses",
    onScreen:
      "Once you keep Fever, the followed ant's card has a choice of what to bend (blur strangers, lose the food trail, cling to the food trail, hush its alarm) and a Fever button. Pressed on a host, in the nest or out, that carries enough of the [[fungus|fungus]], that one sense is turned as far as the fungus reaches, more in a host that carries more of it, for six seconds, and a dashed ring in the sense's colour marks the host while it lasts. It costs the host some of its fungus, and one fever runs at a time, with a short wait before the next. The ant still chooses what to do for itself, from what it now senses.",
    realAnts:
      "Fungi that infect ants do change what they sense, but over days and for good. Ants of Myrmica scabrinodis carrying the fungus Rickia fight ants and queens of other colonies less, and take a wider range of odours for their own; the infection is chronic, and when it starts to show is not measured. Carpenter ants infected by Ophiocordyceps forage worse early on (from a paper's summary only) and, near death, leave the trails healthy ants keep to and wander alone. The fungus in this game is modelled on Metarhizium: its infected ants were not found to smell different, and they were more aggressive to strangers, not calmer (both from a paper's summary only). No study found has measured how a sick ant answers alarm. The quickest shown change, in a bee and a termite, takes hours, and none is shown to wear off.",
    inGame:
      "The game shrinks a day to about seven to ten seconds, so the changes the papers show take a second or two at the quickest and twenty or thirty seconds for Metarhizium; a host's senses already bend that way as its load grows. A fever is the game's idea: it puts that change on one host for a few seconds, as strong as that host's load allows, then lets it go, which no fungus is shown to do. Blurring strangers rests on Rickia, and losing the trail on Ophiocordyceps; clinging to the trail and hushing alarm are designs (no ant is shown to cling to a trail, and the one study of aggression went the other way). Measured in the game with a fever cast every twelve seconds on the host nearest the rival's nest, not aimed, against hosts that only paid the price, no kind reached the rival colony reliably sooner (measured when a fever bent at full strength, before it was scaled by load): losing the trail and clinging to it were each sooner on 11 of 20 seeds. Aimed at a host with a rival ant close by, no kind was reliably sooner either: losing the trail and clinging to it reached the rival on the one seed where the colonies barely meet and were as often later elsewhere, and blurring strangers and hushing alarm changed the time on no seed (on two seeds no fever had been cast yet). Like the [[last-walk|Last walk]], it acts on one host you choose. Fever needs Recognition.",
    sources: [
      {
        note: "fever",
        anchor:
          "3-recognition-one-fungus-widens-the-perceivers-template-and-pacifies-the-ants-it-meets-metarhizium-is-not-shown-to-change-an-adult-ants-odour",
        label: "Recognition",
      },
      {
        note: "fever",
        anchor:
          "1-trail-and-food-odour-infected-ants-forage-worse-early-and-lose-the-trail-late-and-their-smell-genes-are-dysregulated-both-ways",
        label: "Trail and food odour",
      },
      {
        note: "fever",
        anchor: "2-alarm-and-aggression-never-measured-as-an-alarm-response-and-the-one-fungal-test-went-the-other-way",
        label: "Alarm and aggression",
      },
      { note: "fever", anchor: "4-how-fast-hours-at-the-quickest-never-seconds-never-reversed", label: "How fast" },
    ],
  },
  {
    id: "queen-bitten",
    // Only the invasive garden ant's queens can be shifted (Species.queenTurnover, PRD §97): shown only in its games.
    species: "neglectus",
    title: "A queen her own nurses bite",
    onScreen:
      "When the fungus in a queen shifts her odour far enough from her nest's, the nurses beside her take her for a stranger and bite her. Her nest's badge says '♛ bitten', and a followed nurse beside her says it is biting its queen. A few nurses do it, a bite at a time, and each bite is a tenth of her life; about half of the queens so shifted die within twenty minutes and most within three quarters of an hour, and a queen with almost no nurse beside her can outlive it. If the fungus in her is groomed away, her odour comes back and the biting stops. A dead queen leaves the colony orphaned.",
    realAnts:
      "Workers do kill their own queens by how they smell. In fire ants with many queens, workers kill the queens that lack one gene variant, by a signal thought to be on the queen's cuticle; in the Argentine ant, workers are said to kill most of their queens each spring, and the queens that live differ a little in the waxes on their bodies. A few workers, even one, bite, pull and sting a fire-ant queen; how long it takes was not measured. No study found shows a fungus changing a queen's smell so that her own workers kill her: that part is this game's idea.",
    inGame:
      "Only the invasive garden ant has it, by analogy with the Argentine ant (both live as one great colony with many queens): the queen-odour lever on the menu, and the Queen odour shift upgrade, which comes after Queen's odour. The fungus shifts her odour in step with the load she carries. Her nurses judge her by the ordinary tolerance, though they never take each other for strangers. The bite is a fixed chance a second for each nurse beside her, a rule that stands in for the ants' own choice.",
    sources: [
      {
        note: "odour-execution",
        anchor: "1-workers-do-kill-a-queen-on-a-cuticle-cue-and-it-is-a-mismatch-test",
        label: "Queens killed by a cuticle cue",
      },
      {
        note: "odour-execution",
        anchor: "2-a-few-workers-do-it-quickly-by-biting-no-time-to-death-was-measured",
        label: "A few workers, by biting",
      },
      { note: "odour-execution", anchor: "what-was-not-found", label: "What was not found" },
    ],
  },
  {
    id: "unity",
    title: "One colony",
    onScreen: "The Unity bar in The fungus drawer. Ants' colours meet in between as their odours mix.",
    realAnts:
      "Introduced Argentine ants form supercolonies whose nests smell alike and don't fight, across about 6,000 km of southern Europe. Orphaned army-ant colonies fused with a neighbour in 7 of 10 trials.",
    inGame:
      "The colonies are one when their nests smell alike (within tolerance), their ants have met (over the last minute, some of each colony touching another's while smelling alike), and nobody has died fighting for a minute.",
    sources: [
      { note: "fungus-policy", anchor: "1-what-unified-should-mean-measurably", label: "What “unified” should mean" },
      { note: "queens-and-merging", anchor: "2-what-ants-do", label: "Merging" },
    ],
  },
  {
    id: "one-world",
    title: "The line and the curtain",
    onScreen:
      "The game is one world, seen two ways. Above: the surface from above, where ants forage, with the mound and the midden; a dashed line runs through the nests' holes, each named. Below: the ground under that line, unrolled flat, with every nest's shaft and chambers; the strip along its top is the surface under the line, with the ants standing on it, and a faint rule marks each bend of the line (“↱ 35°”). Click the line above to look below there, or the strip below to look above; a followed ant that goes through a hole takes the camera with it.",
    realAnts:
      "A ground-nesting ant's nest is descending shafts with flat chambers off them (Tschinkel's “shish-kebab”), largest near the top: one vertical sheet keeps that shape. A founding queen flies, then walks to a nest site on foot, and most founding queens fail.",
    inGame:
      "Ants live on two layers: the plane, with the top-down maps' movement, and the curtain, a vertical sheet hung under the line, with the side view's; a hole is the only way between them. A new nest goes only beyond an end of the line (on the endless world, one far from every line starts a line of its own), so a line stays one strip: its hole must be nearest an end hole, at least 16 from every hole, on open ground joined to the rest, and the new segment may not turn back more than 120° or come within 12 cells of the line. A new queen flies up to 140 (280 on the endless world) from her mother's hole (with you in her, where you click on the top view, which shows where she would settle) and walks to the nearest spot the rule allows within 140 of where she landed; with none, she is lost, and the notice says why.",
    sources: [
      { note: "one-world", anchor: "2-the-model-a-plane-and-a-curtain", label: "The model: a plane and a curtain" },
      { note: "one-world", anchor: "3-the-line-and-where-a-new-nest-may-go", label: "The line, and where a new nest may go" },
      { note: "one-world", anchor: "5-two-views-of-one-game", label: "Two views of one game" },
      { note: "nest-and-home", anchor: "nest-structure", label: "Nest structure" },
      { note: "nest-spacing", anchor: "3-how-far-a-founding-queen-flies", label: "How far a founding queen flies" },
      { note: "new-queens", anchor: "3-the-flight-and-founding", label: "The flight and founding" },
    ],
  },
  // The builder's tools (docs/builder.md, PRD §73, ja-kjj8.6): what you see when you change the world, and what real ants do.
  {
    id: "builder-crayon",
    trail: "food",
    title: "Trail crayon",
    swatch: ["var(--ink)", "var(--warn)"],
    onScreen:
      "A line you draw in a colony's colour (the builder's 🖍️). With smell vision on (👃) you see every trail, each colony's in its own colour. Ants of that colony start walking along your line within seconds.",
    realAnts:
      "Scientists draw lines with ants' own trail smell, and ants follow them: Argentine ants followed a drawn line about 25 times as often when it carried the whole smell as when it carried one part of it, and a pencil line alone drew none. Ants follow a drawn circle for about half a lap, then wander off.",
    inGame:
      "The crayon lays that colony's food trail, and keeps it topped up as it fades by half every 35 s, so a line lasts about 3½ minutes unless ants find food along it and lay more. Ants crowd a fresh circle, then leave it: no ant gets stuck going round.",
    sources: [
      { note: "builder", anchor: "a-drawn-trail-is-followed-for-a-while", label: "A drawn trail is followed, for a while" },
      {
        note: "builder",
        anchor: "a-circle-of-trail-does-not-trap-ants-as-far-as-anyone-has-measured",
        label: "A circle does not trap ants",
      },
    ],
  },
  {
    id: "builder-sugar",
    title: "Sugar and crumbs",
    swatch: ["rgb(214, 72, 140)", "rgb(150, 100, 52)"],
    onScreen:
      "Pink sugar (🍬) and brown crumbs (🍪) where you put them. Tap the same spot again and the pile grows, up to a heap. Ants that find them carry them home.",
    realAnts:
      "Black garden ants lay more trail for sweet sugar than for weak, so a colony picks the sweeter of two dishes put out together. But if the ants already have a busy trail to weak food, many keep using it even after sweeter food turns up.",
    inGame:
      "Sugar is rich food and crumbs are poor food, as the game's richer and poorer piles. Put out together, most ants go to the sugar. Dropped later beside crumbs the colony already uses, the sugar is mostly left alone at first, as real ants do, until scouts find it.",
    sources: [
      {
        note: "builder",
        anchor: "sweeter-food-wins-unless-a-poorer-trail-is-already-strong",
        label: "Sweeter food wins, unless a poorer trail is already strong",
      },
    ],
  },
  {
    id: "builder-wall",
    title: "Rocks and walls",
    onScreen:
      "Rock (🪨) and dirt (🟫) you put down. Above ground, dirt is a wall too: the surface has no soil. Nothing is ever put on a nest's hole, an ant, eggs or food.",
    realAnts:
      "When a path is blocked, real ant colonies usually find another way within tens of minutes. Some keep to their old path even after a shorter one opens again.",
    inGame:
      "Ants walk round what you build. But a long wall across a busy trail stops most food coming home for minutes: the game's ants are not yet good at finding a way round (a known gap). Dig a gap and they get through.",
    sources: [
      {
        note: "builder",
        anchor: "a-blocked-route-is-rerouted-but-an-old-trail-can-hold",
        label: "A blocked route is rerouted, but an old trail can hold",
      },
    ],
  },
  {
    id: "builder-dig",
    title: "Digging and filling",
    onScreen:
      "Underground, the shovel opens soil, the pick breaks rock, and dirt (🟫) fills tunnels back in. On the surface there is no soil, so the pick breaks rock walls.",
    realAnts:
      "When part of a nest caves in, carpenter ants of every age dig it out again, until most of what was lost is back. Ants in flooded places mend broken walls within the hour.",
    inGame:
      "Ants walk into new tunnels you dig and dig at dirt you pour in, with the digging they already do: they clear about a third of a filled chamber in four minutes. The all-hands dig after a cave-in is not in the game yet.",
    sources: [{ note: "builder", anchor: "damaged-nests-are-repaired", label: "Damaged nests are repaired" }],
  },
  {
    id: "builder-paint",
    title: "Spray paint",
    swatch: ["#e63946", "#ffd60a", "#2dc653", "#1d6fe0"],
    onScreen:
      "The spray can puts a dot of colour on the ants under it. Pick a colour first. The dot stays on the ant as it walks, so you can follow it. Rain rinses it off.",
    realAnts:
      "Scientists mark ants the same way, with a drop of paint on the back, to follow single ants: one study of red ants gave 10 to 15 ants each their own colour to see which nest door each used and where it fed. How paint changes how an ant behaves is not something this game knows, so here it changes nothing.",
    inGame:
      "A painted ant looks different and nothing else: it walks, carries and fights as before, and its colour ends when it dies. Colours are for watching.",
    sources: [
      {
        note: "builder",
        anchor: "paint-pick-and-shovel-sugar-piles-owner-2026-11-30-epic-ja-sdze",
        label: "Paint, pick and shovel, sugar piles",
      },
    ],
  },
  {
    id: "builder-tweezers",
    title: "Tweezers",
    onScreen:
      "Pick an ant up with the tweezers (🤏) and drop it somewhere else on the surface. A line follows it home: solid while it walks to where it thinks home is, dotted while it searches in loops. The bell tells you how long it took.",
    realAnts:
      "Scientists move desert ants with tweezers to see how they find home. A moved ant walks the same distance and direction it would have walked home from where it was picked up, as if it hadn't been moved, then searches in loops until it finds the nest.",
    inGame:
      "The ant keeps its sense of where home is, moved by as far as you carried it. So it walks to where home would be, searches there, and finds home by its search, the smell of its own mound, or seeing its hole.",
    sources: [
      {
        note: "builder",
        anchor: "a-displaced-ant-runs-off-its-old-vector-then-searches",
        label: "A displaced ant runs off its old vector, then searches",
      },
    ],
  },
  {
    id: "builder-noentry",
    trail: "noEntry",
    title: "No-entry sign",
    onScreen:
      "Paint a no-entry sign (🚫) across a trail. Ants following the trail turn away from it and take another way. Ants just wandering about walk straight over it.",
    realAnts:
      "Pharaoh's ants mark a dead-end branch of a trail with a 'no entry' smell. When an ant following the trail reaches a fork, 71 out of 100 take the branch without the mark.",
    inGame:
      "The sign is 'no entry' smell for every colony. An ant following a trail counts the trail as weaker where the sign is, so at a fork it takes the other branch: about three in four do. It fades over a few minutes.",
    sources: [{ note: "builder", anchor: "no-entry-turns-trail-followers-away", label: "“No entry” turns trail followers away" }],
  },
  {
    id: "builder-aphids",
    title: "Aphids",
    onScreen:
      "Put down a clump of aphids (🐛): little green bugs that drip sweet honeydew. Ants smell them from close by, find them and bring the honeydew home, again and again, so a trail forms. Ants touching the aphids stand and fight if a stranger comes. Now and then an ant carries an aphid home. The clump grows for a few minutes, then fades away.",
    realAnts:
      "Black garden ants milk aphids for honeydew, a little like farmers with tiny cows. Scouts walk toward the smell of aphids. Ants looking after aphids bite intruders more often than other ants: 90 out of 100 did in one study. Ants also eat some of their aphids: with ants, a fifth fewer aphids were left after a week.",
    inGame:
      "Honeydew is food that keeps coming, so the ants' usual trail brings them back. An ant with empty jaws turns toward the aphids' smell from a few steps away. An ant touching the clump counts it as home ground, so it defends there. One take in twenty is an aphid instead of honeydew. How fast aphids grow and how much they drip are guesses: no one has measured them.",
    sources: [
      {
        note: "aphids",
        anchor: "ants-find-aphids-by-smell-as-well-as-by-chance-and-l-niger-scouts-climb-toward-aphid-odour",
        label: "Ants find aphids by smell as well as by chance",
      },
      {
        note: "aphids",
        anchor: "tending-ants-attack-the-aphids-enemies-more-readily-than-other-ants-and-mostly-locally",
        label: "Tending ants attack the aphids' enemies more readily",
      },
      { note: "aphids", anchor: "ants-also-eat-aphids-mostly-the-ones-that-give-least", label: "Ants also eat aphids" },
    ],
  },
  {
    id: "builder-rain",
    title: "Rain",
    onScreen: "The rain cloud (🌧️) washes every trail and alarm off the ground under it.",
    realAnts:
      "Rain is said to wash trails away, but no study has measured it. Leaf-cutting ants walk faster when it starts to rain, and drop leaves that get too heavy and wet.",
    inGame:
      "Rain clears the smells under the cloud (this part is made up: no study measured it). The ants hardly slow down: they find their way home by counting their steps and remembering the way, and lay fresh trails as soon as they find food again.",
    sources: [
      {
        note: "builder",
        anchor: "trails-fade-nothing-measured-shows-rain-washing-them-off",
        label: "Trails fade; nothing measured shows rain washing them off",
      },
    ],
  },
];

/** The research notes, for the guide's footer (docs/README.md's table). */
export const NOTES: { note: string; title: string; covers: string }[] = [
  {
    note: "delivery-actions",
    title: "Delivery actions",
    covers: "Experimental food destinations, local floor cues, effort-based reconsideration and separate drop consent.",
  },
  {
    note: "contact-actions",
    title: "Contact actions",
    covers: "Experimental directed attacks, ignoring strangers, and asymmetric recognition.",
  },
  { note: "vision", title: "Vision", covers: "The goal, what an ant may sense, and which behaviours are still scripted." },
  {
    note: "delivery-actions",
    title: "Delivery actions",
    covers: "Experimental food destinations, local floor cues, effort-based reconsideration and separate drop consent.",
  },
  {
    note: "contact-actions",
    title: "Contact actions",
    covers: "Experimental directed attacks, ignoring strangers, and asymmetric recognition.",
  },
  {
    note: "ant-communication",
    title: "Ant communication",
    covers: "Signal channels, their ranges and lifetimes, rival colonies, combat laws.",
  },
  {
    note: "nest-and-home",
    title: "Nest and home",
    covers: "Finding home outside and inside, the queen, nest architecture, jobs by place and age.",
  },
  {
    note: "sensed-digging",
    title: "Sensed digging",
    covers:
      "What an ant senses when it digs, widens, drops soil and keeps a chamber: local dig thresholds, fresh spoil and brood, soil in relays. No sensed depth cue is established; fungal effects on digging are not shown.",
  },
  {
    note: "nest-wayfinding",
    title: "Finding the way in the nest",
    covers:
      "How an ant finds its way out of a dark nest: floor marks at junctions and a memory of a few goals, not a replayed route; soil loads handed on or dropped in the tunnel; stubs refilled.",
  },
  {
    note: "nest-restructuring",
    title: "Putting soil back underground",
    covers:
      "Ants put some of what they dig back into old chambers and shafts while digging elsewhere, and dig it out again; no study shows what marks a passage as unused, and the one ant study that looked saw almost no filling of spare room.",
  },
  { note: "trails", title: "Trails", covers: "The double bridge, trail amount by food quality, the “no entry” mark." },
  {
    note: "steering",
    title: "Steering",
    covers: "How a forager weighs trail, home vector, last find, alarm and random search; what the policy may set.",
  },
  { note: "combat", title: "Combat", covers: "Narrow ground and the few against the many, graded alarm, meeting a stranger." },
  { note: "tiredness", title: "Tiredness", covers: "When a forager gives up a search and how it recovers." },
  {
    note: "foraging-tunnels",
    title: "Foraging tunnels",
    covers: "Whether ants dig to reach food, and a digging bout for foragers who come home empty (built, off for now).",
  },
  {
    note: "task-reversion",
    title: "Task reversion",
    covers: "Whether old foragers go back to nursing when the young are gone, and what tells them (built, off for now).",
  },
  {
    note: "larval-feeding",
    title: "Larval feeding",
    covers: "How food gets from the stores to the larvae: nurses feeding by mouth, food passed ant to ant (built, off for now).",
  },
  {
    note: "relay-transport",
    title: "Relay transport",
    covers: "How stored food reaches the brood: loads carried in short legs by different ants (design, not built).",
  },
  {
    note: "brood-odour",
    title: "Brood odour",
    covers: "The young keep to the brood by its smell, not to the queen: queen pheromones are mostly contact signals.",
  },
  {
    note: "nurse-crowding",
    title: "Nurse crowding",
    covers:
      "What limits how many young workers pile onto the brood, and how crowding could carry fungus knobs: bodies and slowing, not a sensed crowd (a design limit, built off).",
  },
  {
    note: "activation",
    title: "Activation",
    covers: "Foragers go out because foragers come back: contacts with returners, scouts, the colony's intake.",
  },
  {
    note: "raid-recruitment",
    title: "Raid recruitment",
    covers: "Scouts find a rival and recruit before a raid; encounters at a border recruit; a trail brings the fighters.",
  },
  {
    note: "stance",
    title: "Stance",
    covers: "Defence as an individual's threshold raised by alarm and encounters; hunger does not raise aggression; crowded colonies raid.",
  },
  { note: "fungus-policy", title: "The fungus policy", covers: "What real parasites do to ants, and the levers the fungus pulls." },
  {
    note: "fungus-body",
    title: "The fungus's body",
    covers: "A mycelium off the host, spores paid from its mass, adapting in hosts; grooming triggered by sensing the pathogen.",
  },
  {
    note: "hyphal-growth",
    title: "Hyphal growth",
    covers:
      "Tips that extend at a steady rate, branch to keep length per tip constant, slide along or split at walls; where it lives (topsoil, walls, corpses); cords, knots and stalks.",
  },
  {
    note: "foci",
    title: "Foci: new bases",
    covers:
      "Whether a mycelium that has colonised a new resource makes a new base there: cord-forming fungi grow out from a colonised bait, past a size threshold, and outgrowth patterns differ between species; nothing read shows an insect-killing fungus doing it. In the game a one-level upgrade after knots.",
  },
  {
    note: "ui-clarity",
    title: "The page in views",
    covers:
      "What the page shows the player against what the fungus senses: play shows only what hosts and the living body sense, the Lab shows everything and lifts the fog while it is open, and the builder is the children's own screen. A design audit, not biology.",
  },
  {
    note: "hyphal-traffic",
    title: "Hyphae and ant traffic",
    covers:
      "Whether a hypha tip leans toward where ants walk: tips follow gradients and touch, but no insect-killing fungus is known to follow traffic. On by default (a tropism: every fourth cell it grows, a tip leans toward the busier side), a design, not biology: it shortens the slowest starts and leaves the median alone; leaning at side choices alone changed nothing P1 measures.",
  },
  {
    note: "mycelial-transport",
    title: "Mass flow in a mycelium",
    covers: "How a mycelium feeds its tips: growth draws mass toward them, cords carry it fast, loops bring it to the edge.",
  },
  {
    note: "mutation-tree",
    title: "The mutation tree",
    covers:
      "The fungus's mutations as a tech tree: levels that need others first, at one price that rises with each level kept. Game design.",
  },
  {
    note: "fungus-unlocks",
    title: "The fungus's unlocks",
    covers:
      "A plan for the fungus: a small landing patch (built), hyphae that thicken at a resource and close a flower into a new patch, two budgets (ants and ground), and a lichen partner that breaks and spreads over rock. What the literature supports (a new focus at a resource, lichens weathering rock, contact with an alga) and what is design. The flower landing is built; the rest is not.",
  },
  {
    note: "lichen",
    title: "The lichen partner",
    covers:
      "A plan for the fungus to take an alga on rock: lichens capture their alga by contact (free algae are scarce; some take another lichen's), spread over rock from the edge, fix carbon only while wet and lit, and turn rock into soil; in two studies read only as abstracts, usnic acid made insect larvae die faster of Metarhizium and Beauveria; red wood ants carry lichen fragments. Not built.",
  },
  {
    note: "lichen-ants",
    title: "Lichen and ants",
    covers:
      "A plan for the lichen and the ants together: a lichen grows on living insects only outside them (weevils carry lichen gardens on their backs; a non-lethal fungus lives on Myrmica cuticle); no insect is shown to live on light, so energy from light would be a design; ants are not known to eat lichen, though termites and snails graze it; red wood ants gather lichen fragments from the ground round their mounds. Not built.",
  },
  {
    note: "energy",
    title: "Where the fungus gets its energy",
    covers:
      "A plan for a hungry fungus: in soil it mostly waits as spores, and the carbon it grows on comes from living roots, from cadavers (a small, finite resource that ants can bury) and, with a partner, from an alga. Carbon becomes mycelium at a yield below one, and starved hyphae are recycled. The game's fungus is hungry: a spore brings a small reserve, and after that its growth comes from the litter its hyphae lie on (patchy: brown flecks on the map) and from dead ants. Finite cadavers, light as carbon and starvation are planned.",
  },
  {
    note: "last-walk",
    title: "Last walk: where a dying host goes",
    covers:
      "A plan for the fungus to take one dying host and choose where it dies: Ophiocordyceps hosts die on a leaf vein about 25 cm up near solar noon and cadavers in a nest make no spore-bearing stalk, Metarhizium hosts leave the nest by themselves and no paper shows the fungus choosing the place, and a corpse raised on grass is found 15 % of the time against 90 % on the ground; the game's own census of where hosts die.",
  },
  {
    note: "sporulate-here",
    title: "Sporulate here: when a cadaver opens",
    covers:
      "A plan for the fungus to open a colonised cadaver at a moment of its choosing: a Metarhizium cadaver outgrows a day or more after death and needs warm, wet air (about 96 % humidity, 20 to 30 degrees), and a dry spell cuts its yield; no paper shows the fungus choosing when, and Metarhizium does not burst, so the verb is a design licence; ants bit, buried or removed corpses before outgrowth in most queen nests, yet 96 % sporulated anyway.",
  },
  {
    note: "fever",
    title: "Fever: bending one host's senses",
    covers:
      "A plan for the fungus to bend one host's senses for a few seconds: zombie-ant fungus hosts forage worse early in infection and wander off the trail late, Beauveria hosts forage worse too, their smell genes shift both ways at the end, and a non-lethal fungus, Rickia, makes Myrmica fight strangers less; no study tested an infected ant's response to alarm, Metarhizium made one carpenter ant more aggressive, and no change is shown within minutes or to wear off, so the seconds are a design licence.",
  },
  {
    note: "growth-brush",
    title: "Growth brush: marking where the tips lean",
    covers:
      "A plan for the player to mark ground that the fungus's tips lean toward: tips of some fungi turn on a nutrient or acidity gradient, decided at the tip and over a very short range (an Aspergillus in a channel a tenth of a millimetre wide; Trichoderma toward root compounds), and a mycelium showed no preference before a bait was added; no study found shows Metarhizium or Beauveria steering toward anything, only germinating and switching genes on near roots, so the target is a design and the mark is short-ranged, fading and paid for from the fungus's mass. Not built.",
  },
  {
    note: "finding-colonies",
    title: "Finding a colony you have not reached",
    covers:
      "What a fungus or an ant can sense of a nest it has not reached: no entomopathogen was measured sensing an insect host or an ant nest from a distance (Metarhizium waits, and grows toward plant roots only), and foreign nests are found by meeting their ants or marks, or by scouts walking whose cue is unidentified. A plan to show a player only what the fog already knows.",
  },
  {
    note: "stranger-ground",
    title: "Stranger ground: a colony's mark at its door",
    covers:
      "What ants leave on the ground round a nest and what a stranger does with it: a colony-specific mark at the entrance read by contact (Pheidole, Tetramorium, Cataglyphis cursor), species-level marks further out that fade in minutes, a foreign mark meaning not mine with no bearing to its nest, and nothing measured that warns an outsider from more than about a metre. A plan to learn of a colony when a host comes onto its nest ground.",
  },
  {
    note: "campaign",
    title: "The campaign arc",
    covers:
      "A plan for a long world that opens in eras: five stages opened by the game's own measured milestones (the first host, a quarter of the colony, the queen, the first wild colony), a field guide that links its entries and carries across games, the tree and the aim's words held back until earned, and direct verbs for the fungus in the era each belongs to. About the game's structure, not real fungi or ants.",
  },
  {
    note: "species-mix",
    title: "Mixed worlds: a second species",
    covers:
      "What happens when colonies of different ant species share a map: species told apart by smell, numbers winning the fight more than single workers, nests of different species aggregating, and what a fungus meets in a host with other defences (twelve species, one fungus, only an order of susceptibility). A plan for woken colonies of a second species.",
  },
  {
    note: "builder",
    title: "Builder mode",
    covers:
      "What real ants do when someone changes their world: drawn trails followed for a while, circles left, walls rerouted (or not), sweet food found late, nests dug out again; and how young children use touch screens.",
  },
  {
    note: "aphids",
    title: "Ants and aphids",
    covers:
      "How ants find aphids (by smell, and by chance), milk them for honeydew, defend them more readily than other ants, eat a few, and leave them when the honeydew stops.",
  },
  {
    note: "queens-and-merging",
    title: "Queens and merging",
    covers: "Several queens, adoption, and orphaned colonies merging (not built).",
  },
  {
    note: "entrances",
    title: "Entrances",
    covers: "How many entrances colonies keep, sealing them at night, and what a digger senses near the surface.",
  },
  {
    note: "one-world",
    title: "One world",
    covers:
      "The surface and a curtain under the line between the holes: one game in two views, above and below. The views are linked, and a one-world game opens above.",
  },
  {
    note: "nest-search",
    title: "Nest search",
    covers:
      "How a lost carrier searches when its vector runs out at no hole: a spiral out from that spot and, on its own mound, its colony's smell leading it to the hole. Centred loops back through the spot are built but off.",
  },
  {
    note: "forager-trips",
    title: "Forager trips",
    covers:
      "What keeps a forager's way home short on one world's plane: a shorter search there, and going back to where it last found food. Both built, switched off for now (PRD §58).",
  },
  {
    note: "route-memory",
    title: "Route memory",
    covers:
      "What a carrier does when its home vector points through rock: route memories beside path integration, and backtracking when lost. Built and on for one world (PRD §59).",
  },
  {
    note: "desert-ant",
    title: "Desert ants",
    covers:
      "A third species, the desert ant Cataglyphis: solitary foragers with no trails, who find food by smell and home by path integration, and work in a window between heat and predators. Playable (PRD §60).",
  },
  {
    note: "rouse",
    title: "Rouse",
    covers:
      "The fungus's rouse lever on a desert-ant host: an infected host invites the nestmates waiting at its hole out, as a finder does. Design, against the biology: infected ants are usually less social (PRD §60.8).",
  },
  {
    note: "desert-heat",
    title: "Desert heat",
    covers:
      "The desert ant's heat: its limit is its own body, and the sun's height seen at the entrance sets when the nest opens and closes; it forages under the high sun, comes home to cool, and stays in at a low sun and at night (PRD §60.5).",
  },
  {
    note: "lasius-neglectus",
    title: "The invasive garden ant",
    covers:
      "Tolerant nests with several queens that bud, and the best-measured ant defences against Metarhizium: grooming that immunises, infected brood destroyed. Proposed (not built, PRD §64).",
  },
  {
    note: "leafcutter",
    title: "Leafcutter ants",
    covers:
      "Castes by size, the fungus garden as the store, quarantined waste workers, and plants learned harmful. Planned (not built, PRD §64).",
  },
  {
    note: "odour-space",
    title: "Colony odour as a blend",
    covers:
      "A colony's smell is several hydrocarbon axes, a few of which decide who is a stranger; fights teach the ant that was hit, they do not push colonies' smells apart. Four axes are built and drawn, with per-species axis weights (PRD §91); the learned foe is not.",
  },
  {
    note: "pharaoh-ant",
    title: "Pharaoh ants",
    covers: "Many queens across budding nests, a trail that lasts a day, colonies that move house. Planned (not built, PRD §64).",
  },
  {
    note: "termites",
    title: "Termites",
    covers:
      "A royal pair, castes by development, drumming alarms, and a staged defence against the fungus: groom, eat, bury. Planned (not built, PRD §64).",
  },
  {
    note: "army-ant",
    title: "Army ants",
    covers:
      "A nest made of workers that moves, phases set by the larvae, and raids that grow with the colony. Planned (not built, PRD §64).",
  },
  {
    note: "nest-spacing",
    title: "Nest spacing",
    covers: "How far apart colonies sit, where young colonies survive, and how far a founding queen flies.",
  },
  {
    note: "endless-world",
    title: "Endless world",
    covers:
      "A world with no edge: ground made from the seed as ants reach it, many lines each with its own curtain, wild colonies that wake when the fungus comes near. The page plays it by default (PRD §66 E6): many lines, wild colonies that wake, ground frozen where the fungus is far; ?world=bounded keeps the bounded game.",
  },
  {
    note: "fog-of-war",
    title: "Fog of war",
    covers:
      "Seeing only what the fungus's body and its hosts sense: ground remembered as last seen, without ants, and only the colonies the fungus knows. Partly built (PRD §89): the ground, ants, strip, minimap and overlays through the fog, on by default; ?fog=0 turns it off.",
  },
  {
    note: "new-queens",
    title: "New queens",
    covers: "When a colony rears new queens, how they found, and the fungus's levers on it (not built).",
  },
  {
    note: "odour-execution",
    title: "Killing a queen by her smell",
    covers:
      "When workers kill their own queen or brood on an odour cue, and what a fungus would have to change for it (a plan, not built; no study shows a fungus doing it).",
  },
];

export function guideEntry(id: string): GuideEntry | undefined {
  return GUIDE.find((e) => e.id === id);
}

/** The guide's entries for a species whose colonies lay the trails `has` says: one about a trail it lacks is left out (owner, ja-rf5.11). */
export function guideFor(has: (channel: Channel) => boolean, species?: string | readonly string[]): GuideEntry[] {
  const own = typeof species === "string" ? [species] : (species ?? []);
  return GUIDE.filter((e) => (e.trail === undefined || has(e.trail)) && (e.species === undefined || own.includes(e.species)));
}

/** The species ids in a game now: the game's, and in a mixed world those of the colonies woken (docs/species-mix.md): a species' own entry shows once one of its colonies is on the map. */
export function speciesIn(game: Game): string[] {
  return [...new Set([game.params.species.id, ...game.colonies.map((_, k) => game.speciesOf(k).id)])];
}

/** The line above the guide's entries for a species that lays no trails of some kinds (ja-rf5.11); null when it sees every entry. */
export function guideNote(has: (channel: Channel) => boolean, species: string): string | null {
  return guideFor(has).length < GUIDE.filter((e) => e.species === undefined).length
    ? `The ${species.toLowerCase()} lays no trails of some kinds: the entries about them are left out.`
    : null;
}
