import type { CSSProperties } from "react";
import { FLOAT, Icon } from "./kit.tsx";
import {
  colonyTone,
  type CrayonChoice,
  type CrayonColour,
  EXTRA_PICTURE,
  GESTURE,
  TRAY_PX,
  trayIconUrl,
  type TrayItem,
  type TrayTool,
} from "./build.ts";
import { PAINTS } from "./paints.ts";

/** The crayon button's colour bar: every colony's tone side by side for the rainbow, else the one's. */
function crayonBar(colour: CrayonColour, odours: readonly number[]): string {
  if (colour !== "rainbow") return colonyTone(odours[colour] ?? 0);
  const tones = odours.length ? odours.map((o) => colonyTone(o)) : [colonyTone(0)];
  const stops = tones.map((t, k) => `${t} ${(100 * k) / tones.length}% ${(100 * (k + 1)) / tones.length}%`);
  return `linear-gradient(90deg, ${stops.join(", ")})`;
}

// The builder's tray (docs/builder.md, PRD §73, ja-kjj8.3, ja-kjj8.5): picture-only tools along the bottom of the screen,
// flush to its edge (Anthony et al.: targets at the edge are hit more often), with gaps between them. The tool in hand
// grows and takes a thick ring, never a glow alone (Hiniker et al. 2015: a look change alone is no prompt). The names are
// the buttons' accessible labels and their tooltips.

