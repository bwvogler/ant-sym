import { test } from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";

// .github/workflows/nest-lab.yml (PRD §98) runs scripts/nest-lab.mjs on one runner per size and seed and joins them in its
// report job with `nest-lab.mjs merge` and `report`. The flags it passes must be ones the script takes, its plan step must
// refuse inputs that aren't sizes, seeds, minutes or overrides (they reach bash), and the merged report must be the one a
// single run over every seed prints: that table is the PR's comment.

const exec = promisify(execFile);
const ROOT = join(new URL("../../../../../", import.meta.url).pathname);
const SCRIPT = join(ROOT, "scripts/nest-lab.mjs");
const workflow = readFileSync(join(ROOT, ".github/workflows/nest-lab.yml"), "utf8");
const script = readFileSync(SCRIPT, "utf8");

test("nest-lab.yml passes nest-lab.mjs only flags it takes, and its report downloads what its runners upload", () => {
  const lines = workflow.split("\n").filter((l) => /args="\$args --|args="--|nest-lab\.mjs|head_args="--|^\s+--json|^\s+write --/.test(l));
  const flags = new Set(lines.flatMap((l) => l.match(/--[a-z]+/g) ?? []));
  for (const f of ["--minutes", "--set", "--variants", "--arm", "--sizes", "--seeds", "--jobs", "--json", "--png", "--quiet", "--casts"])
    assert.ok(flags.has(f), `the workflow passes ${f} (found ${[...flags].join(" ")})`);
  for (const f of flags)
    assert.ok(script.includes(`a === "${f}"`) || script.includes(`args[k] === "${f}"`), `nest-lab.mjs does not take ${f}`);
  assert.match(workflow, /node scripts\/nest-lab\.mjs merge "\$\{files\[@\]\}" --json/);
  const uploaded = /name: (nest-lab-)\$\{\{ matrix\.cell\.size \}\}/.exec(workflow)?.[1];
  const pattern = /pattern: (\S+)/.exec(workflow)?.[1];
  assert.equal(pattern, `${uploaded}*`, "report downloads the per-runner artifacts run uploads");
});

/** A step's script, as the runner gets it (the block under the `run: |` after the step's first line, `- id: plan`, `- name: ...`). */
function stepScript(first: string): string {
  const lines = workflow.split("\n");
  const from = lines.findIndex((l) => l.trim() === first);
  assert.ok(from >= 0, `the workflow has a step "${first}"`);
  const at = lines.findIndex((l, i) => i > from && l.trim() === "run: |");
  const indent = (lines[at + 1] ?? "").search(/\S/);
  const body: string[] = [];
  for (const l of lines.slice(at + 1)) {
    if (l.trim() !== "" && l.search(/\S/) < indent) break;
    body.push(l.slice(indent));
  }
  return body.join("\n");
}
const planScript = () => stepScript("- id: plan");

test("nest-lab.yml's plan step refuses inputs that aren't sizes, seeds, minutes or overrides, and builds the arguments from good ones", async () => {
  const dir = mkdtempSync(join(tmpdir(), "nest-lab-plan-"));
  const body = planScript();
  const plan = async (inputs: Record<string, string>): Promise<{ code: number; out: string }> => {
    const output = join(dir, "output");
    writeFileSync(output, "");
    const env = {
      PATH: process.env.PATH ?? "",
      GITHUB_OUTPUT: output,
      GITHUB_STEP_SUMMARY: join(dir, "summary"),
      SIZES: "200,300,600",
      SEEDS: "1-3",
      MINUTES: "60",
      SET: "",
      VARIANTS: "",
      ...inputs,
    };
    const r = await exec("bash", ["--noprofile", "--norc", "-eo", "pipefail", "-c", body], { cwd: dir, env }).then(
      (x) => ({ code: 0, out: x.stdout }),
      (e: { code: number; stdout: string }) => ({ code: e.code, out: e.stdout }),
    );
    return { code: r.code, out: r.out + readFileSync(output, "utf8") };
  };
  const good = await plan({
    SIZES: "200,600",
    SEEDS: "1-2,5",
    MINUTES: "30",
    SET: "colony.backfill.hold=30,60 cap=2",
    VARIANTS: "experiments/nest-lab/variants.json",
  });
  assert.equal(good.code, 0, good.out);
  assert.match(
    good.out,
    /^cells=\[\{"size":200,"seed":1\},\{"size":200,"seed":2\},\{"size":200,"seed":5\},\{"size":600,"seed":1\},\{"size":600,"seed":2\},\{"size":600,"seed":5\}\]$/m,
  );
  assert.match(
    good.out,
    /^args=--minutes 30 --set colony\.backfill\.hold=30,60 --set cap=2 --variants experiments\/nest-lab\/variants\.json$/m,
  );
  const bads: Record<string, string>[] = [
    { SIZES: "200;id" },
    { SIZES: "" },
    { SEEDS: "1-50" },
    { SEEDS: "1\n2" },
    { MINUTES: "0" },
    { MINUTES: "1000" },
    { MINUTES: "6 0" },
    { SET: "x=$(id)" },
    { SET: "*" },
    { VARIANTS: "/etc/passwd" },
    { VARIANTS: "experiments/nest-lab/../../x.json" },
    { VARIANTS: "experiments/nest-lab/a b.json" },
  ];
  for (const bad of bads) {
    const r = await plan(bad);
    assert.equal(r.code, 1, `${JSON.stringify(bad)} was accepted: ${r.out}`);
    assert.match(r.out, /::error title=nest-lab input::/);
  }
});

test("nest-lab.mjs merge of per-seed files reports as one run over every seed, a variant read against the default", async () => {
  const dir = mkdtempSync(join(tmpdir(), "nest-lab-"));
  const run = async (...args: string[]): Promise<string> => (await exec("node", [SCRIPT, ...args], { cwd: ROOT, timeout: 60_000 })).stdout;
  const quick = ["run", "--sizes", "40", "--minutes", "0.2", "--every", "1", "--set", "cap=2", "--jobs", "2", "--quiet"];
  await run(...quick, "--seeds", "1-2", "--json", join(dir, "all.json"));
  await run(...quick, "--seeds", "1", "--json", join(dir, "s1.json"));
  await run(...quick, "--seeds", "2", "--json", join(dir, "s2.json"));
  await run("merge", join(dir, "s2.json"), join(dir, "s1.json"), "--json", join(dir, "merged.json"));
  const speed = (s: string) => s.replace(/^Speed: .*$/m, "");
  const all = await run("report", join(dir, "all.json"), "--casts");
  assert.equal(speed(await run("report", join(dir, "merged.json"), "--casts")), speed(all));
  assert.match(all, /baseline \*\*head · default\*\*/);
  assert.match(all, /\| measure \| target \| head · default \| head · cap=2 \|/);
  assert.match(all, /```text\n.*v/);
  await assert.rejects(run("merge", join(dir, "s1.json"), join(dir, "s1.json"), "--json", join(dir, "x.json")), /in two files/);
});

test("nest-lab.yml's base step plays the merge base, not the base branch's tip, in a shallow or a full head checkout", async () => {
  const body = stepScript("- name: base at the merge base");
  const git = (cwd: string, ...a: string[]) =>
    exec("git", ["-c", "user.name=t", "-c", "user.email=t@t", ...a], { cwd }).then((x) => x.stdout.trim());
  for (const shallow of [true, false]) {
    const dir = mkdtempSync(join(tmpdir(), "nest-lab-base-"));
    const origin = join(dir, "origin.git");
    const work = join(dir, "w");
    await git(dir, "init", "-q", "-b", "main", work);
    const commit = async (f: string) => {
      writeFileSync(join(work, f), f);
      await git(work, "add", f);
      await git(work, "commit", "-q", "-m", f);
      return git(work, "rev-parse", "HEAD");
    };
    const mb = await commit("a");
    await git(work, "checkout", "-q", "-b", "feature");
    await commit("c");
    await git(work, "checkout", "-q", "main");
    const tip = await commit("b"); // main moved on after the PR branched
    await git(dir, "clone", "-q", "--bare", work, origin);
    const ws = join(dir, "ws");
    await exec("mkdir", [ws]);
    await git(ws, "clone", "-q", ...(shallow ? ["--depth", "1"] : []), "-b", "feature", `file://${origin}`, "head");
    const head = await git(join(ws, "head"), "rev-parse", "HEAD");
    const summary = join(dir, "summary");
    writeFileSync(summary, "");
    await exec("bash", ["--noprofile", "--norc", "-eo", "pipefail", "-c", body], {
      cwd: ws,
      env: { PATH: process.env.PATH ?? "", GITHUB_WORKSPACE: ws, GITHUB_STEP_SUMMARY: summary, BASE_REF: "main" },
    });
    const base = await git(join(ws, "base"), "rev-parse", "HEAD");
    assert.equal(base, mb, `${shallow ? "shallow" : "full"} checkout: the base is the merge base`);
    assert.notEqual(base, tip);
    assert.notEqual(base, head);
    assert.match(readFileSync(summary, "utf8"), /base is [0-9a-f]{40}/);
  }
});

test("nest-lab.yml's run step keeps the head's run when the base fails, and the checkout depth is a string", () => {
  assert.equal(
    (workflow.match(/upload-artifact@v7[\s\S]*?overwrite: true/g) ?? []).length,
    2,
    "both artifact uploads overwrite on a re-run",
  );
  assert.match(
    workflow,
    /fetch-depth: \$\{\{ github\.event_name == 'pull_request' && '0' \|\| '1' \}\}/,
    "0 is falsy: it must be the string '0'",
  );
  const run = stepScript("- name: base and head");
  const at = (re: RegExp) => run.search(re);
  assert.ok(
    at(/wait "\$head_pid"/) >= 0 && at(/wait "\$head_pid"/) < at(/wait "\$base_pid" \|\| base_failed=1/),
    "the head is waited for before the base",
  );
  assert.match(run, /\|\| base_failed=1/);
  assert.match(run, /rm -f "\$out\/base-\$SIZE-s\$SEED\.json"/, "a failed base leaves no half-written file for the report");
  assert.match(run, /sed -E 's\/\.\*--minutes/, "the base's minutes are read from the plan's arguments");
  assert.match(
    workflow,
    /\| sed -n 1p\)/,
    "the comment upsert takes the first marked comment only (a pipe to head would SIGPIPE under pipefail)",
  );
});

test("nest-lab.mjs report names the cells whose base arm is missing, and --set refuses a bad path with a message", async () => {
  const dir = mkdtempSync(join(tmpdir(), "nest-lab-miss-"));
  const run = async (...args: string[]): Promise<string> => (await exec("node", [SCRIPT, ...args], { cwd: ROOT, timeout: 60_000 })).stdout;
  const quick = ["--sizes", "40", "--minutes", "0.2", "--every", "1", "--jobs", "2", "--quiet"];
  await run("run", ...quick, "--arm", "base", "--seeds", "1", "--json", join(dir, "base.json"));
  await run("run", ...quick, "--arm", "head", "--seeds", "1-2", "--json", join(dir, "head.json"));
  await run("merge", join(dir, "base.json"), join(dir, "head.json"), "--json", join(dir, "m.json"));
  assert.match(await run("report", join(dir, "m.json")), /base missing for 1 of 2 cells/);
  await run("run", ...quick, "--arm", "base", "--seeds", "2", "--json", join(dir, "base2.json"));
  await run("merge", join(dir, "base.json"), join(dir, "base2.json"), join(dir, "head.json"), "--json", join(dir, "m3.json"));
  assert.doesNotMatch(await run("report", join(dir, "m3.json")), /base missing/);
  // A missing base seed is left out of the deltas: head seeds 1-2 against base seed 1 reads as head seed 1 against base seed 1.
  await run("run", ...quick, "--arm", "head", "--seeds", "1", "--json", join(dir, "head1.json"));
  const rowOf = (t: string, m: string) => t.split("\n").find((l) => l.startsWith(`| ${m} |`)) ?? "";
  const delta = (l: string) =>
    l
      .split("|")
      .at(-2)
      ?.match(/\([+−=][^)]*\)/)?.[0];
  const partial = rowOf(await run("report", join(dir, "m.json")), "stored");
  const one = rowOf(await run("report", join(dir, "base.json"), join(dir, "head1.json")), "stored");
  assert.equal(delta(partial), delta(one), `a missing base seed is left out of the deltas (${partial} vs ${one})`);
  const proto = await exec("node", [SCRIPT, "run", ...quick, "--set", "colony.__proto__.x=1"], { cwd: ROOT }).then(
    () => null,
    (e: { code: number; stderr: string }) => e,
  );
  assert.ok(proto && proto.code === 1 && /no such key/.test(proto.stderr), "a __proto__ path is refused with a message");
  const bad = await exec("node", [SCRIPT, "run", ...quick, "--set", "nope.x=1"], { cwd: ROOT }).then(
    () => null,
    (e: { code: number; stderr: string }) => e,
  );
  assert.ok(
    bad && bad.code === 1 && /the path starts under colony, game, world or cap/.test(bad.stderr) && !/at /.test(bad.stderr),
    "a message, no stack",
  );
});

