// What each thing a mutation buys means, in words, for the Mutations drawer's tooltips. Built from the upgrade table
// (colony/evolution.ts UPGRADES) and the lever table (colony/levers.ts LEVERS), so a level's numbers and a lever's name
// can't drift from what the game does; only the "why it matters" lines are written here. `ui/tests/upgradeText.test.ts`
// fails when an upgrade, a level or a lever has no explanation.
import {
  ANTS_START,
  EVOLUTION_FLAGS,
  DIGEST,
  KNOT,
  LEVERS,
  STALK,
  nextCost,
  unmet,
  upgrade,
  type Lever,
  type LeverKind,
  type Need,
  type Trait,
  type Upgrade,
} from "../colony/index.ts";

/** One level of an upgrade: its name, and what it means (the numbers are the table's). */
export interface LevelText {
  step: string;
  line: string;
}

export interface UpgradeTip {
  name: string;
  kind: "spread" | "reach";
  /** the upgrade table's one-line account */
  what: string;
  /** why it matters for play */
  why: string;
  levels: LevelText[];
  /** reach upgrades: the levers it widens, with what each does to a host */
  levers: { id: string; kind: LeverKind; name: string; blurb: string; words: readonly string[] }[];
  /** reach upgrades: what reach means (the table's, in words) */
  reachNote?: string;
}

/** The "why it matters" line of each upgrade: what it changes for the player's fungus. */
const WHY: Record<string, string> = {
  infectivity:
    "The Garden strain you land with starts too weak to take hold: it passes on more slowly than four grooming nestmates take it off a visible host. This is the first thing that lets a nest carry it.",
  persistence:
    "A host that clears it slowly keeps it longer, so it stays infectious longer and nestmates have more time to catch it from a host before it is gone. Grooming still takes it off at the same rate.",
  mycelium:
    "The fungus on the ground by the hole is where spores and mutations come from. A thicker patch holds more mass, so it grows faster and can pay for more spores; every bit it grows is a chance to mutate, so a bigger one also earns mutations faster.",
  knots:
    "Ants digging their nest cut the hyphae in their way. A knot is the fungus's answer: where a hypha runs short of mass it hardens into a knot that digging can't cut. Underground it keeps a little of the hypha's mass as spores for the ants that dig into it; on the surface it holds that mass as a reserve. Later it sprouts a new thread (on the surface giving its reserve back).",
  foci: "A free-pool upgrade, after knots. Where hyphae close a web round a cell, that cell becomes a new patch: a new base with room to grow and spores of its own, which a dense web can make again and again. Until you keep it, a web makes none, so it is a choice about where the fungus spreads from, not about how fast it infects.",
  stalks:
    "Ants carry their dead out of the nest, and a host that dies outside lies there. Once the fungus has colonised such a corpse, a stalk lifts its spores so they fall over a ring round it instead of one spot: more passing foragers each pick up a little. A corpse in the nest never gets one.",
  fruiting:
    "Spores lie on the ground for foragers to walk through. A denser fruiting body puts out more of them, but they are paid for out of the mycelium's mass, so the patch settles smaller.",
  evasion:
    "Grooming visible nestmates leaves an ant resistant (immune priming), so a colony that has been grooming the fungus gets harder to infect. Evasion lets it slip past part of that resistance. It matters once colonies have primed, not at the start.",
  stealth:
    "Your aim decides whether hosts hide the fungus from groomers; this decides how well they can. A better-hidden host is groomed less, so it keeps the fungus longer.",
  senses:
    "Widens how far a host's sense of food, rival trails, home, alarm, floor marks and time out can be turned up or down. Jev is asked for the full range either way; this sets how much of its answer takes effect.",
  recognition:
    "Widens how far it can change who a host takes for a stranger. Between colonies this is how odours move toward each other, which is what the \u201cone colony\u201d bar needs.",
  trails:
    "Widens how far it can change what a host lays on the ground: its trail, trail leaked to rivals, and alarm in a fight. This is how a host's scent can pull other colonies' ants along.",
  royal:
    "Widens how far it can change the queen's royal mark: what she lays, and what nurses perceive of it. Only where there is a nest. It is the route to new queens.",
  weapon:
    "Off until you turn it on. Two keys: putting it on the menu is your permission, and this upgrade is the fungus's power to use it. Without both a host runs as is, so no power comes free.",
  lastwalk:
    "Some fungi that kill ants send a host off to die where the fungus will do best: Ophiocordyceps makes ants climb and bite a leaf, and Pandora sends them up grass near the nest. Nobody has shown this for Metarhizium, the fungus this game is modelled on, so it is borrowed, a design. Once kept, you can take one host that carries a lot of the fungus and choose where it goes: up a trail, to the nest's mound, to rock, or away from the trails. It wanders off, walks there, holds still and dies, and the fungus grows out of it where it lies. It costs an ant and cannot be used again for a little while.",
  fever:
    "Fungi that infect ants do change what they sense, but over days and for good: ants carrying the fungus Rickia take strangers for nestmates more readily, and ants infected by Ophiocordyceps forage worse and, near death, leave the trails their nestmates walk. Nobody has shown a fungus bend one sense of one ant for a few seconds, or a change that wears off, so this is borrowed, a design. So are two of its kinds: no ant has been shown to cling to a trail, and the one study of aggression found Metarhizium-infected ants more aggressive to strangers, not calmer. Once kept, you can take one host carrying enough of the fungus and bend one of its senses as far as the fungus reaches: blur who it takes for a stranger, lose the food trail, cling to the food trail, or hush its alarm. It lasts a few seconds, costs the host some of its fungus, and one fever runs at a time. The ant still chooses for itself from what it now senses.",
  commit:
    "Real Metarhizium does not burst: a cadaver outgrows a day or more after death, in warm, wet air, and a dry spell cuts what it makes. Nobody has shown the fungus choosing when, so this is borrowed, a design. Once kept, a corpse it has colonised is held for a short while (it puts nothing out), then waits for you to open it where ants are passing. If you do not, it opens by itself after a while with only half its spores. It costs nothing, and you can open one only every little while.",
  lichen:
    "A free-pool upgrade, after the borer. Scarce alga films lie on rock beside open ground, and a few wild lichens. A hypha that reaches one takes the alga: its rock cell becomes lichen, which then spreads over the rock from its rim. Not built yet: what lichen gives (light, soil from rock) comes in later steps.",
  queenshift:
    "Off until you turn it on, and only in a species whose workers are known to kill their own queens (here the invasive garden ant, by analogy with the Argentine ant: a design licence, no study shows a fungus doing it). Two keys: putting it on the menu is your permission, and this upgrade is the fungus's power to use it. It moves the queen's own odour away from her nest's: once far enough, nurses beside her take her for a stranger and bite her, a few of them, over minutes. Only where there is a nest, and only after the queen's own signal and scent levels.",
  crown:
    "Off until you turn it on. Two keys: putting it on the menu is your permission, and this upgrade is the fungus's power to use it. Without both a host runs as is. Only where there is a nest.",
};

