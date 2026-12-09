import { useEffect, useRef, useState } from "react";
import type { Game } from "../colony/index.ts";
import type { GameLoop } from "./gameLoop.ts";
import { colonyName } from "./names.ts";
import { PageProfile, type PageReport, type Spread } from "./pageProfile.ts";

// The `?profile=1` panel (ja-xsqv.1): a ten-second capture of the game as it plays on this device (pageProfile.ts), so a phone can say
// where its frames go: the pace reached, the tick and what follows it, the drawing, the frame gaps, and the tick by pass. The numbers
// can be copied as JSON for a PRD note or a bead.

interface Props {
  loop: GameLoop;
  game: Game;
  /** what to record of the game with the report */
  scene: PageReport["scene"];
  playing: boolean;
}

const ms = (s: Spread | null) => (s ? `${s.meanMs.toFixed(1)} / ${s.p95Ms.toFixed(1)}` : "—");
const parts = (o: Record<string, number>) =>
  Object.entries(o)
    .map(([k, v]) => `${k} ${v.toFixed(2)}`)
    .join(" · ");

export function PerformancePanel({ loop, game, scene, playing }: Props) {
  const [running, setRunning] = useState(false);
  const [report, setReport] = useState<PageReport | null>(null);
  const [copied, setCopied] = useState(false);
  const capture = useRef<PageProfile | null>(null);
  const sceneKey = JSON.stringify(scene);

  // A new game, a pause, a change of what is being measured or a hidden tab ends a capture: its numbers would mix two things.
  useEffect(() => {
    const stop = () => {
      if (!capture.current) return;
      loop.measure(null);
      capture.current = null;
      setRunning(false);
    };
    const hidden = () => document.hidden && stop();
    document.addEventListener("visibilitychange", hidden);
    return () => {
      document.removeEventListener("visibilitychange", hidden);
      stop();
    };
  }, [loop, game, playing, sceneKey]);

  const begin = () => {
    setCopied(false);
    setReport(null);
    setRunning(true);
    const p = new PageProfile(
      game,
      scene,
      (r) => {
        capture.current = null;
        setRunning(false);
        setReport(r);
      },
      () => performance.now(),
    );
    capture.current = p;
    loop.measure(p);
  };

  const json = report && JSON.stringify(report, null, 2);
  return (
    <aside
      aria-label="Performance capture"
      className="pointer-events-auto absolute bottom-20 left-3 z-30 max-w-[calc(100%-1.5rem)] rounded-md bg-panel p-2 text-xs shadow-lg"
    >
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={!playing || running}
          className="rounded border border-line px-2 py-1 disabled:opacity-50"
          onClick={begin}
        >
          {running ? "Measuring…" : "Measure 10 s"}
        </button>
        {!playing && !report && <span>Play the game to measure</span>}
        {report && (
          <output data-profile-pace={report.pace}>
            {report.pace.toFixed(2)}× of {String(report.scene.speed ?? "?")}×
          </output>
        )}
      </div>
      {report && json && (
        <details className="mt-1">
          <summary className="cursor-pointer">Where the time goes (mean / p95 ms)</summary>
          <p className="my-1">
            tick {ms(report.tick)} · after tick {ms(report.afterTick)} · {report.stepsPerFrame.toFixed(1)} steps a frame
          </p>
          <p className="my-1">
            drawing {ms(report.frameWork)} · frame gap {ms(report.frameGap)}
          </p>
          <p className="my-1">
            drawing by stage: {parts(report.drawing)} · {report.groundDeferred.toFixed(1)} ground chunks waiting a frame
          </p>
          <p className="my-1">tick by pass: {parts(report.passes.parts)}</p>
          <p className="my-1">ant loop by stage: {parts(report.passes.stages)}</p>
          <p className="my-1">
            colonies awake {report.census.awake} of {report.census.colonies} · ants moved {report.census.total.moved} of{" "}
            {report.census.total.tracked}, stood still {report.census.total.still}
            {report.census.flights > 0 ? ` · ${report.census.flights} queen's flight waiting` : ""}
          </p>
          {report.census.perColony.map((c) => (
            <p key={c.k} className="my-0.5 pl-2 text-fg-3">
              {colonyName(c.k)}: {c.awake ? "awake" : "ASLEEP"}, {c.alive} alive, moved {c.moved}, still {c.still}
              {c.still > 0
                ? ` (${Object.entries(c.stillModes)
                    .filter(([, n]) => n > 0)
                    .map(([m, n]) => `${m} ${n}`)
                    .join(", ")}; ${c.stillUnderground} below)`
                : ""}
              , held {c.held}, hosts {c.hosts}
            </p>
          ))}
          <button
            type="button"
            className="mb-1 rounded border border-line px-2 py-1"
            onClick={() =>
              void navigator.clipboard?.writeText(json).then(
                () => setCopied(true),
                () => setCopied(false),
              )
            }
          >
            {copied ? "Copied" : "Copy as JSON"}
          </button>
          <pre
            aria-label="Performance capture JSON"
            className="max-h-24 overflow-auto rounded border border-line p-1 font-mono"
            tabIndex={0}
          >
            {json}
          </pre>
        </details>
      )}
    </aside>
  );
}
