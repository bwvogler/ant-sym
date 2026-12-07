import { type ReactNode, useState } from "react";
import { REPO } from "./guide.ts";
import { Button, Icon, SectionHead } from "./kit.tsx";
import Segmented from "./Segmented.tsx";
import { setSoundOn, soundOn } from "./sounds.ts";
import { setTheme, THEME_LABEL, THEMES, useTheme } from "./theme.ts";

// The Menu (PRD §94 D3, ja-77si.3): the one drawer for what is not play. Starting over, the other screens (the builder, the Lab), saved games,
// settings, and the links out. Before, these were four rail buttons (Builder, Saved games, Settings and the Lab behind Settings); play keeps
// The fungus, Mutations and the Codex on the rail. Built from the pieces the page already has: the saved-games card and the settings are the
// same ones, now sections of one scrolling drawer.

interface Props {
  controls: { showFoodTrail: boolean; showHomeTrail: boolean };
  update: (patch: { showFoodTrail?: boolean; showHomeTrail?: boolean }) => void;
  /** a game is under way: Restart and New world have something to end */
  started: boolean;
  restart: () => void;
  newWorld: () => void;
  openBuilder: () => void;
  openLab: () => void;
  openShortcuts: () => void;
  /** the saved-games card (ui/LabCards.tsx SavedGames, in BareCards) */
  saved: ReactNode;
  /** the hosted page's passphrase note, while Jev wants one (the Menu's rail button carries a badge till then) */
  pass: ReactNode;
}

export default function MenuDrawer({
  controls,
  update,
  started,
  restart,
  newWorld,
  openBuilder,
  openLab,
  openShortcuts,
  saved,
  pass,
}: Props) {
  return (
    <div className="flex flex-col gap-5">
      {pass && (
        <div>
          <SectionHead>Jev</SectionHead>
          <div className="mt-2">{pass}</div>
        </div>
      )}
      <StartOver started={started} restart={restart} newWorld={newWorld} />
      <div>
        <SectionHead>Other screens</SectionHead>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <Button onClick={openBuilder}>Builder mode</Button>
          <Button onClick={openLab}>Lab mode</Button>
        </div>
        <p className="mt-1.5 text-xs text-fg-3">
          The builder is for young players: they change the world and the ants answer. The Lab (key l) is a workbench under the map: the
          game&apos;s history in charts, the world&apos;s size, Jev&apos;s spend and the full numbers.
        </p>
      </div>
      <div>
        <SectionHead>Saved games</SectionHead>
        <div className="mt-2">{saved}</div>
      </div>
      <Settings controls={controls} update={update} />
      <div>
        <SectionHead>Help</SectionHead>
        <Button className="mt-2 w-full" onClick={openShortcuts}>
          Keyboard shortcuts
        </Button>
        <p className="mt-1.5 text-xs text-fg-3">Or press ?. ⌘K (Ctrl+K) opens the command palette: every action, by name.</p>
        <a
          href={REPO}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 flex items-center gap-1.5 text-xs text-accent underline-offset-2 hover:underline"
        >
          The source and the research notes, on GitHub <Icon name="external" className="size-3.5" />
        </a>
      </div>
    </div>
  );
}

/** New world and Restart end the game under way, so each asks once, in place, before it does. */
function StartOver({ started, restart, newWorld }: { started: boolean; restart: () => void; newWorld: () => void }) {
  const [ask, setAsk] = useState<"new" | "restart" | null>(null);
  const go = (what: "new" | "restart") => {
    setAsk(null);
    if (what === "new") newWorld();
    else restart();
  };
  return (
    <div>
      <SectionHead>This game</SectionHead>
      {ask === null ? (
        <div className="mt-2 grid grid-cols-2 gap-2">
          <Button onClick={() => setAsk("new")} disabled={!started}>
            New world
          </Button>
          <Button onClick={() => setAsk("restart")} disabled={!started}>
            Restart
          </Button>
        </div>
      ) : (
        <div className="mt-2 rounded-md border border-line bg-raised/40 p-2.5" role="group" aria-label="start over">
          <p className="text-xs text-fg-2" role="alert">
            {ask === "new"
              ? "Start a different world? This game ends; its autosave stays until the next one."
              : "Start this world again from the beginning? This game ends."}
          </p>
          <div className="mt-2 flex gap-2">
            <Button tone="danger" onClick={() => go(ask)}>
              {ask === "new" ? "Yes, new world" : "Yes, restart"}
            </Button>
            {/* The safe default takes the focus the button it replaced had (review of #458, S2). */}
            <Button onClick={() => setAsk(null)} autoFocus>
              Keep playing
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

/** Settings: what the field draws, the look, the sounds. */
function Settings({ controls, update }: Pick<Props, "controls" | "update">) {
  return (
    <div className="flex flex-col gap-4">
      <SectionHead>Settings</SectionHead>
      <div>
        <p className="text-xs text-fg-2">Trails drawn</p>
        <Segmented
          label="trails drawn"
          className="mt-1.5 text-sm"
          fill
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
        <p className="mt-1.5 text-xs text-fg-3">Only where your hosts have smelled them lately.</p>
      </div>
      <ThemeSetting />
      <SoundSetting />
    </div>
  );
}

/** Light or dark (PRD §69.9): the system's by default, or the player's choice, per browser. */
function ThemeSetting() {
  const theme = useTheme();
  return (
    <div>
      <p className="text-xs text-fg-2">Appearance</p>
      <Segmented
        label="appearance"
        className="mt-1.5 text-sm"
        fill
        options={THEMES.map((t) => ({ key: t, label: THEME_LABEL[t], on: theme === t, onPick: () => setTheme(t) }))}
      />
      <p className="mt-1.5 text-xs text-fg-3">System follows the device&apos;s light or dark setting.</p>
    </div>
  );
}

/** The builder's sounds and spoken tool names (PRD §73): on unless turned off, per browser. */
function SoundSetting() {
  const [on, setOn] = useState(soundOn);
  return (
    <div>
      <p className="text-xs text-fg-2">Sounds</p>
      <Segmented
        label="sounds"
        className="mt-1.5 text-sm"
        fill
        options={([true, false] as const).map((v) => ({
          key: String(v),
          label: v ? "on" : "off",
          on: on === v,
          onPick: () => (setSoundOn(v), setOn(v)),
        }))}
      />
      <p className="mt-1.5 text-xs text-fg-3">The builder&apos;s tool sounds, and each tool&apos;s name said aloud.</p>
    </div>
  );
}
