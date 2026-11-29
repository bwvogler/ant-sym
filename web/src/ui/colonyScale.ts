// The colony sizes the start screen offers (PRD §95, ja-xsqv): ants a colony. The tick grows with the ants, about in step (500 ants a
// colony cost 40 % less than 600 and 300 cost half, on a desktop core), so a slow device, a phone above all, plays a smaller colony at the
// speed asked where the full one falls behind it. The game is the same game at any size: the Lab's slider keeps the fine control.

export interface ColonyScale {
  id: string;
  /** ants in each colony */
  ants: number;
  label: string;
}

/** The sizes, largest first; the first is the game's default (`DEFAULT_COLONY_CONTROLS.antCount`). */
export const COLONY_SCALES: readonly ColonyScale[] = [
  { id: "full", ants: 600, label: "Full: 600 ants a colony" },
  { id: "half", ants: 300, label: "Half: 300" },
  { id: "small", ants: 200, label: "Small: 200, for slow devices" },
];

/** The scale whose ants are `ants`, or null (a Lab slider value or a save between them). */
export function scaleOf(ants: number): ColonyScale | null {
  return COLONY_SCALES.find((s) => s.ants === ants) ?? null;
}
