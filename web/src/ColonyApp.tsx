import {
  CURTAIN,
  curtainLayerOf,
  PLANE,
  UPGRADES,
  type Pool,
  type Site,
  type FeverKind,
  type Upgrade,
  LETHAL_LEVERS,
  canKeep,
  keptLevels,
  nextCost,
  poolOf,
  price,
  MET,
  type Game,
  AIMS,
  GENERIC_ANT,
  INFECTED,
  type ColonyParams,
} from "./colony/index.ts";
import { PerformancePanel } from "./ui/PerformancePanel.tsx";
import { profileFromUrl } from "./ui/pageProfile.ts";
import BuilderTray, { ToolDemo } from "./ui/BuilderTray.tsx";
import { sunChip } from "./ui/sun.ts";
import type { GameLoop } from "./ui/gameLoop.ts";
import { SessionContext, useLoop, useLoopStats, useStats } from "./ui/session.ts";
import { chapterNameOf, evolutionOf, hasHost, outcomeOf, simTime, slowPace, wholeStats } from "./ui/statSelect.ts";
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentProps } from "react";
import AntCard from "./ui/AntCard.tsx";
import { lastWalkNotice, lastWalkState, loadSite, saveSite } from "./ui/lastWalk.ts";
import { feverNotice, feverState, loadFeverKind, saveFeverKind } from "./ui/fever.ts";
import ColonyField, { type FieldApi } from "./ui/ColonyField.tsx";
import { BareCards, SavedGames, type LabProps } from "./ui/LabCards.tsx";
import LabBench from "./ui/LabBench.tsx";
import { History, sampleOf } from "./ui/history.ts";
import { Drawer, FLOAT, Icon, IconButton, SectionHead } from "./ui/kit.tsx";
import { canFollow, type Followed } from "./ui/follow.ts";
import type { KnownColonies } from "./ui/fog/known.ts";
import { asOf, endingKnown, knownCodexStats, knowsAll, knownSides } from "./ui/fog/knownView.ts";
import type { SideStats } from "./ui/stats.ts";
import { Bar } from "./ui/widgets.tsx";
import { PresetPicker, WordsBox } from "./ui/PolicyEditor.tsx";
import Segmented from "./ui/Segmented.tsx";
import { clampLine, MAX_SPEED, viewShowing, useColony, type ColonyStats, type EvolutionStats, type View } from "./ui/useColony.ts";
import StartScreen from "./ui/StartScreen.tsx";
import TutorialCard from "./ui/Tutorial.tsx";
import AimBar from "./ui/AimBar.tsx";
import { fogFromUrl, saveFog, sensedFor } from "./ui/fog/sources.ts";
import type { SensedMap } from "./ui/fungusSight.ts";
import { firstGame, skipTutorial, useTutorial } from "./ui/useTutorial.ts";
import {
  AUTOSAVE,
  AUTOSAVE_MS,
  browserSaves,
  describe,
  newestReadable,
  readable,
  record,
  type GameSettings,
  type PlayerState,
  type SaveRecord,
} from "./ui/saves.ts";
import { colonyName, colonyTone } from "./ui/names.ts";
import { passphrase } from "./ui/backend.ts";
import PassNote from "./ui/PassNote.tsx";
import MenuDrawer from "./ui/MenuDrawer.tsx";
import { useTheme } from "./ui/theme.ts";
import Tip from "./ui/Tip.tsx";
import UpgradeTree from "./ui/UpgradeTree.tsx";
import { useWideTree } from "./ui/upgradeBranches.ts";
import { ANTS_TIP, BODY_TIP, FREE_TIP, MUTATION_TIP } from "./ui/upgradeText.ts";
import { recheckBackend, useBackend } from "./ui/useBackend.ts";
import { useColonyJev } from "./ui/useColonyJev.ts";
import { JevContext, useJev, useJevSession } from "./ui/jevContext.tsx";
import LearnDrawer from "./ui/LearnDrawer.tsx";
import Help from "./ui/Help.tsx";
import { GUIDE } from "./ui/guide.ts";
import { MOD_K } from "./ui/keys.ts";
import { useKeys } from "./ui/useKeys.ts";
import { paletteCommands as buildPaletteCommands } from "./ui/paletteCommands.ts";
import LensLayer from "./ui/LensLayer.tsx";
import { clock } from "./ui/clock.ts";
import Specimens from "./ui/Specimens.tsx";
import { sameAnt, unpin } from "./ui/specimens.ts";
import { useSpecimens } from "./ui/useSpecimens.ts";
import { newNews, useCodex, useCodexWatch } from "./ui/useCodex.ts";
import { clearProbe, offerProbe } from "./ui/lensStore.ts";
import Palette, { type Runnable } from "./ui/Palette.tsx";
import Shortcuts from "./ui/Shortcuts.tsx";
import { openLearn } from "./ui/learn.ts";
import { openLab, toggleLab, useLab } from "./ui/labStore.ts";
import { type GuideNotices, MutationNotice } from "./ui/codex.ts";
import { chapterToast, FurthestChapter, goalWords, readGoal, type SeenStep } from "./ui/goal.ts";
import { eraInfo, nextEraLine, WORDS_CLOSED } from "./ui/profile.ts";
import { useEra, useWordsOpen } from "./ui/useProfile.ts";
import Toasts from "./ui/Toasts.tsx";
import Notices from "./ui/Notices.tsx";
import { type NoticeLevel, pushToast, setNoticeLevel, toastPlace, useNoticeLevel } from "./ui/toasts.ts";
import { useBuilder } from "./ui/useBuilder.ts";
import QueenPen from "./ui/QueenPen.tsx";
import { useFlight } from "./ui/useFlight.ts";
import { installDevHook } from "./dev/hook.ts";

// The game's main screen (ja-lo8.2; laid out by PRD §69): the map fills the screen; a HUD over its top (play, speed, view,
// clock, the goal); a rail of drawers at its left (the fungus, its aim and the colonies it knows, mutations, saves, the Codex,
// settings; a tab bar on a phone); the followed ant or the queen's pen in an inspector at its right. The fungus is the
// player: you shape its policy in words (its aim); Jev reads them and decides what the fungus does in each host it
// lives in. Each colony's doctrine is its nature, out of the player's reach (docs/new-queens.md). The lab and the full
// numbers are Lab mode's (the key l, the palette, the Menu): a workbench under the map (PRD §69.7).

/** The drawers the rail opens. */
type DrawerId = "fungus" | "evolve" | "menu";

/** The speeds the HUD offers (4× is the game's default; PRD §50); the Lab's World tab has the slider for the rest. */
const SPEEDS = [1, 2, 4, MAX_SPEED] as const;

/** `?profile=1`: the ten-second performance capture (ui/PerformancePanel.tsx, ja-xsqv.1). */
const PROFILE = profileFromUrl();

