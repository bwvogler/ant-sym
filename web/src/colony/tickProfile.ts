// Where a tick's time goes (ja-xsqv.1): an on-demand split of Game.tick into its passes, and of the ant loop into its stages by sampling.
// Off (null) by default and in every test and assay. A game times nothing until something sets `game.profile`: the page's ?profile=1
// panel for ten seconds, or `colony-bench --profile`. It only reads a clock, never the game's random numbers or state, so a profiled game
// plays exactly as an unprofiled one (the goldens hold with it on: tests/unit/tickProfile.test.ts).

/** The passes of a tick, each timed whole (ms summed over the ticks profiled). */
export const TICK_PARTS = [
  /** the colonies' ant loops: every living ant perceives, decides, steers, moves */
  "ants",
  /** each colony's scent fields evaporating and spreading (Pheromones.advance) */
  "scent",
  /** each colony's own upkeep: body and heat before the ant loop; counting ants in and out, corpses rotting, nest life after */
  "upkeep",
  /** the game's occupancy grids, fights, odours and unity (only with a rival, soil or the fungus due) */
  "meeting",
  /** the fungus's step on its layers */
  "fungus",
  /** the rest: crayons, aphids, flights, regrowth, sleep, the endless plane's chunks, the rival check */
  "other",
] as const;
export type TickPart = (typeof TICK_PARTS)[number];

/** The stages of one ant's step, timed on a sample of ants (one in STRIDE, a different one each tick). */
export const ANT_STAGES = ["perceive", "decide", "steer", "move"] as const;
export type AntStage = (typeof ANT_STAGES)[number];

/** One in this many ants is timed stage by stage; timing every ant would cost more than some stages. */
const STRIDE = 16;

export interface TickReport {
  ticks: number;
  /** mean ms a tick of the whole Game.tick */
  tickMs: number;
  /** mean ms a tick of each pass */
  parts: Record<TickPart, number>;
  /** ant stages timed */
  sampled: number;
  /** the ant loop's mean ms a tick split by the sampled stages' shares (an estimate: the loop itself is timed whole) */
  stages: Record<AntStage, number>;
}

export class TickProfile {
  readonly now: () => number;
  #ticks = 0;
  #tickMs = 0;
  #parts = Object.fromEntries(TICK_PARTS.map((p) => [p, 0])) as Record<TickPart, number>;
  #stages = Object.fromEntries(ANT_STAGES.map((s) => [s, 0])) as Record<AntStage, number>;
  #sampled = 0;
  /** time the passes have taken this tick so far (`part`): the rest of the tick is "other" */
  #thisTick = 0;

  constructor(now: () => number = () => performance.now()) {
    this.now = now;
  }

  /** A whole tick took `ms`: what no pass took is "other". */
  tick(ms: number): void {
    this.#ticks++;
    this.#tickMs += ms;
    this.#parts.other += ms - this.#thisTick;
    this.#thisTick = 0;
  }

  /** A pass took `ms` (any part but "other", which is the rest of the tick). */
  part(p: Exclude<TickPart, "other">, ms: number): void {
    this.#parts[p] += ms;
    this.#thisTick += ms;
  }

  /** Whether ant `i` is timed stage by stage this tick: one in STRIDE, shifting each tick so every ant index takes its turn. */
  samples(i: number): boolean {
    return (i & (STRIDE - 1)) === (this.#ticks & (STRIDE - 1));
  }

  /** A sampled ant's stages: the clock read at the start and after each of the four stages (five reads). */
  ant(t0: number, t1: number, t2: number, t3: number, t4: number): void {
    this.#sampled++;
    this.#stages.perceive += t1 - t0;
    this.#stages.decide += t2 - t1;
    this.#stages.steer += t3 - t2;
    this.#stages.move += t4 - t3;
  }

  report(): TickReport {
    const per = (ms: number) => (this.#ticks ? ms / this.#ticks : 0);
    const parts = Object.fromEntries(TICK_PARTS.map((p) => [p, per(this.#parts[p])])) as Record<TickPart, number>;
    const timed = ANT_STAGES.reduce((sum, s) => sum + this.#stages[s], 0);
    const stages = Object.fromEntries(ANT_STAGES.map((s) => [s, timed ? (this.#stages[s] / timed) * parts.ants : 0])) as Record<
      AntStage,
      number
    >;
    return { ticks: this.#ticks, tickMs: per(this.#tickMs), parts, sampled: this.#sampled, stages };
  }
}
