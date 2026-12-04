import { useEffect, useState } from "react";
import type { GameLoop } from "./gameLoop.ts";
import { type Era, eraOfStep, loadProfile, raiseEra } from "./profile.ts";
import { useLoopStats } from "./session.ts";
import { browserStorage } from "./storage.ts";

/**
 * The furthest era this browser has reached (docs/campaign.md, ja-xolq.10): read from the profile when the page mounts, and raised as the game's chapter passes into a
 * further era. It never goes back: a new game, a load or a fallen colony keeps it. A new game's loop shows the game before's stats until its own first frame
 * (GameLoop.carried): those are not read, so a fresh game does not raise the era on the last one's chapter.
 */
export function useEra(loop: GameLoop): Era {
  const [era, setEra] = useState<Era>(() => loadProfile(browserStorage).era);
  const step = useLoopStats(loop, (s) => (s && !loop.carried() ? s.chapter.step : 0));
  useEffect(() => {
    if (step > 0) setEra(raiseEra(browserStorage, eraOfStep(step)));
  }, [step]);
  return era;
}
