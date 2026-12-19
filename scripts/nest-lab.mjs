// Offline, no key, no spend: the nest lab (docs/nest-lab.md, PRD §98). One growing colony on a fenced plane with food inside the
// fence, no rival, no fungus, no founding (colony/nestLab.ts), played on the local rule; its nest scored against the literature and
// the nest's open bugs (colony/nestMetrics.ts NEST_TARGETS), with a picture of the dug nest.
//
// Usage: node scripts/nest-lab.mjs run [--sizes 200,300,600] [--seeds 1-3] [--minutes 60] [--every 10]
//          [--set colony.backfill.hold=30,60] [--set colony.digging.widen=0,0.6] [--variants experiments/nest-lab/<file>.json] [--arm head]
//          [--json out.json] [--png dir/] [--jobs N] [--quiet] [--founding]
//        node scripts/nest-lab.mjs merge <file.json ...> --json out.json
//        node scripts/nest-lab.mjs report <file.json ...> [--base <arm>] [--md out.md] [--casts | --casts-smallest]
//
// run plays every variant × size × seed on a pool of worker threads and prints the report. A variant is the code as it is
// ("default"), each --set combination (paths under colony., game., world., or cap; several --set flags run their cross
// product), and each named variant of a --variants file: {"variants": {"<name>": {"colony": {...}, "game": {...}, "world":
// {...}, "cap": 3}}}. --arm names the code the runs were made on (default "head"); the workflow runs the PR's base as "base".
// --founding plays the founding assay (PRD §103, ja-ksqx.6.8) instead: a queen and 5 workers, 40× room to grow, 30 minutes, and the
// report adds whether each seed grew and dug its first chambers (FOUNDING_LINE in nestMetrics.ts).
// --json writes every run (its snapshots, final metrics and cast); --png writes each run's cast as <arm>-<variant>-<size>-s<seed>.png.
//
// merge joins --json files from separate runners (one per size and seed) into one; report prints the scorecard of one or more
// --json files as markdown: per size, each measure's median and range over seeds for every arm and variant, its delta from the
// baseline (arm --base, default "base" if present, else the first arm; variant "default"), how many seeds pass each target, the
// growth over time and, with --casts, the median seed's nest as text (--casts-smallest: for the smallest size only). .github/workflows/nest-lab.yml posts it on a PR labelled
// nest-lab (the nest-lab skill).
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { join } from "node:path";
import { crc32, deflateSync } from "node:zlib";
import { isMainThread, parentPort, Worker, workerData } from "node:worker_threads";
import { helpAndExit } from "./lib/usage.mjs";
helpAndExit(import.meta.url);

function fail(msg) {
  console.error(msg);
  process.exit(1);
}

function range(s) {
  return s.split(",").flatMap((part) => {
    const [a, b] = part.split("-").map(Number);
    return b === undefined ? [a] : Array.from({ length: b - a + 1 }, (_, i) => a + i);
  });
}

function parse(v) {
  if (v === "true" || v === "false") return v === "true";
  const n = Number(v);
  return Number.isNaN(n) ? v : n;
}

/** The --set combinations as variants, after "default" (no patch): {name, spec patch}. */
function combos(sets) {
  if (!sets.length) return [{ name: "default", patch: {} }];
  let out = [{ name: "default", patch: {} }];
  for (const { path, values } of sets)
    out = out.flatMap((c) =>
      values.map((v) => {
        const patch = structuredClone(c.patch);
        const keys = path.split(".");
        if (!["colony", "game", "world", "cap"].includes(keys[0])) fail(`--set ${path}: the path starts under colony, game, world or cap`);
        if (keys.some((k) => k === "__proto__" || k === "constructor" || k === "prototype")) fail(`--set ${path}: no such key`);
        let at = patch;
        for (const key of keys.slice(0, -1)) at = at[key] ??= {};
        at[keys.at(-1)] = v;
        return { name: c.name === "default" ? `${path}=${v}` : `${c.name} ${path}=${v}`, patch };
      }),
    );
  // The code as it is, always: the baseline each combination is read against.
  return [{ name: "default", patch: {} }, ...out];
}

