import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import {
  DOCTRINES,
  LETHAL,
  LEVERS,
  inertLevers,
  NEST_ONLY,
  upgradeFor,
  MET,
  Game,
  DEFAULT_RECOGNITION,
  type Journal,
} from "../colony/index.ts";
import { colonyOdours } from "./odourLens.ts";
import { OdourBars, OdourSwatch } from "./OdourBars.tsx";
import { axesOf, odourSpan } from "./odourScale.ts";
import { USD_PER_INPUT_TOKEN } from "../../shared/jev.ts";
import type { KnownColonies } from "./fog/known.ts";
import { foodView } from "./fog/knownView.ts";
import Help from "./Help.tsx";
import { journalLine } from "./journal.ts";
import { LEVER_KIND, LEVER_KINDS } from "./leverKinds.ts";
import { colonyName, colonyTone } from "./names.ts";
import { PresetPicker, WordsBox } from "./PolicyEditor.tsx";
import Segmented from "./Segmented.tsx";
import { MAX_SPEED, type ColonyControls, type SideStats } from "./useColony.ts";
import { useJev, useJevSession } from "./jevContext.tsx";
import { TOKENS_PER_SITUATION, useJevState } from "./useColonyJev.ts";
import { tokensPerQuestion } from "./prompt.ts";
import { useFps, useGameRead, useStats } from "./session.ts";
import { sameRecord, wholeStats } from "./statSelect.ts";
import { worldSummary } from "./worldText.ts";
import { Bar, NEAR_CAP, Slider } from "./widgets.tsx";
import { AUTOSAVE, describe, readable, SLOTS, type SaveRecord } from "./saves.ts";

// The cards the game does not need on its main screen (ja-lo8.2; once the Details screen, retired by Lab mode, PRD §69.7):
// the colonies' numbers, Jev's spend and caches, the unity and infection figures, the world's settings, the levers (the
// fungus's menu, each colony's doctrine, the foundings), saved games, debug and the journal. Each shows in its home: a
// drawer (BareCards: the drawer has the frame) or a tab of Lab mode's workbench.

interface Props {
  game: Game;
  controls: ColonyControls;
  update: (patch: Partial<ColonyControls>) => void;
  restart: () => void;
  newWorld: () => void;
  /** the game journal, when ?log= asked for one (ui/journal.ts) */
  journal: Journal | null;
  saves: { list: SaveRecord[]; save: (slot: number) => Promise<void> };
  onLoad: (r: SaveRecord) => void;
}
export type LabProps = Props;

const usd = (v: number) => `$${v.toFixed(4)}`;
const h2 = "flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-fg-3";

/** Inside a drawer (PRD §69) a card drops its own frame and heading: the drawer has them. */
const Bare = createContext(false);
export function BareCards({ children }: { children: ReactNode }) {
  return <Bare.Provider value>{children}</Bare.Provider>;
}

function Card({ label, title, children, wide = false }: { label: string; title: ReactNode; children: ReactNode; wide?: boolean }) {
  const bare = useContext(Bare);
  if (bare)
    return (
      <section className="min-w-0 text-sm text-fg-2" aria-label={label}>
        {children}
      </section>
    );
  return (
    <section
      className={`min-w-0 rounded-lg border border-line bg-panel px-4 py-3 text-sm text-fg-2 ${wide ? "lg:col-span-2" : ""}`}
      aria-label={label}
    >
      <h3 className={h2}>{title}</h3>
      {children}
    </section>
  );
}

