import { INFECTED, MODES, type Colony, type Game } from "../colony/index.ts";

// A census of the ants over a capture (ja-xsqv, the `?profile=1` panel): per colony, whether the game steps it, how many ants live, and above
// all how many of them MOVED between the start of the capture and its end. A game that looks frozen while its clock runs shows here which of
// the two it is: a colony asleep or stepped, ants alive that stand still, and what mode and place the still ones are in. Pure: it only reads
// the game, so a capture changes nothing in play (the same as the tick profile).

/** An ant that moved less than this many cells over the capture has stood still (a walking ant goes 7 cells a second). */
export const STILL_BELOW = 0.5;

/** Where each ant of each colony stood when the capture began (read again at its end). */
export interface AntSnapshot {
  colonies: { gen: Uint32Array; alive: Uint8Array; x: Float32Array; y: Float32Array }[];
}

export interface ColonyCensus {
  /** the colony's index in the game */
  k: number;
  /** false: the game froze it (Game.isFrozen), so its ants are not stepped */
  awake: boolean;
  alive: number;
  /** alive at the start and the end of the capture */
  tracked: number;
  /** of those, ants that moved STILL_BELOW cells or more */
  moved: number;
  /** of those, ants that stood still */
  still: number;
  /** ants by mode, from MODES, now */
  modes: Record<string, number>;
  /** of the ants that stood still, by mode */
  stillModes: Record<string, number>;
  /** ants carrying food, a pellet (soil, a corpse), or underground now */
  carrying: number;
  pellets: number;
  underground: number;
  /** of those that stood still, how many are underground */
  stillUnderground: number;
  /** ants the fungus is in (a load of INFECTED or more) now */
  hosts: number;
  /** ants held at the gate (waiting for leave), as the colony's last step counted them */
  held: number;
  /** whether the colony has a living queen */
  queen: boolean;
}

export interface Census {
  /** colonies in the game, and how many are awake */
  colonies: number;
  awake: number;
  /** queens' flights waiting for the page (a game paused for one is not the game stepping) */
  flights: number;
  perColony: ColonyCensus[];
  /** the totals over every awake colony */
  total: { alive: number; tracked: number; moved: number; still: number };
}

export function snapshotOf(game: Game): AntSnapshot {
  return { colonies: game.colonies.map((c) => ({ gen: c.gen.slice(), alive: c.alive.slice(), x: c.x.slice(), y: c.y.slice() })) };
}

function modeCounts(): Record<string, number> {
  return Object.fromEntries(MODES.map((m) => [m, 0]));
}

function censusOfColony(c: Colony, k: number, game: Game, before: AntSnapshot["colonies"][number] | undefined): ColonyCensus {
  const out: ColonyCensus = {
    k,
    awake: !game.isFrozen(k),
    alive: 0,
    tracked: 0,
    moved: 0,
    still: 0,
    modes: modeCounts(),
    stillModes: modeCounts(),
    carrying: 0,
    pellets: 0,
    underground: 0,
    stillUnderground: 0,
    hosts: 0,
    held: c.gateHeld,
    queen: !!(c.queen && c.queen.alive),
  };
  for (let i = 0; i < c.n; i++) {
    if (!c.alive[i]) continue;
    out.alive++;
    const mode = MODES[c.mode[i]!] ?? "explore";
    out.modes[mode]!++;
    if (c.carrying[i]) out.carrying++;
    if (c.pellet[i]) out.pellets++;
    if (c.under[i]) out.underground++;
    if ((c.load[i] as number) >= INFECTED) out.hosts++;
    // Tracked: the same ant (same life) alive at both ends of the capture, so a death and a birth in a slot are not a move.
    if (!before || !before.alive[i] || before.gen[i] !== c.gen[i]) continue;
    out.tracked++;
    const d = Math.hypot((c.x[i] as number) - (before.x[i] as number), (c.y[i] as number) - (before.y[i] as number));
    if (d >= STILL_BELOW) out.moved++;
    else {
      out.still++;
      out.stillModes[mode]!++;
      if (c.under[i]) out.stillUnderground++;
    }
  }
  return out;
}

/** The census now, against the snapshot at the capture's start. */
export function censusOf(game: Game, before: AntSnapshot): Census {
  const perColony = game.colonies.map((c, k) => censusOfColony(c, k, game, before.colonies[k]));
  const awakeOnes = perColony.filter((c) => c.awake);
  const sum = (f: (c: ColonyCensus) => number) => awakeOnes.reduce((a, c) => a + f(c), 0);
  return {
    colonies: perColony.length,
    awake: awakeOnes.length,
    flights: game.flights.length,
    perColony,
    total: { alive: sum((c) => c.alive), tracked: sum((c) => c.tracked), moved: sum((c) => c.moved), still: sum((c) => c.still) },
  };
}
