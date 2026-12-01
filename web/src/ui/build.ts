// The builder's tray, pure (docs/builder.md "Young children on a touch screen", PRD §73, ja-kjj8.3, ja-kjj8.5): which tools
// it shows, their pictures, names and gestures, and the rules for a touch. Pictures are illustrated icons (web/public/ui-icons):
// concrete and in colour, so a child who can't read knows them (Hiniker et al. 2016: abstract symbols fail below 5). The names
// are for the accessible label and the spoken name, never needed to use a tool.

import type { BuildTool } from "../colony/index.ts";
import { iconUrl } from "./iconUrl.ts";
import { persisted } from "./storage.ts";

/** A tray tool: Move pans the map with one finger; the rest are the builder's. */
/** A tray tool: Move pans the map with one finger; the tweezers lift an ant; the rest are strokes. */
export type TrayTool = "move" | "tweezers" | BuildTool;

/** The full tray (the 7-year-old's), in order. */
export const FULL: readonly TrayTool[] = [
  "move",
  "tweezers",
  "shovel",
  "pick",
  "dirt",
  "rock",
  "sugar",
  "crumb",
  "aphids",
  "crayon",
  "noEntry",
  "paint",
  "rain",
];
/** The little-hands tray: four tools only, bigger still (owner, PRD §73). Its Dig opens soil and rock alike: no shovel and pick to tell apart. */
export const LITTLE: readonly TrayTool[] = ["move", "sugar", "dig", "rain"];
/** Crayon colours offered at most, besides the rainbow: one per colony, the first few. */
export const CRAYONS = 4;

/** The crayon's colour choice: every colony's trail at once (the default), or one colony's. */
export type CrayonColour = "rainbow" | number;

export interface CrayonChoice {
  key: string;
  colour: CrayonColour;
  label: string;
  /** the colour's short name, said in the crayon button's name ("Trail crayon, Rainbow") */
  name: string;
}

/** The crayon's colours: the rainbow first (every colony known), then each colony's own. */
export function crayonChoices(names: readonly string[]): CrayonChoice[] {
  return [
    { key: "rainbow", colour: "rainbow", label: "Rainbow: every colony's trail", name: "Rainbow" },
    ...names.slice(0, CRAYONS).map((name, colony) => ({ key: `colony-${colony}`, colour: colony, label: name, name })),
  ];
}

/** The colonies a crayon stroke lays a trail for: all of them for the rainbow, else the one. */
export function crayonColonies(colour: CrayonColour, colonyCount: number): number[] {
  return colour === "rainbow" ? Array.from({ length: colonyCount }, (_, k) => k) : [colour];
}

export const LABEL: Record<TrayTool, string> = {
  move: "Move",
  tweezers: "Tweezers: pick up an ant",
  noEntry: "No entry sign",
  dig: "Dig",
  shovel: "Shovel: dig soil",
  pick: "Pick: break rock",
  dirt: "Dirt",
  rock: "Rock",
  sugar: "Sugar",
  crumb: "Crumbs",
  aphids: "Aphids",
  crayon: "Trail crayon",
  paint: "Spray paint: colour the ants",
  rain: "Rain",
};

/** Each tool's icon file in web/public/ui-icons/builder (without `.png`). */
export const PICTURE: Record<TrayTool, string> = {
  move: "move",
  tweezers: "tweezers",
  noEntry: "no-entry",
  dig: "dig",
  shovel: "shovel",
  pick: "pick",
  dirt: "dirt",
  rock: "rock",
  sugar: "sugar",
  crumb: "crumb",
  aphids: "aphids",
  crayon: "trail-crayon",
  paint: "spray-paint",
  rain: "rain",
};

/** The tray's other buttons' icon files. */
export const EXTRA_PICTURE = {
  undo: "undo",
  smell: "smell-vision",
  little: "little-hands",
} as const;

/** The pointer's image is the tool's picture at this many CSS px (public/ui-icons/cursors: the builder pictures, 48 px, nearest-neighbour). */
export const CURSOR_PX = 48;

/**
 * Where on a tool's pointer image it works, in its CSS px (the image's top left is 0, 0): the blade of a shovel, the head of a pick, the
 * crayon's point, the spray can's nozzle. A tool not listed works at its picture's centre: the stamps and pours (dirt, rock, sugar, crumbs, aphids, the no-entry sign, rain) and the tweezers.
 */
export const CURSOR_HOTSPOT: Partial<Record<TrayTool, readonly [number, number]>> = {
  dig: [6, 42],
  shovel: [6, 42],
  pick: [44, 31],
  crayon: [8, 41],
  paint: [17, 12],
};

