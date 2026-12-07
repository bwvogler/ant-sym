import { type Colony, INFECTED, isCurtainLayer, PLANE } from "../colony/index.ts";
import { ALARM_FULL, ALARM_SHOWN } from "./lens.ts";
import { type KeyStore, persisted } from "./storage.ts";

// The Codex (PRD §69.4, ja-mvo9.3): the field guide's entries open as the player first sees what each is about, through
// the hosts the fungus lives in. Pure: `cues` reads the game, `UNLOCK` says which cue opens which entry, and the seen
// set is kept per browser through `loadSeen` / `saveSeen`, which take the storage (it can be missing or throw).

/** Something the player has now seen, through a host or on the map. */
export type Cue =
  | "start"
  | "host"
  | "hostCarrying"
  | "hostOut"
  | "hostBelow"
  | "hostFighting"
  | "hostTired"
  | "alarm"
  | "death"
  | "unity"
  | "mutation"
  | "lastWalk"
  | "commit"
  | "fever"
  | "queenBitten";

/** Each guide entry's cue, and what to look for, said on its locked card. codex.test holds every guide entry here. */
export const UNLOCK: Record<string, { cue: Cue; hint: string }> = {
  fungus: { cue: "start", hint: "open from the start" },
  "fungus-senses": { cue: "start", hint: "open from the start" },
  aim: { cue: "start", hint: "open from the start" },
  fog: { cue: "start", hint: "open from the start" },
  "one-world": { cue: "start", hint: "open from the start" },
  "desert-ant": { cue: "start", hint: "open from the start" },
  "mass-flow": { cue: "start", hint: "open from the start" }, // the mycelium grows from the landing
  // The builder's tools: open from the start for now; each on its first use is ja-mvo9.7 (owner, review of #206, D2).
  "builder-crayon": { cue: "start", hint: "open from the start" },
  "builder-sugar": { cue: "start", hint: "open from the start" },
  "builder-wall": { cue: "start", hint: "open from the start" },
  "builder-dig": { cue: "start", hint: "open from the start" },
  "builder-rain": { cue: "start", hint: "open from the start" },
  "builder-tweezers": { cue: "start", hint: "open from the start" },
  "builder-paint": { cue: "start", hint: "open from the start" },
  "builder-noentry": { cue: "start", hint: "open from the start" },
  "builder-aphids": { cue: "start", hint: "open from the start" },
  jobs: { cue: "host", hint: "your first host" },
  "food-trail": { cue: "hostCarrying", hint: "a host carrying food home" },
  "food-quality": { cue: "hostCarrying", hint: "a host carrying food home" },
  "forager-trips": { cue: "hostCarrying", hint: "a host carrying food home" },
  "way-home": { cue: "hostCarrying", hint: "a host carrying food home" },
  "route-memory": { cue: "hostCarrying", hint: "a host carrying food home" },
  "home-trail": { cue: "hostOut", hint: "a host out on the surface" },
  "double-bridge": { cue: "hostOut", hint: "a host out on the surface" },
  "no-entry": { cue: "hostOut", hint: "a host out on the surface" },
  chambers: { cue: "hostBelow", hint: "a host underground" },
  inside: { cue: "hostBelow", hint: "a host underground" },
  queen: { cue: "hostBelow", hint: "a host underground" },
  brood: { cue: "hostBelow", hint: "a host underground" },
  alarm: { cue: "alarm", hint: "alarm where a host is" },
  strangers: { cue: "hostFighting", hint: "a host meeting strangers" },
  fatigue: { cue: "hostTired", hint: "a host tired out" },
  midden: { cue: "death", hint: "the first ant to die" },
  evolution: { cue: "mutation", hint: "your first mutation to keep" },
  unity: { cue: "unity", hint: "the colonies' odours drawing together" },
  "last-walk": { cue: "lastWalk", hint: "your first host taken for its last walk" },
  commit: { cue: "commit", hint: "Commit kept" },
  fever: { cue: "fever", hint: "Fever kept" },
  "queen-bitten": { cue: "queenBitten", hint: "a queen her own nurses bite" },
};

/**
 * The two nests' odours this share of the space's span apart, or nearer, counts as drawing together (the gap starts at the span: 1 with one axis, sqrt(K)
 * with K; ja-zg1u.8): 0.9 of it, which is 0.9 at one axis as it always was.
 */
export const UNITY_SEEN = 0.9;