const pct = (x: number): string => `${+(x * 100).toFixed(1)} %`;

/** What a spread trait's value means, in words. */
const SPREAD: Record<Trait, (v: number) => string> = {
  transmission: (v) => `spreads between touching ants at up to ${pct(v)} a second, scaled by how many of the ants around carry it`,
  decay: (v) =>
    v === 0
      ? "a host never clears it on its own: only grooming takes it off"
      : `a host clears ${pct(v)} of its load a second on its own (half of it in about ${Math.round(Math.LN2 / v)} s), on top of grooming`,
  // A hungry body on litter is not bounded by the capacity (PRD §93): the levels name the form and what its hyphae digest (litter.ts DIGEST, ja-a2no.13).
  capacity: (v) =>
    v >= 120
      ? `its hyphae thicken into cords, dead ends fade, and they digest at least ${DIGEST[2]} of mass from any ground off rock where it lives on litter: poor ground costs little, so it reaches far past the rich patches`
      : v >= 60
        ? `its hyphae bore on, digest at least ${DIGEST[1]} of mass from any ground off rock where it lives on litter (poor ground costs less to cross), and Knots can follow`
        : "thin hyphae that spread from its landing and live on the richer litter",
  spores: (v) => `${pct(v)} of the mycelium's mass becomes spores on the ground each second`,
  knots: (v) =>
    v === 0
      ? "starved hyphae stay as they are, and digging cuts them"
      : `a tip that rests short of mass for ${KNOT.rounds[v]} steps hardens into a knot that digging can't cut; it fruits its store onto a tunnel it touches and sprouts again after ${KNOT.sprout[v]} s`,
  foci: (v) =>
    v === 0
      ? "hyphae that close a web round a cell make no patch there"
      : "where hyphae close a web round a cell, that cell becomes a new patch: room to grow, and spores of its own",
  stalks: (v) =>
    v === 0
      ? "a colonised corpse puts its spores out on its own cell"
      : `a colonised corpse outside grows a stalk after ${STALK.delay[v]} s and spreads its spores over the open cells within ${STALK.radius[v]} of it`,
  lastwalk: (v) =>
    v === 0
      ? "a host dies where it dies: in a fight, or of age"
      : "you can take one host that carries much of the fungus and choose where it goes (a trail, the nest's mound, rock, away from trails): it wanders, walks there, holds still and dies, and the fungus grows out of it",
  fever: (v) =>
    v === 0
      ? "a host senses what the fungus's levers make it sense, no more"
      : "you can bend one host's sense of strangers, food trails or alarm to the strongest the fungus reaches, for a few seconds, paid from its fungus",
  commit: (v) =>
    v === 0
      ? "a colonised corpse puts its spores out at once"
      : "a colonised corpse is held a little while, then waits for you to open it; left too long it opens by itself with half its spores",
  lichen: (v) =>
    v === 0
      ? "an alga on rock beside a hypha stays as it is"
      : "a hypha beside an alga film or a wild lichen on rock takes it: that rock becomes lichen, which spreads over rock from its rim",
  evasion: (v) =>
    v === 0 ? "grooming-built resistance counts in full against it" : `slips past ${pct(v)} of the resistance grooming builds`,
};