export default function BuilderTray({
  items,
  picked,
  little,
  smell,
  canUndo,
  crayon,
  crayonColours,
  paint,
  odours,
  onPick,
  onCrayon,
  onPaint,
  onUndo,
  onLittle,
  onSmell,
  onExit,
}: {
  items: readonly TrayItem[];
  /** the key of the tool in hand */
  picked: string;
  little: boolean;
  smell: boolean;
  canUndo: boolean;
  /** the crayon's colour, and the colours to choose from */
  crayon: CrayonColour;
  crayonColours: readonly CrayonChoice[];
  onCrayon: (c: CrayonColour) => void;
  /** the spray paint's colour (an index into PAINTS) */
  paint: number;
  onPaint: (c: number) => void;
  /** each colony's odour, for its crayon's colour */
  odours: readonly number[];
  onPick: (item: TrayItem) => void;
  onUndo: () => void;
  onLittle: () => void;
  onSmell: () => void;
  onExit: () => void;
}) {
  const px = little ? TRAY_PX.little : TRAY_PX.full;
  const size: CSSProperties = { width: px, height: px };
  const base = "relative grid shrink-0 place-items-center rounded-2xl transition-transform select-none disabled:opacity-30";
  const tool = (it: TrayItem) => {
    const on = it.key === picked;
    // The crayon wears its colour (the rainbow's every colony's) as a bar under its picture.
    const bar = it.tool === "crayon" ? crayonBar(crayon, odours) : undefined;
    // The name says the colour in use, so a screen reader hears it without opening the row.
    const name =
      it.tool === "crayon"
        ? `${it.label}, ${crayonColours.find((c) => c.colour === crayon)?.name ?? ""}`
        : it.tool === "paint"
          ? `${it.label}, ${PAINTS[paint]?.label ?? ""}`
          : it.label;
    return (
      <button
        key={it.key}
        type="button"
        aria-label={name}
        title={name}
        aria-pressed={on}
        data-tool={it.key}
        className={`${base} ${on ? "z-10 scale-110 bg-accent-soft ring-4 ring-accent" : "bg-raised/70 hover:bg-raised"}`}
        style={size}
        onClick={() => onPick(it)}
      >
        <TrayPicture picture={it.picture} />
        {bar && (
          <span aria-hidden className="absolute inset-x-2 bottom-1 rounded-full" style={{ height: Math.round(px / 9), background: bar }} />
        )}
      </button>
    );
  };
  const extra = (label: string, picture: string | "close", onClick: () => void, opts: { pressed?: boolean; disabled?: boolean } = {}) => (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={opts.pressed}
      disabled={opts.disabled}
      className={`${base} ${opts.pressed ? "bg-accent-soft ring-2 ring-accent" : "bg-raised/40 hover:bg-raised"}`}
      style={size}
      onClick={onClick}
    >
      {picture === "close" ? <Icon name="close" className="size-[55%] text-fg" /> : <TrayPicture picture={picture} />}
    </button>
  );
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 mx-auto flex max-w-[60rem] flex-col items-center gap-2">
      {/* The crayon's colours, over the tray while the crayon is in hand: the rainbow first. */}
      {picked === "crayon" && (
        <div
          role="group"
          aria-label="crayon colour"
          className={`pointer-events-auto flex w-fit max-w-full items-center justify-center gap-2 p-2 ${FLOAT}`}
        >
          {crayonColours.map((c) => {
            const on = c.colour === crayon;
            return (
              <button
                key={c.key}
                type="button"
                aria-label={`Crayon colour: ${c.label}`}
                title={c.label}
                aria-pressed={on}
                data-crayon={c.key}
                className={`grid size-12 place-items-center rounded-2xl select-none ${on ? "bg-accent-soft ring-4 ring-accent" : "bg-raised/70 hover:bg-raised"}`}
                onClick={() => onCrayon(c.colour)}
              >
                <span aria-hidden className="h-6 w-9 rounded-full" style={{ background: crayonBar(c.colour, odours) }} />
              </button>
            );
          })}
        </div>
      )}
      {/* The spray paint's colours, over the tray while the can is in hand. */}
      {picked === "paint" && (
        <div
          role="group"
          aria-label="paint colour"
          className={`pointer-events-auto flex w-fit max-w-full items-center justify-center gap-2 p-2 ${FLOAT}`}
        >
          {PAINTS.map((c, k) => (
            <button
              key={c.key}
              type="button"
              aria-label={`Paint colour: ${c.label}`}
              title={c.label}
              aria-pressed={k === paint}
              data-paint={c.key}
              className={`grid size-12 place-items-center rounded-2xl select-none ${k === paint ? "bg-accent-soft ring-4 ring-accent" : "bg-raised/70 hover:bg-raised"}`}
              onClick={() => onPaint(k)}
            >
              <span aria-hidden className="size-7 rounded-full border-2 border-ink/60" style={{ background: c.css }} />
            </button>
          ))}
        </div>
      )}
      <nav
        aria-label="builder tools"
        className={`pointer-events-auto flex w-full flex-wrap items-center justify-center gap-2 rounded-b-none px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] ${FLOAT}`}
      >
        {items.map(tool)}
        <span aria-hidden className="mx-1 h-10 w-px bg-line max-sm:hidden" />
        {extra("Undo", EXTRA_PICTURE.undo, onUndo, { disabled: !canUndo })}
        {!little && extra("Smell vision: see every trail", EXTRA_PICTURE.smell, onSmell, { pressed: smell })}
        {extra(little ? "Big tray" : "Little hands", EXTRA_PICTURE.little, onLittle, { pressed: little })}
        {/* The × every panel closes with (kit's Icon), not a picture of its own: leaving the builder reads like closing a drawer (owner, 2026-11-29). */}
        {extra("Done building", "close", onExit)}
      </nav>
    </div>
  );
}

/** A tray button's illustration: decorative (the button carries the name); sized to leave room for a crayon's colour bar. */
function TrayPicture({ picture }: { picture: string }) {
  return (
    <img
      src={trayIconUrl(picture)}
      alt=""
      aria-hidden
      draggable={false}
      className="size-[78%] object-contain [image-rendering:pixelated]"
    />
  );
}

/** The first time a tool is picked: a finger shows its gesture over the map, with no words (Hiniker et al. 2015). */
export function ToolDemo({ tool }: { tool: TrayTool }) {
  const drag = GESTURE[tool] === "drag";
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 z-20 grid place-items-center">
      <span
        className={`text-7xl drop-shadow-lg ${drag ? "animate-[builder-drag_1.6s_ease-in-out_2]" : "animate-[builder-tap_0.8s_ease-in-out_3]"}`}
      >
        👆
      </span>
    </div>
  );
}
