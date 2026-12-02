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

/** The plan job's script, as the runner gets it (the block under its `run: |`). */
function planScript(): string {
  const lines = workflow.split("\n");
  const at = lines.findIndex((l) => l.trim() === "run: |" && lines.slice(0, lines.indexOf(l)).some((p) => p.trim() === "- id: plan"));
  const indent = (lines[at + 1] ?? "").search(/\S/);
  const body: string[] = [];
  for (const l of lines.slice(at + 1)) {
    if (l.trim() !== "" && l.search(/\S/) < indent) break;
    body.push(l.slice(indent));
  }
  return body.join("\n");
}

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
