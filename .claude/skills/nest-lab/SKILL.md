---
name: nest-lab
description: "Tries an idea for jev-ants nest architecture or underground behaviour (digging, chambers, roles, tunnels, spoil, backfill, soil or food carriers stalling underground, zoning by age) in the nest lab: one growing colony alone on a fenced plane, scored against Tschinkel's nests and the nest's open bugs, base against head on a PR labelled nest-lab (nest-lab.yml posts the scorecard and the nest's picture as one comment) or locally with scripts/nest-lab.mjs. Use whenever you change how ants dig or keep the nest, prototype a nest sense or rule, compare nest settings, ask what the nest looks like after N minutes, or the user says nest lab, nests, chambers, tunnels or architecture. Not for whole-game assays over seeds (running-assays), one game's events (watching-a-game) or designing a new mechanic before code (adding-mechanics)."
---

# Nest lab

The lab (`web/src/colony/nestLab.ts`, `nestMetrics.ts`; docs/nest-lab.md; PRD §98) plays one colony of 200, 300 or 600 workers, growing up to 3×, on a disc of open ground fenced by rock with food that grows back inside the fence. There is no rival, fungus or founding, and the curtain has no natural caves, so every open cell below ground was dug by the ants. It plays the local rule: offline, no Jev, no spend. It only reads the game, so the golden masters hold.

## Hard rules
- **An idea is its own PR.** Branch `claude/nest-<idea>` from `main`, open the PR (draft is fine), add the label `nest-lab`, `subscribe_pr_activity`, and end the turn. The comment it posts wakes you. Several ideas can run at once, one PR each.
- **Judge by the worst seed, and confirm on fresh seeds** before calling an idea better: dispatch `nest-lab.yml` on the branch with `seeds` 4-8 (CLAUDE.md; PRD §42).
- **A lab variant is a prototype.** A new sense or rule that reads what an ant can't sense must not reach the game. Any new cue goes through `adding-mechanics` (a research note with primary sources, a PRD section and an epic) before it is merged as behaviour. Removing a scripted read is progress: the scorecard's `scriptedPerMin` counts them (`Colony.scriptedReads`).
- A behaviour change re-records the goldens (`GOLDEN_WRITE=1`) and says so; a lab-only change keeps them bit-exact.

## Locally (seconds to minutes)
- `node scripts/nest-lab.mjs run --sizes 200 --seeds 1 --minutes 10 --png out/nest` prints the scorecard and the nest as text. Read a PNG to see it.
- `--set colony.backfill.hold=30,60` (paths under `colony.`, `game.`, `world.` or `cap`) runs each value beside `default`.
- `--variants experiments/nest-lab/<file>.json` runs named bundles: `{"variants": {"name": {"colony": {...}}}}`. `experiments/nest-lab/steady.json` is the colony that keeps brood all run (short worker lives): use it for anything that reads brood or a chamber's contents, and compare `steady` only with `steadySensed`, never with `default` (the short life changes the nest: docs/nest-lab.md).
- Speed, measured: about 2.8 ms a tick for 200 ants growing to ~600, 3.9 ms for 300, so a 30-minute run takes 2.5-3.5 minutes on one core. `node scripts/nest-lab.mjs --help` has the rest.

## On GitHub
- **On a PR labelled `nest-lab`:** each push plays the head against its merge base with main (where the branch left it), sizes 200, 300 and 600, seeds 1-3, 30 sim-minutes, one runner per size and seed, about 10 minutes in all (the first run took 7.5). A head with `experiments/nest-lab/variants.json` also plays those variants. The result is one comment, edited on each push (marker `<!-- nest-lab`), read with `gh api repos/bwvogler/ant-sym/issues/<n>/comments`. The PNGs are in the run's `nest-lab` artifact.
- **Dispatch** (`workflow_dispatch` on `nest-lab.yml` with `ref` the branch and inputs `sizes`, `seeds`, `minutes`, `set`, `variants`): longer runs, more seeds, sweeps. Give the owner the run's link from the tool's result.

## Reading the comment
- **Scored rows** (✅ pass, 🟡 near, ❌ fail: seeds in each band):
  - `areaDepthR` < 0, `gapDepthR` > 0 and `topHeavy`: Tschinkel's profile;
  - `stacked` ≥ 3 and `topHeavy` ≥ 0.5 are proxies, not numbers from the papers;
  - `ageDepthR` < 0: the young deep (one snapshot at the end, so the sign over seeds matters, not one value);
  - soil and food loads past 120 s: `ja-k4k.15.8`, `ja-cwu`.
  - The bands and their sources are in `NEST_TARGETS`.
- **Reported rows:** chambers, floor, floor per worker (not scored: the source is an absolute level and the cell size isn't known), depth, junctions, dead ends, loops, path from the hole, soil dug and refilled, `scriptedPerMin`.
- Each cell is the median (min–max) over seeds, with its change from the baseline (`base · default` on a PR).
- The casts: R royal, B brood, S store, E reception, M midden, C a chamber with no role, █▀▄ tunnel, ░ rock, v the hole.
