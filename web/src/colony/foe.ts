import type { Colony } from "./colony.ts";
import { FOE_STRENGTH } from "./recognition.ts";

// The learned foe, pure (S4 of docs/odour-space.md, PRD §91). Per ant, perceiver-side, local: an ant in a fight with a stranger keeps that stranger's odour as a
// FOE TEMPLATE, at full strength; the strength halves every `foeMemory` seconds; and while it lasts, odours near the template are judged against a LOWER
// tolerance (recognition.ts foeReduction, Recognition.look): the ones that were borderline kin lose the benefit of the doubt. The foe never widens a tolerance
// (that would be habituation, a different mechanic, not built here). No global read: the cue is the contact, the template is the aggressor's band as the ant
// itself finds it round it (Recognition.dominantStranger).
//
// All the numbers are DESIGN (recognition.ts FOE_*). The one source, Bey et al. 2025 (a lab, *Lasius niger*), gives the sign and the place (the learner is the
// attacked ant; the effect is specific to the colony that attacked), not a strength, a decay, the effect of one attack, or any reach to odours near the trained one.

/** Ant i has met a foe with odour `centre` (K numbers): its template becomes it, at FOE_STRENGTH. A colony without the foe ignores it. */
export function learnFoe(c: Colony, i: number, centre: ArrayLike<number>): void {
  const vec = c.foeVec;
  const str = c.foeStr;
  if (!vec || !str) return;
  const K = c.odourAxes;
  for (let k = 0; k < K; k++) vec[i * K + k] = centre[k] as number;
  str[i] = FOE_STRENGTH;
}

/** Strength below which a foe is forgotten (design): a template that faint pulls a tolerance down by under a thousandth. */
export const FOE_FLOOR = 0.001;

/** Let dt seconds pass for every ant's foe: the strength halves every `halfLife` seconds (a colony's params.foeMemory), and a faint one goes to nothing. */
export function decayFoe(c: Colony, dt: number): void {
  const str = c.foeStr;
  const halfLife = c.params.foeMemory ?? 0;
  if (!str || !(halfLife > 0)) return;
  const keep = Math.pow(0.5, dt / halfLife);
  for (let i = 0; i < c.n; i++) {
    const s = str[i] as number;
    if (s === 0) continue;
    const v = s * keep;
    str[i] = v < FOE_FLOOR ? 0 : v;
  }
}