async function main() {
  const args = process.argv.slice(2);
  const cmd = args[0];
  if (cmd === "merge") return merge(args.slice(1));
  if (cmd === "report") return reportCmd(args.slice(1));
  if (cmd !== "run") fail("node scripts/nest-lab.mjs run|merge|report … (--help)");
  let sizes = [200, 300, 600];
  let seeds = range("1-3");
  let minutes = 60;
  let every = 10;
  let everySet = false;
  let arm = "head";
  let json;
  let png;
  let jobs = availableParallelism();
  let quiet = false;
  let founding = false;
  let sized = false;
  let timed = false;
  const sets = [];
  const files = [];
  for (let k = 1; k < args.length; k++) {
    const a = args[k];
    if (a === "--sizes") ((sizes = args[++k].split(",").map(Number)), (sized = true));
    else if (a === "--seeds") seeds = range(args[++k]);
    else if (a === "--minutes") ((minutes = Number(args[++k])), (timed = true));
    else if (a === "--founding") founding = true;
    else if (a === "--every") ((every = Number(args[++k])), (everySet = true));
    else if (a === "--arm") arm = args[++k];
    else if (a === "--json") json = args[++k];
    else if (a === "--png") png = args[++k];
    else if (a === "--jobs") jobs = Number(args[++k]);
    else if (a === "--quiet") quiet = true;
    else if (a === "--variants") files.push(args[++k]);
    else if (a === "--set") {
      const [path, values] = args[++k].split("=");
      sets.push({ path, values: values.split(",").map(parse) });
    } else fail(`unknown option ${a}`);
  }
  if (sizes.some((n) => !(n > 0)) || seeds.some((s) => !Number.isInteger(s)) || !(minutes > 0))
    fail("--sizes, --seeds and --minutes must be positive");
  const { FOUNDING_WORKERS, FOUNDING_CAP } = await import("../web/src/colony/experiment.ts");
  if (founding) {
    if (!sized) sizes = [FOUNDING_WORKERS];
    if (!timed) minutes = 30;
    // Finer snapshots: the table says when the first chamber was dug (to the nearest two minutes), not only whether.
    if (!everySet) every = 2;
  }
  const variants = combos(sets);
  if (founding) for (const v of variants) v.patch.cap ??= FOUNDING_CAP;
  for (const f of files) {
    const v = JSON.parse(readFileSync(f, "utf8")).variants ?? {};
    for (const [name, patch] of Object.entries(v)) variants.push({ name, patch });
  }
  const tasks = [];
  for (const v of variants)
    for (const workers of sizes)
      for (const seed of seeds)
        tasks.push({ arm, variant: v.name, patch: v.patch, founding, spec: { ...v.patch, seed, workers, minutes, every } });
  const t0 = Date.now();
  const runs = await pool(tasks, Math.max(1, Math.min(jobs, tasks.length)), quiet);
  if (!quiet) console.error(`${tasks.length} runs in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  const out = { lab: 1, runs };
  if (json) writeFileSync(json, JSON.stringify(out));
  if (png) {
    mkdirSync(png, { recursive: true });
    const { castPixels } = await import("../web/src/colony/experiment.ts");
    for (const r of runs) writeFileSync(join(png, `${fileName(r)}.png`), encodePng(castPixels(r.cast, 6)));
  }
  console.log(await report(runs, { casts: true }));
}

/** A run's file name: arm, variant, size and seed, safe for a path. */
function fileName(r) {
  return `${r.arm}-${r.variant}-${r.workers}-s${r.seed}`.replace(/[^A-Za-z0-9._=-]+/g, "_");
}

/** Run the tasks on `jobs` worker threads; each result is the task's labels and its NestLabResult. */
function pool(tasks, jobs, quiet) {
  return new Promise((resolve, reject) => {
    const results = new Array(tasks.length);
    let next = 0;
    let done = 0;
    let live = 0;
    const start = () => {
      if (next >= tasks.length) return;
      const k = next++;
      const t = tasks[k];
      live++;
      const w = new Worker(new URL(import.meta.url), { workerData: t.spec });
      w.once("message", (r) => {
        results[k] = { arm: t.arm, variant: t.variant, patch: t.patch, ...(t.founding ? { founding: true } : {}), ...r };
        if (!quiet)
          console.error(
            `${t.arm} ${t.variant} ${t.spec.workers} ants seed ${t.spec.seed}: ${r.msPerTick.toFixed(2)} ms/tick, ${r.metrics.population} ants, ${r.metrics.chambers} chambers`,
          );
      });
      w.once("error", reject);
      w.once("exit", (code) => {
        live--;
        if (code !== 0 && !results[k]) return reject(new Error(`run ${k} exited ${code}`));
        if (++done === tasks.length) resolve(results);
        else start();
      });
    };
    for (let j = 0; j < jobs; j++) start();
    if (!tasks.length) resolve(results);
    void live;
  });
}

async function work() {
  const { runNestLab } = await import("../web/src/colony/experiment.ts");
  const r = runNestLab(workerData);
  parentPort.postMessage(r);
}

function merge(args) {
  let json;
  const files = [];
  for (let k = 0; k < args.length; k++) {
    if (args[k] === "--json") json = args[++k];
    else files.push(args[k]);
  }
  if (!json || !files.length) fail("merge <file.json ...> --json out.json");
  const runs = files.flatMap((f) => JSON.parse(readFileSync(f, "utf8")).runs);
  const seen = new Set();
  for (const r of runs) {
    const k = `${r.arm}|${r.variant}|${r.workers}|${r.seed}`;
    if (seen.has(k)) fail(`merge: ${k} is in two files`);
    seen.add(k);
  }
  writeFileSync(json, JSON.stringify({ lab: 1, runs }));
}

async function reportCmd(args) {
  let md;
  let base;
  /** @type {boolean | "smallest"} */
  let casts = false;
  const files = [];
  for (let k = 0; k < args.length; k++) {
    if (args[k] === "--md") md = args[++k];
    else if (args[k] === "--base") base = args[++k];
    else if (args[k] === "--casts") casts = true;
    else if (args[k] === "--casts-smallest") casts = "smallest";
    else files.push(args[k]);
  }
  if (!files.length) fail("report <file.json ...> [--base <arm>] [--md out.md] [--casts | --casts-smallest]");
  const runs = files.flatMap((f) => JSON.parse(readFileSync(f, "utf8")).runs);
  const text = await report(runs, { base, casts });
  if (md) writeFileSync(md, text);
  else console.log(text);
}

// ---------------------------------------------------------------- the report

/** Measures reported beside the scored ones, in this order. */
const SHOWN = [
  "population",
  "births",
  "stored",
  "chambers",
  "floor",
  "floorPerWorker",
  "nestCells",
  "maxDepth",
  "junctions",
  "deadEnds",
  "loops",
  "meanPath",
  "tortuosity",
  "soilDug",
  "soilFilled",
  "soilLoadP90",
  "foodLoadP90",
  "stillShare",
  "scriptedPerMin",
  // One row for each read, so a slice is judged by the read it retires (Colony.scriptedReads; docs/sensed-digging.md).
  "scripted.crowded",
  "scripted.chamberRoom",
  "scripted.chamberDepth",
  "scripted.widenDepth",
  "scripted.broodPull",
  "scripted.roleFor",
  "scripted.chamberGoal",
  "scripted.moundReach",
  // The plane mound (S4, PRD §103): cells with spoil, the farthest from the hole, the mean distance, the tallest heap.
  "moundCells",
  "moundR",
  "moundMean",
  "moundMax",
  // A kept nest (PRD §103): brood at home, chambers that hold nothing, the biggest chamber, cells open on every side (and
  // those of them outside any chamber), open cells cut off from the hole, tunnel cells and chambers no ant used in the
  // last five minutes.
  "brood",
  "emptyChambers",
  "emptyChamberShare",
  "largestChamber",
  "broodAreaRatio",
  "wideCells",
  "wideTunnelCells",
  "thickTunnelShare",
  "islands",
  "islandMedian",
  "loopsPer100",
  "cutOffCells",
  "idleTunnelShare",
  "idleChambers",
  // Fills (R0, PRD §110): fills seen below ground and their share of soil dug, those still standing, cells filled and dug
  // out again, what each fill closed (a dead end or edge, a narrowing, a loop, a cut; fills in a part already cut off), what a cut stranded, fills not placed.
  "fillEvents",
  "fillEventShare",
  "fillStanding",
  "fillRedug",
  "fillsEnd",
  "fillsNarrow",
  "fillsLoop",
  "loopsClosed",
  "loopsClosedPerHour",
  "fillsPocket",
  "strandedAnts",
  "strandedBrood",
  "strandedFood",
  "strandedChamberCells",
  "fillMissed",
  "looseFilled",
];

const median = (xs) => {
  const s = xs.filter((x) => Number.isFinite(x)).sort((a, b) => a - b);
  if (!s.length) return NaN;
  const m = s.length >> 1;
  return s.length & 1 ? s[m] : (s[m - 1] + s[m]) / 2;
};

function fmt(v) {
  if (v === undefined || Number.isNaN(v)) return "–";
  if (!Number.isFinite(v)) return v > 0 ? "∞" : "−∞";
  const a = Math.abs(v);
  if (a >= 1000) return Math.round(v).toLocaleString("en-US");
  if (a >= 10) return v.toFixed(0);
  if (a >= 1) return v.toFixed(1);
  return v.toFixed(2);
}

/** A list's median and its range over seeds, "–" when no seed has a number. */
function spread(xs) {
  const vs = xs.filter((x) => Number.isFinite(x));
  if (!vs.length) return "–";
  return vs.length === 1 ? fmt(vs[0]) : `${fmt(median(vs))} (${fmt(Math.min(...vs))}–${fmt(Math.max(...vs))})`;
}

function delta(v, b) {
  if (!Number.isFinite(v) || !Number.isFinite(b)) return "";
  const d = v - b;
  if (Math.abs(d) < 1e-9) return " (=)";
  return ` (${d > 0 ? "+" : "−"}${fmt(Math.abs(d))})`;
}

/**
 * The markdown report of a set of runs.
 * @param {any[]} runs
 * @param {{ base?: string, casts?: boolean | "smallest" }} [opts]
 */
export async function report(runs, opts = {}) {
  const { base, casts = false } = opts;
  const { NEST_TARGETS, verdict, castText, FOUNDING_LINE, foundingVerdict } = await import("../web/src/colony/experiment.ts");
  const groupKey = (r) => `${r.arm} · ${r.variant}`;
  const arms = [...new Set(runs.map((r) => r.arm))];
  const baseArm = base ?? (arms.includes("base") ? "base" : arms[0]);
  const baseKey = `${baseArm} · default`;
  const groups = [...new Set(runs.map(groupKey))].sort((a, b) => (a === baseKey ? -1 : b === baseKey ? 1 : a.localeCompare(b)));
  const sizes = [...new Set(runs.map((r) => r.workers))].sort((a, b) => a - b);
  const seeds = [...new Set(runs.map((r) => r.seed))].sort((a, b) => a - b);
  const minutes = [...new Set(runs.map((r) => r.minutes))];
  const out = [];
  out.push(`### Nest lab`);
  out.push(
    `${minutes.join("/")} sim-minutes, seeds ${seeds.join(", ")}, sizes ${sizes.join(", ")}; baseline **${baseKey}**. ` +
      `Each cell: median over seeds (min–max), and its change from the baseline's median. ✅ pass · 🟡 near · ❌ fail: seeds in each band.`,
  );
  // A cell is one size and seed. When the base arm ran at all, a cell the head has and the base lacks (its runner's base run
  // failed) reads against nothing: say so, since its deltas are over the cells both arms ran. Green either way (the head is scored).
  if (arms.includes("base")) {
    const cell = (r) => `${r.workers}|${r.seed}`;
    const all = new Set(runs.map(cell));
    const have = new Set(runs.filter((r) => r.arm === "base" && r.variant === "default").map(cell));
    if (have.size < all.size)
      out.push(`⚠️ base missing for ${all.size - have.size} of ${all.size} cells: deltas are over the cells both have.`);
  }
  const ms = groups.map((g) => `${g} ${fmt(median(runs.filter((r) => groupKey(r) === g).map((r) => r.msPerTick)))} ms/tick`);
  out.push(`Speed: ${ms.join("; ")}.`);
  for (const n of sizes) {
    out.push(`\n#### ${n} ants at the start`);
    const of = (g) => runs.filter((r) => r.workers === n && groupKey(r) === g);
    const col = (g, m) =>
      of(g)
        .map((r) => r.metrics[m])
        .filter((v) => v !== undefined && v !== null);
    out.push(`| measure | target | ${groups.join(" | ")} |`);
    out.push(`|---|---|${groups.map(() => "---").join("|")}|`);
    const baseRuns = of(baseKey);
    // A delta compares the medians over the cells (seeds) both arms ran, so a missing base run does not mix seed sets.
    const paired = (g, m) => {
      const cells = new Set(of(g).map((r) => r.seed));
      const both = baseRuns.filter((r) => cells.has(r.seed)).map((r) => r.seed);
      const pick = (rs) => rs.filter((r) => both.includes(r.seed)).map((r) => r.metrics[m]);
      return [median(pick(of(g))), median(pick(baseRuns))];
    };
    for (const t of NEST_TARGETS) {
      const cells = groups.map((g) => {
        const vs = col(g, t.metric);
        const counts = { pass: 0, near: 0, fail: 0 };
        for (const r of of(g)) {
          const v = verdict(t, r.metrics[t.metric] ?? NaN);
          if (v in counts) counts[v]++;
        }
        const [m, b] = paired(g, t.metric);
        const marks = `${counts.pass ? `✅${counts.pass}` : ""}${counts.near ? `🟡${counts.near}` : ""}${counts.fail ? `❌${counts.fail}` : ""}`;
        return `${spread(vs)}${g === baseKey ? "" : delta(m, b)} ${marks}`.trim();
      });
      out.push(`| ${t.metric} | ${band(t)} | ${cells.join(" | ")} |`);
    }
    for (const m of SHOWN) {
      const cells = groups.map((g) => {
        const vs = col(g, m);
        return `${spread(vs)}${g === baseKey ? "" : delta(...paired(g, m))}`;
      });
      out.push(`| ${m} | | ${cells.join(" | ")} |`);
    }
    // The founding assay (run --founding): per group, how many seeds grew and dug their first chambers by FOUNDING_LINE.
    if (runs.some((r) => r.workers === n && r.founding)) {
      out.push(
        `\n**Founding assay** (a queen and ${n} workers; pass: ${FOUNDING_LINE.popTimes}× the start by minute ${FOUNDING_LINE.popMinute} and ${FOUNDING_LINE.chambersBeyondRoyal}+ chamber beyond the royal one by minute ${FOUNDING_LINE.chamberMinute}, PRD §103)`,
      );
      out.push(
        `| group | seeds that grew | seeds that dug | seeds that pass | ants at minute ${FOUNDING_LINE.popMinute}: × start | chambers beyond royal at minute ${FOUNDING_LINE.chamberMinute} | minute of the first chamber beyond royal | ants then |`,
      );
      out.push("|---|---|---|---|---|---|---|---|");
      for (const g of groups) {
        const vs = of(g)
          .filter((r) => r.founding)
          .map((r) => foundingVerdict(r.snapshots, r.workers));
        if (!vs.length) continue;
        const k = (f) => `${vs.filter(f).length}/${vs.length}`;
        out.push(
          `| ${g} | ${k((v) => v.grew)} | ${k((v) => v.dug)} | ${k((v) => v.pass)} | ${spread(vs.map((v) => v.popTimes))} | ${spread(vs.map((v) => v.chambersBeyondRoyal))} | ${spread(vs.map((v) => v.firstChamberMinute))} | ${spread(vs.map((v) => v.antsAtFirstChamber))} |`,
        );
      }
    }
    // Growth: the median over seeds at each snapshot.
    out.push(`\n<details><summary>Growth (${n} ants): median over seeds</summary>\n`);
    out.push(`| minute | ${groups.map((g) => `${g}: ants / chambers / floor / nest cells`).join(" | ")} |`);
    out.push(`|---|${groups.map(() => "---").join("|")}|`);
    const mins = [...new Set(runs.filter((r) => r.workers === n).flatMap((r) => r.snapshots.map((s) => s.minute)))].sort((a, b) => a - b);
    for (const t of mins) {
      const cells = groups.map((g) => {
        const at = of(g)
          .map((r) => r.snapshots.find((s) => s.minute === t)?.metrics)
          .filter(Boolean);
        const q = (m) => fmt(median(at.map((x) => x[m])));
        return at.length ? `${q("population")} / ${q("chambers")} / ${q("floor")} / ${q("nestCells")}` : "–";
      });
      out.push(`| ${t} | ${cells.join(" | ")} |`);
    }
    out.push(`\n</details>`);
    if (casts === true || (casts === "smallest" && n === sizes[0]))
      for (const g of groups) {
        const rs = of(g).sort((a, b) => (a.metrics.nestCells ?? 0) - (b.metrics.nestCells ?? 0) || a.seed - b.seed);
        const r = rs[(rs.length - 1) >> 1];
        if (!r) continue;
        out.push(`\n<details><summary>Nest, ${g}, ${n} ants, seed ${r.seed} (the median by nest cells)</summary>\n`);
        out.push("```text");
        out.push(castText(r.cast));
        out.push("```");
        out.push("R royal · B brood · S store · E reception · M midden · C chamber with no role · █▀▄ tunnel · ░ rock · v the hole\n");
        out.push(`</details>`);
      }
  }
  out.push(`\n<details><summary>Targets and their sources</summary>\n`);
  for (const t of NEST_TARGETS) out.push(`- **${t.metric}** ${band(t)}: ${t.why}. ${t.source}`);
  out.push(
    "- **scriptedPerMin** (reported, lower is better): choices per sim-minute the nest code made from something an ant can't sense (Colony.scriptedReads; docs/vision.md), and below it each read apart: the digging gate (crowded), chamber spacing (chamberRoom), a new or widened chamber's exact depth (chamberDepth, widenDepth), the table's brood pull (broodPull), a role from its row (roleFor), a carrier's goal at a chamber's centroid (chamberGoal) and a soil carrier's reach from the colony's total (moundReach).",
  );
  out.push(`\n</details>`);
  return out.join("\n");
}

function band(t) {
  const lo = Number.isFinite(t.lo) ? t.lo : "";
  const hi = Number.isFinite(t.hi) ? t.hi : "";
  if (t.lo === t.hi) return `= ${t.lo}`;
  if (!Number.isFinite(t.hi)) return `≥ ${lo}`;
  if (t.lo <= -1) return `≤ ${hi}`;
  if (t.hi >= 1 && t.lo > 0) return `≥ ${lo}`;
  return `${lo}…${hi}`;
}

// ---------------------------------------------------------------- PNG

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td) >>> 0);
  return Buffer.concat([len, td, crc]);
}

/** An RGBA image as a PNG file. */
function encodePng({ width, height, data }) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (width * 4 + 1)] = 0;
    Buffer.from(data.buffer, data.byteOffset + y * width * 4, width * 4).copy(raw, y * (width * 4 + 1) + 1);
  }
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// Last, so every const above is initialised before main reads it.
if (isMainThread) await main();
else await work();