test("nest-lab.mjs run --founding plays a queen and 5 workers with room to grow, and the report holds the founding table", async () => {
  const dir = mkdtempSync(join(tmpdir(), "nest-lab-found-"));
  const run = async (...args: string[]): Promise<string> => (await exec("node", [SCRIPT, ...args], { cwd: ROOT, timeout: 120_000 })).stdout;
  const out = await run(
    "run",
    "--founding",
    "--seeds",
    "1",
    "--minutes",
    "0.3",
    "--every",
    "1",
    "--jobs",
    "1",
    "--quiet",
    "--json",
    join(dir, "f.json"),
  );
  assert.match(out, /Founding assay\*\* \(a queen and 5 workers/);
  assert.match(out, /\| head · default \| 0\/1 \| 0\/1 \| 0\/1 \|/, "a run too short to reach the line's minutes passes nothing");
  const runs = JSON.parse(readFileSync(join(dir, "f.json"), "utf8")).runs;
  assert.equal(runs[0].workers, 5);
  assert.equal(runs[0].founding, true);
  assert.equal(runs[0].patch.cap, 40, "room to grow: a cap of 3 would hold five workers at fifteen and the assay could not see digging");
  assert.doesNotMatch(await run("report", join(dir, "f.json")), /NaN/);
});
