import { TickProfile, type Game, type TickReport } from "../colony/index.ts";
import { censusOf, snapshotOf, type AntSnapshot, type Census } from "./antCensus.ts";

// One short capture of the page's game as it plays (ja-xsqv.1, `?profile=1`): the pace it reached, what each sim step cost (the tick
// and what keeps up with it, such as the fog's sight), what each frame's drawing cost, the gaps between frames, and the tick split
// into its passes (colony/tickProfile.ts). The loop (gameLoop.ts) feeds it while a capture runs; nothing is timed otherwise. No DOM:
// the panel (PerformancePanel.tsx) shows the report and the tests drive it with a hand clock.

/** How long a capture runs, in ms of wall time. */
export const CAPTURE_MS = 10_000;

/** Where a frame's drawing reports its stages while a capture runs (field/renderer.ts FieldRenderer.frame): a clock, and each stage's ms by its name. */
export interface DrawTimer {
  now(): number;
  draw(stage: string, ms: number): void;
  /** the frame's ground left `n` chunks on show with their old picture (field/ground.ts REPAINTS) */
  deferred?(n: number): void;
}

/** A frame subscriber (GameLoop's frame set): the loop hands it the capture under way, if any, so the field can time its drawing by stage. */
export type FrameFn = (timer?: DrawTimer | null) => void;

export interface Spread {
  count: number;
  meanMs: number;
  p95Ms: number;
  maxMs: number;
}

export interface PageReport {
  /** what was asked: the speed, and what else says which game it was */
  scene: Record<string, string | number | boolean>;
  wallSeconds: number;
  simSeconds: number;
  /** sim seconds a wall second: the speed actually reached */
  pace: number;
  /** each sim step: the game's tick alone */
  tick: Spread | null;
  /** each sim step: what runs after the tick (the step subscribers, the journal) */
  afterTick: Spread | null;
  /** each frame: everything drawn after the steps (the field, the history, the codex) */
  frameWork: Spread | null;
  /** the wall time between one frame and the next */
  frameGap: Spread | null;
  /** each frame's drawing of the map by stage (field/renderer.ts STAGE_NAMES), mean ms a frame; `other` is the frame's work outside them (the field's prelude, the inspection, the codex, the tutorial) */
  drawing: Record<string, number>;
  /** chunks on show the ground left with their old picture, a frame on average: how far behind its repaints run (field/ground.ts REPAINTS) */
  groundDeferred: number;
  /** sim steps a frame, on average */
  stepsPerFrame: number;
  /** the tick by pass and the ant loop by stage; `passes.ticks` is `tick.count` plus the steps of the first frame, which starts the capture but is not in the wall time */
  passes: TickReport;
  /** the ants at the end of the capture: which colonies are stepped, how many ants moved over the capture and how many stood still, by mode (antCensus.ts) */
  census: Census;
}

export function spread(values: number[]): Spread | null {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const meanMs = sorted.reduce((s, v) => s + v, 0) / sorted.length;
  return { count: sorted.length, meanMs, p95Ms: sorted[Math.ceil(0.95 * sorted.length) - 1]!, maxMs: sorted[sorted.length - 1]! };
}

export class PageProfile implements DrawTimer {
  readonly now: () => number;
  readonly passes: TickProfile;
  #game: Game;
  /** where the ants stood when the capture began */
  #before: AntSnapshot;
  #scene: PageReport["scene"];
  #duration: number;
  #onDone: (r: PageReport) => void;
  #start = -1;
  #lastFrame = -1;
  #sim = 0;
  #ticks: number[] = [];
  #after: number[] = [];
  #work: number[] = [];
  #gaps: number[] = [];
  #steps = 0;
  #frames = 0;
  /** ms by drawing stage, summed over the captured frames */
  #stages: Record<string, number> = {};
  /** ms by drawing stage in the frame under way (counted only once the capture has begun, as `frame` decides) */
  #pending: Record<string, number> = {};
  #deferred = 0;
  #pendingDeferred = 0;
  #done = false;

  constructor(game: Game, scene: PageReport["scene"], onDone: (r: PageReport) => void, now: () => number, duration = CAPTURE_MS) {
    this.now = now;
    this.#game = game;
    this.#scene = scene;
    this.#onDone = onDone;
    this.#duration = duration;
    this.passes = new TickProfile(now);
    this.#before = snapshotOf(game);
    game.profile = this.passes;
  }

  get done(): boolean {
    return this.#done;
  }

  /** A sim step of `dt`: the tick took `tickMs`, what followed it `afterMs`. */
  step(dt: number, tickMs: number, afterMs: number): void {
    // The capture runs from its first frame: steps before it are no part of the wall time measured.
    if (this.#start < 0) return;
    this.#sim += dt;
    this.#ticks.push(tickMs);
    this.#after.push(afterMs);
  }

  /** A drawing stage of the frame under way took `ms` (FieldRenderer.frame). */
  draw(stage: string, ms: number): void {
    if (this.#done) return;
    this.#pending[stage] = (this.#pending[stage] ?? 0) + ms;
  }

  /** The ground left `n` chunks waiting this frame. */
  deferred(n: number): void {
    if (!this.#done) this.#pendingDeferred += n;
  }

  /** A frame stamped `stamp` (the frame source's time) ran `steps` sim steps, then drew for `workMs`. Ends the capture once its time is up. */
  frame(stamp: number, steps: number, workMs: number): void {
    if (this.#done) return;
    const pending = this.#pending;
    const deferred = this.#pendingDeferred;
    this.#pending = {};
    this.#pendingDeferred = 0;
    if (this.#start < 0) {
      this.#start = this.#lastFrame = stamp;
      return;
    }
    for (const [k, v] of Object.entries(pending)) this.#stages[k] = (this.#stages[k] ?? 0) + v;
    this.#deferred += deferred;
    this.#gaps.push(stamp - this.#lastFrame);
    this.#lastFrame = stamp;
    this.#steps += steps;
    this.#frames++;
    this.#work.push(workMs);
    if (stamp - this.#start >= this.#duration) this.#finish(stamp);
  }

  /** Stop without a report (a new game, a hidden tab, the panel gone). */
  cancel(): void {
    if (this.#done) return;
    this.#done = true;
    this.#game.profile = null;
  }

  #drawing(): Record<string, number> {
    const n = this.#frames || 1;
    const out: Record<string, number> = {};
    let staged = 0;
    for (const [k, v] of Object.entries(this.#stages)) {
      out[k] = v / n;
      staged += v;
    }
    const work = this.#work.reduce((s, v) => s + v, 0);
    out.other = Math.max(0, work - staged) / n;
    return out;
  }

  #finish(stamp: number): void {
    this.cancel();
    const wallSeconds = (stamp - this.#start) / 1000;
    this.#onDone({
      scene: this.#scene,
      wallSeconds,
      simSeconds: this.#sim,
      pace: wallSeconds > 0 ? this.#sim / wallSeconds : 0,
      tick: spread(this.#ticks),
      afterTick: spread(this.#after),
      frameWork: spread(this.#work),
      frameGap: spread(this.#gaps),
      drawing: this.#drawing(),
      groundDeferred: this.#frames ? this.#deferred / this.#frames : 0,
      stepsPerFrame: this.#frames ? this.#steps / this.#frames : 0,
      passes: this.passes.report(),
      census: censusOf(this.#game, this.#before),
    });
  }
}

/** Whether the page shows the capture panel: `?profile=1`. */
export const profileFromUrl = (search = typeof location === "undefined" ? "" : location.search): boolean =>
  new URLSearchParams(search).get("profile") === "1";