/** What a reach level means. Reach 0 holds a lever at "as is"; the top reach is the lever's whole scale. */
function reachLine(u: Upgrade, k: number): string {
  const r = u.reach?.[k] ?? 0;
  const top = Math.max(...(u.reach ?? [0]));
  if (top === 1) return r === 0 ? "a host runs as is, whatever Jev answers" : "Jev's answer takes effect";
  if (r === 0) return "these levers are held at as is, whatever Jev answers";
  if (r === top) return "Jev's answer takes effect at any level";
  return "a bigger answer is held back to within one step of as is";
}

/** What an upgrade's levels each mean. Index 0 is where the fungus starts. */
export function levelTexts(u: Upgrade): LevelText[] {
  return u.steps.map((step, k) => ({
    step,
    line: u.kind === "spread" && u.trait && u.values ? SPREAD[u.trait](u.values[k] as number) : reachLine(u, k),
  }));
}

/** The tooltip for an upgrade: what it is, why it matters, each level, and for reach the levers it frees. */
export function upgradeTip(u: Upgrade): UpgradeTip {
  const levers: Lever[] = (u.levers ?? []).map((id) => LEVERS.find((l) => l.id === id)).filter((l): l is Lever => !!l);
  return {
    name: u.name,
    kind: u.kind,
    what: u.blurb,
    why: WHY[u.id] ?? "",
    levels: levelTexts(u),
    levers: levers.map((l) => ({ id: l.id, kind: l.kind, name: l.name, blurb: l.blurb, words: l.words })),
    reachNote:
      u.kind === "reach"
        ? "Jev is still asked every lever on its full scale and its answers are cached that way; reach only limits where they take effect, so keeping it costs no tokens."
        : undefined,
  };
}

export const UPGRADE_IDS_WITH_WHY: readonly string[] = Object.keys(WHY);

/** A level another needs, in words: "Persistence: clears slowly". */
export function needText(n: Need): string {
  if (EVOLUTION_FLAGS.includes(n.id)) return "a species whose queens are replaced";
  const u = upgrade(n.id);
  return `${u.name}: ${u.steps[n.level]}`;
}

/** The tooltip for the next level of an upgrade at these levels: what you get, its price, and what it still needs. */
export function nextLevelTip(
  u: Upgrade,
  levels: Readonly<Record<string, number>>,
): { step: string; line: string; cost: number; needs: string[] } | null {
  const cost = nextCost(levels, u.id);
  const next = levelTexts(u)[(levels[u.id] ?? 0) + 1];
  return cost === null || !next ? null : { step: next.step, line: next.line, cost, needs: unmet(levels, u.id).map(needText) };
}

/** Tooltips for the panel's two top figures. */
export const MUTATION_TIP =
  "A mutation is one change the fungus can keep. Every bit of new fungus (its mycelium growing on the ground, and load passing from ant to ant) is a chance to mutate, so the faster it grows, the faster they come. They come in two pools: fungus made in ants pays for the levels that act on ants, and fungus made on the ground and in corpses pays for the fungus's own. You choose which upgrade gets them. Some levels need others kept first (a level of one pool can need a level of the other), and each pool has its own price, which rises with each level you keep from it. In real fungi mutations are random and selection keeps what works; here you do the keeping. The figure after is how many a minute it is making now, in both pools.";
export const ANTS_TIP = `Mutations from fungus made in ants (load passed from ant to ant): they pay for the levels that act on ants. Their price rises with each of those levels you keep. The fungus lands with ${ANTS_START} of them, so the spread can start; after that this pool fills only from fungus passed between ants.`;
export const FREE_TIP =
  "Mutations from fungus made on the ground and in corpses: they pay for the fungus's own levels. Their price rises with each of those levels you keep. This pool earns less than the ants': most fungus is made in ants.";
export const BODY_TIP =
  "Mycelium: the fungus growing on the ground by the hole, which puts out spores. In ants: the fungus carried by hosts, in all. Both are in units of fungus; the mycelium's mass is capped by the Mycelium upgrade.";
