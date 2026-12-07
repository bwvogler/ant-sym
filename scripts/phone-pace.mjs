// The page's pace on an emulated phone (ja-xsqv.1): Chromium as Playwright's "Pixel 6 Pro" (the owner's Pixel 6 XL, scripts/lib/devices.mjs),
// its CPU slowed by a factor, the game started on a seed at its default 4×, then the `?profile=1` panel's ten-second capture read back as
// JSON (ui/pageProfile.ts): the pace reached, the tick and what follows it, the drawing, the frame gaps, the tick by pass.
//
// It is a stand-in for the phone, not the phone: a desktop core slowed 4× is not a Tensor core, and headless Chromium draws in software.
// Compare runs with each other (a branch against main, one setting against another), and read the real number on the device itself at
// `?profile=1`.
//
// Usage: node scripts/phone-pace.mjs [--url URL] [--throttle 4] [--seed 1] [--world endless|bounded] [--runs 1] [--warm 5] [--json FILE]
//   --url       a running page (a PR preview, Pages); without it the dev server starts from this checkout, with no Jev key
//   --throttle  Chromium's CPU slow-down factor (1 = none)
//   --warm      wall seconds played before the capture begins
//   --runs      captures one after another in the same game; each is printed
import { writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { startDevServer } from "./lib/devServer.mjs";
import { setSeed } from "./lib/startScreen.mjs";
import { helpAndExit } from "./lib/usage.mjs";
helpAndExit(import.meta.url);

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : fallback;
};
const throttle = Number(arg("throttle", "4"));
const seed = Number(arg("seed", "1"));
const world = arg("world", "endless");
const runs = Number(arg("runs", "1"));
const warm = Number(arg("warm", "5"));
const out = arg("json", null);
if (world !== "endless" && world !== "bounded") throw new Error(`--world is endless or bounded, not "${world}"`);

const { chromium, devices } = createRequire(import.meta.url)("playwright");
const { defaultBrowserType: _engine, ...phone } = devices["Pixel 6 Pro"];

const server = arg("url", null) ? null : await startDevServer();
const base = new URL(arg("url", null) ?? server.url);
base.searchParams.set("profile", "1");
if (world === "bounded") base.searchParams.set("world", "bounded");

const browser = await chromium.launch();
const reports = [];
try {
  const context = await browser.newContext(phone);
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await page.goto(base.href);
  await setSeed(page, seed); // the seed sits under "More options" on the start screen
  await page.getByRole("button", { name: "Start without the tutorial", exact: true }).tap();
  // Slowed only once the world is built: the start screen and the map's generation are not what is measured.
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: throttle });
  await page.waitForTimeout(warm * 1000);
  for (let k = 0; k < runs; k++) {
    // Clicked from the page itself: a toast or the map's hit layer may lie over the panel's corner on a phone-sized screen.
    await page.getByRole("button", { name: "Measure 10 s" }).evaluate((b) => b.click());
    // The last capture's result goes as this one starts; wait for that before waiting for the new one.
    if (k > 0) await page.locator("output[data-profile-pace]").waitFor({ state: "detached" });
    await page.locator("output[data-profile-pace]").waitFor({ timeout: 120_000 });
    const report = JSON.parse(await page.getByLabel("Performance capture JSON").textContent());
    reports.push(report);
    const f = (s) => (s ? `${s.meanMs.toFixed(1)}/${s.p95Ms.toFixed(1)}` : "—");
    const parts = (o) =>
      Object.entries(o)
        .map(([n, v]) => `${n} ${v.toFixed(2)}`)
        .join(", ");
    console.log(
      `throttle ${throttle}× seed ${seed} ${world}: pace ${report.pace.toFixed(2)}× of ${report.scene.speed}×; mean/p95 ms: tick ${f(report.tick)}, after tick ${f(report.afterTick)}, drawing ${f(report.frameWork)}, frame gap ${f(report.frameGap)}; ${report.stepsPerFrame.toFixed(2)} steps a frame`,
    );
    console.log(`  tick by pass: ${parts(report.passes.parts)}; ant loop: ${parts(report.passes.stages)}`);
  }
} finally {
  await browser.close();
  server?.stop();
}
if (out) writeFileSync(out, JSON.stringify({ throttle, seed, world, reports }, null, 2));