export function Colonies({ known }: { known: KnownColonies<SideStats> | null }) {
  const stats = useStats(wholeStats);
  // Under the fog the world's food total is not the fungus's to know: the card shows what is stored and no total or share (fog/knownView.ts foodView).
  const food = stats ? foodView(stats, known) : null;
  return (
    <Card label="colony stats" title="Colonies" wide>
      <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-3">
        <div className="min-w-[10rem]">
          <div className="flex items-baseline gap-2">
            <span className="font-mono text-2xl font-semibold text-fg tabular-nums">{food ? food.stored.toLocaleString() : "0"}</span>
            <span className="text-xs text-fg-3">
              {food?.total != null ? `food home of ${food.total.toLocaleString()}` : food ? "food home" : "food home of —"}
            </span>
          </div>
          {food?.share != null && <Bar value={food.share} />}
        </div>
        <Stat label="exploring" value={stats ? String(stats.counts.explore) : "—"} />
        <Stat label="following" value={stats ? String(stats.counts.follow) : "—"} />
        <Stat label="going home" value={stats ? String(stats.counts.return) : "—"} />
        <Stat label="fighting" value={stats ? String(stats.counts.fight) : "—"} />
        <Stat label="mode choices / s" value={stats ? Math.round(stats.choicesPerSecond).toLocaleString() : "—"} />
        <Stat label="situations seen" value={stats ? `${stats.situationsSeen} / ${stats.situations.toLocaleString()}` : "—"} />
      </div>
      {stats && (
        // One line per cell: on a phone the table scrolls sideways in its card rather than wrapping "963 / 871 / 1" over three lines.
        <div
          className="mt-3 overflow-x-auto border-t border-line pt-3 focus-visible:outline-2 focus-visible:outline-accent"
          tabIndex={0}
          role="region"
          aria-label="colonies table"
        >
          <dl className="grid w-max min-w-full grid-cols-[repeat(8,auto)] gap-x-4 gap-y-1 font-mono text-xs whitespace-nowrap text-fg-2">
            <dt className="text-fg-3" />
            {["ants", "food home", "lost", "born", "queen · brood", "dug / mound / filled", "stance"].map((h) => (
              <dt key={h} className="text-[11px] tracking-wide text-fg-3 uppercase">
                {h}
              </dt>
            ))}
            {stats.sides.map((s, k) => (
              <SideRow key={k} name={colonyName(k)} tone={colonyTone(k)} s={s} />
            ))}
          </dl>
        </div>
      )}
    </Card>
  );
}

export function JevCard() {
  const jev = useJevSession();
  const lock = useJev((s) => s.lock);
  const resumable = useJev((s) => s.resumable);
  const backendBudget = useJev((s) => s.backendBudget);
  const state = useJevState(jev.client);
  const running = state.phase === "running";
  const run = state.run;
  const choices = state.hits + state.misses;
  const perHour = run && run.elapsedSeconds > 5 ? (run.usd / run.elapsedSeconds) * 3600 : null;
  /** today's spend against the server's overall budget (PR #42 review S8) */
  const budget = state.run?.budget ?? backendBudget;
  return (
    <Card
      label="colony jev"
      title={
        <>
          Jev <Help to={{ tab: "policy", id: "mode" }} label="how Jev decides" />
        </>
      }
    >
      <p className="mt-1 text-xs text-fg-3">
        Jev answers each situation once, under each colony's doctrine and your aim, and every ant in that situation takes the answer.
        Answers are kept: the page ships some, and Jev is asked only for a situation that has none yet under the words in force, so a game
        that meets only answered situations spends nothing. What Jev costs is capped by a daily budget. When it can't run, the game plays
        the answers it already gave, and no policy can be changed.
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-3">
        {running ? (
          <button
            type="button"
            className="rounded-md border border-line-strong px-3 py-1.5 text-sm text-fg hover:bg-raised"
            onClick={jev.stop}
            title="Stop asking Jev: cached answers keep playing, and policies can't be changed until it runs again"
          >
            Stop Jev
          </button>
        ) : (
          <button
            type="button"
            className="rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-accent-ink hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
            onClick={jev.start}
            disabled={!resumable}
            title={lock ?? undefined}
          >
            Resume Jev
          </button>
        )}
        <div className="min-w-[8rem]" aria-label="today's budget">
          <div className="flex items-baseline gap-2">
            <span className="font-mono text-2xl font-semibold text-fg tabular-nums">{budget ? usd(budget.spentUsd) : "$0.0000"}</span>
            <span className="text-xs text-fg-3">{budget?.usdPerDay != null ? `of $${budget.usdPerDay.toFixed(2)} today` : "today"}</span>
          </div>
          <Bar value={budget?.usdPerDay ? Math.min(1, budget.spentUsd / budget.usdPerDay) : 0} warnAt={NEAR_CAP} />
          {budget?.remainingUsd != null && <span className="text-xs text-fg-3">{usd(budget.remainingUsd)} left</span>}
        </div>
        <Stat label="this run" value={run ? usd(run.usd) : "—"} />
        <Stat label="avg $ / hour" value={perHour === null ? "—" : `$${perHour.toFixed(3)}`} />
        <Stat label="tokens" value={run ? run.inputTokens.toLocaleString() : "—"} />
        <Stat label="situations asked" value={String(state.lanes.mode.asked)} />
        <Stat
          label="answers cached"
          value={`${state.lanes.mode.cached} · ${state.lanes.fungus.cached} fungus · ${state.lanes.growth.cached} growth`}
        />
        <Stat label="from cache" value={choices > 0 ? `${Math.round((100 * state.hits) / choices)}%` : "—"} />
        <span className={`ml-auto font-mono text-xs ${running ? "text-accent" : "text-fg-3"}`}>
          {running ? "jev on" : "jev not running · cached answers"}
        </span>
      </div>
      {lock && <p className="mt-3 rounded-md bg-warn-soft px-3 py-1.5 text-xs text-warn">{lock}</p>}
      {state.lastError && (
        <p className="mt-2 truncate rounded-md bg-warn-soft px-3 py-1.5 text-xs text-warn" title={state.lastError}>
          {state.lastError}
        </p>
      )}
    </Card>
  );
}

