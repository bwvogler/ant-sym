import {
  deliveryExplanation,
  type Colony,
  MODES,
  type Mode,
  INFECTED,
  STRAINS,
  type Fungus,
  pulled,
  UPGRADES,
  decodeFungal,
  decodeSteering,
  STEER_NEUTRAL,
  STEER_WEIGHTS,
  type SteerWeight,
  type Site,
  FEVER_KINDS,
  type FeverKind,
  bitingQueen,
} from "../colony/index.ts";
import { followedColony, sideIndex, type Followed } from "./follow.ts";
import LeverName from "./LeverName.tsx";
import { LEVER_KIND } from "./leverKinds.ts";
import { colonyName, colonyTone } from "./names.ts";
import Help from "./Help.tsx";
import { situationChips } from "./helpLinks.ts";
import { openLearn } from "./learn.ts";
import { cachedActionTrace, type DecidedBy } from "./colonyJev.ts";
import { useJevSession } from "./jevContext.tsx";
import type { JevSession } from "./jevSession.ts";
import { useSimTick } from "./session.ts";
import { antOdour, distanceText } from "./odourLens.ts";
import { OdourBars, OdourSwatch } from "./OdourBars.tsx";
import { SITE_ORDER, SITE_TEXT, type LastWalkState } from "./lastWalk.ts";
import { FEVER_TEXT, type FeverState } from "./fever.ts";
import { antCardView } from "./antCardView.ts";

// The followed ant, up close: what it is doing, the situation it was in
// when it last chose, and who made the choice: Jev's cached answer for
// that situation under the doctrine, the local rule while Jev has not
// answered yet, or the local rule. If the fungus is in it, what the fungus
// runs there and how it bends the ant's senses: the situation shown is the
// one the ant perceives. Read from the colony's arrays about three times a second (useSimTick);
// the field keeps the camera on the ant.

interface Props {
  followed: Followed;
  colonies: readonly Colony[];
  fungus: Fungus;
  /** who decided, for an ant of colony k */
  onClose: () => void;
  /** the fields the game's species asks about (LaneWords.schema), or the generic ones: the chips show only these (review of #132) */
  fields?: readonly string[];
  /** whether this ant is one of the specimens (PRD §69.5), and the button that pins or unpins it */
  pinned?: boolean;
  onPin?: () => void;
  /** the Last walk button (PRD §99): what it shows for an ant now, and what pressing it does; absent, no button */
  lastWalk?: {
    state: (k: number, i: number) => LastWalkState;
    take: (k: number, i: number) => void;
    /** where the host goes (lastWalk.ts SITE_TEXT) and the player's change of it */
    site: Site;
    onSite: (site: Site) => void;
  };
  /** the Fever control (PRD §106): what it shows for an ant now with the kind chosen, and what pressing it does; absent, no control */
  fever?: {
    state: (k: number, i: number) => FeverState;
    press: (k: number, i: number) => void;
    kind: FeverKind;
    onKind: (kind: FeverKind) => void;
  };
  /** the Lab is open: the card shows the ant's insides and where its choices came from (PRD §94; antCardView.ts) */
  full?: boolean;
}

const BY: Record<DecidedBy, string> = {
  jev: "Jev's cached answer under its colony's doctrine",
  stale: "Jev's answer under its earlier doctrine: Jev can't answer the new one now",
  waiting: "the local rule, while Jev is asked",
  local: "the local rule",
};

