import { useState } from "react";
import { GENERIC_ANT, SPECIES } from "../colony/index.ts";
import { COLONY_SCALES, scaleOf } from "./colonyScale.ts";
import { REPO } from "./guide.ts";
import { MIX_BLURB, MIX_SPECIES } from "./mixWorld.ts";
import { colonyName } from "./names.ts";
import { landingColony } from "./useColony.ts";
import { describe, type SaveRecord } from "./saves.ts";

// The fungus game's first screen (ja-lo8.5): what the player is, Start, and Continue the last saved game (ja-lo8.6).
// The field waits behind it, paused.

/** One line on each species the start screen offers: what makes it play differently. */
const SPECIES_BLURB: Record<string, string> = {
  generic: "trails, recruitment and raids",
  desert: "Cataglyphis: lone foragers with no trails, hostile to strangers",
  neglectus: "Lasius neglectus: one supercolony, its nests never fight one another",
};

export default function StartScreen({
  seed,
  antCount,
  onStart,
  latest,
  onContinue,
  firstGame,
  colonies,
  onBuild,
}: {
  /** the colonies a game starts with: the seed chooses which one the fungus lands by */
  colonies: number;
  seed: number;
  /** ants a colony the game has now (the one the choice starts from) */
  antCount: number;
  /** Start; `tutorial`: with the tutorial (PRD §61); `species`: the one both colonies are (Species.id); `ants`: ants a colony */
  onStart: (seed: number, tutorial: boolean, species: string, ants: number, mix?: string) => void;
  /** no tutorial finished or skipped in this browser: Start runs it */
  firstGame: boolean;
  latest: SaveRecord | null;
  onContinue: (r: SaveRecord) => void;
  /** the builder, for young players (PRD §73, §94 D3): a game with the tray open and no tutorial */
  onBuild: (seed: number, species: string, ants: number) => void;
}) {
  const [s, setS] = useState(seed);
  const [species, setSpecies] = useState(GENERIC_ANT.id);
  // Some wild colonies are another species, under one sky with a day and a night (docs/species-mix.md): off by default.
  const [mixed, setMixed] = useState(false);
  // A size between the offered ones (the Lab's slider) is kept as it is until another is chosen. Read once, at mount: the screen mounts afresh for each new world.
  const [ants, setAnts] = useState(antCount);
  // The tutorial walks through the generic ant's trails and raids: another species starts without it.
  const generic = species === GENERIC_ANT.id;
  const tutorial = generic && firstGame;
  const ink = colonyName(landingColony(s, colonies));
  return (
    <div
      className="fixed inset-0 z-20 flex items-center justify-center bg-ground/80 px-4 backdrop-blur-sm"
      role="dialog"
      aria-label="Start"
    >
      <section className="w-full max-w-lg rounded-xl border border-line bg-panel p-6 shadow-2xl">
        <h2 className="text-2xl font-semibold tracking-tight text-fg">You are a fungus</h2>
        <div className="mt-3 flex flex-col gap-2 text-sm leading-relaxed text-fg-2">
          <p>
            Your spores fall by the hole of the <span className="font-medium">{ink}</span> colony. Ants walking out pick you up, and you
            spread through them by touch.
          </p>
          <p>
            You never decide what an ant does. Inside each ant you live in, you bend what it perceives and what it gives off. Tell the
            fungus what you want in your <span className="font-medium">aim</span>; Jev turns your words into what the fungus does, situation
            by situation.
          </p>
          <p>The colonies' own minds are closed to you, until you reach a queen.</p>
        </div>
        {/* The ants and the world are choices for a returning player: closed, with what is chosen on the summary (PRD §94, ja-77si.11). */}
        <details className="mt-4 text-sm text-fg-2">
          <summary className="cursor-pointer py-2.5 text-fg-3 hover:text-fg-2">
            More options: {SPECIES[species]?.name ?? "ants"}, {ants} ants a colony, world {s}
          </summary>
          <label className="mt-3 flex flex-wrap items-center gap-2">
            <span>Ants</span>
            <select
              className="rounded-md border border-line bg-paper px-2 py-1 text-fg outline-none focus:border-accent"
              value={species}
              onChange={(e) => setSpecies(e.target.value)}
              aria-label="species"
            >
              {Object.values(SPECIES).map((sp) => (
                <option key={sp.id} value={sp.id}>
                  {sp.name}
                </option>
              ))}
            </select>
            <span className="text-xs text-fg-3">{SPECIES_BLURB[species] ?? ""}</span>
          </label>
          {generic && (
            <label className="mt-3 flex flex-wrap items-center gap-2">
              <input type="checkbox" checked={mixed} onChange={(e) => setMixed(e.target.checked)} aria-label="mixed wild colonies" />
              <span>Wild colonies include desert ants, with a day and a night</span>
              <span className="text-xs text-fg-3">{MIX_BLURB}</span>
            </label>
          )}
          <label className="mt-3 flex flex-wrap items-center gap-2">
            <span>Colony size</span>
            <select
              className="rounded-md border border-line bg-paper px-2 py-1 text-fg outline-none focus:border-accent"
              value={ants}
              onChange={(e) => setAnts(Number(e.target.value))}
              aria-label="colony size"
            >
              {scaleOf(ants) === null && <option value={ants}>{ants} ants a colony</option>}
              {COLONY_SCALES.map((sc) => (
                <option key={sc.id} value={sc.ants}>
                  {sc.label}
                </option>
              ))}
            </select>
            <span className="text-xs text-fg-3">smaller colonies keep up with the speed on a slow device</span>
          </label>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2">
              <span>World</span>
              <input
                className="w-24 rounded-md border border-line bg-paper px-2 py-1 font-mono text-fg outline-none focus:border-accent"
                type="number"
                min={1}
                value={s}
                onChange={(e) => setS(Math.max(1, Math.floor(Number(e.target.value) || 1)))}
                aria-label="world seed"
              />
            </label>
            <button
              type="button"
              className="rounded-md border border-line px-2 py-1 text-xs text-fg-2 hover:bg-raised"
              onClick={() => setS(1 + Math.floor(Math.random() * 99_999))}
            >
              another
            </button>
          </div>
        </details>
        <div className="mt-4 flex justify-end">
          <button
            type="button"
            className="rounded-md bg-accent px-5 py-2 text-sm font-medium text-accent-ink hover:bg-accent-hover"
            onClick={() => onStart(s, tutorial, species, ants, mixed && generic ? MIX_SPECIES : "")}
            autoFocus={!latest}
          >
            {tutorial ? "Start the tutorial" : "Start"}
          </button>
        </div>
        {generic ? (
          <p className="mt-2 text-right text-xs">
            <button
              type="button"
              className="text-fg-3 underline-offset-2 hover:text-fg-2 hover:underline"
              onClick={() => onStart(s, !firstGame, species, ants, mixed && generic ? MIX_SPECIES : "")}
            >
              {firstGame ? "Start without the tutorial" : "Play the tutorial"}
            </button>
          </p>
        ) : null}
        <p className="mt-2 text-right text-xs">
          <button
            type="button"
            className="text-fg-3 underline-offset-2 hover:text-fg-2 hover:underline"
            onClick={() => onBuild(s, species, ants)}
          >
            Build a world (for young players)
          </button>
        </p>
        <p className="mt-3 text-right text-xs">
          <a href={REPO} target="_blank" rel="noopener noreferrer" className="text-fg-3 underline-offset-2 hover:text-fg-2 hover:underline">
            Source on GitHub
          </a>
        </p>
        {latest && (
          <div className="mt-4 flex items-center gap-3 border-t border-line pt-4">
            <p className="min-w-0 flex-1 text-xs text-fg-3">
              {describe(latest)}
              {latest.chapter ? <span className="block truncate">{latest.chapter}</span> : null}
            </p>
            <button
              type="button"
              className="rounded-md border border-accent px-4 py-2 text-sm font-medium text-accent hover:bg-accent-soft"
              onClick={() => onContinue(latest)}
              autoFocus
            >
              Continue
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