export default function ColonyApp() {
  const colony = useColony();
  const { game, journal } = colony;
  // The Jev session (ui/useColonyJev.ts, jevSession.ts): built here, above the page, and given to it through a context, so each component reads its
  // own slice of it (ui/jevContext.tsx) and nothing here draws again when the lock or the aim changes.
  const jevSession = useColonyJev(game.colonies, game.fungus, useBackend(), journal, game.params.species, (k) => game.speciesOf(k));
  // The loop reaches the components below through a context, so each reads its own slice of the stats (ui/session.ts).
  return (
    <SessionContext.Provider value={colony.loop}>
      <JevContext.Provider value={jevSession}>
        <Page colony={colony} />
      </JevContext.Provider>
    </SessionContext.Provider>
  );
}

/** The queen's pen on her mother's doctrine: read here, so the page does not draw again as the doctrines change. */
function MotherPen(props: Omit<ComponentProps<typeof QueenPen>, "doctrine">) {
  const doctrines = useJev((s) => s.doctrines);
  return <QueenPen {...props} doctrine={doctrines[props.flight.mother] ?? doctrines[0]!} />;
}

function Page({ colony }: { colony: ReturnType<typeof useColony> }) {
  const { game, loop, controls, update, onFrame, restart, newWorld, start, loadSave, settings, evolve, journal, step } = colony;
  const backend = useBackend();
  // The page reads no Jev value that changes as the player types: the session for its commands and call-time reads (a save, the pen), and the two
  // values that change rarely (the lock and the run's phase) for the notices. The leaves take theirs from the context (ui/jevContext.tsx).
  const jev = useJevSession();
  const jevLock = useJev((s) => s.lock);
  const jevPhase = useJev((s) => s.phase);
  // Lab mode (PRD §69.7–69.8): the map shares the screen with a workbench of the game's history, policy, numbers, levers
  // and steps. Open at a tab, from the Lab store (a "?" on the policy opens it too).
  const lab = useLab() !== null;
  const theme = useTheme();
  const noticeLevel = useNoticeLevel();
  // One drawer open at a time, beside the map (PRD §69).
  const [drawer, setDrawer] = useState<DrawerId | null>(null);
  // Where a host taken for its last walk goes (ui/lastWalk.ts): kept per browser.
  const [walkSite, setWalkSite] = useState<Site>(loadSite);
  // Which sense a fever bends (ui/fever.ts): kept per browser.
  const [feverKind, setFeverKind] = useState<FeverKind>(loadFeverKind);
  const wideTree = useWideTree();
  const toggle = useCallback((d: DrawerId) => setDrawer((cur) => (cur === d ? null : d)), []);
  const closeDrawer = useCallback(() => setDrawer(null), []);
  // The followed ant belongs to the game it was picked in: a new game has new ants, so nothing is followed.
  // Keyed by a token per game rather than the game itself, so an old game is not kept alive by this state.
  const gameToken = useMemo(() => ({ game: game.map.seed }), [game]);
  const [follow, setFollow] = useState<{ token: object; f: Followed } | null>(null);
  const followed = follow && follow.token === gameToken ? follow.f : null;
  const setFollowed = useCallback((f: Followed | null) => setFollow(f ? { token: gameToken, f } : null), [gameToken]);
  // What the fungus's hosts (and, under the fog, its body) have sensed (ui/fungusSight.ts).
  const sensed = useMemo(() => sensedFor(game, fogFromUrl()), [game]);
  // Specimens (PRD §69.5): up to three pinned ants, compared in the inspector; like the follow, they belong to their game (ui/useSpecimens.ts).
  const { specimens, setSpecimens, togglePin } = useSpecimens(
    game,
    gameToken,
    useCallback(() => sensed.knowledge, [sensed]),
  );
  // The dev hook reads the follow as it is now (the e2e's carried-follow check), not as it was when the hook was set.
  const followedNow = useRef<Followed | null>(followed);
  useEffect(() => {
    followedNow.current = followed;
  }, [followed]);
  // The Lab's history (PRD §69.7): the game sampled once a game second from its start, whether or not the Lab is open.
  // eslint-disable-next-line react-hooks/exhaustive-deps -- a fresh history for each game: `game` is the key, not an input
  const history = useMemo(() => new History(), [game]);
  useEffect(
    () =>
      onFrame(() =>
        history.offer(game.time, () =>
          sampleOf(game.time, game.colonies, game.fungus, game.unity().gap, Math.floor(game.fungus.evolution?.mutations ?? 0)),
        ),
      ),
    [onFrame, game, history],
  );
  // The Codex (PRD §69.4): guide entries open as the game first shows what they are about; the rail's Codex says how many are new.
  // The Codex counts the deaths and the odours of the colonies the fungus knows (docs/fog-of-war.md §5.3).
  // What tells the player something (the Codex unlocks, a flight's notice, an ending) reads what the fungus has sensed, `fogMemory()`, not `sensed.known`: that reads
  // null while the Lab or the builder is open, and the unlock a Lab open made would be kept for good (review of #459, S1).
  const codexStats = useCallback(() => knownCodexStats(loop.stats(), sensed.fogMemory().known), [loop, sensed]);
  // The page's news toasts for this game: the field guide's and the mutation line come as one (GuideNotices, PRD §94).
  const news = useMemo(() => newNews(game), [game]);
  useCodexWatch(game, onFrame, codexStats, news);
  const codex = useCodex();
  // One world's two views (docs/one-world.md §5): a camera switch, the key `v` too (the page's key handler, below).
  const oneWorld = game.world;
  // The layer shown: the plane, or the curtain of the line chosen (clamped: a new world may have fewer lines).
  const belowLayer = oneWorld ? curtainLayerOf(clampLine(controls.line, oneWorld.lines.length)) : CURTAIN;
  const setView = useCallback((view: View) => update({ view }), [update]);
  // The views linked (one-world §5, U5.2): the field's cameras, a click across, and an ant followed through a hole.
  const field = useRef<FieldApi | null>(null);
  /** Show `view` (PLANE or CURTAIN) centred on (x, y) there; `close`: near enough to see the place (a linked click). */
  const showAt = useCallback(
    (view: number, x: number, y: number, close = false) => {
      field.current?.centreOn(view, x, y, { close });
      update(viewShowing(oneWorld, view));
    },
    [update, oneWorld],
  );
  // The first game's tutorial (ja-7x4, PRD §61). A card that points at a drawer's panel opens that drawer.
  const tut = useTutorial({ game, onFrame, update, setFollowed, showAt, sensed });
  // The species' own guide entry, if it has one (the HUD's sun chip links to it).
  const ownEntry = GUIDE.find((e) => e.species === game.params.species.id)?.id;
  const pointsAt = tut.card?.highlight;
  // The builder (docs/builder.md, PRD §73, ja-kjj8): a child's tools over the world, on or off at any point in a game (ui/useBuilder.ts).
  const {
    builder,
    traces,
    aphidsNow,
    building,
    crayon,
    setCrayon,
    paint,
    setPaint,
    crayonColours,
    toggleBuilding,
    undoBuild,
    picked,
    pickTool,
    tray,
    little,
    toggleLittle,
    smell,
    toggleSmell,
    demo,
    build,
  } = useBuilder({ game, view: controls.view, belowLayer, field, closeDrawer });
  // The fog is off while building (docs/fog-of-war.md §5.4, owner 2026-11-23); the page below reads it as it is set here.
  // The builder and the Lab are the screens that see everything (PRD §73, §94 D1): the fog lifts while either is open and comes back, as it was, when it closes.
  sensed.suspended = building || lab;
  useEffect(() => {
    if (pointsAt === "evolution") setDrawer("evolve");
    // From lg (1024 px) the aim is the bar under the map, outlined where it is; narrower it is in The fungus drawer, opened
    // for it (PRD §69.2; checked by hand at 1280 and 900 in the review of #189).
    else if (pointsAt === "aim" && !window.matchMedia("(min-width: 1024px)").matches) setDrawer("fungus");
  }, [pointsAt]);
  // What the fungus's hosts have sensed (PRD §65) is stamped here.
  // Sight follows the sim's steps, not the frames (docs/fog-of-war.md §4.1); one stamp at once too, so a paused or just-loaded game shows what its hosts sense now.
  useEffect(() => {
    sensed.stampGame(game);
    return loop.onStep(() => sensed.stampGame(game));
  }, [loop, game, sensed]);
  const onStart = useCallback(
    (seed: number, withTutorial: boolean, species?: string, ants?: number, mix?: string) => {
      start(seed, withTutorial, species, ants, mix);
      if (withTutorial) tut.run();
      // The tutorial is the generic ant's: only a generic start without it marks it done (review of #142, S1).
      else if ((species ?? GENERIC_ANT.id) === GENERIC_ANT.id) skipTutorial();
    },
    [start, tut],
  );
  // The start screen's "Build a world": a game with no tutorial, then the builder's tray once the game is under way (PRD §94 D3).
  const buildNext = useRef(false);
  const onBuild = useCallback(
    (seed: number, species: string, ants?: number) => {
      buildNext.current = true;
      onStart(seed, false, species, ants);
    },
    [onStart],
  );
  const quietedFrom = useRef<NoticeLevel | null>(null);
  useEffect(() => {
    if (building || quietedFrom.current === null) return;
    // Only if the player has not chosen another level meanwhile.
    if (noticeLevel === "bell") setNoticeLevel(quietedFrom.current);
    quietedFrom.current = null;
  }, [building, noticeLevel]);
  useEffect(() => {
    if (!controls.started || !buildNext.current) return;
    // Defensive: `started` turns true once per page today, so a later start cannot find the ref set; reset first so it never reopens the tray.
    buildNext.current = false;
    // A game started from the builder is a child's: normal speed, and the notices only in the bell (owner, 2026-11-29).
    update({ speed: 1 });
    // Bell only lasts while building: leaving the builder gives back the level the player had (owner, review of #468 D1).
    quietedFrom.current = noticeLevel;
    setNoticeLevel("bell");
    toggleBuilding();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [controls.started]);
  const onLink = useCallback((view: number, x: number, y: number) => showAt(view, x, y, true), [showAt]);
  /** A followed ant that goes through a hole takes the camera with it, to the other view (always: owner, 2026-11-12). */
  const onCross = useCallback(
    (view: number, x: number, y: number) => {
      field.current?.centreOn(view, x, y, { keepFollow: true });
      update(viewShowing(oneWorld, view));
    },
    [update, oneWorld],
  );
  /** Under the fog a followed ant that walks out of every observer's sight is lost: the follow ends and the player is told. */
  const onLostSight = useCallback((f: Followed) => pushToast(`Lost sight of ant #${f.i}: no host of yours is near it now.`, "info"), []);
  /** Follow ant f, the camera taken to whichever view it is in. */
  const goTo = useCallback(
    (f: Followed) => {
      const c = game.colonies[f.k];
      if (!c) return;
      // Under the fog an ant nobody senses cannot be jumped to (it would show where it is): it is lost sight of, whichever route asked.
      if (!canFollow(sensed.knowledge, game.colonies, f)) return onLostSight(f);
      if (oneWorld) showAt(c.layer[f.i]!, c.x[f.i]!, c.y[f.i]!);
      setFollowed(f);
    },
    [game, oneWorld, showAt, setFollowed, sensed, onLostSight],
  );
  /** Follow the next host of yours (the key f): each press the next infected ant, in whichever view it is. */
  const hostTurn = useRef(0);
  const followHost = useCallback(() => {
    const hosts: Followed[] = [];
    game.colonies.forEach((c, k) => {
      for (let i = 0; i < c.n; i++) if (c.alive[i] && c.load[i]! >= INFECTED) hosts.push({ k, i, gen: c.gen[i]! });
    });
    if (!hosts.length) {
      pushToast("No host yet: the fungus is in no ant.", "info");
      return;
    }
    goTo(hosts[hostTurn.current++ % hosts.length]!);
  }, [game, goTo]);
  // S2b (PRD §69.3): the command palette, the shortcuts sheet and the lens, and the keys that open them (ui/useKeys.ts).
  const { palette, setPalette, sheet, setSheet, lensOn, toggleLens } = useKeys({
    playing: controls.playing,
    view: controls.view,
    speeds: SPEEDS,
    update,
    oneWorld: !!oneWorld,
    setView,
    followHost,
  });
  const games = useSaves(
    game,
    sensed,
    settings,
    () => {
      const { aim, doctrines } = jev.snapshot();
      return { aim, doctrines: [...doctrines], menu: controls.menu, hide: controls.hide, cull: controls.cull };
    },
    loop.stats,
    controls.started,
  );
  const continueFrom = useCallback(
    (r: SaveRecord) => {
      if (!readable(r)) {
        pushToast(`That save is from another version of the game and can't be loaded: ${describe(r)}.`, "warn");
        return;
      }
      loadSave(r);
      jev.restore(r.player.aim, r.player.doctrines);
      update({ menu: r.player.menu, hide: r.player.hide, cull: r.player.cull });
      pushToast(`Back where you were: ${describe(r)}.`, "good");
    },
    [loadSave, jev, update],
  );
  // A new queen has flown (ja-lo8.9): the game is paused for her; the pen, or her mother's doctrine at once (ui/useFlight.ts).
  const { flight, gate, circle, pen, penCard, foundHers, onFly, onWords, openDevPen } = useFlight({
    game,
    loop,
    jev,
    update,
    setFollowed,
    setView,
    field,
    oneWorld,
    known: sensed.fogMemory().known,
  });
  // The dev hook (dev/hook.ts): the game and the page's views on window, for the Playwright guard. Dev builds only, not in the Pages build.
  useEffect(() => {
    if (!(import.meta as { env?: { DEV?: boolean } }).env?.DEV) return;
    installDevHook({
      game,
      settings,
      notify: (text, tone) => pushToast(text, tone),
      traces,
      view: controls.view,
      line: controls.line,
      followed: followedNow,
      setFollowed,
      sensed,
      field,
      openPen: openDevPen,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game, controls.view, controls.line, setFollowed, sensed, traces]);
  // The page (PRD §69, ja-mvo9.1): the map fills the screen; a HUD over its top; a rail of drawers at its left (a tab bar
  // on a phone); the followed ant in an inspector at its right (a sheet on a phone).
  const labProps: LabProps = {
    game,
    controls,
    update,
    restart,
    newWorld,
    journal,
    saves: games,
    onLoad: (r) => (continueFrom(r), setDrawer(null)),
  };
  // A mutation the fungus can keep: the rail's badge (the page draws again only when that changes) and a notice (useNotices).
  const affordable = useLoopStats(loop, (s) => affordableIn(s, controls.menu));
  useNotices(loop, affordable, jevLock, jevPhase, sensed.fogMemory().known, news);
  const shownLayer = oneWorld ? (controls.view === "above" ? PLANE : belowLayer) : -1;
  // The palette's commands (ui/paletteCommands.ts; commands.ts ranks them): built only while the palette is open (review of #196, N3).
  const paletteCommands = (): Runnable[] =>
    buildPaletteCommands({
      game,
      controls,
      speeds: SPEEDS,
      oneWorld: !!oneWorld,
      lab,
      lensOn,
      noticeLevel,
      theme,
      field,
      update,
      setView,
      setDrawer,
      toggleBuilding,
      followHost,
      toggleLab,
      toggleLens,
      openSheet: () => setSheet(true),
      known: sensed.known,
    });
  return (
    <main className="fixed inset-0 overflow-hidden bg-ground text-fg">
      {PROFILE && (
        <PerformancePanel
          loop={loop}
          game={game}
          playing={controls.playing}
          scene={{
            speed: controls.speed,
            seed: settings.seed,
            antsPerColony: settings.antCount,
            world: controls.world,
            view: controls.view,
            dpr: window.devicePixelRatio,
            viewport: `${window.innerWidth}×${window.innerHeight}`,
          }}
        />
      )}
      {/* The stage: the map and all over it. In Lab mode it gives the workbench the bottom of the screen (PRD §69.7). */}
      <div className={`absolute inset-x-0 top-0 ${lab ? "bottom-[42dvh]" : "bottom-0"}`}>
        <div className="absolute inset-0">
          <ColonyField
            colonies={game.colonies}
            fungus={game.fungus}
            sensed={sensed}
            onFrame={onFrame}
            showFoodTrail={controls.showFoodTrail}
            showHomeTrail={controls.showHomeTrail}
            followed={followed}
            onFollow={setFollowed}
            onChamber={(k, id) => openLearn({ tab: "nest", id: `chamber-${k}-${id}` })}
            world={oneWorld}
            view={controls.view === "above" ? PLANE : belowLayer}
            onLink={onLink}
            onCorpse={(layer, x, y) => {
              const ok = game.fungus.open(layer, x, y);
              pushToast(ok ? "The corpse opens: its spores come out." : "Not now: wait a moment between openings.", ok ? "good" : "info");
            }}
            onCross={onCross}
            onLostSight={onLostSight}
            apiRef={field}
            specimens={specimens}
            pen={pen}
            lens={lensOn}
            onProbe={offerProbe}
            toolsAt={building ? "top-3 left-3" : "top-[7.25rem] left-1/2 -translate-x-1/2 items-center sm:top-[4.5rem]"}
            build={build}
            traces={traces}
            aphids={aphidsNow}
          />
          {demo && <ToolDemo key={demo.at} tool={demo.tool} />}
        </div>

        {/* The HUD: time and the goal, over the map's top edge. While building only the bell stays: no clock, speed or goal (owner, 2026-11-29). */}
        <div className="pointer-events-none absolute inset-x-3 top-3 z-10 flex flex-wrap items-stretch gap-2">
          {(!building || oneWorld || lensOn) && (
            <div className={`pointer-events-auto flex items-center gap-1 px-1.5 py-1 ${FLOAT}`} aria-label="game bar">
              {/* Space and a queen's flight can pause the game; with no bar while building, a paused game shows its Play (review of #468, S1). */}
              {building && !controls.playing && <IconButton icon="play" label="Play" onClick={() => update({ playing: true })} />}
              {!building && (
                <>
                  <span className="hidden items-center gap-1.5 pr-2 pl-1.5 text-[15px] font-semibold tracking-tight md:flex">
                    <Icon name="fungus" className="size-5 text-spore" />
                    Jev Ants
                  </span>
                  <IconButton
                    icon={controls.playing ? "pause" : "play"}
                    label={controls.playing ? "Pause" : "Play"}
                    onClick={() => update({ playing: !controls.playing })}
                  />
                  <Segmented
                    label="speed"
                    options={SPEEDS.map((v) => ({
                      key: String(v),
                      label: `${v}×`,
                      on: controls.speed === v,
                      onPick: () => update({ speed: v }),
                      className: "max-sm:px-1.5 max-sm:text-[13px]",
                    }))}
                  />
                </>
              )}
              {oneWorld && (
                <Segmented
                  label="view"
                  className="ml-1"
                  options={(["above", "below"] as const).map((v) => ({
                    key: v,
                    label: (
                      <>
                        <Icon name={v} className="size-5" />
                        <span className="max-sm:sr-only">{v}</span>
                      </>
                    ),
                    on: controls.view === v,
                    onPick: () => setView(v),
                    className: "flex items-center justify-center gap-1 max-sm:px-1.5",
                    title:
                      v === "above"
                        ? "The surface from above: foraging, trails, the mound and the line through the holes (v)"
                        : "Underground: the curtain under the line, unrolled, with every nest (v)",
                  }))}
                />
              )}
              {/* The lens button is the lens's off switch: while building it shows only if the lens was left on. */}
              {(!building || lensOn) && (
                <IconButton
                  icon="lens"
                  label="Lens: say what is under the pointer (i)"
                  active={lensOn}
                  onClick={toggleLens}
                  className="ml-1"
                />
              )}
              {!building && (
                <>
                  <IconButton icon="search" label={`Commands (${MOD_K})`} onClick={() => setPalette(true)} className="max-sm:hidden" />
                  <SimClock className="px-2 font-mono text-[13px] text-fg-2 tabular-nums max-sm:hidden" />
                  {/* Every world's day (ja-rf5.8, PRD §107): the sun as the ants see it, and the ground's heat for a species with body heat. */}
                  {game.colonies[0]!.params.heatDay > 0 && (
                    <>
                      <span
                        className="flex items-center gap-1 px-2 font-mono text-[13px] text-fg-2 tabular-nums max-sm:hidden"
                        aria-label="sun"
                        title={
                          game.colonies[0]!.params.heatBody
                            ? "The sun as the desert ants see it (out under a high sun, in when it is low or down), and the ground's heat"
                            : `The sun as the ants see it: a day is ${Math.round(game.colonies[0]!.params.heatDay / 60)} minutes, the last ${Math.round((game.colonies[0]!.params.heatNight * game.colonies[0]!.params.heatDay) / 60)} of them night`
                        }
                      >
                        <Sun params={game.colonies[0]!.params} />
                        {/* Only where the species has its own guide entry (review of #194, N2). */}
                        {ownEntry && <Help to={{ tab: "guide", id: ownEntry }} label={game.params.species.name.toLowerCase()} />}
                      </span>
                      {/* On a phone, short (owner, review of #194 D1), and only for a species with body heat: the bar has no room for it in every world (PRD §107), where the night's wash on the map shows the day. */}
                      {game.colonies[0]!.params.heatBody && (
                        <span className="px-1.5 font-mono text-[12px] text-fg-2 tabular-nums sm:hidden" aria-label="sun, short">
                          <Sun params={game.colonies[0]!.params} short />
                        </span>
                      )}
                    </>
                  )}
                  <SlowBadge playing={controls.playing} speed={controls.speed} wide />
                </>
              )}
            </div>
          )}
          {/* The goal, and the bell at the top right: on a phone they share the second row. */}
          <div className={`flex min-w-0 items-stretch gap-2 ${building ? "ml-auto" : "basis-full sm:flex-1 sm:basis-0"}`}>
            {!building && (
              <div
                className={`pointer-events-auto flex min-w-0 flex-1 items-center px-3 py-2 text-[13px] text-fg-2 ${FLOAT}`}
                aria-label="goal"
              >
                <SimClock className="mr-2 font-mono text-fg-3 tabular-nums sm:hidden" />
                <SlowBadge playing={controls.playing} speed={controls.speed} />
                <EraChip />
                <GoalLine known={sensed.known} />
              </div>
            )}
            <Notices />
          </div>
        </div>

        {/* The rail: The fungus, Mutations, the Codex and the Menu (PRD §94 D3). A tab bar along the bottom on a phone. The builder's tray takes its place. */}
        {building && (
          <BuilderTray
            items={tray}
            picked={picked.key}
            little={little}
            smell={smell}
            canUndo={builder.canUndo}
            crayon={crayon}
            crayonColours={crayonColours}
            onCrayon={setCrayon}
            paint={paint}
            onPaint={setPaint}
            odours={game.colonies.map((c) => c.nestOdour)}
            onPick={pickTool}
            onUndo={undoBuild}
            onLittle={toggleLittle}
            onSmell={toggleSmell}
            onExit={toggleBuilding}
          />
        )}
        <nav
          aria-label="panels"
          hidden={building}
          className={`pointer-events-auto absolute inset-x-2 bottom-2 z-10 flex justify-around p-1 sm:inset-x-auto sm:top-[4.5rem] sm:bottom-auto sm:left-3 sm:max-h-[calc(100%-5.5rem)] sm:flex-col sm:gap-1 sm:overflow-y-auto sm:overscroll-contain ${FLOAT}`}
        >
          <IconButton icon="fungus" label="The fungus" text="Fungus" active={drawer === "fungus"} onClick={() => toggle("fungus")} />
          <IconButton
            icon="evolve"
            label="Mutations"
            text="Mutations"
            active={drawer === "evolve"}
            badge={affordable ? "!" : undefined}
            badgeLabel="mutations to keep"
            onClick={() => toggle("evolve")}
          />
          <IconButton
            icon="learn"
            label="Codex"
            text="Codex"
            badge={codex.fresh.length || undefined}
            badgeLabel={`${codex.fresh.length} new in the field guide`}
            onClick={() => openLearn({ tab: "guide" })}
          />
          <IconButton
            icon="settings"
            label="Menu"
            text="Menu"
            active={drawer === "menu"}
            badge={backend?.needsPass ? "!" : undefined}
            badgeLabel="Jev needs the passphrase"
            onClick={() => toggle("menu")}
          />
        </nav>

        {drawer === "fungus" && (
          <Drawer label="the fungus" title="The fungus" onClose={closeDrawer}>
            <FungusStatus known={sensed.known} />
            <Aim lab={lab} />
            <AimLockNote />
          </Drawer>
        )}
        {drawer === "evolve" && (
          <Drawer label="mutations" title="Body and mutations" onClose={closeDrawer} wide={wideTree}>
            <EvolvePanel evolve={evolve} menu={controls.menu} wide={wideTree} fog={!lab} />
          </Drawer>
        )}
        {drawer === "menu" && (
          <Drawer label="menu" title="Menu" onClose={closeDrawer}>
            <MenuDrawer
              controls={controls}
              update={update}
              started={controls.started}
              restart={() => (setDrawer(null), restart())}
              newWorld={() => (setDrawer(null), newWorld())}
              openBuilder={() => (setDrawer(null), toggleBuilding())}
              openLab={() => (clearProbe(), setDrawer(null), openLab())}
              openShortcuts={() => setSheet(true)}
              saved={
                <BareCards>
                  <SavedGames {...labProps} />
                </BareCards>
              }
              pass={backend?.needsPass ? <PassNote onSaved={recheckBackend} wrong={passphrase() !== null} /> : null}
            />
          </Drawer>
        )}

        {/* The inspector: the queen's pen while she flies, else the specimens and the followed ant. A sheet on a phone; below
          1024 px it waits while a drawer is open, so the two never overlap. */}
        {!building && (penCard || followed || specimens.length > 0) && (
          <div
            className={`panel-in pointer-events-auto absolute inset-x-2 bottom-16 z-10 max-h-[min(55dvh,calc(100%-9rem))] overflow-y-auto rounded-lg shadow-lg sm:inset-x-auto sm:top-[4.5rem] sm:right-3 sm:bottom-auto sm:max-h-[calc(100%-6rem)] sm:w-[26rem] lg:max-h-[calc(100%-12rem)] ${drawer ? "max-lg:hidden" : ""}`}
          >
            {penCard ? (
              <MotherPen
                key={penCard.flight.at}
                flight={penCard.flight}
                mother={colonyName(penCard.flight.mother)}
                daughter={colonyName(game.colonies.length)}
                onFound={foundHers}
                place={{ radius: penCard.circle.r, onWords, onFly }}
              />
            ) : followed || specimens.length ? (
              <>
                {specimens.length > 0 && (
                  <Specimens
                    list={specimens}
                    colonies={game.colonies}
                    followed={followed}
                    onFollow={goTo}
                    onUnpin={(f) => setSpecimens(unpin(specimens, f))}
                    fog={sensed.knowledge}
                  />
                )}
                {followed && (
                  <AntCard
                    followed={followed}
                    colonies={game.colonies}
                    fungus={game.fungus}
                    onClose={() => setFollowed(null)}
                    fields={game.params.species.lanes.mode?.schema?.fields.map((f) => String(f.name))}
                    pinned={specimens.some((s) => sameAnt(s, followed))}
                    onPin={() => togglePin(followed)}
                    lastWalk={{
                      state: (k, i) => lastWalkState(game, k, i),
                      take: (k, i) => {
                        const n = lastWalkNotice(i, game.takeHost(k, i, { site: walkSite }), walkSite);
                        pushToast(n.text, n.kind);
                      },
                      site: walkSite,
                      onSite: (s) => {
                        setWalkSite(s);
                        saveSite(s);
                      },
                    }}
                    fever={{
                      state: (k, i) => feverState(game, k, i, feverKind),
                      press: (k, i) => {
                        const n = feverNotice(i, feverKind, game.fever(k, i, feverKind));
                        pushToast(n.text, n.kind);
                      },
                      kind: feverKind,
                      onKind: (x) => {
                        setFeverKind(x);
                        saveFeverKind(x);
                      },
                    }}
                    full={lab}
                  />
                )}
              </>
            ) : null}
          </div>
        )}

        {!building && <AimBar leftOpen={drawer !== null} lab={lab} />}

        {!building && tut.tutorial && tut.card && (
          <TutorialCard
            step={tut.tutorial.step}
            card={tut.card}
            fast={tut.tutorial.fast}
            onNext={tut.next}
            onFaster={tut.faster}
            onSkip={tut.skip}
            high={drawer !== null}
          />
        )}

        <LearnDrawer colonies={game.colonies} game={game} known={sensed.known} knowledge={sensed.knowledge} />
        <LensLayer
          on={lensOn}
          colonies={game.colonies}
          fungus={game.fungus}
          world={oneWorld}
          sensed={sensed}
          layer={shownLayer}
          trails={{ food: controls.showFoodTrail, home: controls.showHomeTrail }}
          onFollow={setFollowed}
          aphids={aphidsNow}
          onFrame={onFrame}
        />
        {palette && <Palette commands={paletteCommands()} onClose={() => setPalette(false)} />}
        {sheet && <Shortcuts speeds={SPEEDS} onClose={() => setSheet(false)} />}
        <Toasts place={toastPlace({ building, drawer: drawer !== null, lab })} />
        {/* The pen over the field, were her mother to have no hole: she lands by herself. */}
        {flight && gate?.open && !circle && (
          <MotherPen
            key={flight.at}
            flight={flight}
            mother={colonyName(flight.mother)}
            daughter={colonyName(game.colonies.length)}
            onFound={foundHers}
          />
        )}
        {!controls.started && (
          <StartScreen
            seed={controls.seed}
            antCount={controls.antCount}
            onStart={onStart}
            firstGame={firstGame()}
            colonies={game.colonies.length}
            latest={newestReadable(games.list)}
            onContinue={continueFrom}
            onBuild={onBuild}
          />
        )}
      </div>
      {lab && (
        <LabBench
          {...labProps}
          history={history}
          step={step}
          policy={{
            colonies: game.colonies,
            followed,
            game,
            menu: controls.menu,
          }}
        />
      )}
    </main>
  );
}

/** The sim clock: a leaf, so it draws on every stats tick (about seven a second) and the page does not. */
function SimClock({ className }: { className: string }) {
  const t = useStats(simTime);
  return (
    <span className={className} title="sim time">
      {clock(t)}
    </span>
  );
}

/** The sun as the species' ants see it (every world's day, PRD §107), and the ground's heat now for a species with body heat. */
function Sun({ params, short = false }: { params: ColonyParams; short?: boolean }) {
  return <>{sunChip(params, useStats(simTime), short)}</>;
}

/** Says how fast the sim really runs when the machine can't keep up with the speed asked (`wide`: the HUD's, else the goal line's, on a phone). */
function SlowBadge({ playing, speed, wide = false }: { playing: boolean; speed: number; wide?: boolean }) {
  const pace = useStats((s) => slowPace(s, playing, speed));
  if (pace === null) return null;
  return wide ? (
    <span
      className="mr-1 rounded-md bg-warn-soft px-2 py-0.5 text-xs text-warn max-sm:hidden"
      title="This machine can't step the sim that fast: it runs as fast as it can"
    >
      running at {pace.toFixed(1)}×
    </span>
  ) : (
    <span className="mr-2 shrink-0 rounded-md bg-warn-soft px-1.5 py-0.5 text-[11px] text-warn sm:hidden">{pace.toFixed(1)}×</span>
  );
}

/** The era this browser has reached (docs/campaign.md): a small chip before the goal; the full name on a wide screen, the number alone on a phone. */
function EraChip() {
  const info = eraInfo(useEra(useLoop()));
  return (
    <span
      className="mr-2 shrink-0 rounded-md border border-line px-1.5 py-0.5 text-[11px] text-fg-3"
      title={`Era ${info.n}: ${info.name}. It opens with ${info.opens}.${nextEraLine(info.n)}`}
      aria-label={`era ${info.n}, ${info.name}`}
    >
      Era {info.n}
      <span className="hidden sm:inline"> · {info.name}</span>
    </span>
  );
}

/** The top bar's line of where the game stands. */
function GoalLine({ known }: { known: KnownColonies<SideStats> | null }) {
  const loop = useLoop();
  return <span className="truncate">{useStats((s) => goalLine(s, known, loop))}</span>;
}

/** The fungus's body and its mutations, or that it has not landed. */
function EvolvePanel({
  evolve,
  menu,
  wide,
  fog,
}: {
  evolve: (id: string) => boolean;
  menu: readonly string[];
  wide: boolean;
  fog: boolean;
}) {
  const e = useStats(evolutionOf);
  return e ? (
    <Evolve e={e} evolve={evolve} menu={menu} wide={wide} fog={fog} />
  ) : (
    <p className="text-fg-3">The fungus has not landed yet.</p>
  );
}

/** Whether the fungus has a mutation it can keep: only upgrades the panel shows, and that would do something now (a lethal lever off the menu would not). */
function affordableIn(s: ColonyStats | null, menu: readonly string[]): boolean {
  const ev = s?.evolution;
  return ev ? UPGRADES.some((u) => !idle(u, menu) && canKeep(ev.levels, ev.pools, u.id)) : false;
}

/** Where the fungus is, and how far the colonies have come together. */
function FungusStatus({ known }: { known: KnownColonies<SideStats> | null }) {
  const stats = useStats(wholeStats);
  if (!stats) return null;
  const rows = knownSides(stats, known);
  return (
    <div className="flex flex-col gap-2" aria-label="infection">
      <SectionHead>
        In the colonies <Help to={{ tab: "guide", id: "fungus" }} label="the fungus" />
      </SectionHead>
      {known && rows.length === 0 && <p className="text-xs text-fg-3">No colony known yet: the fungus has sensed no nest.</p>}
      {rows.map(({ k, side: s, live, asOf: at }) =>
        s === null ? (
          <p key={k} className="text-xs text-fg-3">
            <span className={colonyTone(k)}>the {colonyName(k)} colony</span>: its nest is known; no host has been in it yet.
          </p>
        ) : (
          <div key={k}>
            <div className="flex items-baseline justify-between text-xs">
              <span className={colonyTone(k)}>in the {colonyName(k)} colony</span>
              <span className="font-mono text-spore tabular-nums">{Math.round(100 * s.infected)}%</span>
            </div>
            {!live && <p className="text-[11px] text-fg-3">{asOf(stats.time, at)}: no host of yours is in it now</p>}
            <Bar value={s.infected} thin />
            {/* What the Colonies drawer said, for this colony only (PRD §94 D2): its hosts tell the fungus how many they are and what is stored. */}
            <p className="mt-0.5 font-mono text-[11px] text-fg-2 tabular-nums" aria-label="colony numbers">
              {s.population.toLocaleString()} ants · {s.stored.toLocaleString()} food home
              {s.queen !== null && ` · brood ${s.brood.join(" / ")}`}
            </p>
            {s.queen !== null && (
              <p className="mt-0.5 text-[11px] text-fg-3">
                {s.queen === "lost" ? (
                  "its queen is dead"
                ) : s.queenLoad >= 0.05 ? (
                  <span className="text-spore">in its queen: {Math.round(100 * s.queenLoad)}%</span>
                ) : (
                  "its queen is clean"
                )}
              </p>
            )}
          </div>
        ),
      )}
      {stats.sides.length > 1 && knowsAll(known, stats.sides.length) && (
        <div aria-label="unity">
          <div className="flex items-baseline justify-between text-xs">
            <span className="flex items-center gap-1.5">
              one colony <Help to={{ tab: "guide", id: "unity" }} label="one colony" />
            </span>
            <span className="font-mono text-fg tabular-nums">{Math.round(100 * stats.unity.score)}%</span>
          </div>
          <Bar value={stats.unity.score} thin />
          {stats.unity.alike && stats.unity.met < MET && (
            <p className="mt-1 text-xs text-fg-3">The nests smell alike, but the colonies have not met yet.</p>
          )}
        </div>
      )}
    </div>
  );
}

/** The fungus's aim: the player's words, which Jev reads to decide what the fungus does in each host. */
function Aim({ lab }: { lab: boolean }) {
  const session = useJevSession();
  const lock = useJev((s) => s.lock);
  const aim = useJev((s) => s.aim);
  const locked = lock !== null;
  const words = useWordsOpen(useLoop(), lab);
  return (
    <div className="mt-5 lg:hidden" aria-label="fungus aim">
      <div className="flex items-center justify-between">
        <SectionHead>
          Aim <Help to={{ tab: "guide", id: "aim" }} label="your aim" />
        </SectionHead>
        <PresetPicker
          presets={AIMS}
          active={(a) => aim.id === a.id}
          disabled={locked}
          label="aim presets"
          onPick={(a) => session.setAim({ id: a.id, text: a.text })}
        />
      </div>
      <WordsBox
        label="aim"
        className="mt-2 w-full px-2 py-1.5 text-xs"
        rows={4}
        value={aim.text}
        disabled={locked || !words}
        title={words ? undefined : WORDS_CLOSED}
        onDraft={(text) => session.draftAim({ id: "custom", text })}
        onCommit={(text) => session.setAim({ id: aim.id, text })}
      />
      {locked ? (
        <p className="mt-1 text-xs text-warn">{lock}</p>
      ) : !words ? (
        <p className="mt-1 text-xs text-fg-3">{WORDS_CLOSED}</p>
      ) : (
        <p className="mt-1 text-xs text-fg-3">
          What the fungus wants, in your words. Jev reads it and decides what the fungus does inside each ant it lives in: what that ant
          perceives, and what it gives off.
        </p>
      )}
    </div>
  );
}

/** Why the aim can't change now, under the fungus drawer's aim (from 1024 px the aim bar says it itself). */
function AimLockNote() {
  const lock = useJev((s) => s.lock);
  return lock ? <p className="mt-4 hidden text-xs text-warn lg:block">The aim is locked: {lock}</p> : null;
}

/** Sim time as m:ss (h:mm:ss past an hour). */
/**
 * The fungus's body and its mutations (ja-lo8.12): its mycelium and the fungus in its hosts, mutations to keep and how
 * fast they come, and each upgrade's next level. Spread upgrades are the fungus's body; reach upgrades how far its
 * levers may go.
 */
/** A lethal upgrade whose levers are all off the menu: keeping it would free nothing until the player turns one on (ja-lo8.16). */
function idle(u: Upgrade, menu: readonly string[]): boolean {
  return !!u.levers?.every((id) => LETHAL_LEVERS.has(id) && !menu.includes(id));
}

function Evolve({
  e,
  evolve,
  menu,
  wide,
  fog,
}: {
  e: EvolutionStats;
  evolve: (id: string) => boolean;
  menu: readonly string[];
  wide: boolean;
  fog: boolean;
}) {
  // Two pools, each with one price that rises with each level kept in it (PRD §80, §85 M3): shown here, by the mutations in hand in each, not on each level.
  const nextIn = (pool: Pool): number | null =>
    UPGRADES.some((u) => poolOf(u.id) === pool && nextCost(e.levels, u.id) !== null) ? price(keptLevels(e.levels, pool)) : null;
  const meter = (pool: Pool, label: string, tip: string) => {
    const n = e.pools[pool];
    const next = nextIn(pool);
    return (
      <div className="mt-2 flex items-baseline justify-between text-xs" data-pool={pool}>
        <Tip tip={tip}>{label}</Tip>
        <span className="font-mono tabular-nums">
          <span className={n > 0 ? "text-spore" : "text-fg-3"}>{n.toLocaleString()}</span>
          {next !== null && <span className="text-fg-2"> · next {next.toLocaleString()}</span>}
        </span>
      </div>
    );
  };
  return (
    <div className="mt-4" aria-label="evolution">
      <div className="flex items-baseline justify-between gap-2 text-xs">
        <span className="flex items-center gap-1.5">
          Body <Help to={{ tab: "guide", id: "evolution" }} label="the fungus's body and mutations" />
        </span>
        <Tip tip={BODY_TIP} className="font-mono text-fg-2 tabular-nums">
          mycelium {e.mass.toFixed(0)} · in ants {e.inHosts.toFixed(0)}
        </Tip>
      </div>
      {meter("ants", "Mutations from ants", ANTS_TIP)}
      {meter("free", "Mutations from the ground", FREE_TIP)}
      <p className="mt-1 text-[11px] text-fg-3">
        <Tip tip={MUTATION_TIP}>Every bit of new fungus can mutate</Tip>: fungus made in ants pays for the levels that act on ants; fungus
        made on the ground and in corpses pays for the fungus's own. You choose which to keep. Each pool has its own price, which rises with
        each level you keep from it. +{e.perMinute < 10 ? e.perMinute.toFixed(1) : Math.round(e.perMinute).toLocaleString()}/min in all.
      </p>
      <UpgradeTree levels={e.levels} pools={e.pools} evolve={evolve} idle={(u) => idle(u, menu)} wide={wide} fog={fog} />
    </div>
  );
}

/** The furthest chapter each game has reached: the goal line never goes back (PRD §94, ui/goal.ts). Keyed by the game's loop. */
const FURTHEST = new FurthestChapter();

/** The top bar's one line: where the game stands. Goals proper come with the game's chapters (ja-lo8.5); `loop` is the game's. */
function goalLine(stats: ColonyStats | null, known: KnownColonies<SideStats> | null, loop: GameLoop): string {
  if (!stats) return "";
  // Under the fog an ending is news only about colonies the fungus knows.
  if (!endingKnown(stats, known)) return goalLine({ ...stats, outcome: "playing" }, known, loop);
  if (stats.outcome === "fallen") return `The ${colonyName(stats.fallen)} colony is gone: there is no one left to unite it with.`;
  if (stats.outcome === "unified")
    return "One colony: the nests smell alike, their ants have met, and nobody has died fighting for a minute.";
  return goalWords(readGoal(FURTHEST, loop, stats.chapter, loop.carried()));
}

/** Notices for what changed: the game's outcome, and Jev's state where it locks the policies. */
function useNotices(
  loop: GameLoop,
  affordable: boolean,
  lock: string | null,
  phase: string,
  known: KnownColonies<SideStats> | null,
  news: GuideNotices,
): void {
  // The page draws again when the outcome or the chapter changes, not on every tick: the text is read from the stats then.
  const outcome = useLoopStats(loop, outcomeOf);
  const seenOutcome = useRef(outcome);
  useEffect(() => {
    if (outcome === seenOutcome.current) return;
    seenOutcome.current = outcome;
    // The game's end shows even when the player has asked for important notices only.
    // Under the fog the toast waits for the fungus to know the colonies it is about (goalLine says nothing of an ending it does not know).
    const stats = loop.stats();
    if (outcome !== "playing" && stats && endingKnown(stats, known))
      pushToast(goalLine(stats, known, loop), outcome === "unified" ? "good" : "warn", { important: true });
  }, [outcome, loop, known]);
  // A new chapter is worth a notice: only one further on than this game has been (a lost last host is said in the goal line, not floated again).
  const chapter = useLoopStats(loop, chapterNameOf);
  // A new game's loop shows the game before's stats until its own first frame: its first own reading is the baseline (GameLoop.carried).
  const own = useLoopStats(loop, (s) => s !== null && !loop.carried());
  const seenStep = useRef<SeenStep | null>(null);
  useEffect(() => {
    const stats = loop.stats();
    if (!stats) return;
    const carried = loop.carried();
    const step = readGoal(FURTHEST, loop, stats.chapter, carried).chapter.step;
    const r = chapterToast(seenStep.current, loop, step, carried);
    seenStep.current = r.seen;
    if (r.toast && chapter !== "land") pushToast(goalLine(stats, known, loop), "good");
  }, [chapter, own, loop, known]);
  // A mutation it can keep is worth a notice, once each time there was none it could afford (ja-lo8.12).
  // The notice waits for the first host (PRD §94, ja-77si.4): at a start the Mutations badge says it, and a toast beside the goal and the guide's is noise.
  // A page that finds some to keep when it mounts says nothing for them; a later game (or a load) says it at its first host (MutationNotice).
  const hosted = useLoopStats(loop, (s) => hasHost(s) && !loop.carried());
  const mutationNotice = useRef<MutationNotice | null>(null);
  mutationNotice.current ??= new MutationNotice(affordable);
  useEffect(() => {
    if (mutationNotice.current!.step(affordable, hosted)) news.addMutation();
  }, [affordable, hosted, news]);
  // Losing Jev mid-game (the cap, a stop) is worth a notice; the lock at page load is in the panel already.
  const wasRunning = useRef(false);
  useEffect(() => {
    if (phase === "running") wasRunning.current = true;
    else if (wasRunning.current && lock) {
      wasRunning.current = false;
      pushToast(lock, "warn");
    }
  }, [phase, lock]);
}

/** What the page knows of saved games, and how to save one now. */
export interface Saves {
  list: SaveRecord[];
  save: (slot: number) => Promise<void>;
}

/**
 * Saved games (ja-lo8.6): the list (newest first), saving to a slot, and the autosave: every AUTOSAVE_MS while a game
 * is under way, and when the tab is hidden (the player may not come back to this tab).
 */
function useSaves(
  game: Game,
  sensed: SensedMap,
  settings: GameSettings,
  player: () => PlayerState,
  stats: () => ColonyStats | null,
  started: boolean,
): Saves {
  const store = useMemo(() => browserSaves(), []);
  const [list, setList] = useState<SaveRecord[]>([]);
  const refresh = useCallback(
    () =>
      void store
        .list()
        .then(setList)
        .catch(() => setList([])),
    [store],
  );
  useEffect(refresh, [refresh]);
  // The latest of everything, for the timer and the hidden-tab handler (they outlive renders).
  const now = useRef({ game, sensed, settings, playerState: player, stats, started });
  useEffect(() => {
    now.current = { game, sensed, settings, playerState: player, stats, started };
  });
  const save = useCallback(
    async (slot: number) => {
      const n = now.current;
      if (!n.started) return;
      try {
        await store.put(record(slot, n.settings, n.playerState(), n.game.save(), n.stats()?.chapter.goal ?? "", saveFog(n.sensed)));
        refresh();
      } catch (e) {
        pushToast(`Couldn't save: ${String(e)}`, "warn");
      }
    },
    [store, refresh],
  );
  useEffect(() => {
    if (!started) return;
    const timer = setInterval(() => void save(AUTOSAVE), AUTOSAVE_MS);
    const hidden = () => document.visibilityState === "hidden" && void save(AUTOSAVE);
    document.addEventListener("visibilitychange", hidden);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", hidden);
    };
  }, [started, save]);
  return { list, save };
}