/** `axes`: how many numbers the game's odour is (odourScale.ts); the nests' gap starts at sqrt of it. */
export function FungusNumbers({ axes = 1 }: { axes?: number }) {
  const stats = useStats(wholeStats);
  return (
    <Card
      label="fungus numbers"
      title={
        <>
          Infection and unity <Help to={{ tab: "guide", id: "fungus" }} label="the fungus" />
        </>
      }
    >
      {stats && (
        <dl className="mt-3 grid grid-cols-[auto_1fr_1fr] gap-x-4 gap-y-0.5 font-mono text-xs" aria-label="infection">
          <dt />
          <dt className="text-right text-[11px] tracking-wide text-fg-3 uppercase">infected</dt>
          <dt className="text-right text-[11px] tracking-wide text-fg-3 uppercase">resistance</dt>
          {stats.sides.map((s, k) => (
            <Infection key={k} name={colonyName(k)} tone={colonyTone(k)} s={s} />
          ))}
          <dt className="text-fg-3">spores</dt>
          <dd className="col-span-2 text-right text-fg-2">{stats.sporeCells.toLocaleString()} cells</dd>
        </dl>
      )}
      {stats && stats.sides.length > 1 && (
        <div className="mt-3" aria-label="unity">
          <div className="flex items-baseline justify-between">
            <span className="flex items-center gap-1.5">
              Unity <Help to={{ tab: "guide", id: "unity" }} label="one colony" />
            </span>
            <span className="font-mono text-sm text-fg tabular-nums">{Math.round(100 * stats.unity.score)}%</span>
          </div>
          <Bar value={stats.unity.score} />
          <p className="mt-1 font-mono text-xs text-fg-3">
            nests {stats.unity.gap.toFixed(2)} apart in odour{odourSpan(axes) !== 1 ? ` (of ${odourSpan(axes).toFixed(2)} at most)` : ""} ·{" "}
            {stats.unity.deathsPerMinute.toFixed(0)} fight deaths/min · quiet {Math.min(999, Math.floor(stats.unity.quiet))} s ·{" "}
            {Math.round(100 * stats.unity.mixing)}% mixed · met {(100 * stats.unity.met).toFixed(1)}% (needs {100 * MET}%)
          </p>
          <p className="mt-1 text-xs text-fg-3">
            One colony when the nests smell alike (within {DEFAULT_RECOGNITION.tolerance}), their ants have met (on average over the last
            minute, at least {100 * MET}% of each colony's ants touching another's, smelling alike; once one, it holds until a fight or the
            nests drift apart), and nobody has died fighting for a minute. Ants are coloured by odour.
          </p>
        </div>
      )}
    </Card>
  );
}

/**
 * The odour lens (ja-zg1u.8): every colony's nest odour as the contact sense reads it, its four numbers and the colour the field draws it in, and how
 * far each is from the others against the tolerance. The Lab's cards are omniscient, like its other numbers.
 */
