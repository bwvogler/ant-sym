# Nest lab

*A minimal fixture for working on nest architecture and underground behaviour (ja-ksqx, PRD §98). It is one growing colony and nothing else, played headless at full speed. It is scored against what real nests look like and against the nest's open bugs, and it runs on every idea PR. The owner asked for it on 2026-12-02: "I'm disappointed with how nests are."*

## Why

The nest is mostly scripted, not grown (docs/vision.md, the gap table's digging, chamber and mound rows):
- **The digging gate** compares the colony's head count with its total floor (`Colony.crowded`).
- **Chamber spacing** is imposed by depth (`chamberRoom`, `newChamberWay`).
- **Roles** are fixed by rows from the royal chamber (`roleFor`).
- **Carriers** walk to a chamber's centroid (`chamberGoal`), and spoil goes as far as the colony's total soil says (`spoilTo`).

The open bugs that measure it are `ja-rw75`, `ja-1m9j`, `ja-zamh`, `ja-stk`, `ja-cwu`, `ja-3po` and `ja-k4k.15.8`.

Until now the only ways to see a nest were a whole game or the slow chambers test. Nothing scored a nest's shape, and about 40 nest and dig constants can't be swept.

**Where this goes** (owner, 2026-12-02):
- Digging and upkeep should come from what each ant can really sense, chosen locally, as the rest of the sim does.
- Every sense must be reasonable.
- Every sense is also a signal the fungus could manipulate, so the lab will measure what manipulating it does.

## The fixture

- **The plane** (`nestLabArena`, `NEST_LAB_WORLD`):
  - 160 × 112 cells, rock but for a disc of radius 40 round the one hole;
  - six food piles inside the fence (radius 4, 20 a cell) that grow back over 5 minutes (`regrow` 300);
  - foraging is short, never runs dry, and nobody walks far.
- **The curtain** is the one world's own ground under the hole: its soil and rock, no buried food. **Natural caves are filled** (`fillCaves`) but for the founding shaft and royal chamber. A cave joined to the nest reads as nest no ant dug.
- **One colony** of 200, 300 or 600 workers at the start, growing to 3× (`cap`), its queen and brood as a game starts them. The game's own birth, ageing and food rules apply. Nothing is provisioned by hand.
- **Off:** no rival, no fungus, no aphids, no regrowth outside the fence, and no founding (`autoFound` off; a queen that flies is lost: `loseFlights`).
- **The local rule** plays the colony: offline, no Jev, no spend.
- The fixture only builds a game and reads it, so the golden masters hold (`npm run test:golden`, bit-exact). The scripted-read counters are plain counts the game never reads.

## The measures (`nestMetrics.ts`)

**Architecture**, over the open cells below the ground joined to the hole and the colony's chambers:
- chambers, floor, floor per worker, nest cells, tunnel cells, deepest row;
- `areaDepthR`: chamber area against depth;
- `gapDepthR`: the gap to the stacked chamber above against depth;
- `topHeavy`: the share of chamber area in the upper half;
- `stacked`: the most chambers over one column;
- junctions (where three or more ways cross the ring two cells out, counting only cells joined to it close by; a branch point's touching cells are one junction), dead ends, loops (an island of 6+ cells of ground ringed by the nest);
- the mean path from the hole to each chamber and its tortuosity;
- brood's distance from royal, and stores below reception.
- a kept nest (the owner's goal, PRD §103): `emptyChambers` and `emptyChamberShare` (chambers with no brood and no food lying in them, the queen's aside, and their share of chamber cells), `largestChamber`, `wideCells` (cells open on all six sides: a space more than two rows high; `wideTunnelCells` are those outside any chamber), `thickTunnelShare` (the share of tunnel cells with four or more tunnel neighbours: a one-cell passage has two, a three-way fork three, so this tells a one-wide tunnel from a two-wide one, which `wideTunnelCells` cannot; chamber cells do not count, so a passage along a chamber's wall is not thick, owner, `ja-ksqx.6.20`), `islands` and `islandMedian` (pieces of ground the nest rings right round, of any size, and their median size in cells; `loops` counts those of 6 cells or more), `loopsPer100` (loops per 100 tunnel cells), `cutOffCells` (open cells within 2 of the nest's box that no way joins to the hole; with the lab's `caves` on, natural caves in that box count too).

**Behaviour**, sampled twice a second:
- each soil load's time from dig to drop, and each food load's time carried underground: p50, p90 and the share over 120 s;
- the most loads held past 120 s at once;
- the share of ants underground standing on one cell for 20 s;
- `ageDepthR`: age against depth over the ants underground;
- `idleTunnelShare` (and `idleTunnelCells`): tunnel cells no ant has stood in for 5 minutes (a cell is noted when an ant enters and when it leaves it, every tick); `idleChambers`: chambers no ant has stood in for as long;
- **Fills** (R0 of [nest-restructuring.md](nest-restructuring.md), PRD §110; whenever the colony's fill counters move, the probe reads the cells within two steps of each ant underground for a fill made in that tick, and never writes to the game):
  - `fillEvents`: fills seen below ground, and `fillEventShare`, over `soilDug` (which counts a cell dug, filled and dug again twice, and leaves out the nest the colony starts with). `fillMissed`: fills counted by the colony that the probe could not place (the carrier died in the same tick); they are never placed later.
  - `fillStanding`: cells filled and still filled when read. `fillStandingShare` is the field studies' figure, soil left below ground over all the soil taken out for the nest: standing fills over the nest's open cells (the starting nest among them) plus the standing fills. It is scored against a 17 % ceiling, seed by seed. `fillRedug`: fills dug out again.
  - What each fill closed, read at the end of the tick it was made in: `fillsEnd` (a dead end, or the edge of a wide space), `fillsCut` (some of its sides are still joined to the hole and some no longer are), `fillsPocket` (none of its sides is joined to the hole: a fill made in a part already cut off, which cuts nothing new), and, when every side is still joined the other way round, `fillsLoop` (the fill joined two or more pieces of ground of 6 cells or more, the island `loops` counts: a loop closed) or `fillsNarrow` (it joined at most one such piece: a wide space's ragged middle, or a small island joined to its wall). `loopsClosed` and `loopsClosedPerHour` count the loops, not the fills: a fill at a three-way junction can close two, and they are the pieces that large, less one (the ground outside the nest is always one).
  - The stranding guard: `fillsCut` is scored against 0, and `strandedAnts`, `strandedBrood`, `strandedFood` and `strandedChamberCells` count what lay beyond each cut when it was made. A lab measure, not something an ant reads.
- floor per worker is reported, not scored (see Targets);
- births, population, stored food, soil dug, out and refilled.

**Scripted reads** (`Colony.scriptedReads`): per sim-minute, how often the nest code chose from something an ant can't sense. The counted reads are `crowded`, `chamberRoom`, `chamberDepth`, `widenDepth`, `broodPull`, `roleFor`, `chamberGoal` and `moundReach`. Fewer, for the same or a better scorecard, is progress (docs/vision.md). The report shows each read on its own row, so a change is judged by the read it retires; the baseline is in PRD §98.

**Casts:** the dug nest as text, two rows a character so a cell is about square, chambers lettered by role, in the PR comment. As a PNG, in the run's artifact and with `--png`.

### Targets

`NEST_TARGETS` scores a run pass, near or fail. The literature gives signs and ratios, not the sim's sizes, so the bands are on those:

| Measure | Pass | Why | Source |
|---|---|---|---|
| `areaDepthR` | ≤ −0.2 | chambers largest near the top | Tschinkel 2004, *Pogonomyrmex badius* (J. Insect Sci. 4:21, PMC528881) |
| `gapDepthR` | ≥ 0.2 | the gap between stacked chambers grows with depth | Tschinkel 2004 |
| `topHeavy` | ≥ 0.5 | most chamber area in the upper half | proxy for "largest near the top" (Tschinkel 2004); the 0.5 is ours, not the paper's |
| `stacked` | ≥ 3 | chambers stacked down a shaft (the "shish-kebab") | proxy for the shaft-and-chambers unit (Tschinkel 2018, Myrmecol. News); the count of 3 is `ja-stk`'s bar, not the paper's |
| `ageDepthR` | ≤ −0.1 | the young deep, the old near the top | Tschinkel 2004; `ja-zamh` |
| `soilHeldMax` | 0 | no soil carrier holds its pellet past 120 s | `ja-k4k.15.8` |
| `soilLoadsOver120` | ≤ 5 % | soil loads out within 120 s | `ja-cwu` (about 15 % of trips, 2026-11) |
| `foodLoadsOver120` | ≤ 5 % | food carried underground delivered within 120 s | `ja-cwu`, `ja-3po` |
| `fillStandingShare` | ≤ 17 % | soil put back and still there, over all the soil taken out for the nest (a ceiling, not a goal) | Tschinkel & Seal 2016; [nest-restructuring.md](nest-restructuring.md) |
| `fillsCut` | 0 | no fill cuts open cells off from the hole | `ja-ksqx.9.2` |

**Floor per worker is not scored.** The source (*Odontomachus brunneus*, J. Insect Sci. 10:64) is an absolute level, about 2 cm² of floor per worker whatever the nest's size, and turning it into cells needs the sim's real cell size, which is not known. A measure of floor per worker against its value at minute 10 was tried and dropped (review of #483): the colony is near its 3× cap by minute 10 (600 workers: 1,669 of 1,800), so it only measured the nest catching up. The growth table in the comment shows floor over time. `ja-rw75` stays open until the cell size is settled and the band can be absolute.

`ageDepthR` is read once, from the ants underground at the last snapshot, so its range over three seeds is wide (−0.32, −0.15 and −0.02 at 300 ants, seeds 1–3): read the sign over seeds, not one value.

Near bands are in the code. The literature is summarised in [nest-and-home.md](nest-and-home.md#nest-structure).

## Running it

- **Locally:**
  - `node scripts/nest-lab.mjs run --sizes 200 --seeds 1 --minutes 10 --png out/nest`;
  - `--set colony.<path>=v1,v2` (also `game.`, `world.`, `cap`) runs each value beside `default`; the nest's own tuning is `colony.digging.<name>` (`widen`, `chamberGap`, `floorPerAnt`, `roomyDig`, `fork` and the rest of `DIGGING` in `colony/params.ts`, each the constant of `tuning/nest.ts` or `tuning/dig.ts` it is named for), several at once with several `--set`;
  - `--variants experiments/nest-lab/<file>.json` runs named bundles; a bundle is a set of overrides on the current default, so since the 2026-12-11 digging default (PRD §103) the older files (`stall.json`'s `tipAllStall60` and the like) mean something else when re-run; `big.json`'s `bigOldDefault` plays the old digging;
  - `merge` and `report` join and print JSON from separate runs.
  - `--help` has the rest.
- **On a PR:** add the label `nest-lab`.
  - `.github/workflows/nest-lab.yml` plays the PR's head and its merge base with the base branch (where the branch left it, so a main that has moved on is not in the deltas) side by side on one runner per size and seed: 200, 300 and 600 workers, seeds 1–3, 30 sim-minutes.
  - It also plays any variants in the head's `experiments/nest-lab/variants.json`.
  - It posts one comment, edited on each push, and puts the PNGs and JSON in the run's `nest-lab` artifact.
  - A base without the lab plays head only.
- **The founding assay** (`ja-ksqx.6.8`): `node scripts/nest-lab.mjs run --founding --seeds 1-5` starts each colony as a queen and 5 workers in the founding shaft and royal chamber, with room to grow to 40× that (a cap of 3 holds them at 15, and nothing ever crowds the nest), for 30 minutes. The report adds a table of the seeds that grew (2× the start by minute 10) and dug (a chamber beyond the royal one by minute 30), with the minute and the ants of the first chamber beyond the royal one (today: minute 16–22 at 196–200 ants, the cap). It is the founding half of S1's gate ([sensed-digging](sensed-digging.md)); today's scripted founding passes 5/5. It runs locally (five seeds take about a minute on four cores); the workflow does not pass `--founding` yet.
- **A colony that keeps brood** (`ja-ksqx.6.10`): the lab colony fills its cap (3× the start) in about 5 minutes, stops laying, and has no brood until workers start to die of age near minute 25. `--variants experiments/nest-lab/steady.json` plays `steady` (`colony.lifespan` 600 s against 3,600: workers age out and are replaced all through the run, so there is brood at every 5-minute snapshot) and `steadySensed` (the same with every sensed slice on). Judge anything that reads brood (S2's cues, a chamber's contents) on these arms. The short life is the lab's device, not a claim about ants. The arm is **a different colony, to be compared with `steadySensed` or another steady arm, never with `default`.** Steady against default on seeds 1–3 (200 workers, 30 minutes; the review of #509 measured them): births 1,682–1,704 against 412–425; deaths 1,335–1,351 against 15–33, and the dead underground lie as corpses until carried out; it never fills its cap (547–553 ants at the end, 520–587 at the snapshots, against 591–597); soil dug 1,406–1,981 against 1,929–3,396 (27–42 % less, seed by seed) and nest cells 22–40 % fewer; `ageDepthR`, a scored target, −0.50 to −0.60 against −0.14 to −0.41; jobs turn over six times as fast (the age bands are shares of the life). The 200 founders start up to half a life old, so all of them die between about minute 3.5 and 13: the first third of a run is a turnover wave. Whether this arm or another way of keeping brood (laying on at the cap, a rising cap) is the lab's standard for brood-reading slices is the owner's decision.
- **Dispatch:** `nest-lab.yml` from the Actions tab for longer runs, more seeds and sweeps.

The `nest-lab` skill has the procedure for an idea: one PR each, judged by the worst seed and confirmed on fresh seeds.

**Speed** (this machine, one core, seed 1, 30 sim-minutes, the colony growing to 3×):

| Start | End | ms/tick (mean) | Wall time |
|---|---|---|---|
| 200 | 591 | 2.8 | 2.5 min |
| 300 | 896 | 3.9 | 3.5 min |
| 600 | 1,783 | 7.1 | 6.4 min |

## Next

These are on the epic, not built:
- **Milestone 2: digging from the senses.**
  - **Built (M2a, `ja-ksqx.2`):** the nest and dig constants are in `ColonyParams.digging` so `--set` reaches them, goldens bit-exact.
  - One seam where an ant's nest choices are made from a record of cues it has at its body:
    - nestmates met within reach;
    - brood odour;
    - gravity and its depth by gravity;
    - the soil face;
    - floor marks;
    - fresh pellets' building pheromone (Khuong et al. 2016; a research note first);
    - its load.
  - Today's scripted path stays as the `legacy` variant.
  - Roles come from what a chamber holds, not its row.
  - Each new cue goes through `adding-mechanics` before it reaches the game.
- **Milestone 3: what manipulating a sense would do.**
  - Built (PRD §103, `ja-ksqx.3`): `--set colony.perturb.share=0.3 --set colony.perturb.room=0` (with the sensed cues on), or `--variants experiments/nest-lab/perturb.json`, makes a share of ants read one cue with a gain, as infected hosts might. There is no `--perturb` flag.
  - The sensitivity table is in PRD §103: silencing the room cue stops chamber work (the one candidate lever); what it costs the colony the lab cannot show yet.
- **Follow-ups:**
  - PNGs hosted on the `gh-pages` previews so the comment shows them inline;
  - multi-hour runs checkpointed with `Game.save`/`load`.