export default function AntCard({
  followed,
  colonies,
  fungus,
  onClose,
  fields,
  pinned = false,
  onPin,
  full = false,
  lastWalk,
  fever,
}: Props) {
  const { explain, explainFungus } = useJevSession();
  useSimTick(250);
  const col = followedColony(colonies, followed);
  const i = followed.i;
  if (!col) return null;
  const mode = MODES[col.mode[i]] as Mode;
  const carrying = col.carrying[i] === 1;
  // Beside a queen whose odour the fungus has shifted, taking her for a stranger: it bites her (PRD §97). What the ant does, so it shows in play.
  const biting = bitingQueen(col, i);
  const since = col.since[i];
  // Tiredness is the ant's fatigue (seconds of unsuccessful search, less rest), not its time out (review of #36).
  const fatigue = col.fatigue[i];
  const q = col.lastQuestion(i);
  const k = sideIndex(followed);
  const decided = q && !carrying ? explain(q, k) : null;
  const show = antCardView(col.load[i]! >= INFECTED, full);
  return (
    <section className="rounded-lg border border-accent/40 bg-panel px-4 py-3 text-sm" aria-label="followed ant">
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <h2 className="font-medium text-fg">
          Ant #{i} <span className={colonyTone(k)}>· the {colonyName(k)} colony</span>
        </h2>
        <span className="font-mono text-xs text-fg-2">
          {mode}
          {carrying ? " · carrying food" : ""}
          {biting ? " · biting its queen: she smells like a stranger" : ""}
          {show.internals && (
            <>
              {" "}
              · out {since.toFixed(0)} s · fatigue {fatigue.toFixed(0)} / {col.params.patience} s
              {col.queen
                ? ` · energy ${(col.energy[i] * 100).toFixed(0)} %${col.need[i] >= 0.05 ? ` · feels hunger ${col.need[i].toFixed(2)}` : ""}`
                : ""}{" "}
              · at ({col.x[i].toFixed(0)}, {col.y[i].toFixed(0)})
            </>
          )}
        </span>
        <span className="flex w-full flex-wrap gap-1.5 sm:ml-auto sm:w-auto">
          {(() => {
            const w = lastWalk?.state(k, i);
            return w?.show ? (
              <>
                <select
                  className="rounded-md border border-line bg-panel px-1 py-0.5 text-xs text-fg-2"
                  aria-label="Where a host taken for its last walk goes"
                  title={SITE_TEXT[lastWalk!.site].hint}
                  value={lastWalk!.site}
                  onChange={(e) => lastWalk!.onSite(e.target.value as Site)}
                >
                  {SITE_ORDER.map((s) => (
                    <option key={s} value={s}>
                      {SITE_TEXT[s].label}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className="rounded-md border border-line px-2 py-0.5 text-xs whitespace-nowrap text-fg-2 hover:bg-raised aria-disabled:opacity-60"
                  aria-disabled={w.disabled}
                  onClick={() => lastWalk?.take(k, i)}
                  title={w.hint}
                >
                  {w.label}
                </button>
              </>
            ) : null;
          })()}
          {(() => {
            const w = fever?.state(k, i);
            if (!w?.show) return null;
            return (
              <>
                {w.why === null && w.disabled ? null : (
                  <select
                    className="rounded-md border border-line bg-panel px-1 py-0.5 text-xs text-fg-2"
                    aria-label="Which of the host's senses a fever bends"
                    title={FEVER_TEXT[fever!.kind].hint}
                    value={fever!.kind}
                    onChange={(e) => fever!.onKind(e.target.value as FeverKind)}
                  >
                    {FEVER_KINDS.map((x) => (
                      <option key={x} value={x}>
                        {FEVER_TEXT[x].label}
                      </option>
                    ))}
                  </select>
                )}
                <button
                  type="button"
                  className="rounded-md border border-line px-2 py-0.5 text-xs whitespace-nowrap text-fg-2 hover:bg-raised aria-disabled:opacity-60"
                  aria-disabled={w.disabled}
                  onClick={() => fever?.press(k, i)}
                  title={w.hint}
                >
                  {w.label}
                </button>
              </>
            );
          })()}
          {onPin && (
            <button
              type="button"
              className={`rounded-md border px-2 py-0.5 text-xs hover:bg-raised ${pinned ? "border-accent/60 text-accent" : "border-line text-fg-2"}`}
              onClick={onPin}
              aria-pressed={pinned}
              title="Keep this ant in your specimens, to compare with others (three at most)"
            >
              {pinned ? "Pinned" : "Pin as a specimen"}
            </button>
          )}
          <button type="button" className="rounded-md border border-line px-2 py-0.5 text-xs text-fg-2 hover:bg-raised" onClick={onClose}>
            Stop following
          </button>
        </span>
      </div>
      {(() => {
        const home = lastWalk?.state(k, i);
        return home?.show && home.home ? (
          <p
            className="mt-2 text-xs text-fg-3"
            title="The farther from its nest a host is when the fungus takes it for its last walk, the farther the fungus is carried."
          >
            {home.home}
          </p>
        ) : null;
      })()}
      {show.note && <p className="mt-2 text-xs text-fg-3">{show.note}</p>}
      {show.situation && !carrying && col.params.deliveryLane > 0 && col.deliveryState[i] > 0 && (
        <p className="mt-2 text-xs text-fg-3">{deliveryExplanation(col, i)}</p>
      )}
      {show.internals &&
        cachedActionTrace(col, i).map(({ hook, choice }) => (
          <p key={hook} className="mt-1 text-xs text-fg-3">
            Last cached {hook} decision · {typeof choice === "boolean" ? (choice ? "yes" : "no") : choice}
          </p>
        ))}
      {!show.situation ? null : carrying ? (
        <p className="mt-2 text-xs text-fg-3">{deliveryExplanation(col, i)}</p>
      ) : q ? (
        <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
          <span className="text-fg-3">last asked:</span>
          {situationChips(q, fields).map(([k, v, to]) =>
            // In play a chip that would open the Lab (a policy section) is a plain word: the Lab is opened on purpose, not by a chip (PRD §94).
            !show.provenance && to.tab === "policy" ? (
              <span key={k} className="rounded bg-raised px-1.5 py-0.5 font-mono text-fg-2">
                {k} {v}
              </span>
            ) : (
              <button
                key={k}
                type="button"
                className="rounded bg-raised px-1.5 py-0.5 font-mono text-fg-2 hover:text-accent hover:underline"
                onClick={() => openLearn(to)}
                title={`${to.tab === "policy" ? "Lab" : "Codex"}: ${k}`}
              >
                {k} {v}
              </button>
            ),
          )}
          <span className="text-fg-3">→</span>
          <span
            className={`rounded bg-accent-soft px-1.5 py-0.5 font-mono text-accent ${decided?.by === "stale" ? "opacity-50" : ""}`}
            title={decided?.by === "stale" ? "stale: Jev can't answer now, so the answer under the earlier words plays" : undefined}
          >
            {mode}
          </span>
          {show.provenance && <span className="text-fg-3">{decided ? `by ${BY[decided.by]}` : ""}</span>}
          {show.provenance && decided?.weights && decided.weights.length > 1 && col.params.sampleTemp > 0 ? (
            <span className="font-mono text-fg-3" title="Jev's probabilities in this situation: the ant drew its mode from them">
              drawn from {decided.weights.map(([m, p]) => `${m} ${Math.round(p * 100)} %`).join(" · ")}
            </span>
          ) : null}
          {show.provenance &&
          col.params.steerLane > 0 &&
          col.steerCode[i] !== STEER_NEUTRAL &&
          (mode === "explore" || mode === "follow") ? (
            <span className="font-mono text-fg-3" title="The steering weights its policy gave it: how it weighs each cue out here">
              steering: {steeringWords(col.steerCode[i])}
            </span>
          ) : null}
          {show.provenance && (
            <button
              type="button"
              className="text-accent underline-offset-2 hover:underline"
              onClick={() => openLearn({ tab: "policy", id: "mode" })}
            >
              why?
            </button>
          )}
        </div>
      ) : (
        <p className="mt-2 text-xs text-fg-3">Not asked yet.</p>
      )}
      {show.fungal && <Fungal col={col} i={i} fungus={fungus} explain={explainFungus} full={full} />}
      {col.odourAxes > 1 && <AntOdour col={col} i={i} />}
    </section>
  );
}

/** What the fungus is doing to ant i: what it senses there, and the levers it pulls (fungus-policy §11). */
const FUNGUS_BY: Record<DecidedBy, string> = {
  jev: "Jev's cached answer under your aim",
  stale: "Jev's answer under your earlier aim: Jev can't answer the new one now",
  waiting: "the strain's default, while Jev is asked",
  local: "the strain's default",
};

function Fungal({
  col,
  i,
  fungus,
  explain,
  full,
}: {
  col: Colony;
  i: number;
  fungus: Fungus;
  explain: JevSession["explainFungus"];
  full: boolean;
}) {
  const load = col.load[i];
  const resist = col.resist[i];
  if (load < INFECTED)
    return resist >= 0.05 ? (
      <p className="mt-2 text-xs text-fg-3">Clean · resistance {resist.toFixed(2)} from grooming infected nestmates.</p>
    ) : null;
  const s = col.strain[i];
  const strain = STRAINS[s];
  const code = col.fungal[i];
  const sensed = code >= 0 ? decodeFungal(code) : null;
  const decided = sensed ? explain(sensed) : null;
  const wanted = decided ? fungus.resolve(decided.answer, s) : {};
  const levers = decided ? pulled(wanted, fungus.menu) : [];
  // What the host runs: Jev's levels held to the fungus's reach (ja-lo8.12).
  const held = fungus.held(wanted, s);
  const stale = decided?.by === "stale";
  return (
    <>
      {sensed && (
        <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
          <span className="text-fg-3">the fungus senses:</span>
          <Help to={full ? { tab: "policy", id: "fungus" } : { tab: "guide", id: "fungus-senses" }} label="what the fungus senses" />
          {(
            [
              ["arousal", sensed.arousal],
              ["touch", sensed.touch],
              ["place", sensed.place],
              ["task", sensed.task],
              ["carrying", sensed.carrying],
              [sensed.groomed ? "groomed" : "unseen", ""],
            ] as const
          ).map(([k, v]) => (
            <span key={k} className="rounded bg-raised px-1.5 py-0.5 font-mono text-fg-2">
              {k} {v}
            </span>
          ))}
        </div>
      )}
      {decided && (
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs">
          <span className="text-fg-3">and pulls:</span>
          {levers.length === 0 && <span className="rounded bg-raised px-1.5 py-0.5 font-mono text-fg-3">nothing</span>}
          {levers.map(({ lever, level }) => {
            const runs = held[lever.id] ?? level;
            const by = runs === level ? null : UPGRADES.find((u) => u.levers?.includes(lever.id));
            return (
              <LeverName
                key={lever.id}
                kind={lever.kind}
                className={`rounded bg-raised px-1.5 py-0.5 font-mono ${stale ? "opacity-50" : ""}`}
                title={`${LEVER_KIND[lever.kind].what}: ${lever.blurb}${by ? `. Its policy wants ${lever.words[level]}; your fungus reaches ${lever.words[runs]}.` : ""}`}
              >
                {lever.name}: {lever.words[runs]}
                {by && <span className="text-fg-3"> (wants {lever.words[level]})</span>}
              </LeverName>
            );
          })}
          {full && (
            <>
              <span className="text-fg-3">by {FUNGUS_BY[decided.by]}</span>
              <button
                type="button"
                className="text-accent underline-offset-2 hover:underline"
                onClick={() => openLearn({ tab: "policy", id: "fungus" })}
              >
                why?
              </button>
            </>
          )}
        </div>
      )}
      <p className="mt-1.5 text-xs text-fg-3">
        <span className="text-spore">
          {strain?.name ?? "fungus"} {Math.round(100 * load)}%
        </span>
        {resist >= 0.05 ? ` · resistance ${resist.toFixed(2)}` : ""}
        {col.odourAxes === 1 && (
          <>
            {" "}
            · odour {col.odourAt(i).toFixed(2)} (its nest {col.nestOdour.toFixed(2)})
          </>
        )}
        . The ant's situation above is what it perceives; its own policy chose.
      </p>
    </>
  );
}

/** What each steering weight's level means, in a few words (ja-ykmu; docs/steering.md). */
const STEER_WORDS: Record<SteerWeight, [string, string]> = {
  search: ["searches tight", "ranges wide"],
  memory: ["ignores its last find", "back to its last find"],
  trail: ["ignores trails", "holds to trails"],
  home: ["away from home scent", "near home scent"],
  vector: ["away from home", "leashed to home"],
  nestmates: ["spreads out", "gathers"],
};

/** An ant's non-neutral steering weights, as words. */
function steeringWords(code: number): string {
  const s = decodeSteering(code);
  return STEER_WEIGHTS.filter((w) => s[w] !== 0)
    .map((w) => STEER_WORDS[w][s[w] < 0 ? 0 : 1])
    .join(" · ");
}

/** The followed ant's odour as its neighbours' contact sense reads it: its numbers against its nest's, and the distance against its tolerance. */
function AntOdour({ col, i }: { col: Colony; i: number }) {
  const r = antOdour(col, i);
  return (
    <div className="mt-2 text-xs text-fg-3" aria-label="the ant's odour">
      <p className="flex items-center gap-1.5">
        <OdourSwatch values={r.axes.map((a) => a.value)} label="the ant's colour on the map" />
        <span>
          Odour, read by touch <Help to={{ tab: "guide", id: "strangers" }} label="strangers" />
        </span>
      </p>
      <div className="mt-1">
        <OdourBars rows={r.axes} />
      </div>
      <p className="mt-1 font-mono">{distanceText(r, "its nest")}</p>
    </div>
  );
}