export function OdourCard({ game }: { game: Game }) {
  const rows = useGameRead(
    () => {
      const ks = game.colonies.flatMap((c, k) => (Game.beaten(c) ? [] : [k]));
      return colonyOdours(game.colonies, ks, game.recognition.params.tolerance);
    },
    (a, b) => JSON.stringify(a) === JSON.stringify(b),
  );
  const axes = axesOf(game);
  const tol = game.recognition.params.tolerance;
  return (
    <Card
      label="odour"
      title={
        <>
          Odour, by contact <Help to={{ tab: "guide", id: "strangers" }} label="strangers" />
        </>
      }
    >
      <p className="mt-2 text-xs text-fg-3">
        An ant reads another's odour on touch: {axes} numbers, 0 to 1, a stranger when they lie further than {tol} from its own nest's (at
        most {odourSpan(axes).toFixed(2)} apart). The swatch is the colour the field draws it in.
      </p>
      <div className="mt-3 flex flex-col gap-3" aria-label="nest odours">
        {rows.map((r) => {
          const nearest = r.gaps.reduce<(typeof r.gaps)[number] | null>((m, g) => (m === null || g.distance < m.distance ? g : m), null);
          const strangers = r.gaps.filter((g) => g.stranger).length;
          return (
            <div key={r.k} className="grid grid-cols-[auto_1fr] items-start gap-x-3 gap-y-1" data-colony={r.k}>
              <span className="flex items-center gap-1.5 text-fg">
                <OdourSwatch values={r.axes.map((a) => a.value)} label={`${colonyName(r.k)}'s colour`} />
                <span className={colonyTone(r.k)}>{colonyName(r.k)}</span>
              </span>
              <OdourBars rows={r.axes} />
              {nearest && (
                <p className="col-span-2 font-mono text-xs text-fg-3">
                  nearest {colonyName(nearest.k)}: {nearest.distance.toFixed(2)} apart ({nearest.stranger ? "strangers" : "alike"},
                  tolerance {tol.toFixed(2)}) · a stranger to {strangers} of {r.gaps.length}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </Card>
  );
}

export function World({ game, controls, update, restart, newWorld }: Props) {
  return (
    <Card label="world" title="World">
      <div className="mt-3 flex items-center gap-2">
        <label className="flex items-center gap-2 text-sm text-fg-2">
          <span>Seed</span>
          <input
            className="w-24 rounded-md border border-line bg-paper px-2 py-1 font-mono text-fg outline-none focus:border-accent"
            type="number"
            min={1}
            value={controls.seed}
            onChange={(e) => update({ seed: Math.max(1, Math.floor(Number(e.target.value) || 1)) })}
          />
        </label>
        <button
          type="button"
          className="ml-auto rounded-md border border-line-strong px-3 py-1.5 text-sm text-fg hover:bg-raised"
          onClick={newWorld}
        >
          New world
        </button>
        <button
          type="button"
          className="rounded-md border border-line-strong px-3 py-1.5 text-sm text-fg hover:bg-raised"
          onClick={restart}
        >
          Restart
        </button>
      </div>
      <p className="mt-2 text-xs text-fg-3">{worldSummary(game)}</p>
      <label className="mt-2 flex items-center justify-between">
        <span>Two colonies</span>
        <input type="checkbox" checked={controls.rival} onChange={(e) => update({ rival: e.target.checked })} />
      </label>
      <Slider
        label="Ants per colony"
        value={controls.antCount}
        min={100}
        max={2000}
        step={50}
        format={(v) => String(v)}
        onChange={(v) => update({ antCount: v })}
      />
      <Slider
        label="Speed"
        value={controls.speed}
        min={0.25}
        max={MAX_SPEED}
        step={0.25}
        format={(v) => `${v.toFixed(2)}×`}
        onChange={(v) => update({ speed: v })}
      />
      <div className="mt-3 flex items-center justify-between">
        <span className="flex items-center gap-1.5">
          Trails drawn {/* the guide's trail entries are left out for a species that lays no food trail (ja-rf5.11): no link to nowhere */}
          {game.colonies[0]!.ph.has("food") && <Help to={{ tab: "guide", id: "food-trail" }} label="trails" />}
        </span>
        <Segmented
          label="trails drawn"
          className="text-sm"
          options={[
            {
              key: "food",
              label: "to food",
              on: controls.showFoodTrail,
              onPick: () => update({ showFoodTrail: !controls.showFoodTrail }),
              title: "Laid by ants carrying food home: it leads to food",
            },
            {
              key: "home",
              label: "to home",
              on: controls.showHomeTrail,
              onPick: () => update({ showHomeTrail: !controls.showHomeTrail }),
              title: "Laid by ants walking out: it leads home",
            },
          ]}
        />
      </div>
    </Card>
  );
}

/** For experiments, not play: the fungus's menu, and each colony's doctrine. */
export function Lab({ game, controls, update }: Props) {
  const jev = useJevSession();
  const lock = useJev((s) => s.lock);
  const doctrines = useJev((s) => s.doctrines);
  const stats = useStats(wholeStats);
  // A re-ask costs the game's species' own questions (ja-fnd.5.12, review of #132 S2): its words and fields, not the generic ant's.
  const perSituation = game.params.species.lanes.mode?.schema
    ? tokensPerQuestion("mode", DOCTRINES[0]!.text, game.params.species.lanes.mode)
    : TOKENS_PER_SITUATION;
  const retune = stats ? stats.situationsSeen * perSituation : 0;
  const [showDoctrines, setShowDoctrines] = useState(false);
  // Why the last lab founding beyond an end founded nothing (one world: no room within the radius), until the next try.
  // Kept with a token for its game: a new game (another world, a restart, a load) shows no note, the last one being about
  // the old line (a token, not the game, so an old game is not kept alive by this state).
  const gameToken = useMemo(() => ({ game: game.map.seed }), [game]);
  const [note, setNote] = useState<{ token: object; text: string | null } | null>(null);
  const foundNote = note && note.token === gameToken ? note.text : null;
  const setFoundNote = (text: string | null) => setNote({ token: gameToken, text });
  const locked = lock !== null;
  return (
    <Card label="levers" title="Levers" wide>
      <p className="mt-1 text-xs text-fg-3">
        For experiments rather than play: in the game the fungus lands by a nest and spreads through its hosts, and a colony's doctrine is
        its nature.
      </p>
      <div className="mt-3 grid gap-4 lg:grid-cols-2">
        <div aria-label="fungus menu">
          <span className="flex items-center gap-1.5">
            Levers the fungus may pull <Help to={{ tab: "policy", id: "fungus" }} label="the fungus's policy" />
          </span>
          <LeverChips game={game} menu={controls.menu} locked={locked} lock={lock} onChange={(menu) => update({ menu })} />
          <label className="mt-2 flex items-center justify-between text-xs">
            <span>Local rule: groomed hosts hide (show a quarter)</span>
            <input type="checkbox" checked={controls.hide} disabled={locked} onChange={(e) => update({ hide: e.target.checked })} />
          </label>
          <label className="mt-1 flex items-center justify-between text-xs">
            <span>Local rule: cull hosts fighting foreigners</span>
            <input type="checkbox" checked={controls.cull} disabled={locked} onChange={(e) => update({ cull: e.target.checked })} />
          </label>
        </div>
        <div aria-label="colonies">
          <span className="flex items-center gap-1.5">
            Colony doctrines <Help to={{ tab: "policy", id: "mode" }} label="the ants' policy" />
          </span>
          {!showDoctrines ? (
            <button
              type="button"
              className="mt-2 rounded-md border border-dashed border-line px-2 py-1 text-xs text-fg-3 hover:bg-raised"
              onClick={() => setShowDoctrines(true)}
            >
              Show the colonies' doctrines (lab: in the game they stay closed until you reach a queen)
            </button>
          ) : (
            doctrines.slice(0, stats ? stats.sides.length : 1).map((d, k) => (
              <div key={k} className="mt-2">
                <div className="flex items-center justify-between">
                  <span className={colonyTone(k)}>{colonyName(k)}</span>
                  <PresetPicker
                    label={`${colonyName(k)} doctrine presets`}
                    presets={DOCTRINES}
                    active={(p) => d.id === p.id}
                    disabled={locked}
                    onPick={(p) => jev.setDoctrine(k, { id: p.id, text: p.text })}
                  />
                </div>
                <WordsBox
                  label={`${colonyName(k)} doctrine`}
                  className="mt-1 w-full px-2 py-1.5 text-xs"
                  rows={3}
                  value={d.text}
                  disabled={locked}
                  onDraft={(text) => jev.draftDoctrine(k, { id: "custom", text })}
                  onCommit={(text) => jev.setDoctrine(k, { id: d.id, text })}
                />
              </div>
            ))
          )}
          <p className="mt-1 text-xs text-fg-3">
            A new doctrine re-asks the situations a colony meets: about {stats ? stats.situationsSeen : "—"} so far, ≈{" "}
            {retune.toLocaleString()} tokens ≈ {usd(retune * USD_PER_INPUT_TOKEN)}. One used before is free.
          </p>
        </div>
      </div>
      <div className="mt-4" aria-label="how ants choose">
        <span className="flex items-center gap-1.5">
          How ants choose <Help to={{ tab: "policy", id: "mode" }} label="the ants' policy" />
        </span>
        <p className="mt-1 text-xs text-fg-3">
          Jev answers each situation with a probability for every mode, and each ant draws its own. Temperature 1 draws as Jev gave them;
          lower leans toward Jev's top choice (0: always it, every ant alike); higher evens them out. Local-rule ants never draw.
        </p>
        <div className="mt-2 grid gap-x-6 sm:grid-cols-2">
          <div>
            <Slider
              label="Draw temperature"
              value={controls.sampleTemp}
              min={0}
              max={2}
              step={0.1}
              format={(v) => (v === 0 ? "0 · Jev's choice" : v.toFixed(1))}
              onChange={(sampleTemp) => update({ sampleTemp })}
            />
          </div>
          <div>
            <Slider
              label="Draw again after"
              value={controls.reroll}
              min={0}
              max={30}
              step={1}
              format={(v) => (v === 0 ? "a new situation" : `${v} s`)}
              onChange={(reroll) => update({ reroll })}
            />
          </div>
        </div>
        <label className="mt-3 flex items-center justify-between text-xs">
          <span>Steering weights: explorers and followers ask how tightly to search and whether to go back to their last find</span>
          <input type="checkbox" checked={controls.steerLane} onChange={(e) => update({ steerLane: e.target.checked })} />
        </label>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
        {/* A colony may be founded only beyond an end of the line (docs/one-world.md §3). */}
        {(["start", "end"] as const).map((end) => (
          <button
            key={end}
            type="button"
            className="rounded-md border border-line px-2 py-1 hover:bg-raised"
            onClick={() => setFoundNote(foundBeyondEnd(game, end))}
            title="A new colony of 30 ants, kin of the first (its odour), a flight past this end of the line, where the founding rule allows"
          >
            Found beyond {endNest(game, end)}
          </button>
        ))}
        <span className="text-fg-3">{game.colonies.length} colonies. In the game a colony is founded by a new queen (ja-lo8.9).</span>
        {foundNote && <span className="text-warn">{foundNote}</span>}
      </div>
      {locked && <p className="mt-3 text-xs text-warn">{lock}</p>}
    </Card>
  );
}

/** Saved games: the autosave and the player's slots, each with Load; Save to a slot. */
export function SavedGames({ saves, onLoad, controls }: Props) {
  const slots = Array.from({ length: SLOTS }, (_, k) => k);
  return (
    <Card label="saved games" title="Saved games">
      <p className="mt-1 text-xs text-fg-3">
        The game saves itself every minute and when you leave the tab (the autosave). Continue on the start screen opens the newest.
      </p>
      <ul className="mt-2 flex flex-col gap-1.5">
        {slots.map((slot) => {
          const r = saves.list.find((x) => x.slot === slot);
          return (
            <li key={slot} className="flex items-center gap-2 text-xs">
              <span className="min-w-0 flex-1 truncate">
                {r ? describe(r) : slot === AUTOSAVE ? "Autosave · empty" : `Slot ${slot} · empty`}
                {r && !readable(r) ? <span className="text-warn"> · from an older version, can't be loaded</span> : null}
              </span>
              {slot !== AUTOSAVE && (
                <button
                  type="button"
                  className="rounded-md border border-line px-2 py-1 hover:bg-raised disabled:opacity-50"
                  disabled={!controls.started}
                  onClick={() => void saves.save(slot)}
                >
                  Save here
                </button>
              )}
              <button
                type="button"
                className="rounded-md border border-line px-2 py-1 hover:bg-raised disabled:opacity-50"
                disabled={!r || !readable(r)}
                onClick={() => r && readable(r) && onLoad(r)}
              >
                Load
              </button>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

export function Debug() {
  const stats = useStats(wholeStats);
  const fps = useFps();
  return (
    <Card label="debug" title="Debug">
      <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 font-mono text-sm text-fg-2">
        <dt className="text-fg-3">food left</dt>
        <dd className="text-right">{stats ? Math.round(stats.foodLeft).toLocaleString() : "—"}</dd>
        <dt className="text-fg-3">sim time</dt>
        <dd className="text-right">{stats ? `${stats.time.toFixed(1)}s` : "—"}</dd>
        <dt className="text-fg-3">fps</dt>
        <dd className="text-right">{fps}</dd>
      </dl>
    </Card>
  );
}

/** The newest journal events, newest first; it reads the journal again when it has written more, on the loop's stats ticks. */
export function JournalCard({ journal }: { journal: Journal }) {
  useGameRead(() => journal.written);
  const shown = journal.events.slice(-200).reverse();
  return (
    <Card label="journal" title="Journal" wide>
      <p className="mt-1 text-xs text-fg-3">
        ?log= {[...journal.filter.categories].join(", ")}
        {journal.filter.colony !== undefined && ` · colony ${journal.filter.colony}`}
        {journal.filter.ant !== undefined && ` · ant ${journal.filter.ant}`} · {journal.written.toLocaleString()} events (all of them in the
        console, at the debug level)
      </p>
      <pre className="mt-2 max-h-96 overflow-auto font-mono text-xs leading-5 text-fg-2">
        {shown.length ? shown.map(journalLine).join("\n") : "nothing yet"}
      </pre>
    </Card>
  );
}

function SideRow({ name, tone, s }: { name: string; tone: string; s: SideStats }) {
  return (
    <>
      <dt className={`pr-2 ${tone}`}>{name}</dt>
      <dd className="tabular-nums">
        {s.population} / {s.cap}
      </dd>
      <dd className="tabular-nums">{s.stored.toLocaleString()}</dd>
      <dd className="tabular-nums">{s.losses.toLocaleString()}</dd>
      <dd className="tabular-nums">{s.births.toLocaleString()}</dd>
      <dd
        className={`tabular-nums ${s.queen === "lost" ? "text-err" : ""}`}
        title="the queen, and brood: eggs / larvae / pupae. A colony whose queen is lost is orphaned: no more eggs; its workers age out. Brood killed by the fungus (the queen and brood lever) is counted after a †."
      >
        {s.queen === null
          ? "–"
          : `${s.queen === "lost" ? "orphaned" : "queen"} · ${s.brood.join(" / ")}${s.broodKilled ? ` † ${s.broodKilled}` : ""}`}
      </dd>
      <dd
        className="tabular-nums"
        title="soil cells dug / pellets of it brought out to the mound / pellets of it put back into unused space underground: dug = mound + filled, less pellets in jaws or lost with ants that died. After a +: pellets taken off the mound and put back underground, soil the mound count already holds."
      >
        {s.dug.toLocaleString()} / {s.mound.toLocaleString()} / {s.filled.toLocaleString()}
        {s.refilled > 0 ? ` +${s.refilled.toLocaleString()}` : ""}
      </dd>
      <dd>{s.stance}</dd>
    </>
  );
}

function Infection({ name, tone, s }: { name: string; tone: string; s: SideStats }) {
  return (
    <>
      <dt className={tone}>{name}</dt>
      <dd className="text-right text-spore tabular-nums">{Math.round(100 * s.infected)}%</dd>
      <dd className="text-right text-fg-2 tabular-nums">{s.resist.toFixed(2)}</dd>
    </>
  );
}

export function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col">
      <span className="text-[11px] tracking-wide text-fg-3 uppercase">{label}</span>
      <span className="font-mono text-sm text-fg tabular-nums">{value}</span>
    </div>
  );
}

/** One chip per lever, on or off the fungus's menu: perception, emission, and the lethal ones (off to start). */
export function LeverChips({
  game,
  menu,
  locked,
  lock,
  onChange,
}: {
  game: Game;
  menu: readonly string[];
  locked: boolean;
  lock: string | null;
  onChange: (menu: string[]) => void;
}) {
  // Levers on channels the game's species lacks have no scent to bend (ja-fnd.5.11): greyed, and their tip says why (ja-fnd.5.12); an
  // invite lever (rouse) is inert where the species' finders invite no one (ja-rf5.18).
  const first = game.colonies[0]!.params;
  const inert = new Set(inertLevers(first.channelSet, first.invitePace > 0, game.fungus.queenTurnover));
  // What the fungus has kept and whether it has a nest change with play, outside the stats.
  const reach = useGameRead(() => game.fungus.evolution?.reach() ?? null, sameRecord);
  const hasNest = useGameRead(() => game.fungus.hasNest);
  return (
    <div className="mt-1 flex flex-col gap-1 text-xs">
      {LEVER_KINDS.map((kind) => (
        <div key={kind} className="flex flex-wrap items-center gap-1">
          <span className="w-16 text-fg-3">{LEVER_KIND[kind].row}</span>
          {/* the nest's levers (floor marks, crown) only where there is a nest */}
          {LEVERS.filter((v) => v.kind === kind && (hasNest || !NEST_ONLY.has(v.id))).map((v) => {
            const on = menu.includes(v.id);
            const lethal = LETHAL.has(v.id);
            // In the game a lethal lever on the menu does nothing until its upgrade is kept (ja-lo8.16).
            const heldOff = lethal && reach?.[v.id] === 0;
            const nothing = inert.has(v.id);
            return (
              <button
                key={v.id}
                type="button"
                aria-pressed={on}
                disabled={locked}
                className={`rounded-md border px-2 py-0.5 font-mono ${nothing ? "line-through" : ""} disabled:cursor-not-allowed disabled:opacity-60 ${on ? LEVER_KIND[v.kind].chipOn : "border-line text-fg-3 hover:bg-raised"}`}
                title={
                  locked
                    ? (lock ?? undefined)
                    : nothing
                      ? v.invite
                        ? `${v.blurb}. Nothing to bend: this species' finders invite no one out.`
                        : v.id === "queenOdour"
                          ? `${v.blurb}. Not for this species: no one has seen its workers kill their own queen (the invasive garden ant, by analogy with the Argentine ant, is the one that has it).`
                          : `${v.blurb}. Nothing to bend: this species lays and reads none of its scent.`
                      : heldOff
                        ? `${v.blurb}. Held off until your fungus keeps the ${upgradeFor(v.id)?.name ?? ""} upgrade (Mutations).`
                        : v.blurb
                }
                onClick={() => onChange(on ? menu.filter((id) => id !== v.id) : [...menu, v.id])}
              >
                {v.name}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}

/** One world: the name of the colony whose hole is the line's `end` (V₀ or the last), or "the empty hole" when none lives there. */
function endNest(game: Game, end: "start" | "end"): string {
  const holes = game.world!.line.holes;
  const v = end === "start" ? holes[0]! : holes[holes.length - 1]!;
  const k = game.colonies.findIndex((c) => {
    const h = c.holeCells[c.params.nest];
    return h !== undefined && h.px === v.x && h.py === v.y;
  });
  return k >= 0 ? colonyName(k) : "the empty hole";
}

/**
 * One world's lab founding (Game.tryFoundBeyond): no room beyond that end within the radius leaves the game as it was.
 * Returns what the lab says: null when a colony was founded, else why not (the engine's reason, NO_ROOM).
 */
function foundBeyondEnd(game: Game, end: "start" | "end"): string | null {
  const name = endNest(game, end);
  const r = game.tryFoundBeyond(end);
  return r.ok ? null : `Nothing founded beyond ${name}: ${r.reason}.`;
}