/** The game's numbers the cues read. */
export interface CodexNumbers {
  deaths: number;
  unityGap: number;
  mutations: number;
  /** whether the fungus keeps Commit (its entry opens then, as Last walk's opens on its first use); absent: not kept */
  commit?: boolean;
  /** whether the fungus keeps Fever (its entry opens then, as Commit's does); absent: not kept */
  fever?: boolean;
  /** the widest two odours can be apart (odourScale.ts odourSpan: sqrt of the axes); 1 when not given, the one-axis game's */
  span?: number;
}

/**
 * The numbers from the page's stats (null before the first): deaths over every colony; the odours' gap only while two
 * colonies stand, since Game.unity gives 0 once fewer do and a wipe-out is not the odours drawing together (review of
 * #206, N4); mutations to keep.
 */
export function codexNumbers(
  st: { sides: readonly { losses: number; population: number }[]; unity: { gap: number }; evolution: { mutations: number } | null } | null,
  span = 1,
): CodexNumbers {
  // `span` only when it is not 1: a one-axis game's numbers are as they were.
  if (!st) return { deaths: 0, unityGap: span, mutations: 0, ...(span !== 1 ? { span } : {}) };
  return {
    deaths: st.sides.reduce((n, s) => n + s.losses, 0),
    unityGap: st.sides.filter((s) => s.population > 0).length >= 2 ? st.unity.gap : span,
    mutations: st.evolution?.mutations ?? 0,
    ...(span !== 1 ? { span } : {}),
  };
}

/** What the game shows now that the Codex counts, from the game's colonies and a few of its numbers. */
export function cues(colonies: readonly Colony[], g: CodexNumbers): Set<Cue> {
  const out = new Set<Cue>(["start"]);
  if (g.deaths > 0) out.add("death");
  if (g.unityGap <= UNITY_SEEN * (g.span ?? 1)) out.add("unity");
  if (g.mutations > 0) out.add("mutation");
  if (g.commit) out.add("commit");
  if (g.fever) out.add("fever");
  for (const c of colonies) {
    // A queen her own nurses have bitten (PRD §97): the fungus is in her (her odour shifts with her load), so it senses it.
    if ((c.queen?.harm ?? 0) > 0) out.add("queenBitten");
    for (let i = 0; i < c.n; i++) {
      if (!c.alive[i] || c.load[i]! < INFECTED) continue;
      out.add("host");
      const l = c.layer[i] ?? PLANE;
      if (c.carrying[i] === 1) out.add("hostCarrying");
      if (isCurtainLayer(l)) out.add("hostBelow");
      else out.add("hostOut");
      // Strangers met, whatever the ant's mode (its own contact, battle.ts: a raid or defence mode is the policy's, and the
      // desert ant's rule never fights): review of #206, S1.
      if (c.foes[i]! > 0) out.add("hostFighting");
      if (c.tired[i]) out.add("hostTired");
      if (c.taken[i]) out.add("lastWalk"); // a host the fungus has taken (Last walk, PRD §99)
      // Alarm the field would show at the host's cell: a host senses its own cell, so it shows at full sight there.
      if (!out.has("alarm"))
        for (const o of colonies) {
          const a = o.layers[l]?.ph.fields.alarm.get(c.cellX[i]!, c.cellY[i]!) ?? 0;
          if (Math.min(1, a / ALARM_FULL) > ALARM_SHOWN) {
            out.add("alarm");
            break;
          }
        }
    }
  }
  return out;
}

/** The entries of `ids` that `seen` cues open and the player has not seen yet, in their order. An entry with no row opens at the start. */
export function newlyOpen(ids: readonly string[], seen: ReadonlySet<string>, now: ReadonlySet<Cue>): string[] {
  return ids.filter((id) => !seen.has(id) && now.has(UNLOCK[id]?.cue ?? "start"));
}

