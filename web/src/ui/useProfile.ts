import { useEffect, useState } from "react";
import type { GameLoop } from "./gameLoop.ts";
import { type Era, eraOf, loadProfile, raiseEra, wordsOpen } from "./profile.ts";
import { useLoopStats } from "./session.ts";
import { browserStorage } from "./storage.ts";

/**
 * The furthest era this browser has reached (docs/campaign.md, ja-xolq.10): read from the profile when the page mounts, and raised as the game's chapter passes into a
 * further era, and to the fifth when a wild colony wakes. It never goes back: a new game, a load or a fallen colony keeps it. A new game's loop shows the game before's stats until its own first frame
 * (GameLoop.carried): those are not read, so a fresh game does not raise the era on the last one's chapter.
 */
export function useEra(loop: GameLoop): Era {
  const [era, setEra] = useState<Era>(() => loadProfile(browserStorage).era);
  const step = useLoopStats(loop, (s) => (s && !loop.carried() ? s.chapter.step : 0));
  const woken = useLoopStats(loop, (s) => (s && !loop.carried() ? s.woken : 0));
  useEffect(() => {
    // Keep the larger of what is shown and what the record says: blocked or full storage answers 1 for any era, and the chip must not follow it down.
    if (step > 0) setEra((prev) => Math.max(prev, raiseEra(browserStorage, eraOf(step, woken))) as Era);
  }, [step, woken]);
  return era;
}

/** Whether the aim's own words are open (era 4 on: profile.ts WORDS_ERA), or the Lab is (it sees all, as for the tree and the map). The presets always are. */
export function useWordsOpen(loop: GameLoop, lab = false): boolean {
  return wordsOpen(useEra(loop), lab);
}
