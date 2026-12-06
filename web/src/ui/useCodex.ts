import { useEffect, useRef, useSyncExternalStore } from "react";
import type { Game } from "../colony/index.ts";
import { axesOf, odourSpan } from "./odourScale.ts";
import { codexNumbers, cues, GuideNotices, loadAll, loadSeen, newlyOpen, saveAll, saveSeen, UNLOCK } from "./codex.ts";
import { guideFor, speciesIn } from "./guide.ts";
import { hasHost } from "./statSelect.ts";
import { browserStorage } from "./storage.ts";
import { pushToast } from "./toasts.ts";
import type { ColonyStats } from "./useColony.ts";

// The Codex on the page (PRD §69.4): what this browser has seen, a store any surface reads (the guide, the rail's badge),
// and the watch that opens entries as the game shows their cues. Kept across games: it is the player's notebook.

const storage = browserStorage;

interface CodexState {
  /** entries seen in this browser */
  seen: ReadonlySet<string>;
  /** entries opened since the guide was last looked at (the rail's badge) */
  fresh: readonly string[];
  /** the player's "show every entry" */
  all: boolean;
  /** the notebook was started afresh during a game: the watch waits for the next game (review of #206, N3) */
  held: boolean;
}

let state: CodexState = { seen: loadSeen(storage), fresh: [], all: loadAll(storage), held: false };
const listeners = new Set<() => void>();
function set(s: CodexState): void {
  state = s;
  for (const fn of listeners) fn();
}
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => void listeners.delete(fn);
};
const snapshot = () => state;

export function useCodex(): CodexState {
  return useSyncExternalStore(subscribe, snapshot, snapshot);
}

/** The guide was looked at: nothing is new any more. */
export const markViewed = (): void => {
  if (state.fresh.length) set({ ...state, fresh: [] });
};
export const setShowAll = (all: boolean): void => {
  saveAll(storage, all);
  set({ ...state, all });
};
/**
 * Start the notebook afresh: every entry but the starting ones is locked again, and stays so till the next game (else the
 * cues showing now would open their entries again at once).
 */
export const forgetSeen = (): void => {
  saveSeen(storage, new Set());
  set({ ...state, seen: new Set(), fresh: [], held: true });
};

/** How often the watch reads the game, in milliseconds of the page's time. */
const EVERY_MS = 500;

/**
 * Watch the game for the Codex's cues: an entry opens the first time its cue shows, with a notice (the starting ones open
 * quietly). Only the entries the game's species sees (guideFor).
 */
export function useCodexWatch(
  game: Game,
  onFrame: (fn: () => void) => () => void,
  stats: () => ColonyStats | null,
  notices: GuideNotices,
): void {
  // The numbers as the loop last took them, read by the frame (a getter, not a value: the watch stays subscribed as they change).
  const now = useRef(stats);
  useEffect(() => {
    now.current = stats;
  }, [stats]);
  useEffect(() => {
    if (state.held) set({ ...state, held: false }); // a new game: the watch reads again
    let last = -Infinity;
    // The news (this watch's, and the page's mutation line) waits for the first host and comes one toast at a time (GuideNotices): a start is not a stack of toasts.
    return onFrame(() => {
      const t = performance.now();
      if (t - last < EVERY_MS) return;
      last = t;
      // Read each tick: a mixed world's second species' entry joins when one of its colonies is on the map.
      const ids = guideFor((c) => game.colonies[0]!.ph.has(c), speciesIn(game)).map((e) => e.id);
      // A notebook started afresh during this game opens nothing until the next one, but the page's mutation line is still due (ja-77si.13).
      const numbers = {
        ...codexNumbers(now.current(), odourSpan(axesOf(game))),
        commit: (game.fungus.evolution?.level("commit") ?? 0) > 0,
        fever: game.feverKept,
      };
      const open = state.held ? [] : newlyOpen(ids, state.seen, cues(game.colonies, numbers));
      const told = open.filter((id) => (UNLOCK[id]?.cue ?? "start") !== "start");
      notices.add(told);
      const hosted = hasHost(now.current());
      const text = notices.take(game.time, hosted);
      if (text) pushToast(text, "good");
      if (!open.length) return;
      // With what another tab has saved since (N5): each tab adds to the notebook, none overwrites it. Untested: the e2e
      // drives one tab.
      const seen = new Set([...loadSeen(storage), ...state.seen, ...open]);
      saveSeen(storage, seen);
      set({ ...state, seen, fresh: [...state.fresh, ...told] });
    });
  }, [game, onFrame, notices]);
}

/** A game's news queue (ui/codex.ts GuideNotices) naming guide entries by title: the page makes one per game and gives it to the watch and to the mutation notice. */
export function newNews(game: Game): GuideNotices {
  const titles = new Map(guideFor((c) => game.colonies[0]!.ph.has(c), speciesIn(game)).map((e) => [e.id, e.title]));
  return new GuideNotices((id) => titles.get(id) ?? id);
}
