// The HUD's sun chip (ja-rf5.8): the sun as the ants see it (every world has a day, PRD §107), and the ground's heat now for a species that feels it (the desert ant).
import { groundHeat, sunSeen, type ColonyParams } from "../colony/index.ts";

/** What the chip says at game time t: "sun high · 48 °C"; `short` for a phone, "high · 48°"; with no body heat, "sun high" or "high". */
export function sunChip(p: ColonyParams, t: number, short = false): string {
  const sun = sunSeen(p, t);
  if (!p.heatBody) return short ? sun : `sun ${sun}`;
  const heat = groundHeat(p, t).toFixed(0);
  return short ? `${sun} · ${heat}°` : `sun ${sun} · ${heat} °C`;
}