/**
 * The CSS `cursor` for a tool in hand on a desktop: its picture, hot where it works, with the crosshair for a browser that will not draw
 * the image (Chrome skips one over 32 px near the window's edge). A touch screen has no pointer, so it shows nothing of this.
 */
export function toolCursor(tool: TrayTool, base?: string): string {
  const [x, y] = CURSOR_HOTSPOT[tool] ?? [CURSOR_PX / 2, CURSOR_PX / 2];
  return `url("${iconUrl("cursors", PICTURE[tool], base)}") ${x} ${y}, crosshair`;
}

/** The URL of a tray tool's (or extra button's) icon. */
export const trayIconUrl = (picture: string): string => iconUrl("builder", picture);

/** The first-use demonstration's gesture: a tap, or a drag. */
export const GESTURE: Record<TrayTool, "tap" | "drag"> = {
  move: "drag",
  tweezers: "drag",
  noEntry: "drag",
  dig: "drag",
  shovel: "drag",
  pick: "drag",
  dirt: "drag",
  rock: "tap",
  sugar: "tap",
  crumb: "tap",
  aphids: "tap",
  crayon: "drag",
  paint: "drag",
  rain: "drag",
};

/**
 * Button sizes, CSS px: the full tray's 64 and the little tray's 88 (design: about 1.5× and 2× the 44 px usually given for
 * adults; no study gives a child's minimum, docs/builder.md).
 */
export const TRAY_PX = { full: 64, little: 88 } as const;

/** A touch whose contact is wider or taller than this many CSS px is a palm or a resting hand, and is ignored (design). */
export const PALM_PX = 60;

export interface TrayItem {
  tool: TrayTool;
  key: string;
  label: string;
  /** the icon file name (see PICTURE) */
  picture: string;
}

/**
 * The tray's tools: the little four, or the full set with one crayon (its colour is chosen apart, crayonChoices; `trails`: the species
 * lays a food trail; `tends`: it takes honeydew and tends aphids, docs/aphids.md; `view`: the view showing, when a tool works in
 * one only: the surface has no soil, so Dirt there would place rock (Rock is offered); aphids live on the surface, so below they
 * could not be placed. Left out, both are offered).
 */
export function trayItems(little: boolean, trails = true, tends = true, view?: "above" | "below"): TrayItem[] {
  const out: TrayItem[] = [];
  for (const tool of little ? LITTLE : FULL) {
    if (tool === "crayon") {
      // A species that lays no food trail (the desert ant, ja-rf5.11) gets no crayon: it would draw nothing its ants read.
      if (!trails) continue;
      out.push({ tool, key: tool, label: LABEL.crayon, picture: PICTURE.crayon });
    } else if (tool === "noEntry" && !trails)
      continue; // the sign turns trail followers: no trails, nothing to turn
    else if (tool === "shovel" && view === "above")
      continue; // the surface has no soil to shovel: the Pick breaks its rock
    else if (tool === "dirt" && view === "above")
      continue; // dirt on a map with no soil is rock (builder.ts #apply): the Rock button already does that
    else if (tool === "aphids" && (!tends || view === "below"))
      continue; // a species that takes no honeydew (the desert ant) would ignore them; and the builder puts aphids on the surface only
    else out.push({ tool, key: tool, label: LABEL[tool], picture: PICTURE[tool] });
  }
  return out;
}

/** Whether a touch is a palm (its contact area too big for a fingertip). A mouse or pen reports 1 × 1 or 0 × 0. */
export function isPalm(e: { pointerType: string; width: number; height: number }): boolean {
  return e.pointerType === "touch" && (e.width > PALM_PX || e.height > PALM_PX);
}

/** The tools whose first use has been shown (per browser; the page works without it). */
const SEEN_KEY = "jevants.builder.seen";

const seen = persisted(SEEN_KEY);

export function seenTools(): Set<string> {
  try {
    const raw = seen.get();
    return new Set(raw ? (JSON.parse(raw) as string[]) : []);
  } catch {
    return new Set(); // something else was stored there
  }
}

export function markSeen(tool: TrayTool): void {
  const s = seenTools();
  s.add(tool);
  seen.set(JSON.stringify([...s])); // no storage: the demonstration shows again next time
}

/** A colony's tone on the page: its odour mixed from ink (0) to the warn tone (1), as its ants are drawn. */
export function colonyTone(odour: number): string {
  const t = Math.round(100 * Math.min(1, Math.max(0, odour)));
  return `color-mix(in srgb, var(--warn) ${t}%, var(--ink))`;
}