/** Titles for one notice: "a", "a and b", "a, b and c". */
export const listed = (xs: readonly string[]): string =>
  xs.length < 2 ? (xs[0] ?? "") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`;

/** The notice for entries that opened: up to three by name, else two and a count ("A, B and 3 more"). */
export function guideNotice(titles: readonly string[]): string {
  const said = titles.length <= 3 ? listed(titles) : `${titles.slice(0, 2).join(", ")} and ${titles.length - 2} more`;
  return `New in the field guide: ${said}. The Codex has it.`;
}

/** What the notice says of mutations to keep, alone and after the guide's news. */
export const MUTATION_ALONE = "The fungus has mutations to keep: choose where they go, in the Mutations drawer.";
export const MUTATION_AFTER = "The fungus also has mutations to keep: choose where they go, in the Mutations drawer.";

/**
 * The page's news toasts, a few at a time (PRD §94, ja-77si.4, ja-77si.12): what the field guide opens, and that the fungus has mutations to keep, are held
 * and told as one toast, at most one in `gap` seconds of game time, so a busy minute, and a start, are not a stack of toasts. Every entry still opens, and the
 * rail's badge counts them all; this is only the notice.
 */
export class GuideNotices {
  #pending: string[] = [];
  #mutation = false;
  #at = -Infinity;
  /** `titleOf` says an entry's title (its id where it has none): what the notice names. */
  readonly titleOf: (id: string) => string;
  constructor(titleOf: (id: string) => string = (id) => id) {
    this.titleOf = titleOf;
  }
  /** Hold the ids of entries that just opened. */
  add(ids: readonly string[]): void {
    this.#pending.push(...ids);
  }
  /** Hold that the fungus has mutations to keep (MutationNotice says when). */
  addMutation(): void {
    this.#mutation = true;
  }
  /**
   * The toast due at game time `now` (null: nothing held, a host not yet in (`hosted` false: the first notices wait for one), or one told less than `gap`
   * seconds ago). Taking it clears what it told: the guide's news, then the mutation line, in one text.
   */
  take(now: number, hosted = true, gap = 30): string | null {
    if (!hosted || (!this.#pending.length && !this.#mutation) || now - this.#at < gap) return null;
    // The host's own entry first, over everything held: an entry that opened before the host (the evolution one, at landing) does not push it out of the notice.
    const guide = this.#pending.length ? guideNotice(hostEntryFirst(this.#pending).map(this.titleOf)) : "";
    const text = this.#mutation ? (guide ? `${guide} ${MUTATION_AFTER}` : MUTATION_ALONE) : guide;
    this.#pending = [];
    this.#mutation = false;
    this.#at = now;
    return text;
  }
}

/** The ids with the entries of the `host` cue first, in their order otherwise: a first host's notice names the host's own entry (review of #460, N2). */
export const hostEntryFirst = (ids: readonly string[]): string[] => [
  ...ids.filter((id) => UNLOCK[id]?.cue === "host"),
  ...ids.filter((id) => UNLOCK[id]?.cue !== "host"),
];

/**
 * The mutation notice (PRD §94, ja-77si.4): once each time the fungus has some to keep after it had none, and not before a host is in. A page that finds
 * mutations to keep when it mounts says nothing for them; one that gets them later (a new game, a load) says it at the first host. Pure, so `node --test` covers it.
 */
export class MutationNotice {
  #noticed: boolean;
  constructor(startsAffordable: boolean) {
    this.#noticed = startsAffordable;
  }
  /** Whether to tell the player now, given whether any mutation is affordable and whether a host is in. */
  step(affordable: boolean, hosted: boolean): boolean {
    if (!affordable) {
      this.#noticed = false;
      return false;
    }
    if (!hosted || this.#noticed) return false;
    this.#noticed = true;
    return true;
  }
}

export const SEEN_KEY = "jev-ants:codex-seen";
export const ALL_KEY = "jev-ants:codex-all";

/** The entries this browser has seen (an empty set where storage is missing, blocked or holds something else). */
export function loadSeen(storage: () => KeyStore | null): Set<string> {
  try {
    const v = JSON.parse(persisted(SEEN_KEY, { store: storage }).get() ?? "[]") as unknown;
    return new Set(Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);
  } catch {
    return new Set();
  }
}

export function saveSeen(storage: () => KeyStore | null, seen: ReadonlySet<string>): void {
  persisted(SEEN_KEY, { store: storage }).set(JSON.stringify([...seen])); // blocked storage: the Codex forgets at the end of the page, nothing worse
}

/** Whether the guide shows every entry, seen or not (the player's switch). */
export function loadAll(storage: () => KeyStore | null): boolean {
  return persisted(ALL_KEY, { store: storage }).get() === "1";
}

export function saveAll(storage: () => KeyStore | null, all: boolean): void {
  persisted(ALL_KEY, { store: storage }).set(all ? "1" : null);
}
