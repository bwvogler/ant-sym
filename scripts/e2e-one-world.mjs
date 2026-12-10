#!/usr/bin/env node
// The one-world page's guard (docs/one-world.md §6, U5.2): Chromium drives the page through the views linked. By hand,
// like the bench: `npm run e2e` (not part of `npm test`, which has no browser). It uses the `playwright` already on the
// machine (no install, no dependency) and starts the dev server on a free port with no Jev key, so it spends nothing.
//
// Usage: npm run e2e   (E2E_SHOTS=<dir> saves screenshots, E2E_TRACE=<dir> Playwright traces; no other options)
//
//  1. a one-world game, seed fixed (Start: the page plays one world only): it opens above;
//  2. above, below, above mid-game: each view keeps its own camera;
//  3. a click on the line above shows below at that column; a click on the strip below shows above at P(s);
//  4. an ant followed through a hole carries the camera across: the view switches and centres on it (the ant is the one a
//     rehearsal on a copy of the game, through the dev hook, says comes up next: no waiting on chance);
//  5. the queen's pen: a flight forced by the dev hook (fly) opens it above; a click on the view below founds nothing; a
//     click outside her flight is refused, and a click inside founds her colony where the preview (Game.settleAt) said;
//     "Let her fly", by the keyboard, sends the next one on her own flight; and with the hook's flight gone, a queen who
//     flies while Jev can't read words opens no pen.
//  6. the Mutations drawer's tooltips (ui/Tip.tsx): a hover opens one, Escape closes it, Tab onto a next-level button opens that button's,
//     and on a touch page a tap opens one, a second tap or a tap elsewhere closes it.
//  7. the first game's tutorial (ja-7x4, PRD §61), in a fresh browser: Start runs it, paused at 1× on the landing; the first
//     host pauses the game and is followed, and its card hides to a strip and comes back; the watch runs at 4×, Faster at 8×;
//     Skip ends it at 4×, playing; a reload offers plain Start.
//  8. the desert ant (ja-rf5): chosen on the start screen, which then offers plain Start (no tutorial: it is the generic ant's); its
//     game is the desert ant's, plays 20 s of game time at 4× and lays no food or home trail on the plane; a reload still offers
//     the generic ant's tutorial. Its field guide leaves out the trail entries (ja-rf5.11).
//  9. the aim bar's keys (PRD §69.2), on a page told a key is set (every other API call left unanswered: nothing spent):
//     Shift+Enter a new line, Enter commits, Escape lets go.
//  10. the palette, the keys, the shortcuts sheet and the lens (PRD §69.3): Ctrl+K, the speeds and Space, ?, Escape one thing
//     at a time, the lens over a hole, pinned, on the other view, and the lens button on a 360 px phone.
//  11. the builder (ja-kjj8.3), at 390 and 768 px: the tray in the tab bar's place, buttons >= 64 px, sugar by a tap, a
//     rock wall and a crayon line by drags, one undo for a drag, a no-entry sign, an ant carried by the tweezers, Move pans,
//     dig below, Done; saved, reloaded, the wall kept.
//  12. the Codex (ja-mvo9.3), paused at the landing: a first host opens Jobs by age with one notice and a badge; the new
//     mark, Read it anyway, Show every entry, the palette, a reload, starting afresh.
//  13. specimens (PRD §69.5), paused: pin from the ant panel, follow from the list (the camera to its view), unpin (focus
//     to the header), a fourth replaces the oldest and takes its number, a fifth's notice names the kept number it frees, a
//     specimen that dies leaves with a notice and the rest keep theirs, the list stays with nothing followed and folds to one
//     line; a new game has none; on a 390 px phone the list folds once nothing is followed.
//  14. notices (PRD §69.6), at 390 px by real touch: the bell at the top right; a small drag slides a toast back, a swipe
//     takes it away, a hold outlives its time; the bell counts it, lists it, clears the count, hides the field's toasts;
//     Escape closes the list and not a drawer under it; a tap outside closes it; while building, toasts sit above the tray.
//  15. Lab mode (PRD §69.7): l opens it under the map, which shares the screen; the history's charts, their crosshair (by
//     pointer and by arrow keys) and table; a notice above it; the step control a tick and a second at a time while
//     paused (off while playing); each tab; the aim's "?" opens the Policy tab at its section (§69.8), and the Codex
//     keeps only the guide and the nest; l closes it.
//  16. Polish (PRD §69.9): Appearance (set, kept across a reload, the palette, System clears it), a drawer's motion and its
//     absence under reduced motion, and on a phone an open sheet not covered by a notice (it waits in the bell).
//  17. fewer notices (PRD §69.6): the same notice three times is one toast, counted (×3); Important only floats a warning and not a remark;
//     Bell only floats none (they stay in the page for a screen reader); the choice is kept across a reload.
//  18. the fog of war (PRD §89, ja-1ypq.3.6; §94: no Colonies drawer in play, the Lab lifts it), on the default page: the cell under a host is live, ground no host has been near is unknown, a cell a
//     host left is remembered and stays explored; a frame costs about what it does without the fog; and "no ants": a plain ant put on
//     remembered ground is not drawn (the crop of the field is byte-identical with it and without it), where on live ground it is.
//  19. the endless world, the page's default (PRD §66 E6, ja-qpv.5.1), a page with no `world` in its address: it plays the endless plane (awake rule on,
//     cap 6 at 600 ants, flight 280, "Start" where a bounded map says "Whole map"); the camera pans 20 U with no clamp and the minimap's window follows;
//     a click and the lens 20 U from the nests make no chunk; a save says its world and loads as it (an endless one on a page asked for the bounded world,
//     a bounded one on the default page); the fog reveals ground at negative y; frame times, printed beside the bounded game's under the same conditions.
//  20. the colour of a four-axis odour (PRD §91, ja-zg1u.8): two colonies that are strangers but agree on axis 0 are drawn in different colours on the field and the minimap; a
//     followed ant's card shows its four odour axes against its nest's and the tolerance.
//  21. the Menu (PRD §94 D3): New world and Restart ask first and the focus lands on Keep playing, Escape and Keep playing clear the question, Yes begins
//     a new world at once; the start screen's "Build a world" opens a started game's builder with no tutorial; a later new world, and a plain Start, do not open it.
//  22. the colony size on the start screen (PRD §95, ja-xsqv): 600 ants a colony by default; choosing 200 starts both colonies with 200, also from "Build a world".
//  23. the Last walk button (PRD §99, ja-xolq.1.9): with the upgrade not kept the followed ant's card has no button; kept (mutations granted through the page's game), it
//     shows "Take for its last walk"; a press takes the host (the game's taken flag and the chosen site, not only the label), raises the notice, the card says "On its last walk",
//     and stepped on, the host dies and the fungus roots a new patch where it lay.
// Sections 1–18 are the bounded game's: they open the page with `?world=bounded`.
// Steps 1–6 start without the tutorial (each context is a fresh browser, where Start would run it).
// No fixed waits before a camera is read: each is polled until it holds still or is where it should be.
// Screenshots (deviceScaleFactor 1) go to E2E_SHOTS (a directory) when set: the linked switch and the pen's preview.
// On a failure every open page is shot (to E2E_SHOTS, or a temp folder the failure names), and with E2E_TRACE set each open
// context's Playwright trace is saved there (`npx playwright show-trace <file>`). In GitHub Actions the failure is also one
// ::error line naming the step and the last check that passed (.github/workflows/e2e.yml, ja-w7ef.8).

import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { createRequire } from "node:module";
import { createServer } from "node:net";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { binCentre, binOf, cellKey, pathTo, PLANE, SITE, TAKEN } from "../web/src/colony/index.ts";
import { nestRgb, odourRgb, odourToneRgb, quantiseTone } from "../web/src/ui/field/colour.ts";
import { helpAndExit } from "./lib/usage.mjs";
import { setColonySize, setSeed, setSpecies } from "./lib/startScreen.mjs";
helpAndExit(import.meta.url);

const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require("playwright"));
} catch {
  console.error(
    "e2e-one-world: can't resolve 'playwright'. This guard uses a copy already installed on the machine (on NODE_PATH or in a parent node_modules); install it there, it is not a dependency of this repo.",
  );
  process.exit(2);
}

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const WEB = join(ROOT, "web");
const SEED = 3;
const SHOTS = process.env.E2E_SHOTS ?? null;
const TRACE = process.env.E2E_TRACE ?? null;
const t0 = Date.now();

const freePort = () =>
  new Promise((ok, fail) => {
    const s = createServer();
    s.once("error", fail);
    s.listen(0, "127.0.0.1", () => {
      const { port } = s.address();
      s.close(() => ok(port));
    });
  });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/** The Menu drawer (PRD §94 D3: saved games, settings, the builder and the Lab live in it, not on the rail): open it if it is not open; its region. */
async function openMenu(page, how = "click") {
  const region = page.getByRole("region", { name: "menu" });
  if (!(await region.isVisible()))
    await page.getByRole("navigation", { name: "panels" }).getByRole("button", { name: "Menu", exact: true })[how]();
  await region.waitFor({ timeout: 5000 });
  return region;
}
/** A button inside the Menu, by name (the Menu opens first). */
async function menuItem(page, name, how = "click") {
  const region = await openMenu(page, how);
  await region.getByRole("button", { name, exact: true })[how]();
}

/** Poll fn until it returns truthy, or fail with `what` after `ms`. */
async function until(fn, what, ms = 10_000, every = 100) {
  const end = Date.now() + ms;
  for (;;) {
    const v = await fn();
    if (v) return v;
    if (Date.now() > end) throw new Error(`timed out (${ms} ms) waiting for ${what}`);
    await sleep(every);
  }
}

/**
 * Waits until no notice is on the page. A running game raises its own ("New in the field guide: ...", the sugar found), each
 * for 7 s, and the field keeps only the last three: a check that raises notices of its own must pause the game and let those
 * go first, or they push its own out (ja-cila: steps 14 and 17 failed on slow runners, the trace showing the test's notice
 * gone from the field under two of the game's).
 */
const noNotices = async (page, what) => {
  const none = () => page.evaluate(() => document.querySelectorAll('[role="status"] button').length === 0);
  // Empty twice, 700 ms apart: a cue the game raises in the moments after a pause (its stats refresh 150 ms after, the field-guide
  // check runs every 500 ms) has had time to land before the first notice of the check does (ja-7jvz).
  await until(
    async () => {
      if (!(await none())) return false;
      await sleep(700);
      return none();
    },
    what,
    15_000,
    100,
  );
};

/** The step running and the last check that passed: named with a failure. */
let step = "starting";
let lastOk = null;
function section(name) {
  step = name;
  console.log(name);
}

function check(ok, what) {
  if (!ok) throw new Error(what);
  lastOk = what;
  console.log(`  ok  ${what}`);
}

const near = (a, b, eps) => Math.abs(a - b) <= eps;

/** Whether screen point (sx, sy) is open map: the canvas, not the HUD, the rail, a drawer or the inspector over it (PRD §69). */
function onField(sx, sy) {
  return document.elementFromPoint(sx, sy) === document.querySelector("canvas");
}

/**
 * Where a view's camera looks when asked to centre on world (tx, ty) at `zoom`: clamped to its map in the box it is
 * drawn in now (camera.ts clamp, hex.ts extent), in the page.
 */
function clampCam(layer, tx, ty, zoom) {
  const w = window.jevAnts.game.world;
  const m = layer === "above" ? w.plane : w.curtain;
  const cv = document.querySelector("canvas");
  const R = Math.sqrt(3) / 2;
  const W = m.size.w + 0.5;
  const H = m.size.h * R + (1 / Math.sqrt(3) - R / 2);
  const z = Math.max(Math.min(cv.width / W, cv.height / H), Math.min(28, zoom));
  const hw = cv.width / z / 2;
  const hh = cv.height / z / 2;
  return {
    x: hw * 2 >= W ? m.x0 + W / 2 : Math.max(m.x0 + hw, Math.min(m.x0 + W - hw, tx)),
    y: hh * 2 >= H ? H / 2 : Math.max(hh, Math.min(H - hh, ty)),
    zoom: z,
  };
}
const expectCam = (page, layer, tx, ty, zoom) =>
  page.evaluate(([layer, tx, ty, zoom]) => window.__clampCam(layer, tx, ty, zoom), [layer, tx, ty, zoom]);
const sameCam = (a, b) => near(a.x, b.x, 1e-6) && near(a.y, b.y, 1e-6) && near(a.zoom, b.zoom, 1e-6);

// The dev server: Vite on a free port, the Jev key left out of its environment (no run can start, nothing is spent).
const port = await freePort();
const env = { ...process.env };
delete env.JEV_API_KEY;
const vite = spawn(
  process.execPath,
  [join(WEB, "node_modules/vite/bin/vite.js"), "--port", String(port), "--host", "127.0.0.1", "--strictPort"],
  { cwd: WEB, env, stdio: ["ignore", "pipe", "pipe"] },
);
let viteLog = "";
vite.stdout.on("data", (d) => (viteLog += d));
vite.stderr.on("data", (d) => (viteLog += d));
// The page has the fog by default (PRD §89); the sections that are not about it open `url`, which turns it off (`?fog=0`), and the tutorial's and the fog's own open `base`.
const base = `http://127.0.0.1:${port}/`;
const url = `${base}?fog=0&world=bounded`;
// The page plays the endless world by default (PRD §66 E6, ja-qpv.5.1); sections 1-18 are the bounded game's guard and open it with `?world=bounded`: `bounded` is `base` for the pages that take the page's other defaults, the endless sections (19 on) open `base`.
const bounded = `${base}?world=bounded`;
let browser = null;
/** Errors the page threw (a frame that throws stops the page's loop): said with any failure. */
const errors = [];
const stop = async () => {
  await browser?.close().catch(() => {});
  vite.kill("SIGTERM");
};
process.on("SIGINT", () => void stop().then(() => process.exit(130)));

/** A screenshot of every page still open, and with E2E_TRACE each open context's trace: where a failure left the game. */
async function saveFailure() {
  if (!browser) return;
  const dir = SHOTS ?? join(tmpdir(), `e2e-one-world-${process.pid}`);
  mkdirSync(dir, { recursive: true });
  for (const [i, c] of browser.contexts().entries()) {
    for (const [j, p] of c.pages().entries()) {
      const path = join(dir, `failed-${i + 1}-${j + 1}.png`);
      await p.screenshot({ path, timeout: 5000 }).then(
        () => console.error(`  saved ${path} (${p.url()})`),
        (err) => console.error(`  no screenshot of ${p.url()}: ${err}`),
      );
    }
    if (TRACE) {
      mkdirSync(TRACE, { recursive: true });
      const path = join(TRACE, `failed-${i + 1}.zip`);
      await c.tracing.stop({ path }).then(
        () => console.error(`  saved ${path}`),
        (err) => console.error(`  no trace of context ${i + 1}: ${err}`),
      );
    }
  }
}

try {
  await until(
    async () => {
      if (vite.exitCode !== null) throw new Error(`vite exited (${vite.exitCode}):\n${viteLog}`);
      return fetch(url)
        .then((r) => r.ok)
        .catch(() => false);
    },
    "the dev server",
    60_000,
    250,
  );
  console.log(`dev server on ${url} (${((Date.now() - t0) / 1000).toFixed(1)} s)`);

  browser = await chromium.launch();
  if (TRACE) {
    // Every context records a trace from its start; a failure saves those still open (the catch below).
    const newContext = browser.newContext.bind(browser);
    browser.newContext = async (options) => {
      const c = await newContext(options);
      await c.tracing.start({ screenshots: true, snapshots: true });
      return c;
    };
  }
  const ctx = await browser.newContext({
    viewport: { width: 1280, height: 900 },
    deviceScaleFactor: 1,
  });
  // The aim's own words open in era 4 (ja-xolq.9): the contexts that type them start with the profile at that era; section 9a checks a fresh browser's is closed.
  const ERA4 = () => localStorage.setItem("jev-ants:profile", JSON.stringify({ version: 1, era: 4 }));
  await ctx.addInitScript(ERA4);
  const page = await ctx.newPage();
  await page.addInitScript(`window.__clampCam = ${clampCam.toString()};`);
  await page.addInitScript(`window.__onField = ${onField.toString()};`);
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(url);
  const shot = async (name) => {
    if (!SHOTS) return;
    mkdirSync(SHOTS, { recursive: true });
    await page.screenshot({ path: join(SHOTS, `u52-${name}.png`) });
  };

  // ——— 1. A one-world game, seed fixed: it opens above ———
  section("1. a one-world game");
  await setSeed(page, SEED);
  // The seed chooses the colony the fungus lands by (PRD §65): seed 3 of two colonies lands by the second, Amber.
  check(
    /hole of the Amber colony/.test((await page.getByRole("dialog", { name: "Start" }).textContent()) ?? ""),
    "the start screen names the seed's colony (Amber)",
  );
  await page.getByRole("button", { name: "Start without the tutorial", exact: true }).click();
  await until(() => page.evaluate(() => !!window.jevAnts?.game.world && window.jevAnts.game.landed !== null), "the one-world game, landed");
  check((await page.evaluate(() => window.jevAnts.game.landed.colony)) === 1, "and the fungus lands there");
  check((await page.evaluate(() => window.jevAnts.view())) === "above", "a one-world game opens above");
  check((await page.getByRole("button", { name: "above", exact: true }).getAttribute("aria-pressed")) === "true", "the switch shows above");
  check((await page.getByLabel("sun", { exact: true }).count()) > 0, "every world has a day (PRD §107): the HUD shows the sun");
  const canvas = page.locator("canvas").first();
  check(/click the line to look below/.test((await canvas.getAttribute("aria-label")) ?? ""), "the field's label is the top view's");
  await sleep(1500); // mid-game

  // ——— 2. Above, below, above: each view keeps its camera ———
  section("2. each view keeps its camera");
  const cam = (v) => page.evaluate((v) => window.jevAnts.camera(v), v);
  const view = () => page.evaluate(() => window.jevAnts.view());
  const keys = async (...ks) => {
    await canvas.focus();
    for (const k of ks) await page.keyboard.press(k);
  };
  // No fixed waits before a camera is read: the field's box takes the view's shape a frame or two after a switch, and
  // the camera is clamped to it as it is drawn. A camera is read once it has held still (and the canvas with it) for a
  // few polls, or once it is where it should be, worked out afresh from the canvas each poll.
  /** View v's camera once it and the canvas have held still for three polls. */
  const steadyCam = async (v) => {
    let last = "";
    let same = 0;
    return until(
      async () => {
        const now = await page.evaluate((v) => {
          const cv = document.querySelector("canvas");
          return { cam: window.jevAnts.camera(v), w: cv.width, h: cv.height };
        }, v);
        const key = JSON.stringify(now);
        same = key === last ? same + 1 : 0;
        last = key;
        return same >= 2 && now.cam ? now.cam : null;
      },
      `the ${v} camera to hold still`,
      5000,
      60,
    );
  };
  /** Poll until view v's camera is where `expected()` says (worked out afresh each poll), or fail saying where it was. */
  const camAt = async (v, expected, what) => {
    let got = null;
    let want = null;
    const ok = await until(
      async () => {
        want = await expected();
        got = await cam(v);
        return got && sameCam(got, want);
      },
      what,
      5000,
      60,
    ).catch(() => false);
    const f = (c) => (c ? `${c.x.toFixed(1)}, ${c.y.toFixed(1)} ×${c.zoom.toFixed(2)}` : "none");
    check(ok, `${what} (${f(got)}${ok ? "" : `; expected ${f(want)}`})`);
    return got;
  };
  /** Poll until the field's label (its aria-label) says `re`. */
  const labelSays = (re, what) =>
    until(async () => re.test((await canvas.getAttribute("aria-label")) ?? ""), what, 3000).then(() => check(true, what));
  await keys("Equal", "Equal", "Equal", "ArrowLeft", "ArrowUp");
  const above = await steadyCam("above");
  await page.getByRole("button", { name: "below", exact: true }).click();
  await until(async () => (await view()) === "below", "below");
  await labelSays(/click the ground strip/, "the field's label is the side view's");
  await steadyCam("below");
  await keys("Equal", "Equal", "Equal", "Equal", "ArrowRight", "ArrowDown", "ArrowDown");
  const below = await steadyCam("below");
  check(below.x !== above.x || below.zoom !== above.zoom, "below has a camera of its own");
  await page.getByRole("button", { name: "above", exact: true }).click();
  await until(async () => (await view()) === "above", "above again");
  await camAt("above", () => above, "above kept its camera");
  await page.keyboard.press("v");
  await until(async () => (await view()) === "below", "below by the key v");
  await camAt("below", () => below, "below kept its camera");
  await page.getByRole("button", { name: "above", exact: true }).click();
  await until(async () => (await view()) === "above", "above");

  // ——— 3. Linked clicks ———
  section("3. linked clicks");
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  await keys("Digit0"); // the whole plane: the line in view
  const whole = await steadyCam("above");
  // Zoomed in on the middle of the line (a wheel there), so a spot on it clear of the ants' pick reach is easy to find.
  const mid = await page.evaluate((c) => {
    const line = window.jevAnts.game.world.line;
    const cv = document.querySelector("canvas");
    const r = cv.getBoundingClientRect();
    const k = cv.width / r.width;
    const i = Math.round((line.sHole[0] + line.sHole[1]) / 2) - line.sMin;
    const cx = line.cells[2 * i];
    const cy = line.cells[2 * i + 1];
    const wx = cx + 0.5 + 0.5 * (cy & 1);
    const wy = (cy + 0.5) * (Math.sqrt(3) / 2);
    return {
      sx: r.left + ((wx - c.x) * c.zoom + cv.width / 2) / k,
      sy: r.top + ((wy - c.y) * c.zoom + cv.height / 2) / k,
    };
  }, whole);
  await page.mouse.move(mid.sx, mid.sy);
  await page.mouse.wheel(0, -400);
  await page.mouse.wheel(0, -400);
  await steadyCam("above");
  // Where on screen (CSS px) world (x, y) of a view lies, and whether an ant of that layer is under it (a click would follow it).
  const spot = await page.evaluate(() => {
    const { game } = window.jevAnts;
    const w = game.world;
    const line = w.line;
    const c = window.jevAnts.camera("above");
    const cv = document.querySelector("canvas");
    const r = cv.getBoundingClientRect();
    const k = cv.width / r.width;
    const reach = (14 * 1.2 * k) / c.zoom; // the field's pick reach (14 CSS px), and a margin
    const R = Math.sqrt(3) / 2;
    const clear = (wx, wy, layer) => {
      let d = Infinity;
      for (const col of game.colonies)
        for (let i = 0; i < col.n; i++)
          if (col.alive[i] && col.layer[i] === layer) d = Math.min(d, Math.hypot(col.x[i] - wx, col.y[i] - wy));
      return d;
    };
    // The spot on the line farthest from any plane ant (beyond the field's pick reach, so the click is no follow).
    let best = null;
    for (let s = line.sMin + 4; s <= line.sMax - 4; s++) {
      const i = s - line.sMin;
      const cx = line.cells[2 * i];
      const cy = line.cells[2 * i + 1];
      const wx = cx + 0.5 + 0.5 * (cy & 1);
      const wy = (cy + 0.5) * R;
      const sx = r.left + ((wx - c.x) * c.zoom + cv.width / 2) / k;
      const sy = r.top + ((wy - c.y) * c.zoom + cv.height / 2) / k;
      if (sx < r.left + 30 || sx > r.right - 30 || sy < r.top + 50 || sy > r.bottom - 30 || !window.__onField(sx, sy)) continue;
      const room = clear(wx, wy, 0);
      if (room > reach && (!best || room > best.room)) best = { s, sx, sy, zoom: c.zoom, room };
    }
    if (best) return best;
    return null;
  });
  check(spot !== null, "a spot on the line with no ant on it");
  await shot("link-above");
  await page.mouse.click(spot.sx, spot.sy);
  await until(async () => (await view()) === "below", "below after a click on the line");
  // Where the side view should look: the strip at s, clamped to the curtain in the box it is drawn in (camera.ts clamp).
  // The strip at s (centreX(s, STRIP): row 40 is even), at least the link's zoom (8 a cell at deviceScaleFactor 1).
  const atS = await camAt(
    "below",
    () => expectCam(page, "below", spot.s + 0.5, 40.5 * (Math.sqrt(3) / 2), Math.max(spot.zoom, 8)),
    `below centres on the strip at s = ${spot.s}`,
  );
  await steadyCam("below");
  await shot("link-below");
  // Back up: a click on the sky over the strip, a few columns along.
  const up = await page.evaluate(() => {
    const { game } = window.jevAnts;
    const line = game.world.line;
    const c = window.jevAnts.camera("below");
    const cv = document.querySelector("canvas");
    const r = cv.getBoundingClientRect();
    const k = cv.width / r.width;
    const R = Math.sqrt(3) / 2;
    for (let d = 8; d < 40; d++) {
      const s = Math.round(c.x) + d;
      if (s > line.sMax) break;
      const wx = s + 0.5;
      const wy = (30 + 0.5) * R; // row 30: the sky
      const sx = r.left + ((wx - c.x) * c.zoom + cv.width / 2) / k;
      const sy = r.top + ((wy - c.y) * c.zoom + cv.height / 2) / k;
      if (sx < r.left + 30 || sx > r.right - 30 || sy < r.top + 50 || sy > r.bottom - 30 || !window.__onField(sx, sy)) continue;
      const i = s - line.sMin;
      const px = line.cells[2 * i];
      const py = line.cells[2 * i + 1];
      return { s, sx, sy, x: px + 0.5 + 0.5 * (py & 1), y: (py + 0.5) * R };
    }
    return null;
  });
  check(up !== null, "a spot on the sky over the strip");
  await page.mouse.click(up.sx, up.sy);
  await until(async () => (await view()) === "above", "above after a click on the strip");
  await camAt(
    "above",
    () => expectCam(page, "above", up.x, up.y, atS.zoom),
    `above centres on P(${up.s}) (${up.x.toFixed(1)}, ${up.y.toFixed(1)}), at the side view's zoom`,
  );

  // ——— 4. An ant followed through a hole carries the camera across ———
  section("4. follow an ant through a hole");
  // No waiting on chance: with the page paused, the dev hook rehearses on a copy of the game which curtain ant comes up
  // next (no sooner than LEAD steps on) and on which fixed step (rehearse.ts: a save reloads bit-exact), steps the game
  // itself to LEAD steps before that, and the guard follows that ant from below while the page steps the game one fixed
  // step a frame: it must come up on the very step rehearsed.
  const LEAD = 20;
  await page.getByRole("button", { name: "below", exact: true }).click();
  await until(async () => (await view()) === "below", "below");
  check((await page.getByRole("button", { name: "Play", exact: true }).count()) === 1, "the game is paused");
  check(
    (await page.getByRole("button", { name: "Carry across" }).count()) === 0,
    "no Carry across toggle: a followed ant always carries the camera",
  );
  let next = null;
  for (let n = 0; n < 4 && !next; n++) {
    const r0 = Date.now();
    next = await page.evaluate((lead) => window.jevAnts.nextCrossing(20, lead), LEAD);
    console.log(
      `  ..  rehearsal ${n + 1}: ${next ? `colony ${next.k}'s ant ${next.i} comes up on step ${next.ticks}` : "none within 20 s"} (${Date.now() - r0} ms)`,
    );
    if (!next) await page.evaluate(() => window.jevAnts.step(300)); // ten seconds on, and again
  }
  check(next !== null, "a rehearsal found a curtain ant that comes up");
  const lead = LEAD; // the rehearsal's crossing is LEAD steps on at the least
  await page.evaluate((n) => window.jevAnts.step(n), next.ticks - lead);
  check(
    await page.evaluate(
      ({ k, i, gen }) =>
        window.jevAnts.game.colonies[k].gen[i] === gen && window.jevAnts.game.colonies[k].layer[i] === 1 && window.jevAnts.follow(k, i),
      next,
    ),
    "the ant, still below, is followed",
  );
  // Each frame the page records the ant, the view and the top view's camera; after fifteen frames seen from below (the
  // field has taken the follow) it steps the game one fixed step a frame, LEAD and forty more.
  await page.evaluate(
    ({ k, i, steps }) => {
      const trail = (window.__trail = []);
      let stepped = 0;
      const loop = () => {
        if (window.__trail !== trail) return;
        const col = window.jevAnts.game.colonies[k];
        trail.push({
          stepped,
          layer: col.layer[i],
          alive: col.alive[i],
          view: window.jevAnts.view(),
          cam: window.jevAnts.camera("above"),
          x: col.x[i],
          y: col.y[i],
        });
        if (trail.length > 15 && stepped < steps) {
          window.jevAnts.step(1);
          stepped++;
        }
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    },
    { k: next.k, i: next.i, steps: lead + 40 },
  );
  const carried = await until(
    () =>
      page.evaluate(() => {
        const t = window.__trail;
        const up = t.findIndex((f) => f.layer === 0);
        if (up < 0) return t.length > 0 && t[t.length - 1].stepped >= 60 ? { never: true } : null;
        // On the ant: where the camera centred on it is (clamped at the plane's edges), give or take a frame's step.
        const onAnt = (f) => {
          const e = window.__clampCam("above", f.x, f.y, f.cam.zoom);
          return Math.abs(f.cam.x - e.x) <= 1.5 && Math.abs(f.cam.y - e.y) <= 1.5;
        };
        // The view switch is a React update and can land a frame or two after the ant does (the full-screen page, PRD §69);
        // an ant that pops up for a single step and drops back is still carried if the top view came, centred where it
        // surfaced, within a few frames.
        const on =
          t.slice(up).find((f) => f.layer === 0 && f.view === "above" && f.cam && onAnt(f)) ??
          t.slice(up, up + 4).find((f) => f.view === "above" && f.cam && onAnt({ ...f, x: t[up].x, y: t[up].y }));
        if (on)
          return {
            below: t.slice(0, up).filter((f) => f.layer === 1 && f.view === "below").length,
            up: t[up],
            on,
            // where the camera was judged against: the ant then, or where it surfaced (a one-step pop-up)
            at: on.layer === 0 ? { x: on.x, y: on.y } : { x: t[up].x, y: t[up].y },
          };
        // Up for 2 s of frames and the view never on it: the carry failed.
        return t.length - up > 120 ? { stuck: t.slice(up, up + 4).concat(t.slice(-2)) } : null;
      }),
    "the followed ant's crossing",
    20_000,
    50,
  );
  await page.evaluate(() => (window.__trail = null));
  if (carried.never) throw new Error("the rehearsed ant never came up: the game did not play what its copy played");
  if (carried.stuck) throw new Error(`the followed ant came up, but the view did not come with it: ${JSON.stringify(carried.stuck)}`);
  check(
    carried.up.stepped === lead && carried.below >= 15,
    `the followed ant went up through a hole on the step rehearsed (${carried.up.stepped} of ${lead}), seen from below`,
  );
  check(
    true,
    `the view came above with it, the camera on the ant (${carried.on.cam.x.toFixed(1)}, ${carried.on.cam.y.toFixed(1)}) ~ (${carried.at.x.toFixed(1)}, ${carried.at.y.toFixed(1)}), zoom kept ×${carried.on.cam.zoom.toFixed(2)}`,
  );
  // Carrying the camera keeps the follow, even for an ant that pops up a hole and straight back (centreOn keepFollow).
  check(
    await page.evaluate(({ k, i }) => {
      const s = window.jevAnts.followed();
      return s !== null && s.k === k && s.i === i;
    }, next),
    "the ant is still followed after the crossing",
  );

  // ——— 5. The queen's pen: a click on the top view ———
  section("5. the queen's pen");
  await page.getByRole("button", { name: "below", exact: true }).click(); // the pen must bring the top view back
  await until(async () => (await view()) === "below", "below");
  await page.getByRole("button", { name: "Play", exact: true }).click();
  const before = await page.evaluate(() => window.jevAnts.game.colonies.length);
  await page.evaluate(() => window.jevAnts.fly(0));
  const card = page.getByRole("region", { name: "The queen's pen" });
  await card.waitFor({ timeout: 5000 });
  check(/Click where she flies \(within 140 of Ink's hole\)/.test(await card.innerText()), "the pen says where to click");
  await until(async () => (await view()) === "above", "the pen shows the top view", 3000);
  check((await page.getByRole("button", { name: "Play", exact: true }).count()) === 1, "the game waits for her");
  const circle = await page.evaluate(() => {
    const m = window.jevAnts.game.colonies[0];
    const h = m.holeCells[m.params.nest];
    return {
      x: h.px + 0.5 + 0.5 * (h.py & 1),
      y: (h.py + 0.5) * (Math.sqrt(3) / 2),
    };
  });
  check((await page.getByRole("button", { name: "Stop following" }).count()) === 0, "the pen ends a follow");
  // The circle's centre, clamped to the plane in the box as it is now (at the zoom the pen chose to fit the circle).
  await camAt(
    "above",
    async () => expectCam(page, "above", circle.x, circle.y, (await cam("above")).zoom),
    "the top view looks at her flight's circle round Ink's hole",
  );

  // The pen takes clicks on the top view only: a click below, while it is open, founds nothing and refuses nothing.
  await page.getByRole("button", { name: "below", exact: true }).click();
  await until(async () => (await view()) === "below", "below, with the pen open");
  await steadyCam("below");
  const deep = await page.evaluate(() => {
    const { game } = window.jevAnts;
    const c = window.jevAnts.camera("below");
    const cv = document.querySelector("canvas");
    const r = cv.getBoundingClientRect();
    const k = cv.width / r.width;
    const R = Math.sqrt(3) / 2;
    let best = null;
    for (let sy = r.top + 60; sy < r.bottom - 30; sy += 12)
      for (let sx = r.left + 30; sx < r.right - 200; sx += 12) {
        const wx = c.x + ((sx - r.left) * k - cv.width / 2) / c.zoom;
        const wy = c.y + ((sy - r.top) * k - cv.height / 2) / c.zoom;
        if (wy < (41 + 6) * R) continue; // underground, well below the strip (a click on the strip or the sky links)
        if (!window.__onField(sx, sy)) continue;
        let d = Infinity;
        for (const col of game.colonies)
          for (let i = 0; i < col.n; i++) if (col.alive[i] && col.layer[i] === 1) d = Math.min(d, Math.hypot(col.x[i] - wx, col.y[i] - wy));
        if (!best || d > best.d) best = { sx, sy, d };
      }
    return best;
  });
  check(deep !== null, "a spot underground, clear of ants");
  await page.mouse.click(deep.sx, deep.sy);
  await sleep(600); // nothing should happen: give it time to
  check(
    (await page.evaluate(() => window.jevAnts.game.colonies.length)) === before &&
      (await card.count()) === 1 &&
      (await page.getByText("She can't fly that far").count()) === 0,
    "a click on the view below founds nothing while the pen is open",
  );
  await page.getByRole("button", { name: "above", exact: true }).click();
  await until(async () => (await view()) === "above", "above again, with the pen open");
  await steadyCam("above");
  // A point inside her flight where she would settle (Game.settleAt), and one outside it; both on screen.
  const pts = await page.evaluate(() => {
    const { game } = window.jevAnts;
    const m = game.colonies[0];
    const h = m.holeCells[m.params.nest];
    const R = Math.sqrt(3) / 2;
    const cx = h.px + 0.5 + 0.5 * (h.py & 1);
    const cy = (h.py + 0.5) * R;
    const c = window.jevAnts.camera("above");
    const cv = document.querySelector("canvas");
    const r = cv.getBoundingClientRect();
    const k = cv.width / r.width;
    const screen = (wx, wy) => ({
      sx: r.left + ((wx - c.x) * c.zoom + cv.width / 2) / k,
      sy: r.top + ((wy - c.y) * c.zoom + cv.height / 2) / k,
    });
    const onScreen = ({ sx, sy }) =>
      sx > r.left + 30 && sx < r.right - 30 && sy > r.top + 50 && sy < r.bottom - 30 && window.__onField(sx, sy);
    let inside = null;
    let outside = null;
    for (let a = 0; a < 2 * Math.PI && !(inside && outside); a += Math.PI / 12) {
      const pi = { x: cx + 110 * Math.cos(a), y: cy + 110 * Math.sin(a) };
      const si = screen(pi.x, pi.y);
      if (!inside && onScreen(si)) {
        const s = game.settleAt(pi);
        if (s.ok) inside = { ...pi, ...si, cell: s.cell, end: s.end };
      }
      const po = { x: cx + 165 * Math.cos(a), y: cy + 165 * Math.sin(a) };
      const so = screen(po.x, po.y);
      if (!outside && onScreen(so)) outside = { ...po, ...so };
    }
    return { inside, outside };
  });
  check(pts.inside !== null && pts.outside !== null, "a spot inside her flight where she would settle, and one outside it, on screen");
  await page.mouse.move(pts.inside.sx, pts.inside.sy);
  await sleep(400);
  await shot("pen");
  await page.mouse.click(pts.outside.sx, pts.outside.sy);
  await page.getByText("She can't fly that far").first().waitFor({ timeout: 3000 });
  check(
    (await page.evaluate(() => window.jevAnts.game.colonies.length)) === before,
    "a click outside her flight is refused, and founds nothing",
  );
  await page.mouse.move(pts.outside.sx, pts.outside.sy);
  await sleep(300); // only for the screenshot to catch the preview following the mouse: no check depends on it
  await shot("pen-outside");
  await page.mouse.click(pts.inside.sx, pts.inside.sy);
  await until(() => page.evaluate((n) => window.jevAnts.game.colonies.length > n, before), "her colony", 3000);
  const founded = await page.evaluate(() => {
    const g = window.jevAnts.game;
    return g.founded[g.founded.length - 1].spot;
  });
  check(
    founded.cell.x === pts.inside.cell.x && founded.cell.y === pts.inside.cell.y && founded.end === pts.inside.end,
    `a click inside founds her colony where the preview said (${founded.cell.x}, ${founded.cell.y}, ${founded.end})`,
  );
  await page.getByText("is founded, on your words").first().waitFor({ timeout: 3000 });
  check((await card.count()) === 0, "the pen is closed");
  check((await page.getByRole("button", { name: "Pause", exact: true }).count()) === 1, "the game plays on");

  // "Let her fly", by the keyboard alone: her own flight (Game.landing), on the pen's words.
  const before2 = await page.evaluate(() => window.jevAnts.game.colonies.length);
  await page.evaluate(() => window.jevAnts.fly(0));
  await card.waitFor({ timeout: 5000 });
  await page.getByRole("button", { name: "Let her fly" }).focus();
  await page.keyboard.press("Enter");
  const flew = await until(
    () =>
      page.evaluate((n) => {
        if (window.jevAnts.game.colonies.length > n) return "founded";
        return /was lost/.test(document.querySelector("[role=status]")?.textContent ?? "") ? "lost" : null;
      }, before2),
    "her own flight",
    3000,
  );
  check(
    (await card.count()) === 0 && (await page.getByRole("button", { name: "Pause", exact: true }).count()) === 1,
    `"Let her fly" by the keyboard sends her on her own flight (${flew}), and the game plays on`,
  );

  // The dev hook's pen was for its flight alone: a queen flown now, with Jev unable to read words, opens no pen.
  await page.evaluate(() => {
    const g = window.jevAnts.game;
    const m = g.colonies[0];
    g.revealed[0] = true;
    g.flights.push({
      mother: 0,
      x: m.nest.x,
      y: m.nest.y,
      load: 1,
      strain: g.fungus.evolution?.strain ?? 0,
      at: g.time,
      food: 24,
    });
  });
  await until(
    () =>
      page.evaluate(
        () =>
          /can't read new words now|was lost/.test(document.querySelector("[role=status]")?.textContent ?? "") &&
          window.jevAnts.game.flights.length === 0,
      ),
    "her founding on her mother's words",
    5000,
  );
  check((await card.count()) === 0, "without the dev hook's fly, the pen stays shut while Jev can't read words");

  // ——— 5b. The aim bar (PRD §69.2): on a wide screen the aim is a bar under the map, and only there ———
  section("5b. the aim bar");
  {
    const aims = page.getByRole("textbox", { name: "aim", exact: true });
    const shown = () => aims.evaluateAll((els) => els.filter((e) => e.offsetParent !== null).length);
    check((await shown()) === 1, `one aim on screen at 1280 px (${await shown()})`);
    // The fungus drawer open: still only the bar's (the drawer's copy is for narrower screens), and the drawer says
    // why the aim is locked, the reason the bar keeps in its "locked" tooltip.
    const fungusTab = page.getByRole("navigation", { name: "panels" }).getByRole("button", { name: "The fungus", exact: true });
    await fungusTab.click();
    await page.waitForTimeout(150);
    check((await shown()) === 1, `one aim on screen at 1280 px with The fungus drawer open (${await shown()})`);
    const locked = await aims.evaluateAll((els) => els.some((e) => e.offsetParent !== null && e.disabled));
    if (locked) check(await page.getByText("The aim is locked:").isVisible(), "the drawer says why the aim is locked");
    await fungusTab.click();
    await page.waitForTimeout(150);
    const bar = await page
      .getByLabel("fungus aim")
      .filter({ has: page.getByRole("group", { name: "aim presets" }) })
      .boundingBox();
    const cv = await page.locator("canvas").first().boundingBox();
    check(bar !== null && cv !== null && bar.y + bar.height > cv.height - 70, "the aim bar sits along the map's bottom");
    // With an ant followed, the ant panel stops above the bar, the bar opened to four rows included (owner, review of
    // #189: D1 b): the bar keeps its full width and the panel scrolls.
    await page.evaluate(() => window.jevAnts.follow(0, 0) || window.jevAnts.follow(0, 1) || window.jevAnts.follow(0, 2));
    await page.getByRole("region", { name: "followed ant" }).waitFor();
    // Opened if it can be (a locked aim can't take focus: then the three rows it would add, 13 px at 1.375, are counted).
    if (!(await aims.evaluateAll((els) => els.some((e) => e.offsetParent !== null && e.disabled)))) await aims.first().focus();
    const gap = await page.evaluate(() => {
      const panel = document.querySelector('[aria-label="followed ant"]')?.closest(".overflow-y-auto");
      const bars = [...document.querySelectorAll('[aria-label="fungus aim"]')].filter((e) => e.offsetParent !== null);
      if (!panel || bars.length !== 1) return null;
      const b = bars[0].getBoundingClientRect();
      // Its max-height is relative to the stage (calc and %), so resolve it in px with a probe beside it.
      const probe = document.createElement("div");
      probe.style.cssText = `position:absolute;height:${getComputedStyle(panel).maxHeight}`;
      panel.parentElement.appendChild(probe);
      const longest = probe.getBoundingClientRect().height;
      probe.remove();
      return {
        panelBottom: Math.round(panel.getBoundingClientRect().top + longest) /* at its longest */,
        barTop: Math.round(b.top - (b.height < 60 ? 3 * 18 : 0)),
      };
    });
    check(gap !== null && gap.panelBottom < gap.barTop, `the ant panel, at its longest, stops above the aim bar (${JSON.stringify(gap)})`);
    await page.locator("canvas").first().focus();
    if (await page.evaluate(() => window.jevAnts.followed() !== null)) await page.keyboard.press("Escape");
  }

  // ——— 6. The Mutations drawer's tooltips: a mouse hovers, a keyboard tabs, a finger taps (ui/Tip.tsx) ———
  section("6. the Mutations drawer's tooltips");
  const tips = (p) => p.getByRole("tooltip").count();
  const firstUpgrade = (p) => p.getByLabel("upgrades").locator("li").first(); // Infectivity: fair, a root of the tree
  const nameOf = (p) => firstUpgrade(p).locator("[tabindex='0']").first(); // on a phone's list: the upgrade's name
  // The upgrades live in the Mutations drawer (PRD §69): the rail opens it, and the button shows it pressed.
  const mutations = (p) => p.getByRole("navigation", { name: "panels" }).getByRole("button", { name: "Mutations", exact: true });
  await mutations(page).click();
  check((await mutations(page).getAttribute("aria-pressed")) === "true", "the rail opens the Mutations drawer");
  // PRD §96: a fresh fungus's tree has only its roots; nothing later is named, and no later level has a box.
  const tree = await page.getByLabel("upgrades").innerText();
  check(
    !/crown|odour weapon|odour shift|royal|queen|lethal|knots|stalks|foci|lichen/i.test(tree),
    `a fresh tree names nothing ahead (${JSON.stringify(tree.slice(0, 120))})`,
  );
  check(/infectivity/i.test(tree), "a fresh tree shows its roots");
  await firstUpgrade(page).hover();
  await until(async () => (await tips(page)) === 1, "a hover opens a level's tooltip", 3000, 50);
  await page.keyboard.press("Escape");
  check((await tips(page)) === 0, "Escape closes a tooltip");
  await page.mouse.move(2, 2);
  // Give the fungus mutations to keep (a disabled button takes no focus), and wait for the panel to show them.
  await page.evaluate(() => {
    const e = window.jevAnts.game.fungus.evolution;
    if (e) e.growth += 100;
  });
  const buy = firstUpgrade(page).getByRole("button");
  await until(() => buy.isEnabled(), "the next-level button, once mutations are to keep", 5000, 100);
  await buy.focus();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab"); // onto the level's button from the keyboard: a keyboard focus opens its tooltip
  await until(async () => (await tips(page)) === 1, "Tab onto a level's button opens its tooltip", 3000, 50);
  check(
    /^Infectivity: fair for \d+ mutations?/.test(await page.getByRole("tooltip").innerText()),
    "the level's tooltip says what it gives and costs",
  );
  check(/next \d+/.test(await page.getByLabel("evolution").innerText()), "the next price is by the mutations in hand, not on the levels");
  await page.keyboard.press("Escape");
  check((await tips(page)) === 0, "Escape closes it");
  // Escape closes one thing at a time (review of #182, S1 and S7): with an ant followed and the map focused, the first
  // drops the ant and leaves the drawer; the second, with nothing followed, closes the drawer.
  await page.mouse.move(2, 2);
  if ((await mutations(page).getAttribute("aria-pressed")) !== "true") await mutations(page).click(); // open, if a step above closed it
  await page.evaluate(() => window.jevAnts.follow(0, 0) || window.jevAnts.follow(0, 1) || window.jevAnts.follow(0, 2));
  await page.locator("canvas").first().focus();
  await page.keyboard.press("Escape");
  check(
    (await page.evaluate(() => window.jevAnts.followed())) === null && (await mutations(page).getAttribute("aria-pressed")) === "true",
    "the first Escape drops the followed ant and leaves the drawer open",
  );
  await page.keyboard.press("Escape");
  check((await mutations(page).getAttribute("aria-pressed")) === "false", "the second closes the drawer");
  // With Go to open and an ant followed, Escape closes the menu only and keeps the follow (review of #182, S8): Go to's
  // capture listener takes the key first, and the map leaves an Escape already taken.
  await page.evaluate(() => window.jevAnts.follow(0, 0) || window.jevAnts.follow(0, 1) || window.jevAnts.follow(0, 2));
  await page.getByRole("button", { name: "Go to ▾" }).click();
  await page.locator("canvas").first().focus();
  check(
    (await page.evaluate(() => window.jevAnts.followed())) !== null && (await page.getByRole("group", { name: "go to" }).count()) === 1,
    "an ant followed, Go to open",
  );
  await page.keyboard.press("Escape");
  check(
    (await page.getByRole("group", { name: "go to" }).count()) === 0 && (await page.evaluate(() => window.jevAnts.followed())) !== null,
    "with Go to open, Escape closes the menu and keeps the ant followed",
  );
  await page.keyboard.press("Escape"); // and drops the follow, before the touch context
  // A finger: a tap opens, a second tap or a tap elsewhere closes, and a tap inside the bubble leaves it open.
  const touch = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  const tpage = await touch.newPage();
  tpage.on("pageerror", (e) => errors.push(String(e)));
  await tpage.goto(bounded); // the first game as a new player has it: under the fog
  await tpage.getByRole("button", { name: "Start without the tutorial", exact: true }).click();
  await until(
    () => tpage.evaluate(() => !!window.jevAnts?.game.world && window.jevAnts.game.landed !== null),
    "the touch page's game, landed",
  );
  // The aim on a phone: no bar; it is in The fungus drawer.
  check(
    !(await tpage.getByRole("textbox", { name: "aim", exact: true }).isVisible()),
    "on a phone there is no aim bar while the drawers are shut",
  );
  await tpage.getByRole("navigation", { name: "panels" }).getByRole("button", { name: "The fungus", exact: true }).tap();
  const inDrawer = await tpage.evaluate(() =>
    [...document.querySelectorAll('textarea[aria-label="aim"]')].map(
      (t) => `${t.closest("section")?.getAttribute("aria-label") ?? "-"}:${t.offsetParent !== null}`,
    ),
  );
  check(inDrawer.includes("the fungus:true") && inDrawer.length === 2, `it is in The fungus drawer instead (${inDrawer.join(", ")})`);
  await tpage.getByRole("navigation", { name: "panels" }).getByRole("button", { name: "The fungus", exact: true }).tap();
  // A phone (PRD §69): the map fills the screen, the rail is a tab bar along the bottom, and a drawer opens as a sheet
  // above it.
  const phone = await tpage.evaluate(() => {
    const cv = document.querySelector("canvas").getBoundingClientRect();
    const nav = document.querySelector('nav[aria-label="panels"]').getBoundingClientRect();
    return { w: innerWidth, h: innerHeight, cv: { w: cv.width, h: cv.height }, navTop: nav.top, navBottom: nav.bottom };
  });
  check(phone.cv.w === phone.w && phone.cv.h === phone.h, `on a phone the map fills the screen (${phone.cv.w}×${phone.cv.h})`);
  check(phone.navBottom > phone.h - 20 && phone.navTop > phone.h / 2, "and the drawers' tabs run along its bottom");
  await mutations(tpage).tap();
  const sheet = await tpage.getByRole("region", { name: "mutations" }).boundingBox();
  check(sheet !== null && sheet.y + sheet.height <= phone.navTop + 1, "a drawer opens as a sheet above the tabs");
  const tname = nameOf(tpage);
  await tname.tap();
  await until(async () => (await tips(tpage)) === 1, "a tap opens an upgrade's tooltip", 3000, 50);
  await tname.tap();
  await until(async () => (await tips(tpage)) === 0, "a second tap closes it", 3000, 50);
  await tname.tap();
  await until(async () => (await tips(tpage)) === 1, "a tap opens it again", 3000, 50);
  await tpage.touchscreen.tap(20, 20);
  await until(async () => (await tips(tpage)) === 0, "a tap elsewhere closes it", 3000, 50);
  await touch.close();

  // ——— 7. The first game's tutorial ———
  section("7. the tutorial");
  const tctx = await browser.newContext({
    viewport: { width: 1280, height: 900 },
    deviceScaleFactor: 1,
  });
  const tu = await tctx.newPage();
  await tu.addInitScript(`window.__clampCam = ${clampCam.toString()};`);
  // Draw frames so far (ja-jheh): the field reads a crossing in a draw frame, so the follow check counts the frames it was owed.
  await tu.addInitScript(() => {
    window.__frames = 0;
    const tick = () => {
      window.__frames++;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  tu.on("pageerror", (e) => errors.push(String(e)));
  await tu.goto(bounded);
  await setSeed(tu, SEED);
  await tu.getByRole("button", { name: "Start the tutorial", exact: true }).click();
  const tcard = tu.getByRole("dialog", { name: "tutorial" });
  const bar = (name) => tu.getByRole("group", { name: "speed" }).getByRole("button", { name, exact: true });
  const paused = async () => (await tu.getByRole("button", { name: "Play", exact: true }).count()) === 1;
  await until(async () => /You are a fungus/.test((await tcard.textContent()) ?? ""), "the tutorial's first card");
  check(await paused(), "the landing card waits, paused");
  // From lg the card stops above the aim bar, opened to four lines, as the toasts do (review of #189, S5).
  {
    const card = await tcard.boundingBox();
    const aimBar = await tu
      .getByLabel("fungus aim")
      .filter({ has: tu.getByRole("group", { name: "aim presets" }) })
      .boundingBox();
    const opened = aimBar && aimBar.y - (aimBar.height < 60 ? 3 * 18 : 0);
    check(
      card !== null && opened !== null && card.y + card.height < opened,
      `the tutorial card stops above the aim bar (${card && Math.round(card.y + card.height)} < ${opened && Math.round(opened)})`,
    );
  }
  // What the field shows of scent is what hosts sensed (PRD §65): before any host, nothing, even at the landing.
  check(
    (await tu.evaluate(() => window.jevAnts.sensed("above", window.jevAnts.game.landed.x, window.jevAnts.game.landed.y))) === 0,
    "before any host, no scent shows at the landing",
  );
  check((await bar("1×").getAttribute("aria-pressed")) === "true", "at 1×");
  await tcard.getByRole("button", { name: "Let it play", exact: true }).click();
  await until(async () => /carries you/.test((await tcard.textContent()) ?? ""), "the first host", 60_000);
  check(await paused(), "the first host pauses the game");
  check((await tu.getByRole("region", { name: "followed ant" }).count()) === 1, "and is followed");
  check((await tu.evaluate(() => document.documentElement.dataset.tutorial)) === "load", "its card is highlighted");
  const hostNo = Number(((await tu.getByRole("region", { name: "followed ant" }).textContent()) ?? "").match(/Ant #(\d+)/)?.[1] ?? -1);
  const hostSensed = await tu.evaluate((i) => {
    const g = window.jevAnts.game;
    const c = g.colonies[g.landed.colony];
    return window.jevAnts.sensed(c.layer[i] === 0 ? "above" : "below", c.x[i], c.y[i]);
  }, hostNo);
  check(hostSensed > 0.9, `around the first host, its scent shows (${hostSensed.toFixed(2)})`);
  // Hide: the card shrinks to a strip so the map shows (on a phone the card covers most of it); the step's button still
  // works from the strip, and the next step opens a full card again.
  const cardHeight = async () => (await tcard.boundingBox())?.height ?? 0;
  const full = await cardHeight();
  await tcard.getByRole("button", { name: "Hide the tutorial card" }).click();
  const strip = await cardHeight();
  check(
    (await tcard.getByText("You never steer it").count()) === 0 && strip < full / 2,
    `Hide shrinks the card to a strip (${full} → ${strip} px)`,
  );
  await tcard.getByRole("button", { name: "Show the tutorial card" }).click();
  check((await tcard.getByText("You never steer it").count()) === 1, "Show brings the card back");
  await tcard.getByRole("button", { name: "Hide the tutorial card" }).click();
  await tcard.getByRole("button", { name: "Follow it", exact: true }).click(); // the step's button, from the strip
  await until(async () => /groom it/.test((await tcard.textContent()) ?? ""), "the watch card");
  check((await tcard.getByText("Ants lick each other clean").count()) === 1, "the next step shows its card in full again");
  // A check that something did not happen (the follow dropped) has no condition to poll for: it gets a short settle.
  await sleep(300);
  check(
    (await tu.getByRole("region", { name: "followed ant" }).count()) === 1,
    "Follow it keeps the host followed (centring the view shown no longer drops it)",
  );
  // The field follows it too, not only the card: the camera of the view showing it sits on the host, or as near as the
  // map's edge lets it (camera.ts clamp: a host by a hole at the edge, as Amber's on seed 3), on any seed (PR #93 review N1).
  const hostOff = () =>
    tu.evaluate((i) => {
      const g = window.jevAnts.game;
      const c = g.colonies[g.landed.colony];
      const v = window.jevAnts.view();
      if ((c.layer[i] === 0) !== (v === "above")) return null;
      const cam = window.jevAnts.camera(v);
      if (!cam) return null;
      const e = window.__clampCam(v, c.x[i], c.y[i], cam.zoom);
      return Math.hypot(cam.x - e.x, cam.y - e.y);
    }, hostNo);
  // A followed ant's camera is set to the ant in every draw frame, with no easing (ColonyField.tsx), so the fixed 300 ms that
  // stood here lost a race against the first frames after the step switch on a loaded machine (ja-w7ef.14): poll until the
  // camera is on the host. The check reads the poll's last value: a second read could land a frame later, host moved on.
  let off = null;
  await until(
    async () => {
      off = await hostOff();
      return off !== null && off < 1;
    },
    "the camera on the host",
    5000,
    50,
  ).catch(() => {});
  check(
    off !== null && off < 1,
    `the camera sits on the host, as near as the map's edge allows (${off === null ? "not in view" : off.toFixed(2)} away)`,
  );
  check(!(await paused()), "watching, the game plays");
  check((await bar("4×").getAttribute("aria-pressed")) === "true", "the watch runs at 4×");
  await tcard.getByRole("button", { name: "Faster", exact: true }).click();
  await until(async () => (await bar("8×").getAttribute("aria-pressed")) === "true", "Faster runs at 8×");
  // Most first hosts go below before they are clean (17 of 20 seeds, PRD §61.2): the camera goes with it.
  const wentBelow = await until(
    () =>
      tu.evaluate(
        (i) =>
          window.jevAnts.game.colonies[window.jevAnts.game.landed.colony].layer[i] !== 0 ||
          !/groom it/.test(document.querySelector('[aria-label="tutorial"]')?.textContent ?? ""),
        hostNo,
      ),
    "the host below, or the watch over",
    40_000,
    100,
  ).then(() => tu.evaluate((i) => window.jevAnts.game.colonies[window.jevAnts.game.landed.colony].layer[i] !== 0, hostNo));
  if (wentBelow) {
    // The field judges a crossing from the layer in each draw frame (ui/field/prelude.ts), so a host below for less than a frame
    // leaves the view where it was, and on a loaded runner a frame can take more than a second: in the failing run (ja-jheh) each
    // 50 ms poll took 0.4 s, the host was below at two reads 0.4 s apart and no frame saw it. The view owes the follow only once
    // three frames were drawn with the host below; a dip shorter than that proves nothing and is said so, not failed.
    const FRAMES_OWED = 3;
    const sample = () =>
      tu.evaluate(
        (i) => [window.jevAnts.view(), window.jevAnts.game.colonies[window.jevAnts.game.landed.colony].layer[i] !== 0, window.__frames],
        hostNo,
      );
    let [view, below, frames] = await sample();
    let framesBelow = 0;
    const end = Date.now() + 8000;
    while (view !== "below" && framesBelow < FRAMES_OWED && Date.now() < end) {
      await sleep(50);
      const [v2, b2, f2] = await sample();
      if (below && b2) framesBelow += f2 - frames; // the frames of an interval that began and ended with the host below
      [view, below, frames] = [v2, b2, f2];
    }
    if (view === "below") check(true, "the host went below, and the view followed it");
    else if (framesBelow >= FRAMES_OWED)
      check(false, `the host was below for ${framesBelow} drawn frames and the view did not follow it (still ${view})`);
    else console.log(`  --  the host was below for ${framesBelow} drawn frames only: the view-follows-below check was not exercised`);
  } else console.log("  --  the host did not go below before the watch ended: the view-follows-below check was not exercised");
  // Under the fog a host below INFECTED sees nothing, and the watch is exactly the moment it gets there: the tutorial keeps it as an observer
  // (SensedMap.watch), so the follow is not lost with a "Lost sight" toast (PR #421, S1).
  const groomedNow = () =>
    tu.evaluate((i) => {
      const c = window.jevAnts.game.colonies[window.jevAnts.game.landed.colony];
      return c.alive[i] && c.load[i] < 0.05;
    }, hostNo);
  await until(
    async () => (await groomedNow()) || /cleaned|clean|died|dead/i.test((await tcard.textContent()) ?? ""),
    "the host groomed",
    90_000,
    100,
  ).catch(() => {});
  await sleep(400);
  if (await groomedNow())
    check(
      (await tu.getByRole("region", { name: "followed ant" }).count()) === 1,
      "a groomed host (below INFECTED, which senses nothing) is still followed: the tutorial's watch keeps it an observer",
    );
  else console.log("  --  the host did not reach the groomed state in time: the watch's observer check was not exercised");
  await tcard.getByRole("button", { name: "Skip tutorial", exact: true }).click();
  await until(async () => (await tcard.count()) === 0, "Skip ends the tutorial");
  check(!(await paused()) && (await bar("4×").getAttribute("aria-pressed")) === "true", "playing at 4× after Skip");
  await tu.reload();
  await until(async () => (await tu.getByRole("button", { name: "Start", exact: true }).count()) === 1, "after a reload, plain Start");
  await tctx.close();

  // ——— 8. The desert ant (ja-rf5) ———
  section("8. the desert ant");
  const dctx = await browser.newContext({
    viewport: { width: 1280, height: 900 },
    deviceScaleFactor: 1,
  });
  const dp = await dctx.newPage();
  dp.on("pageerror", (e) => errors.push(String(e)));
  await dp.goto(url);
  await setSpecies(dp, "desert");
  check(
    (await dp.getByRole("button", { name: "Start without the tutorial", exact: true }).count()) === 0,
    "no tutorial for the desert ant",
  );
  await dp.getByRole("button", { name: "Start", exact: true }).click();
  await until(
    () => dp.evaluate(() => window.jevAnts?.game.params.species.id === "desert" && window.jevAnts.game.landed !== null),
    "a desert game, landed",
  );
  await until(() => dp.evaluate(() => (window.jevAnts?.game.time ?? 0) > 20), "it plays 20 s of game time", 30_000, 250);
  check(
    await dp.evaluate(() => window.jevAnts.game.colonies.every((c) => !c.layers[0].ph.live("food") && !c.layers[0].ph.live("home"))),
    "no food or home trail on the plane",
  );
  // The world's settings are Lab mode's World tab now (Menu → Lab; PRD §69.6, §94).
  await openMenu(dp, "click");
  await dp.getByRole("region", { name: "menu" }).getByRole("button", { name: "Lab mode", exact: true }).click();
  const det = dp.getByRole("region", { name: "lab" });
  await det.getByRole("tab", { name: "World" }).click();
  await det.getByText("Trails drawn").waitFor({ timeout: 5_000 });
  check(
    (await det.getByRole("button", { name: "Codex: trails" }).count()) === 0,
    "the Lab's World: no link to the trail entries it lacks (review of #144, S1)",
  );
  await det.getByRole("button", { name: "Close the Lab" }).click();
  await dp.getByRole("button", { name: "Codex", exact: true }).click();
  const learn = dp.getByRole("dialog", { name: "Codex" });
  await learn.getByRole("heading", { name: "Strangers and battles" }).waitFor({ timeout: 5_000 });
  check(
    (await learn.getByRole("heading", { name: "Food trail", exact: true }).count()) === 0 &&
      (await learn.getByText("lays no trails of some kinds").count()) === 1,
    "the field guide leaves out the trail entries, and says so",
  );
  check(
    (await learn.getByRole("heading", { name: "Desert ants", exact: true }).count()) === 1,
    "and has the desert ant's own entry (ja-rf5.8)",
  );
  check(
    /^sun (high|low|down) · \d+ °C/.test(((await dp.getByLabel("sun", { exact: true }).textContent()) ?? "").trim()),
    "the HUD shows the sun as the desert ants see it, and the ground's heat",
  );
  // On a phone the chip is short (owner, review of #194 D1).
  await dp.setViewportSize({ width: 390, height: 844 });
  check(
    /^(high|low|down) · \d+°$/.test(((await dp.getByLabel("sun, short", { exact: true }).textContent()) ?? "").trim()) &&
      (await dp.getByLabel("sun, short", { exact: true }).isVisible()),
    "on a phone the HUD shows the sun short",
  );
  await dp.setViewportSize({ width: 1280, height: 900 });
  await dp.reload();
  await dp
    .getByRole("button", { name: "Start the tutorial", exact: true })
    .waitFor({ timeout: 10_000 })
    .catch(() => {});
  check(
    (await dp.getByRole("button", { name: "Start the tutorial", exact: true }).count()) === 1,
    "a desert game leaves the generic ant's tutorial unplayed",
  );
  await dctx.close();

  section("9a. the aim's own words wait for era 4 (ja-xolq.9)");
  {
    const ectx = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 });
    await ectx.route("**/api/health", (r) => r.fulfill({ json: { ok: true, hasKey: true } }));
    await ectx.route(/\/api\/(?!health)/, () => {}); // never answered
    const ep = await ectx.newPage();
    ep.on("pageerror", (e) => errors.push(String(e)));
    await ep.goto(url);
    await ep.getByRole("button", { name: "Start without the tutorial", exact: true }).click();
    const box = ep.getByRole("textbox", { name: "aim", exact: true }).locator("visible=true");
    await box.waitFor({ timeout: 10_000 });
    check(await box.isDisabled(), "a fresh browser (era 1) cannot type the aim's words");
    check(((await box.getAttribute("title")) ?? "").includes("era 4"), "and the box says when they open");
    check(await ep.getByRole("group", { name: "aim presets" }).first().isVisible(), "the presets are there");
    // The Lab sees all: with it open the words are open at era 1, and shut again with it closed.
    await ep.keyboard.press("l");
    await until(() => box.isEnabled(), "the Lab opens the aim's words at era 1", 5000, 100);
    await ep.keyboard.press("l");
    await until(() => box.isDisabled(), "and closing it shuts them again", 5000, 100);
    await ectx.close();
    // The same on a narrow screen, where the aim lives in The fungus drawer: the box is disabled and the drawer says when it opens.
    const nctx = await browser.newContext({ viewport: { width: 800, height: 900 }, deviceScaleFactor: 1 });
    await nctx.route("**/api/health", (r) => r.fulfill({ json: { ok: true, hasKey: true } }));
    await nctx.route(/\/api\/(?!health)/, () => {});
    const np = await nctx.newPage();
    np.on("pageerror", (e) => errors.push(String(e)));
    await np.goto(url);
    await np.getByRole("button", { name: "Start without the tutorial", exact: true }).click();
    await np.getByRole("navigation", { name: "panels" }).getByRole("button", { name: "The fungus", exact: true }).click();
    const nbox = np.getByRole("textbox", { name: "aim", exact: true }).locator("visible=true");
    await nbox.waitFor({ timeout: 10_000 });
    check(await nbox.isDisabled(), "on a narrow screen the drawer's aim words are closed at era 1");
    check(await np.getByText("Your own words open in era 4", { exact: false }).first().isVisible(), "and the drawer says when they open");
    await nctx.close();
  }

  // ——— 9. The aim bar's keys with Jev readable (review of #189, N7) ———
  // The dev server here has no key, so elsewhere the aim is locked and can't take focus. This page is told a key is
  // set, and every other API call is left unanswered: nothing reaches Jev and nothing is spent, and the page's own start
  // stays on the wire, which keeps the aim open (a failed start would lock it, policyLock.ts).
  section("9. the aim bar's keys");
  const kctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 });
  await kctx.addInitScript(ERA4);
  await kctx.route("**/api/health", (r) => r.fulfill({ json: { ok: true, hasKey: true } }));
  await kctx.route(/\/api\/(?!health)/, () => {}); // never answered
  const kp = await kctx.newPage();
  kp.on("pageerror", (e) => errors.push(String(e)));
  await kp.goto(url);
  await kp.getByRole("button", { name: "Start without the tutorial", exact: true }).click();
  const field = kp.getByRole("textbox", { name: "aim", exact: true }).locator("visible=true");
  await until(() => field.isEnabled(), "the aim unlocked with a key", 10_000, 100);
  const focused = () => field.evaluate((e) => document.activeElement === e);
  await field.focus();
  await field.evaluate((e) => e.setSelectionRange(e.value.length, e.value.length)); // the end of the words, not of a wrapped line
  const typed = await field.inputValue();
  await kp.keyboard.type(" Spread");
  await kp.keyboard.press("Shift+Enter");
  const kept = (await focused()) && (await field.inputValue()) === `${typed} Spread\n`;
  check(kept, `Shift+Enter is a new line, the field kept${kept ? "" : ` (${JSON.stringify(await field.inputValue())})`}`);
  await kp.keyboard.type("now");
  await kp.keyboard.press("Enter");
  check(!(await focused()) && (await field.inputValue()) === `${typed} Spread\nnow`, "Enter commits: the field let go, no new line");
  await field.focus();
  await kp.keyboard.press("Escape");
  check(!(await focused()), "Escape gives the keys back to the map");
  await kctx.close();

  // ——— 10. The palette, the page's keys, the shortcuts sheet and the lens (PRD §69.3) ———
  section("10. the palette, the keys and the lens");
  const lctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 });
  const lp = await lctx.newPage();
  lp.on("pageerror", (e) => errors.push(String(e)));
  await lp.goto(url);
  await setSeed(lp, SEED);
  await lp.getByRole("button", { name: "Start without the tutorial", exact: true }).click();
  await until(() => lp.evaluate(() => !!window.jevAnts?.game.world && window.jevAnts.game.landed !== null), "a game for the palette");
  const rail = (name) => lp.getByRole("navigation", { name: "panels" }).getByRole("button", { name, exact: true });
  const pal = lp.getByRole("dialog", { name: "command palette" });
  const speedOn = (v) =>
    lp
      .getByRole("group", { name: "speed" })
      .getByRole("button", { name: `${v}×`, exact: true })
      .getAttribute("aria-pressed");
  await lp.locator("canvas").first().focus();
  // ⌘K / Ctrl+K: type part of a name, Enter runs the first.
  await lp.keyboard.press("Control+k");
  await pal.waitFor({ timeout: 3000 });
  check(
    await lp.getByRole("combobox", { name: "command" }).evaluate((e) => document.activeElement === e),
    "Ctrl+K opens the palette, its field focused",
  );
  await lp.keyboard.type("mutat");
  check(/^Mutations/.test((await pal.getByRole("option", { selected: true }).textContent()) ?? ""), "typing “mutat” puts Mutations first");
  await lp.keyboard.press("Enter");
  check(
    (await pal.count()) === 0 && (await rail("Mutations").getAttribute("aria-pressed")) === "true",
    "Enter runs it: the Mutations drawer",
  );
  // Escape closes the palette first and leaves the drawer under it.
  await lp.keyboard.press("Control+k");
  await pal.waitFor({ timeout: 3000 });
  await lp.keyboard.press("Escape");
  check(
    (await pal.count()) === 0 && (await rail("Mutations").getAttribute("aria-pressed")) === "true",
    "Escape closes the palette, not the drawer",
  );
  await lp.keyboard.press("Escape"); // and then the drawer
  // The arrows wrap, and the chosen command stays in sight (review of #196, S3): ↑ from the first is the last.
  await lp.keyboard.press("Control+k");
  await pal.waitFor({ timeout: 3000 });
  await lp.keyboard.press("ArrowUp");
  await lp.waitForTimeout(100);
  const inSight = await pal.evaluate((d) => {
    const box = d.querySelector('[role="listbox"]').getBoundingClientRect();
    const o = d.querySelector('[role="option"][aria-selected="true"]').getBoundingClientRect();
    return o.top >= box.top - 1 && o.bottom <= box.bottom + 1;
  });
  check(inSight, "↑ from the first command chooses the last, and scrolls it into sight");
  await lp.keyboard.press("Escape");
  // The keys: speeds, Space, the sheet.
  await lp.locator("canvas").first().focus();
  await lp.keyboard.press("1");
  check((await speedOn(1)) === "true", "the key 1: 1×");
  const playing = () => lp.getByRole("button", { name: "Pause", exact: true }).count();
  const was = await playing();
  await lp.keyboard.press(" ");
  check((await playing()) !== was, "Space plays or pauses");
  await lp.keyboard.press(" ");
  // Space on a focused button presses that button, not play (review of #196, S5).
  const playedBefore = await playing();
  await lp.getByRole("group", { name: "speed" }).getByRole("button", { name: "2×", exact: true }).focus();
  await lp.keyboard.press(" ");
  check((await speedOn(2)) === "true" && (await playing()) === playedBefore, "Space on the focused 2× button: 2×, and play as it was");
  await lp.locator("canvas").first().focus();
  await lp.keyboard.press("3");
  check((await speedOn(4)) === "true", "the key 3: 4×");
  await lp.keyboard.press("?");
  const sheetD = lp.getByRole("dialog", { name: "keyboard shortcuts" });
  await sheetD.waitFor({ timeout: 3000 });
  check(/command palette/.test((await sheetD.textContent()) ?? ""), "? opens the shortcuts sheet");
  await lp.keyboard.press("1");
  check((await speedOn(4)) === "true", "the game's keys wait while the sheet is open");
  await lp.keyboard.press("Escape");
  check((await sheetD.count()) === 0, "Escape closes it");
  // The lens: i turns it on; over Ink's hole it says so; a click pins it and follows nothing; "more" opens the guide.
  await lp.keyboard.press("i");
  const lensBtn = lp.getByRole("button", { name: "Lens: say what is under the pointer (i)" });
  check((await lensBtn.getAttribute("aria-pressed")) === "true", "i turns the lens on");
  await lp.evaluate(() => window.jevAnts.goNest(0));
  await lp.waitForTimeout(200);
  const hole = await lp.evaluate(() => {
    const g = window.jevAnts.game;
    const n = g.colonies[0].layers[0].nest;
    const c = window.jevAnts.camera("above");
    const cv = document.querySelector("canvas");
    const k = cv.getBoundingClientRect().width / cv.width;
    return { x: ((n.x - c.x) * c.zoom + cv.width / 2) * k, y: ((n.y - c.y) * c.zoom + cv.height / 2) * k };
  });
  await lp.mouse.move(hole.x, hole.y);
  const lensCard = lp.getByRole("region", { name: "lens" });
  await until(async () => (await lensCard.count()) === 1, "the lens card under the pointer", 3000, 50);
  const said = (await lensCard.textContent()) ?? "";
  check(/Ink's hole/.test(said), `over Ink's hole it says so${/Ink's hole/.test(said) ? "" : ` (${said.slice(0, 120)})`}`);
  await lp.mouse.click(hole.x, hole.y);
  await lensCard.getByRole("button", { name: "Close the lens card" }).waitFor({ timeout: 2000 });
  check((await lp.evaluate(() => window.jevAnts.followed())) === null, "a click with the lens on pins the card and follows nothing");
  await lp.mouse.move(hole.x + 300, hole.y + 200);
  check(/Ink's hole/.test((await lensCard.textContent()) ?? ""), "pinned, it stays while the pointer wanders");
  // The non-modal inspector keeps the map available and never changes its hex size.
  const inspectButton = lensCard.getByRole("button", { name: "Inspect cell", exact: true });
  const inspection = lp.getByRole("complementary", { name: /^Cell / });
  const beforeInspectionCamera = await lp.evaluate(() => window.jevAnts.camera("above"));
  await inspectButton.click();
  await inspection.waitFor({ timeout: 3000 });
  check(
    await inspection.evaluate((d) => !d.hasAttribute("aria-modal") && d.contains(document.activeElement)),
    "inspection focuses a non-modal side panel",
  );
  const inspectionCanvas = inspection.locator("canvas");
  await until(() => inspectionCanvas.evaluate((cv) => cv.dataset.assetsReady === "true"), "the inspection renderer is ready", 5000, 50);
  const inspectionShot = await inspectionCanvas.screenshot();
  check(
    await lp.evaluate(async (base64) => {
      const image = new Image();
      image.src = "data:image/png;base64," + base64;
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = image.width;
      canvas.height = image.height;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(image, 0, 0);
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      for (let i = 4; i < data.length; i += 4) if (data[i] !== data[0] || data[i + 1] !== data[1] || data[i + 2] !== data[2]) return true;
      return false;
    }, inspectionShot.toString("base64")),
    "the inspection canvas paints visible detail",
  );
  check((await inspection.getByRole("status").count()) === 0, "the inspection renderer loads without the fixed atlas");
  if ((await inspectionCanvas.getAttribute("data-renderer")) === "webgl") {
    check(
      await inspectionCanvas.evaluate((cv) => {
        const lose = cv.getContext("webgl2")?.getExtension("WEBGL_lose_context");
        lose?.loseContext();
        return !!lose;
      }),
      "the test can simulate WebGL context loss",
    );
    await until(
      () => inspectionCanvas.evaluate((cv) => cv.dataset.renderer === "software" && cv.dataset.assetsReady === "true"),
      "inspection recovers on a software canvas after WebGL context loss",
      5000,
      50,
    );
  }
  const scentOverlay = inspection.getByRole("checkbox", { name: "Scents", exact: true });
  await scentOverlay.uncheck();
  check(!(await scentOverlay.isChecked()), "inspection scents can be hidden");
  await scentOverlay.check();
  const locationOverlay = inspection.getByRole("checkbox", { name: "Location markers", exact: true });
  await locationOverlay.uncheck();
  check(!(await locationOverlay.isChecked()), "inspection location markers can be hidden independently");
  await locationOverlay.check();
  await lp.keyboard.press("2");
  check((await speedOn(2)) === "true", "game speed shortcuts remain available while inspection is open");
  await lp.keyboard.press("3");
  await lp.keyboard.press("Escape");
  await inspection.waitFor({ state: "detached", timeout: 2000 });
  check(
    (await lensCard.getByRole("button", { name: "Close the lens card" }).count()) === 1,
    "Escape closes inspection and keeps the pinned lens",
  );
  check(await inspectButton.evaluate((button) => document.activeElement === button), "inspection returns focus to its opening button");
  const afterInspectionCamera = await lp.evaluate(() => window.jevAnts.camera("above"));
  check(
    JSON.stringify(afterInspectionCamera) === JSON.stringify(beforeInspectionCamera),
    "opening inspection leaves the map camera and hex size unchanged",
  );
  await inspectButton.click();
  await inspection.getByRole("button", { name: "Close inspection", exact: true }).click();
  await inspection.waitFor({ state: "detached", timeout: 2000 });
  await lensCard.getByRole("button", { name: "More on ink's hole" }).click();
  await lp.getByRole("dialog", { name: "Codex" }).waitFor({ timeout: 3000 });
  check((await lensCard.count()) === 0, "“more” opens the guide, and the card goes");
  await lp.keyboard.press("Escape");
  await lp.mouse.click(hole.x, hole.y);
  await lensCard.getByRole("button", { name: "Close the lens card" }).waitFor({ timeout: 2000 });
  await lp.keyboard.press("Escape");
  // Closing a pinned card leaves the pointer's card, if it is over the map: count the pinned one (its × says so).
  const pinnedCards = () => lensCard.getByRole("button", { name: "Close the lens card" }).count();
  check((await pinnedCards()) === 0 && (await lensCard.count()) === 1, "Escape closes a pinned card, and the pointer's card is back");
  // One Escape closes one thing (review of #196, S1): a pinned card over the Go to menu, then the menu; and the palette
  // over the menu, then the menu.
  const goBtn = lp.getByRole("button", { name: "Go to ▾" });
  const goMenu = lp.getByRole("group", { name: "go to" });
  await lp.mouse.click(hole.x, hole.y);
  await lensCard.getByRole("button", { name: "Close the lens card" }).waitFor({ timeout: 2000 });
  await goBtn.click();
  await lp.keyboard.press("Escape");
  check((await pinnedCards()) === 0 && (await goMenu.count()) === 1, "a pinned card and Go to: the first Escape closes the card only");
  await lp.keyboard.press("Escape");
  check((await goMenu.count()) === 0, "and the second the menu");
  await goBtn.click();
  await lp.keyboard.press("Control+k");
  await pal.waitFor({ timeout: 3000 });
  await lp.keyboard.press("Escape");
  check((await pal.count()) === 0 && (await goMenu.count()) === 1, "the palette over Go to: the first Escape closes the palette only");
  await lp.keyboard.press("Escape");
  // A card pinned on the other view is hidden and doesn't take Escape (review of #196, S2): it waits for its view.
  await rail("Mutations").click();
  await lp.mouse.click(hole.x, hole.y);
  await lensCard.getByRole("button", { name: "Close the lens card" }).waitFor({ timeout: 2000 });
  await lp.locator("canvas").first().focus();
  await lp.keyboard.press("v");
  await lp.waitForTimeout(100);
  check((await lensCard.count()) === 0, "pinned above, it hides below");
  await lp.keyboard.press("Escape");
  check((await rail("Mutations").getAttribute("aria-pressed")) === "false", "below, Escape closes the drawer, not the hidden card");
  // Below, the lens still follows the pointer while that card waits above (review of #196, S6).
  for (const dx of [0, 40, 80]) await lp.mouse.move(640 + dx, 450);
  await until(async () => (await lensCard.count()) === 1, "a hover card below while a card waits pinned above", 2000, 50);
  check((await lensCard.getByRole("button", { name: "Close the lens card" }).count()) === 0, "below, the pointer's card (not pinned)");
  await lp.keyboard.press("v");
  await lensCard.getByRole("button", { name: "Close the lens card" }).waitFor({ timeout: 2000 });
  check(/Ink's hole/.test((await lensCard.textContent()) ?? ""), "above again, the pinned card is back");
  await lp.keyboard.press("Escape");
  await lp.keyboard.press("v");
  await lp.mouse.click(720, 450);
  await lensCard.getByRole("button", { name: "Inspect cell", exact: true }).click();
  await inspection.waitFor({ timeout: 3000 });
  check(
    (await inspection.locator("canvas").getAttribute("aria-label"))?.startsWith("Seven-cell below inspection"),
    "below opens the dedicated seven-cell cutaway",
  );
  await until(() => inspection.locator("canvas").evaluate((cv) => cv.dataset.assetsReady === "true"), "the below atlas loads", 5000, 50);
  check((await inspection.getByRole("status").count()) === 0, "the below atlas loads without fallback");
  await lp.keyboard.press("Escape");
  await inspection.waitFor({ state: "detached", timeout: 2000 });
  await lp.keyboard.press("Escape");
  await lp.keyboard.press("v");
  // A command run from the palette closes a pinned card, which would stay over what it opens (review of #196, N4, N8).
  await lp.mouse.click(hole.x, hole.y);
  await lensCard.getByRole("button", { name: "Close the lens card" }).waitFor({ timeout: 2000 });
  await lp.keyboard.press("Control+k");
  await pal.waitFor({ timeout: 3000 });
  await lp.keyboard.type("lab mode");
  await lp.keyboard.press("Enter");
  await lp.getByRole("region", { name: "lab" }).waitFor({ timeout: 3000 });
  check((await lensCard.count()) === 0, "a palette command (Lab mode) closes the pinned card");
  await lp.getByRole("button", { name: "Close the Lab" }).click();
  // The lens off and on again starts afresh: no old pinned card (N8).
  await lp.mouse.click(hole.x, hole.y);
  await lensCard.getByRole("button", { name: "Close the lens card" }).waitFor({ timeout: 2000 });
  await lp.locator("canvas").first().focus();
  await lp.keyboard.press("i");
  await lp.keyboard.press("i");
  await lp.waitForTimeout(100);
  check((await lensCard.count()) === 0, "i twice: the pinned card is gone");
  await lp.keyboard.press("i");
  await lp.mouse.move(hole.x + 2, hole.y + 2);
  await lp.waitForTimeout(100);
  check((await lensCard.count()) === 0 && (await lensBtn.getAttribute("aria-pressed")) === "false", "i again: the lens off, no card");
  // The close-map renderer owns a detached canvas, separate from the inspector's visible canvas.
  await lp.evaluate(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, options) {
      const context = getContext.call(this, kind, options);
      if (kind === "webgl2" && context && !this.isConnected) {
        window.loseCloseMapContext = () => {
          const extension = context.getExtension("WEBGL_lose_context");
          extension?.loseContext();
          return !!extension;
        };
        HTMLCanvasElement.prototype.getContext = getContext;
      }
      return context;
    };
  });
  const closeMap = lp.locator("canvas").first();
  await closeMap.evaluate((cv) => {
    const { left, top, width, height } = cv.getBoundingClientRect();
    cv.dispatchEvent(new WheelEvent("wheel", { deltaY: -10000, clientX: left + width / 2, clientY: top + height / 2 }));
  });
  const tiltButton = lp.getByRole("button", { name: /^Tilt close map/ });
  await tiltButton.waitFor({ timeout: 5000 });
  await until(() => closeMap.evaluate((cv) => cv.dataset.voxelAlpha === "1.000"), "close map reaches full voxel detail", 10000, 50);
  await tiltButton.press("ArrowUp");
  await lp.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  if ((await closeMap.getAttribute("data-map-renderer")) === "voxel-webgl") {
    check(await lp.evaluate(() => window.loseCloseMapContext?.()), "the test can simulate tilted map context loss");
    await until(
      () => closeMap.evaluate((cv) => cv.dataset.mapRenderer === "voxel-software" && cv.dataset.voxelAlpha === "1.000"),
      "the tilted map recovers on a software canvas",
      10000,
      50,
    );
  }
  await lctx.close();
  // The lens button fits the phone's HUD from 360 px wide (review of #196, S4), with the page's own font and with a wide
  // fallback: a player without Inter gets the system's (DejaVu Sans is the widest this runner has: the bar read 357 px
  // of 360 on the page of #233 before the HUD was trimmed; ja-9xc1).
  let plainRight = 0; // the bar's right edge in the page's own font: the wide pass must come out wider, or it measured nothing new
  for (const font of [null, "DejaVu Sans"]) {
    const nctx = await browser.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
    const np = await nctx.newPage();
    np.on("pageerror", (e) => errors.push(String(e)));
    if (font)
      await np.addInitScript((f) => {
        document.addEventListener("DOMContentLoaded", () => {
          const s = document.createElement("style");
          s.textContent = `*{font-family:"${f}",sans-serif !important}`;
          document.head.appendChild(s);
        });
      }, font);
    await np.goto(url);
    await np.getByRole("button", { name: "Start without the tutorial", exact: true }).tap();
    const lb = await np.getByRole("button", { name: "Lens: say what is under the pointer (i)" }).boundingBox();
    const hudBar = await np.getByLabel("game bar").boundingBox();
    check(
      lb !== null && lb.x + lb.width <= 360 - 8 && hudBar.x + hudBar.width <= 360 - 8,
      `at 360 px${font ? ` in ${font}` : ""} the lens button is whole, the bar inside the gutter (${lb && Math.round(lb.x + lb.width)}, ${hudBar && Math.round(hudBar.x + hudBar.width)})`,
    );
    const barRight = hudBar.x + hudBar.width;
    if (!font) plainRight = barRight;
    else {
      // The forced font took effect and is installed (review of #289, S1): the style landed on the bar, and the same bar
      // ends further right than in the page's own font (a missing font falls back to it and would read the same).
      const ff = await np.getByLabel("game bar").evaluate((el) => getComputedStyle(el).fontFamily);
      check(
        ff.includes(font) && barRight > plainRight + 1,
        `the bar was measured in ${font} (font-family ${ff}; right edge ${Math.round(barRight)} against ${Math.round(plainRight)} in the page's font)`,
      );
    }
    await nctx.close();
  }

  // ——— 11. The builder (docs/builder.md, PRD §73, ja-kjj8.3): on a phone and a tablet ———
  // A shovel on the tab bar opens a tray of picture tools in its place: a tap places, a drag paints, Move pans, undo takes
  // a whole drag back, below digs the curtain; the builds go into the game, so a save and a reload keep them.
  for (const [w, h] of [
    [390, 844],
    [768, 1024],
  ]) {
    section(`11. the builder at ${w} px`);
    const bctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true });
    const bp = await bctx.newPage();
    bp.on("pageerror", (e) => errors.push(String(e)));
    await bp.goto(url);
    await bp.getByRole("button", { name: "Start without the tutorial", exact: true }).click();
    await until(() => bp.evaluate(() => !!window.jevAnts?.game.world && window.jevAnts.game.landed !== null), "the builder page's game");
    await bp.getByRole("button", { name: "Pause", exact: true }).tap();
    await menuItem(bp, "Builder mode", "tap");
    const trayBox = await bp.getByRole("navigation", { name: "builder tools" }).boundingBox();
    check(trayBox !== null && trayBox.y + trayBox.height > h - 4, "the tray sits on the screen's bottom edge");
    check(!(await bp.getByRole("navigation", { name: "panels" }).isVisible()), "in place of the tab bar");
    const sizes = await bp.$$eval('[aria-label="builder tools"] button', (bs) =>
      bs.map((b) => Math.round(b.getBoundingClientRect().width)),
    );
    check(Math.min(...sizes) >= 64, `every tray button is at least 64 px (${Math.min(...sizes)})`);
    check((await bp.evaluate(() => document.documentElement.scrollWidth)) === w, "no sideways scroll");
    const fieldBox = await bp.locator("canvas").first().boundingBox();
    const mx = fieldBox.x + fieldBox.width / 2;
    // The whole map shows at first, centred in the field (it is wider than tall): strokes go about its middle.
    const my = fieldBox.y + fieldBox.height / 2 - 20;
    const g = (expr) => bp.evaluate(expr);
    /** Pick a tray button; a tool is in hand once the field shows its cursor and a frame has passed (a finger takes longer). */
    const tool = async (name) => {
      await bp
        .getByRole("navigation", { name: "builder tools" })
        .getByRole("button", { name, exact: !/^(Trail crayon|Spray paint)/.test(name) })
        .tap();
      if (["Undo", "Done building", "Move"].includes(name)) return;
      await until(
        () => bp.evaluate(() => document.querySelector("canvas").classList.contains("cursor-crosshair")),
        `${name} in hand`,
        3000,
        20,
      );
      await bp.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    };
    /** A drag with one pointer (Playwright's touchscreen only taps: the mouse makes the same pointer events). */
    const drag = async (x0, y0, x1, y1) => {
      await bp.mouse.move(x0, y0);
      await bp.mouse.down();
      await bp.mouse.move(x1, y1, { steps: 12 });
      await bp.mouse.up();
    };
    const food0 = await g(() => window.jevAnts.game.layers[0].foodLeft);
    await tool("Sugar");
    // Taps along a row: one of them lands on open ground (a tap on rock puts nothing down).
    for (let k = -3; k <= 3; k++) await bp.touchscreen.tap(mx + 30 * k, my);
    check((await g(() => window.jevAnts.view())) === "above", "taps that build follow no ant and switch no view");
    check((await g(() => window.jevAnts.game.layers[0].foodLeft)) > food0, "a tap with sugar puts food down");
    // Aphids (PRD §78): a tap puts a clump down on open ground, and its honeydew comes as the game steps on.
    await tool("Aphids");
    for (let k = -3; k <= 3; k++) await bp.touchscreen.tap(mx + 30 * k, my + 20);
    const clumps = await g(() => window.jevAnts.game.aphids.length);
    check(clumps >= 1, `a tap with aphids puts a clump down (${clumps})`);
    const walls0 = await g(() => window.jevAnts.game.layers[0].filled);
    await tool("Rock");
    await drag(mx - 90, my - 50, mx + 90, my - 50);
    const walls1 = await g(() => window.jevAnts.game.layers[0].filled);
    check(walls1 > walls0 + 5, `a drag with rock builds a wall (${walls1 - walls0} cells)`);
    // On the surface there is no soil: the tray has the Pick and no Shovel, and the Pick breaks the wall just built.
    check((await bp.getByRole("button", { name: "Shovel: dig soil", exact: true }).count()) === 0, "above, the tray has no shovel");
    const dugAbove = await g(() => window.jevAnts.game.layers[0].dug);
    await tool("Pick: break rock");
    // On a desktop the tool in hand is the pointer (its picture, hot at its working end), the crosshair behind it.
    const pointer = await g(() => getComputedStyle(document.querySelector("canvas")).cursor);
    check(/ui-icons\/cursors\/pick\.png/.test(pointer) && /crosshair/.test(pointer), `the pick in hand is the pointer (${pointer})`);
    await drag(mx - 90, my - 50, mx + 90, my - 50);
    check((await g(() => window.jevAnts.game.layers[0].dug)) > dugAbove + 5, "above, a drag with the pick breaks the wall");
    // Move is no tool: the pointer is the hand again, not a picture.
    await tool("Move");
    await until(
      async () => /grab/.test(await g(() => getComputedStyle(document.querySelector("canvas")).cursor)),
      "Move gives the hand back",
      3000,
      50,
    );
    // Spray paint: ants under the brush wear the colour (looks only); Rain rinses it off.
    await tool("Spray paint: colour the ants");
    await bp.getByRole("button", { name: "Paint colour: Blue", exact: true }).tap();
    const painted = () => g(() => window.jevAnts.game.colonies.reduce((n, c) => n + c.paints.size, 0));
    // The game is paused in this step (see above), so no ant moves between measuring and spraying. The ant to spray: the one nearest the middle of
    // the field whose whole sweep (a short stroke each way, rows tighter than the brush is wide) lies on the canvas: a notice floats over the map
    // as a button that takes a press (ja-w7ef.24), and a stroke that starts on one paints nothing. Its screen point is worked out as the pick's below.
    const at = await bp.evaluate(() => {
      const cam = window.jevAnts.camera("above");
      const cv = document.querySelector("canvas");
      const box = cv.getBoundingClientRect();
      const k = cv.clientWidth / cv.width;
      let best = null;
      for (const c of window.jevAnts.game.colonies)
        for (let i = 0; i < c.n; i++) {
          if (!c.alive[i] || c.layer[i] !== 0) continue;
          const sx = box.x + ((c.x[i] - cam.x) * cam.zoom + cv.width / 2) * k;
          const sy = box.y + ((c.y[i] - cam.y) * cam.zoom + cv.height / 2) * k;
          const d = Math.hypot(sx - (box.x + box.width / 2), sy - (box.y + box.height * 0.4));
          if (!(sx > box.x + 60 && sx < box.right - 60 && sy > box.y + 160 && sy < box.y + box.height * 0.6) || (best && d >= best.d))
            continue;
          let clear = true;
          for (const [dx, dy] of [
            [-30, -24],
            [30, -24],
            [-30, 24],
            [30, 24],
            [0, 0],
          ])
            if (document.elementFromPoint(sx + dx, sy + dy) !== cv) clear = false;
          if (clear) best = { x: sx, y: sy, d };
        }
      return best;
    });
    check(at !== null, "an ant on the top view to spray, with clear canvas round it");
    for (let k = -4; k <= 4; k++) await drag(at.x - 30, at.y + 6 * k, at.x + 30, at.y + 6 * k);
    const sprayed = await painted();
    check(sprayed > 0, `a spray over the nest paints the ants under it (${sprayed})`);
    await tool("Rain");
    for (let k = -4; k <= 4; k++) await drag(at.x - 30, at.y + 6 * k, at.x + 30, at.y + 6 * k);
    const rinsed = await painted();
    check(rinsed < sprayed, `rain rinses paint off (${sprayed} down to ${rinsed})`);
    await tool("Trail crayon");
    // One crayon, and its colour defaults to the rainbow: a drag lays a line for every colony, and one undo takes them all back.
    const rainbow = bp.getByRole("button", { name: "Crayon colour: Rainbow: every colony's trail" });
    check((await rainbow.getAttribute("aria-pressed")) === "true", "the crayon's colour starts as the rainbow");
    const colonies = await g(() => window.jevAnts.game.colonies.length);
    await drag(mx - 90, my + 40, mx + 90, my + 40);
    const lines = await g(() => window.jevAnts.game.crayons.length);
    check(lines === colonies, `a rainbow drag draws a line per colony (${lines} of ${colonies})`);
    await tool("Undo");
    check((await g(() => window.jevAnts.game.crayons.length)) === 0, "one undo takes the whole crayon drag back");
    // One colony's colour draws that colony's line only.
    await bp.getByRole("button", { name: "Crayon colour: Amber", exact: true }).tap();
    check(
      (await bp.getByRole("button", { name: "Trail crayon, Amber", exact: true }).count()) === 1,
      "the crayon button's name says its colour",
    );
    await drag(mx - 90, my + 40, mx + 90, my + 40);
    check((await g(() => window.jevAnts.game.crayons.map((l) => l.colony).join())) === "1", "Amber's colour draws Amber's line only");
    await tool("Undo");
    // The no-entry sign (PRD §73.3): every colony's "no entry" wakes under the stroke.
    await tool("No entry sign");
    await drag(mx - 90, my + 40, mx + 90, my + 40);
    check(
      await g(() => window.jevAnts.game.colonies.every((c) => c.layers[0].ph.live("noEntry"))),
      "a no-entry drag lays every colony's sign",
    );
    await tool("Undo");
    // The tweezers (PRD §73.3): a drag from an ant on the top view carries it, and its belief of home with it.
    await tool("Tweezers: pick up an ant");
    // The game is paused at its start: step it on until an ant is out on the surface, in view.
    const antInView = () =>
      bp.evaluate(() => {
        const cv = document.querySelector("canvas");
        const cam = window.jevAnts.camera("above");
        const k = cv.clientWidth / cv.width;
        // The builder opens on the colony the fungus landed by.
        const kk = window.jevAnts.game.landed?.colony ?? 0;
        const c = window.jevAnts.game.colonies[kk];
        let best = null;
        for (let i = 0; i < c.n; i++) {
          if (!c.alive[i] || c.layer[i] !== 0) continue;
          const sx = ((c.x[i] - cam.x) * cam.zoom + cv.width / 2) * k;
          const sy = ((c.y[i] - cam.y) * cam.zoom + cv.height / 2) * k;
          const d = Math.hypot(sx - cv.clientWidth / 2, sy - cv.clientHeight * 0.4);
          if (!(sx > 40 && sx < cv.clientWidth - 40 && sy > 160 && sy < cv.clientHeight * 0.6) || (best && d >= best.d)) continue;
          // Only an ant the press reaches: a notice floats over the map as a button that takes the press, and it does so just
          // when this check runs (an ant has found the sugar a few game seconds in): the drag then lands on the toast and the ant
          // stays put (ja-w7ef.24: 4 of 40 fresh pages, each with a toast at the press point; every other page had the canvas).
          // The two-finger check presses 50 px below it too, with the second finger: that point needs the canvas as well.
          if (document.elementFromPoint(sx, sy) !== cv || document.elementFromPoint(sx, sy + 50) !== cv) continue;
          // The tweezers lift the nearest live ant of any colony within PICK_PX (14 CSS px, ColonyField's pick): with another
          // ant within twice that, the drag can lift that one and leave this one where it was (run 43721564508; review of
          // #233, S3). Only an ant alone there.
          const crowded = window.jevAnts.game.colonies.some((o, ok) => {
            for (let j = 0; j < o.n; j++) {
              if ((ok === kk && j === i) || !o.alive[j] || o.layer[j] !== 0) continue;
              const ox = ((o.x[j] - cam.x) * cam.zoom + cv.width / 2) * k;
              const oy = ((o.y[j] - cam.y) * cam.zoom + cv.height / 2) * k;
              if (Math.hypot(ox - sx, oy - sy) < 28) return true;
            }
            return false;
          });
          if (crowded) continue;
          // Dropped 80 px to one side, on open ground (the tweezers refuse rock): that side, if either.
          const map = window.jevAnts.game.layers[0];
          const open = (wx, wy) => {
            const cy = Math.round(wy / (Math.sqrt(3) / 2));
            const cx = Math.round(wx - (cy & 1) / 2);
            for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (map.rock.get(cx + dx, cy + dy) !== 0) return false;
            return true;
          };
          const dw = 80 / k / cam.zoom;
          const side = open(c.x[i] + dw, c.y[i]) && sx + 80 < cv.clientWidth - 10 ? 1 : open(c.x[i] - dw, c.y[i]) && sx - 80 > 10 ? -1 : 0;
          if (side) best = { k: kk, i, sx, sy, d, x: c.x[i], side };
        }
        return best;
      });
    let ant = await antInView();
    for (let k = 0; k < 40 && !ant; k++) {
      await bp.evaluate(() => window.jevAnts.step(30));
      ant = await antInView();
    }
    check(ant !== null, "an ant on the top view to pick up");
    await drag(ant.sx, ant.sy, ant.sx + 80 * ant.side, ant.sy);
    const after = await bp.evaluate(
      ([k, i]) => [window.jevAnts.game.colonies[k].x[i], window.jevAnts.game.colonies[k].carriedX[i]],
      [ant.k, ant.i],
    );
    check(
      Math.abs(after[0] - ant.x) > 2 && Math.abs(after[1]) > 2,
      `the tweezers carry the ant, and its belief of home with it (colony ${ant.k} ant ${ant.i}: x ${ant.x.toFixed(1)} → ${after[0].toFixed(1)}, belief carried ${after[1].toFixed(1)})`,
    );
    // Its way home is drawn from where it was set down (ja-cwjp): step the game a frame at a time until the trace has a
    // few points (the field records one a frame, once the ant has walked on).
    let trace = null;
    for (let k = 0; k < 60 && !(trace && trace.points >= 3); k++) {
      await bp.evaluate(() => window.jevAnts.step(3));
      await bp.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
      trace = await bp.evaluate(([k, i]) => window.jevAnts.traces().find((t) => t.k === k && t.i === i) ?? null, [ant.k, ant.i]);
    }
    check(trace !== null && (trace.points >= 3 || trace.end !== null), `the moved ant's way home is drawn (${JSON.stringify(trace)})`);
    // The same with real fingers (CDP touch). A finger with the tweezers waits to see whether a second joins it: a tap lifts nothing, one
    // finger drags the ant (one undo carries it back), and a second finger down with the first moves nothing but the map.
    // The page gets a finger's moves one a frame: let each gesture finish before the next step.
    const settle = () =>
      bp.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 100)))));
    const bcdp = await bctx.newCDPSession(bp);
    const touches = (pts, type) => bcdp.send("Input.dispatchTouchEvent", { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
    const antX = (a) => bp.evaluate(([k, i]) => window.jevAnts.game.colonies[k].x[i], [a.k, a.i]);
    const nextAnt = async () => {
      let a = await antInView();
      for (let k = 0; k < 40 && !a; k++) {
        await bp.evaluate(() => window.jevAnts.step(30));
        a = await antInView();
      }
      return a;
    };
    let ta = await nextAnt();
    await touches([[ta.sx, ta.sy]], "touchStart");
    await touches([], "touchEnd");
    await settle();
    check(Math.abs((await antX(ta)) - ta.x) < 0.01, "a tap with the tweezers on an ant lifts nothing");
    ta = await nextAnt();
    await touches(
      [
        [ta.sx, ta.sy],
        [ta.sx, ta.sy + 50],
      ],
      "touchStart",
    );
    for (let k = 1; k <= 6; k++) {
      await touches(
        [
          [ta.sx + 10 * k * ta.side, ta.sy],
          [ta.sx + 10 * k * ta.side, ta.sy + 50],
        ],
        "touchMove",
      );
      await sleep(16);
    }
    await touches([], "touchEnd");
    await settle();
    check(Math.abs((await antX(ta)) - ta.x) < 0.01, "two fingers down on the tweezers' ant move the map, not the ant");
    ta = await nextAnt();
    await touches([[ta.sx, ta.sy]], "touchStart");
    for (let k = 1; k <= 8; k++) {
      await touches([[ta.sx + 10 * k * ta.side, ta.sy]], "touchMove");
      await sleep(16);
    }
    await touches([], "touchEnd");
    await settle();
    check(Math.abs((await antX(ta)) - ta.x) > 2, "one finger with the tweezers carries the ant");
    await tool("Undo");
    await settle();
    check(Math.abs((await antX(ta)) - ta.x) < 0.01, "and one undo carries it back");
    const cam0 = await g(() => window.jevAnts.camera("above"));
    await tool("Move");
    await until(
      () => bp.evaluate(() => !document.querySelector("canvas").classList.contains("cursor-crosshair")),
      "Move in hand",
      3000,
      20,
    );
    await bp.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    await drag(mx, my, mx - 80, my - 40);
    const cam1 = await g(() => window.jevAnts.camera("above"));
    check(cam0 && cam1 && (cam0.x !== cam1.x || cam0.y !== cam1.y), "Move pans the map with one finger");
    check((await g(() => window.jevAnts.game.layers[0].filled)) === walls1, "and builds nothing");
    // Two fingers with a brush in hand still pan and zoom, and build nothing: a finger waits to see whether a second joins it.
    await tool("Sugar");
    const foodHeld = await g(() => window.jevAnts.game.layers[0].foodLeft);
    const camA = await g(() => window.jevAnts.camera("above"));
    await touches(
      [
        [mx - 20, my],
        [mx + 20, my],
      ],
      "touchStart",
    );
    for (let k = 1; k <= 8; k++) {
      const d = 20 + 6 * k;
      await touches(
        [
          [mx - d, my],
          [mx + d, my],
        ],
        "touchMove",
      );
      await sleep(16);
    }
    await touches([], "touchEnd");
    await settle();
    const camB = await g(() => window.jevAnts.camera("above"));
    check(
      camB.zoom > camA.zoom * 1.2,
      `two fingers spreading zoom the map with sugar in hand (${camA.zoom.toFixed(1)} → ${camB.zoom.toFixed(1)})`,
    );
    await touches(
      [
        [mx - 20, my],
        [mx + 20, my],
      ],
      "touchStart",
    );
    for (let k = 1; k <= 8; k++) {
      await touches(
        [
          [mx - 20 + 8 * k, my + 4 * k],
          [mx + 20 + 8 * k, my + 4 * k],
        ],
        "touchMove",
      );
      await sleep(16);
    }
    await touches([], "touchEnd");
    await settle();
    const camC = await g(() => window.jevAnts.camera("above"));
    check(Math.hypot(camC.x - camB.x, camC.y - camB.y) > 0.5, "two fingers moving together pan it");
    check((await g(() => window.jevAnts.game.layers[0].foodLeft)) === foodHeld, "and neither gesture put any sugar down");
    // One finger still builds: a drag with the crayon draws one line, from where the finger landed.
    await tool("Trail crayon");
    await bp.getByRole("button", { name: "Crayon colour: Amber", exact: true }).tap();
    const lines0 = await g(() => window.jevAnts.game.crayons.length);
    await touches([[mx - 60, my + 60]], "touchStart");
    for (let k = 1; k <= 8; k++) {
      await touches([[mx - 60 + 15 * k, my + 60]], "touchMove");
      await sleep(16);
    }
    await touches([], "touchEnd");
    await settle();
    check((await g(() => window.jevAnts.game.crayons.length)) === lines0 + 1, "one finger dragging with the crayon still draws a line");
    await bp.getByRole("button", { name: "below", exact: true }).tap();
    const dug0 = await g(() => window.jevAnts.game.layers[1].dug);
    await tool("Shovel: dig soil");
    await drag(mx - 60, my + 60, mx + 60, my + 90);
    check((await g(() => window.jevAnts.game.layers[1].dug)) > dug0, "below, a drag with the shovel opens the soil");
    check((await bp.getByRole("button", { name: "Pick: break rock", exact: true }).count()) === 1, "and the pick is there beside it");
    await tool("Done building");
    check(await bp.getByRole("navigation", { name: "panels" }).isVisible(), "Done building gives the tab bar back");
    // Save to a slot, reload, Continue: the wall is still there.
    await openMenu(bp, "tap");
    await bp.getByRole("button", { name: "Save here" }).first().tap();
    await until(async () => (await bp.getByText(/^Slot 1 · empty/).count()) === 0, "the save", 5000, 100);
    const walls2 = await g(() => window.jevAnts.game.layers[0].filled);
    await bp.reload();
    await bp.getByRole("button", { name: "Continue" }).first().click();
    await until(() => bp.evaluate(() => !!window.jevAnts?.game.world), "the game continued");
    check((await g(() => window.jevAnts.game.layers[0].filled)) === walls2, "a saved game keeps the builds");
    await bctx.close();
  }

  // ——— 12. The Codex (PRD §69.4): guide entries open as the game first shows what each is about ———
  section("12. the Codex");
  const cctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 });
  const cp = await cctx.newPage();
  cp.on("pageerror", (e) => errors.push(String(e)));
  await cp.goto(url);
  await setSeed(cp, SEED);
  await cp.getByRole("button", { name: "Start without the tutorial", exact: true }).click();
  await until(() => cp.evaluate(() => window.jevAnts?.game.landed !== null), "a game for the Codex");
  // Paused once the spores land: the game's own first host (~3 s) would race the checks below (review of #206, S4).
  await cp.getByRole("button", { name: "Pause", exact: true }).click();
  const learnBtn = cp.getByRole("navigation", { name: "panels" }).getByRole("button", { name: "Codex", exact: true });
  const guide = cp.getByRole("dialog", { name: "Codex" });
  const locked = (title) => guide.getByRole("region", { name: `${title}, not yet seen` });
  await learnBtn.click();
  await guide.waitFor({ timeout: 3000 });
  check((await locked("Jobs by age").count()) === 1, "a new notebook: Jobs by age is not yet seen");
  check(
    (await locked("The fungus").count()) === 0 && (await guide.getByRole("heading", { name: "The fungus", exact: true }).count()) === 1,
    "the fungus's own entry is open from the start",
  );
  await guide.getByRole("button", { name: "Close the Codex" }).click();
  // The first host: Jobs by age opens, with a notice and the rail's badge. The notice names up to three entries, else two and a count, with the host's own entry first (PRD §94, ja-77si.4).
  await cp.evaluate(() => {
    const c = window.jevAnts.game.colonies[0];
    c.load[c.alive.indexOf(1)] = 1;
  });
  await until(
    async () => (await cp.getByText(/^New in the field guide: .*Jobs by age/).count()) === 1,
    "one notice of what opened",
    3000,
    50,
  );
  await until(
    async () => /new in the field guide/.test((await learnBtn.getAttribute("title")) ?? ""),
    "the rail's Codex carries a badge",
    2000,
    50,
  );
  check(true, "the rail's Codex carries a badge");
  // A first host opens Jobs by age with the entries for where it stands: one notice names them together (review of #206,
  // S3). A cue that shows half a second later joins the same notice (GuideNotices), so there is one.
  const jobsNotice =
    (await cp
      .getByText(/^New in the field guide: .*Jobs by age/)
      .first()
      .textContent()) ?? "";
  check(/ and /.test(jobsNotice), `one notice for everything that opened together (${jobsNotice.slice(0, 90)})`);
  await learnBtn.click();
  await guide.waitFor({ timeout: 3000 });
  check((await locked("Jobs by age").count()) === 0, "Jobs by age is open now");
  check(
    (await guide.getByRole("region", { name: "Jobs by age, not yet seen" }).count()) === 0 &&
      (await guide.locator("#learn-jobs").getByText("new", { exact: true }).count()) === 1,
    "and marked new (N6)",
  );
  check(!/new in the field guide/.test((await learnBtn.getAttribute("title")) ?? ""), "looked at: the badge goes");
  // Read it anyway, and show every entry.
  await locked("Alarm").getByRole("button", { name: "Read it anyway" }).click();
  check((await locked("Alarm").count()) === 0, "Read it anyway opens one entry");
  check((await locked("Tiredness and rest").count()) === 1, "and only that one");
  await guide.getByLabel("Show every entry").check();
  check((await guide.getByRole("region", { name: /not yet seen$/ }).count()) === 0, "Show every entry opens them all");
  await guide.getByLabel("Show every entry").uncheck();
  await guide.getByRole("button", { name: "Close the Codex" }).click();
  // A link straight to an entry opens it, seen or not.
  await cp.locator("canvas").first().focus();
  await cp.keyboard.press("Control+k");
  await cp.keyboard.type("codex tiredness");
  await cp.keyboard.press("Enter");
  await guide.waitFor({ timeout: 3000 });
  check((await locked("Tiredness and rest").count()) === 0, "the palette's Codex: Tiredness and rest opens it though not yet seen");
  await guide.getByRole("button", { name: "Close the Codex" }).click();
  // The notebook outlives the page.
  await cp.reload();
  await cp.getByRole("button", { name: "Start", exact: true }).click();
  await learnBtn.click();
  await guide.waitFor({ timeout: 3000 });
  check(
    (await locked("Jobs by age").count()) === 0 && (await locked("Tiredness and rest").count()) === 1,
    "after a reload: Jobs by age still seen, Tiredness and rest not",
  );
  // Show every entry outlives the page too (N6).
  await guide.getByLabel("Show every entry").check();
  await cp.reload();
  await cp.getByRole("button", { name: "Start", exact: true }).click();
  await learnBtn.click();
  await guide.waitFor({ timeout: 3000 });
  check(
    (await guide.getByLabel("Show every entry").isChecked()) && (await locked("Tiredness and rest").count()) === 0,
    "Show every entry, kept after a reload",
  );
  await guide.getByLabel("Show every entry").uncheck();
  // Starting afresh locks what was seen, and keeps it locked through this game though a host is there now (N3, N6).
  await cp.evaluate(() => {
    const c = window.jevAnts.game.colonies[0];
    c.load[c.alive.indexOf(1)] = 1;
  });
  await until(async () => (await locked("Jobs by age").count()) === 0, "a host: Jobs by age open", 3000, 50);
  await guide.getByRole("button", { name: /^Start the notebook afresh/ }).click();
  check((await locked("Jobs by age").count()) === 1, "started afresh: Jobs by age is locked again");
  await cp.waitForTimeout(1200);
  check((await locked("Jobs by age").count()) === 1, "and stays locked through this game, though a host is there");
  check((await cp.evaluate(() => localStorage.getItem("jev-ants:codex-seen"))) === "[]", "and the notebook kept is empty too (S5)");
  await cctx.close();

  // ——— 13. Specimens (PRD §69.5): pin ants from the ant panel, compare and follow them from the inspector ———
  section("13. specimens");
  const sctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 });
  const sp = await sctx.newPage();
  sp.on("pageerror", (e) => errors.push(String(e)));
  await sp.goto(url);
  await setSeed(sp, SEED);
  await sp.getByRole("button", { name: "Start without the tutorial", exact: true }).click();
  await until(() => sp.evaluate(() => window.jevAnts?.game.landed !== null), "a game for the specimens");
  await sp.getByRole("button", { name: "Pause", exact: true }).click(); // no ant dies or is born under the checks
  const list = sp.getByRole("region", { name: "specimens" });
  const pinBtn = sp.getByRole("button", { name: /^(Pin as a specimen|Pinned)$/ });
  const ants = await sp.evaluate(() => {
    const c = window.jevAnts.game.colonies[0];
    const out = [];
    for (let i = 0; i < c.n && out.length < 5; i++) if (c.alive[i]) out.push(i);
    return out;
  });
  const followAnt = (i) => sp.evaluate((i) => window.jevAnts.follow(0, i), i);
  await followAnt(ants[0]);
  await pinBtn.click();
  check(
    (await list.getByText("No. 1").count()) === 1 && (await pinBtn.getAttribute("aria-pressed")) === "true",
    "pinned: No. 1, the button says so",
  );
  await followAnt(ants[1]);
  await pinBtn.click();
  check((await list.getByText("No. 2").count()) === 1, "a second: No. 2");
  await list.getByRole("button", { name: new RegExp(`^No\\. 1 #${ants[0]} `) }).click();
  check((await sp.evaluate(() => window.jevAnts.followed()?.i)) === ants[0], "a row follows its specimen");
  // Which view that is depends on where the ant stood when the game was paused (a slower runner has run fewer ticks), so read its layer.
  const its = (await sp.evaluate((i) => window.jevAnts.game.colonies[0].layer[i], ants[0])) === 1 ? "below" : "above";
  check((await sp.evaluate(() => window.jevAnts.view())) === its, `and takes the camera to its view (it is ${its}) (review of #218, S2)`);
  await list.getByRole("button", { name: "Unpin No. 2" }).click();
  check((await list.getByText("No. 2").count()) === 0, "unpinned");
  check(await list.evaluate((el) => document.activeElement === el.querySelector("h2 button")), "focus goes to the list's header, not lost");
  // Numbers are kept (owner, review of #218, D1): ants[1] takes No. 2 again (the lowest free), ants[2] No. 3; the fourth,
  // ants[3], replaces the oldest (ants[0]) and takes its No. 1; nothing else is renumbered.
  for (const i of ants.slice(1, 4)) {
    await followAnt(i);
    await pinBtn.click();
  }
  await until(
    async () => (await sp.getByText(new RegExp(`^Three specimens at most: No\\. 1, ant #${ants[0]} of Ink, is unpinned`)).count()) === 1,
    "the notice of a fourth",
    2000,
    50,
  );
  const labelOf = (i) => list.getByRole("button", { name: new RegExp(`^No\\. \\d #${i} `) }).evaluate((b) => b.textContent.slice(0, 5));
  check(
    (await list.getByRole("listitem").count()) === 3 &&
      (await labelOf(ants[1])) === "No. 2" &&
      (await labelOf(ants[2])) === "No. 3" &&
      (await labelOf(ants[3])) === "No. 1",
    "a fourth replaces the oldest and takes its number; the others keep theirs",
  );
  // A fifth replaces the oldest left, ants[1]: the notice names its kept number, No. 2, not its place in the list (S3).
  await followAnt(ants[4]);
  await pinBtn.click();
  await until(
    async () => (await sp.getByText(new RegExp(`^Three specimens at most: No\\. 2, ant #${ants[1]} of Ink, is unpinned`)).count()) === 1,
    "the notice of a fifth names the number it frees",
    2000,
    50,
  );
  // A specimen that dies leaves, with a notice naming it; the rest keep their numbers; with nothing followed the list stays.
  await sp.getByRole("button", { name: "Stop following" }).click();
  await sp.evaluate((i) => (window.jevAnts.game.colonies[0].alive[i] = 0), ants[2]);
  await until(
    async () => (await sp.getByText(new RegExp(`^No\\. 3, ant #${ants[2]} of Ink, has died`)).count()) === 1,
    "the notice of a specimen's death",
    3000,
    50,
  );
  check(
    (await list.getByRole("listitem").count()) === 2 &&
      (await list.getByText("No. 3").count()) === 0 &&
      (await labelOf(ants[4])) === "No. 2",
    "it leaves the list, the rest keep their numbers, and the list stays with nothing followed",
  );
  // The header folds the list to one line and back (owner, D2).
  const header = list.getByRole("button", { name: /^Specimens/ });
  await header.click();
  check(
    (await header.getAttribute("aria-expanded")) === "false" &&
      (await list.getByRole("listitem").count()) === 0 &&
      /: 2/.test(await header.innerText()),
    "folded: one line, its count",
  );
  await header.click();
  check((await list.getByRole("listitem").count()) === 2, "and open again");
  // A new game starts with none (S2).
  await sp.keyboard.press("Control+k");
  await sp.keyboard.type("Lab mode");
  await sp.keyboard.press("Enter");
  await sp.getByRole("region", { name: "lab" }).getByRole("tab", { name: "World" }).click();
  await sp.getByRole("button", { name: "Restart", exact: true }).click();
  await until(async () => (await list.count()) === 0, "a new game starts with no specimens", 3000, 50);
  check(true, "a new game starts with no specimens");
  await sctx.close();
  // On a phone the list folds when the follow ends (D2).
  const pctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
  const pp = await pctx.newPage();
  pp.on("pageerror", (e) => errors.push(String(e)));
  await pp.goto(url);
  await pp.getByRole("button", { name: "Start without the tutorial", exact: true }).tap();
  await until(() => pp.evaluate(() => window.jevAnts?.game.landed !== null), "a phone game for the specimens");
  await pp.getByRole("button", { name: "Pause", exact: true }).tap();
  await pp.evaluate(() => window.jevAnts.follow(0, window.jevAnts.game.colonies[0].alive.indexOf(1)));
  await pp.getByRole("button", { name: "Pin as a specimen" }).tap();
  const plist = pp.getByRole("region", { name: "specimens" });
  check((await plist.getByRole("listitem").count()) === 1, "on a phone, open while an ant is followed");
  await pp.getByRole("button", { name: "Stop following" }).tap();
  await until(async () => (await plist.getByRole("listitem").count()) === 0, "on a phone, folded once nothing is followed", 2000, 50);
  check((await plist.count()) === 1, "on a phone, folded to one line once nothing is followed");
  await pctx.close();

  // ——— 14. Notices (PRD §69.6): swipe a toast away; the bell at the top right keeps it ———
  // A real finger (CDP touch events, review of #219 S2): the mouse would not show a browser taking the drag as a pan.
  section("14. notices");
  const nctx2 = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const np2 = await nctx2.newPage();
  np2.on("pageerror", (e) => errors.push(String(e)));
  await np2.goto(url);
  await np2.getByRole("button", { name: "Start without the tutorial", exact: true }).click();
  await until(() => np2.evaluate(() => !!window.jevAnts?.game.world), "the notices page's game");
  await np2.getByRole("button", { name: "Pause", exact: true }).tap();
  await noNotices(np2, "the game's own notices to go before the checks raise theirs");
  const cdp = await nctx2.newCDPSession(np2);
  /** One finger down at the first point, held `holdMs`, moved through the rest, lifted. */
  const finger = async (pts, holdMs = 0) => {
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: pts[0][0], y: pts[0][1] }] });
    if (holdMs) await sleep(holdMs);
    for (const [x, y] of pts.slice(1)) await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y }] });
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  };
  const bell = np2.getByRole("button", { name: "Notices", exact: true });
  const bellBox = await bell.boundingBox();
  check(bellBox !== null && bellBox.x + bellBox.width > 390 - 24 && bellBox.y < 140, "the bell sits at the top right");
  const raise = async (text) => {
    await np2.evaluate((t) => window.jevAnts.notify(t, "good"), text);
    const t = np2.getByRole("button", { name: `${text} (dismiss)` });
    await until(() => t.isVisible(), `"${text}" shows`, 3000, 50);
    const b = await t.boundingBox();
    return { t, x: b.x + 20, y: b.y + b.height / 2 };
  };
  const a = await raise("A notice to swipe away.");
  await finger([
    [a.x, a.y],
    [a.x + 5, a.y],
    [a.x + 12, a.y],
  ]);
  await sleep(300); // a check that the notice was not taken away: no condition to poll for, a short settle
  check(await a.t.isVisible(), "a small drag slides it back");
  const shown = await np2.evaluate(() => document.querySelectorAll('[role="status"] button').length);
  await finger([
    [a.x, a.y],
    [a.x + 40, a.y],
    [a.x + 90, a.y],
    [a.x + 160, a.y],
  ]);
  await until(async () => (await a.t.count()) === 0, "a finger's swipe sideways takes it away", 10_000, 50);
  check((await np2.evaluate(() => document.querySelectorAll('[role="status"] button').length)) === shown - 1, "and only it");
  // A notice held past its time stays, and lifting the hold leaves it (review of #219, N1).
  const h = await raise("A notice to hold.");
  await finger([[h.x, h.y]], 7000 + 1000);
  await sleep(300); // likewise: that it stayed
  check(await h.t.isVisible(), "a notice held outlives its 7 s, and lifting the hold leaves it");
  check(/new/.test((await bell.getAttribute("title")) ?? ""), "the bell counts what is new");
  // Escape closes the list and not the drawer under it; the field's toasts hide while the list is open.
  await mutations(np2).tap();
  await bell.tap();
  const noticeList = np2.getByRole("region", { name: "notices" });
  check((await bell.getAttribute("aria-expanded")) === "true", "the bell says the list is open");
  check((await noticeList.getByText("A notice to swipe away.").count()) === 1, "the bell's list keeps the swiped notice");
  check(!/new/.test((await bell.getAttribute("title")) ?? ""), "opening the list clears the count");
  check((await np2.locator('[role="status"] button').count()) === 0, "the field's notices hide while the list is open");
  await np2.keyboard.press("Escape");
  check((await noticeList.count()) === 0, "Escape closes the list");
  check((await np2.locator('[role="status"] button').count()) === 0, "and what it showed doesn't come back onto the field");
  check(await np2.getByRole("region", { name: "mutations" }).isVisible(), "and leaves the drawer under it open");
  await np2.keyboard.press("Escape");
  // A tap outside the list closes it.
  await bell.tap();
  check((await noticeList.count()) === 1, "the list opens again");
  await np2.touchscreen.tap(20, 600);
  await until(async () => (await noticeList.count()) === 0, "a tap outside closes the list", 3000, 50);
  // While building, the notices sit between the HUD and the tray.
  await menuItem(np2, "Builder mode", "tap");
  const tray = await np2.getByRole("navigation", { name: "builder tools" }).boundingBox();
  const b2 = await raise("A notice while building.");
  const tb2 = await b2.t.boundingBox();
  check(tb2.y > 100 && tb2.y + tb2.height < tray.y, `while building, a notice sits under the HUD, above the tray (${Math.round(tb2.y)})`);
  await nctx2.close();

  // ——— 15. Lab mode (PRD §69.7): a workbench under the map; history charts, a step control, the game's numbers ———
  section("15. Lab mode");
  const bctx2 = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 });
  const lbp = await bctx2.newPage();
  lbp.on("pageerror", (e) => errors.push(String(e)));
  await lbp.goto(url);
  await setSeed(lbp, SEED);
  await lbp.getByRole("button", { name: "Start without the tutorial", exact: true }).click();
  await until(() => lbp.evaluate(() => (window.jevAnts?.game.time ?? 0) > 4), "a game a few seconds in, for the Lab", 20_000, 100);
  const canvasH = () =>
    lbp
      .locator("canvas")
      .first()
      .evaluate((c) => c.getBoundingClientRect().height);
  const fullH = await canvasH();
  await lbp.locator("canvas").first().focus();
  await lbp.keyboard.press("l");
  const bench = lbp.getByRole("region", { name: "lab" });
  await bench.waitFor({ timeout: 3000 });
  await until(async () => (await canvasH()) < fullH * 0.7, "the map shares the screen with the Lab", 3000, 50);
  check(true, `the map shares the screen with the Lab (${Math.round(fullH)} → ${Math.round(await canvasH())} px)`);
  // The history: four charts, one line a colony where it is per colony, and a readout under the pointer.
  const livingFig = bench.getByRole("figure", { name: "Living ants", exact: true });
  await livingFig.waitFor({ timeout: 3000 });
  check((await bench.getByRole("figure").count()) === 4, "four history charts");
  check((await livingFig.locator("svg path").count()) === 2, "a line for each colony");
  const livingBox = await livingFig.locator("svg").boundingBox();
  await lbp.mouse.move(livingBox.x + livingBox.width * 0.5, livingBox.y + livingBox.height * 0.5);
  check(/Ink[\s\S]*Amber/.test((await livingFig.getByRole("status").textContent()) ?? ""), "the crosshair reads out every line");
  await lbp.mouse.move(livingBox.x + livingBox.width * 0.5, livingBox.y - 40);
  // The keyboard reads the chart too: focused, the arrow keys move the crosshair back from now.
  await livingFig.locator("svg").focus();
  await lbp.keyboard.press("ArrowLeft");
  check(/Ink[\s\S]*Amber/.test((await livingFig.getByRole("status").textContent()) ?? ""), "the arrow keys read a chart out too");
  await lbp.keyboard.press("Escape");
  check((await livingFig.getByRole("status").count()) === 0, "and Escape puts the crosshair away");
  await bench.getByText("As a table").click();
  const tableRows = bench.locator("table tbody tr");
  check(
    (await tableRows.count()) >= 2 && /^0:00/.test((await tableRows.first().locator("td").first().textContent()) ?? ""),
    "and the same numbers as a table, from the start",
  );
  // A notice clears the workbench rather than covering it.
  await lbp.evaluate(() => window.jevAnts.notify("A notice in Lab mode.", "good"));
  const labNote = lbp.getByRole("button", { name: "A notice in Lab mode. (dismiss)" });
  await until(() => labNote.isVisible(), "a notice shows in Lab mode", 3000, 50);
  const [noteBox, benchBox] = [await labNote.boundingBox(), await bench.boundingBox()];
  check(
    noteBox.y + noteBox.height <= benchBox.y,
    `a notice sits above the workbench (${Math.round(noteBox.y + noteBox.height)} ≤ ${Math.round(benchBox.y)})`,
  );
  // The step control: off while playing; paused, a tick is 1/30 s and a second is 30 ticks.
  const stepTick = bench.getByRole("button", { name: "Step a tick" });
  check(await stepTick.isDisabled(), "the steps wait while the game plays");
  await bench.getByRole("group", { name: "step" }).getByRole("button", { name: "Pause" }).click();
  const time0 = await lbp.evaluate(() => window.jevAnts.game.time);
  await stepTick.click();
  const time1 = await lbp.evaluate(() => window.jevAnts.game.time);
  await bench.getByRole("button", { name: "Step a second" }).click();
  const time2 = await lbp.evaluate(() => window.jevAnts.game.time);
  check(
    Math.abs(time1 - time0 - 1 / 30) < 1e-6 && Math.abs(time2 - time1 - 1) < 1e-6,
    `a tick and a second (${(time1 - time0).toFixed(4)}, ${(time2 - time1).toFixed(4)})`,
  );
  // Each tab shows its cards.
  for (const [tab, card] of [
    ["Colonies", "colony stats"],
    ["World", "world"],
    ["Jev", "colony jev"],
    ["Levers", "levers"],
    ["Numbers", "debug"],
  ]) {
    await bench.getByRole("tab", { name: tab }).click();
    check((await bench.getByRole("region", { name: card }).count()) === 1, `the ${tab} tab`);
  }
  // The aim's "?" is the Codex's entry on the aim: a player-facing link never opens the Lab unasked (PRD §94).
  await lbp.getByRole("button", { name: "Codex: your aim" }).first().click();
  const aimGuide = lbp.getByRole("dialog", { name: "Codex" });
  await aimGuide.waitFor({ timeout: 3000 });
  check(((await aimGuide.textContent()) ?? "").includes("Your aim"), "the aim's “?” opens the Codex at the entry on the aim");
  await lbp.getByRole("button", { name: "Close the Codex" }).click();
  // The policy is the Lab's Policy tab (PRD §69.8): a "?" on the policy, in the Lab, opens it at its section, and the Codex has none.
  await bench.getByRole("tab", { name: "Levers" }).click();
  await bench.getByRole("button", { name: "Lab: the fungus's policy" }).first().click();
  check(
    (await bench.getByRole("tab", { name: "Policy" }).getAttribute("aria-selected")) === "true" &&
      (await bench.locator("details#lab-fungus").evaluate((d) => d.open)),
    "the Lab's “?” on the fungus's levers opens its Policy tab at the fungus's section",
  );
  check(
    await lbp.evaluate(() => document.activeElement?.closest("details")?.id === "lab-fungus"),
    "and the keyboard's focus lands in that section",
  );
  // Escape, with focus in the Lab, closes it and gives the map the focus (owner, D1 on #237); then l opens it again.
  await lbp.keyboard.press("Escape");
  await until(() => bench.count().then((n) => n === 0), "Escape in the Lab closes it", 3000, 50);
  check(await lbp.evaluate(() => document.activeElement?.tagName === "CANVAS"), "Escape in the Lab closes it, and the map has the focus");
  await lbp.keyboard.press("l");
  await bench.waitFor({ timeout: 3000 });
  await lbp.getByRole("navigation", { name: "panels" }).getByRole("button", { name: "Codex", exact: true }).click();
  const codexTabs = lbp.getByRole("dialog", { name: "Codex" }).getByRole("tab");
  check(
    JSON.stringify(await codexTabs.allTextContents()) === JSON.stringify(["Field guide", "Nest"]),
    "the Codex keeps the field guide and the nest",
  );
  // Policy's pointer to the moved controls opens the Levers tab and leaves the keyboard on it (review of #237, N2).
  await lbp.getByRole("button", { name: "Close the Codex" }).click();
  await bench.getByRole("tab", { name: "Policy" }).click();
  await bench.getByRole("button", { name: "The menu and the two settings: the Levers tab" }).focus();
  await lbp.keyboard.press("Enter");
  check(
    await lbp.evaluate(() => document.activeElement?.getAttribute("role") === "tab" && document.activeElement.textContent === "Levers"),
    "Policy's “the Levers tab” opens it and leaves the focus on its tab",
  );
  await lbp.getByRole("navigation", { name: "panels" }).getByRole("button", { name: "Codex", exact: true }).click();
  await lbp.getByRole("dialog", { name: "Codex" }).waitFor({ timeout: 3000 });
  // One Escape, one thing: with the Codex open over it, Escape in the Lab closes the Codex and leaves the Lab.
  await bench.getByRole("tab", { name: "World" }).focus();
  await lbp.keyboard.press("Escape");
  await until(
    () =>
      lbp
        .getByRole("dialog", { name: "Codex" })
        .count()
        .then((n) => n === 0),
    "Escape closes the Codex first",
    3000,
    50,
  );
  check((await bench.count()) === 1, "with the Codex over the Lab, Escape closes the Codex and leaves the Lab");
  // The Lab's ×, by key, gives the map the focus as Escape does.
  await bench.getByRole("button", { name: "Close the Lab" }).focus();
  await lbp.keyboard.press("Enter");
  await until(() => bench.count().then((n) => n === 0), "the × closes the Lab", 3000, 50);
  check(await lbp.evaluate(() => document.activeElement?.tagName === "CANVAS"), "the Lab's × gives the map the focus");
  await lbp.keyboard.press("l");
  await bench.waitFor({ timeout: 3000 });
  // Opening the Lab takes no focus: from nowhere (as after Start), l then Space still works (the step control paused the
  // game above, so here Space plays it; review of #237, S1).
  await lbp.keyboard.press("l");
  await until(() => bench.count().then((n) => n === 0), "l closes the Lab", 3000, 50);
  await lbp.evaluate(() => (document.activeElement instanceof HTMLElement ? document.activeElement.blur() : undefined));
  await lbp.keyboard.press("l");
  await bench.waitFor({ timeout: 3000 });
  check(
    await lbp.evaluate(() => document.activeElement?.getAttribute("role") !== "tab"),
    "opening the Lab from nowhere leaves its tabs unfocused",
  );
  const runs = async () => {
    const a = await lbp.evaluate(() => window.jevAnts.game.time);
    await lbp.waitForTimeout(300);
    return (await lbp.evaluate(() => window.jevAnts.game.time)) !== a;
  };
  const ranBefore = await runs();
  await lbp.keyboard.press(" ");
  await lbp.waitForTimeout(100);
  check((await runs()) !== ranBefore, "and Space plays or pauses the game");
  await lbp.locator("canvas").first().focus();
  await lbp.keyboard.press("l");
  await until(
    async () => (await bench.count()) === 0 && (await canvasH()) > fullH * 0.95,
    "l closes the Lab and gives the map back",
    3000,
    50,
  );
  check(true, "l closes the Lab and gives the map back the screen");
  await bctx2.close();

  // ——— 16. Polish (PRD §69.9): appearance, motion, notices on a phone ———
  section("16. polish");
  const plctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1, colorScheme: "light" });
  const plp = await plctx.newPage();
  plp.on("pageerror", (e) => errors.push(String(e)));
  await plp.goto(url);
  await setSeed(plp, SEED);
  await plp.getByRole("button", { name: "Start without the tutorial", exact: true }).click();
  await until(() => plp.evaluate(() => !!window.jevAnts?.game.world), "a game for the polish checks", 20_000, 100);
  const theme = () => plp.evaluate(() => [document.documentElement.dataset.theme ?? null, localStorage.getItem("jevants.theme")]);
  const paper = () => plp.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--paper").trim());
  const lightPaper = await paper();
  await openMenu(plp);
  check(
    (await plp.getByRole("group", { name: "appearance" }).getByRole("button", { name: "System" }).getAttribute("aria-pressed")) === "true",
    "Menu → Appearance starts on System",
  );
  // Motion: a drawer arrives with its animation, from the rail's side.
  check(
    (await plp.getByRole("region", { name: "menu" }).evaluate((e) => getComputedStyle(e).animationName)) === "panel-in",
    "a drawer fades in (opacity only: nothing moves under a tap)",
  );
  await plp.getByRole("group", { name: "appearance" }).getByRole("button", { name: "Dark" }).click();
  const darkPaper = await paper();
  check(JSON.stringify(await theme()) === JSON.stringify(["dark", "dark"]), "Dark: data-theme on the page, and kept");
  check(darkPaper !== lightPaper, `and the page is dark on a light system (${lightPaper} → ${darkPaper})`);
  await plp.reload();
  check((await theme())[0] === "dark", "a reload keeps it, before the first paint");
  await plp
    .getByRole("button", { name: "Start without the tutorial", exact: true })
    .click({ timeout: 2000 })
    .catch(() => {});
  await plp.keyboard.press("Control+k");
  await plp.keyboard.type("Appearance: light");
  await plp.keyboard.press("Enter");
  await until(async () => (await theme())[0] === "light", "the palette sets Light", 3000, 50);
  check((await paper()) === lightPaper, "the palette: Appearance: light, and the page is light again");
  await plp.keyboard.press("Control+k");
  await plp.keyboard.type("Appearance: system");
  await plp.keyboard.press("Enter");
  await until(async () => (await theme())[0] === null, "the palette sets System", 3000, 50);
  check(JSON.stringify(await theme()) === JSON.stringify([null, null]), "System: no data-theme, nothing kept");
  await plctx.close();
  // Reduced motion: no animation on a drawer.
  const rctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1, reducedMotion: "reduce" });
  const rp = await rctx.newPage();
  rp.on("pageerror", (e) => errors.push(String(e)));
  await rp.goto(url);
  await setSeed(rp, SEED);
  await rp.getByRole("button", { name: "Start without the tutorial", exact: true }).click();
  await until(() => rp.evaluate(() => !!window.jevAnts?.game.world), "a game for the reduced-motion check", 20_000, 100);
  await openMenu(rp, "click");
  check(
    (await rp.getByRole("region", { name: "menu" }).evaluate((e) => getComputedStyle(e).animationName)) === "none",
    "with reduced motion a drawer just appears",
  );
  await rctx.close();
  // A phone: an open sheet takes the screen, so a notice waits in the bell; closed, it shows.
  const hctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
  const hp = await hctx.newPage();
  hp.on("pageerror", (e) => errors.push(String(e)));
  await hp.goto(url);
  await setSeed(hp, SEED);
  await hp.getByRole("button", { name: "Start without the tutorial", exact: true }).tap();
  await until(() => hp.evaluate(() => !!window.jevAnts?.game.world), "a game for the phone checks", 20_000, 100);
  await hp.getByRole("button", { name: "Pause", exact: true }).tap();
  await noNotices(hp, "the game's own notices to go before the checks raise theirs");
  await hp.getByRole("navigation", { name: "panels" }).getByRole("button", { name: "The fungus", exact: true }).tap();
  await hp
    .getByRole("region", { name: "the fungus" })
    .waitFor({ timeout: 3000 })
    .catch(() => {});
  await hp.evaluate(() => window.jevAnts.notify("A notice behind a sheet.", "good"));
  await hp.waitForTimeout(300);
  // Unseen but still announced: the live region is cut to a pixel (sr-only), not removed from the page.
  const hiddenRegion = hp.locator('[role="status"][aria-live="polite"]').filter({ hasText: "A notice behind a sheet." });
  const hiddenBox = await hiddenRegion.boundingBox();
  check(
    hiddenBox !== null && hiddenBox.width <= 2 && hiddenBox.height <= 2,
    "on a phone an open sheet is not covered: the notice is cut to a pixel, still in the page for a screen reader, and waits in the bell",
  );
  await hp
    .getByRole("button", { name: /^Close/ })
    .first()
    .tap();
  await hp.evaluate(() => window.jevAnts.notify("A notice over the map.", "info"));
  await until(
    () => hp.getByRole("button", { name: "A notice over the map. (dismiss)" }).isVisible(),
    "with no sheet open, the notice shows",
    3000,
    50,
  );
  await hctx.close();
  // ——— 17. Fewer notices (PRD §69.10): repeats count up; "Important only" and "Bell only" thin the field ———
  section("17. fewer notices");
  const fctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 });
  const fp = await fctx.newPage();
  fp.on("pageerror", (e) => errors.push(String(e)));
  await fp.goto(url);
  await setSeed(fp, SEED);
  await fp.getByRole("button", { name: "Start without the tutorial", exact: true }).click();
  await until(() => fp.evaluate(() => !!window.jevAnts?.game.world), "a game for the notices checks", 20_000, 100);
  await fp.getByRole("button", { name: "Pause", exact: true }).click();
  await noNotices(fp, "the game's own notices to go before the checks raise theirs");
  const raiseF = (text, tone = "info") => fp.evaluate(([t, o]) => window.jevAnts.notify(t, o), [text, tone]);
  const floats = async (text) => {
    const b = await fp.getByRole("button", { name: new RegExp(text.replace(/[.]/g, "\\.")) }).boundingBox();
    return b !== null && b.width > 4;
  };
  await raiseF("An ant found your sugar!", "good");
  await raiseF("An ant found your sugar!", "good");
  await raiseF("An ant found your sugar!", "good");
  const sugar = fp.getByRole("button", { name: /An ant found your sugar!/ });
  await until(() => sugar.isVisible(), "the notice", 3000, 50);
  check(
    (await fp.getByRole("button", { name: /An ant found your sugar!/ }).count()) === 1 &&
      /3 times/.test((await sugar.getAttribute("aria-label")) ?? ""),
    "the same notice three times is one toast, counted (×3)",
  );
  const bellF = fp.getByRole("button", { name: "Notices", exact: true });
  await bellF.click();
  check(((await fp.getByRole("region", { name: "notices" }).textContent()) ?? "").includes("×3"), "and one line in the bell, counted");
  const levelF = fp.getByRole("group", { name: "notices over the map" });
  await levelF.getByRole("button", { name: "Important only" }).click();
  await bellF.click();
  await raiseF("A passing remark.", "info");
  await raiseF("Jev stopped, for a test.", "warn");
  await fp.waitForTimeout(300);
  check(
    !(await floats("A passing remark.")) && (await floats("Jev stopped, for a test.")),
    "Important only: the warning floats over the map, the remark does not",
  );
  await bellF.click();
  await levelF.getByRole("button", { name: "Bell only" }).click();
  await bellF.click();
  await raiseF("Another warning, for a test.", "warn");
  await fp.waitForTimeout(300);
  check(!(await floats("Another warning, for a test.")), "Bell only: not even a warning floats over the map");
  check(
    (await fp.locator('[role="status"] button').filter({ hasText: "Another warning" }).count()) === 1,
    "but it is still in the page for a screen reader",
  );
  await fp.reload();
  check((await fp.evaluate(() => localStorage.getItem("jevants.notices"))) === "bell", "the choice is kept across a reload");
  await fctx.close();
  // ——— 18. The fog of war (docs/fog-of-war.md, F3.6; the page's default since F6) ———
  section("18. the fog of war");
  // Two pages of one seed stepped the same by the hook: the sim is deterministic, so what differs is the page.
  const fogPage = async (query) => {
    const c = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 });
    const p = await c.newPage();
    p.on("pageerror", (e) => errors.push(String(e)));
    // `query` is the fog's own (the page's default, or ?fog=0); the world is the bounded one (the endless sections open their own pages)
    await p.goto(`${base}${query}${query ? "&" : "?"}world=bounded`);
    await setSeed(p, SEED);
    await p.getByRole("button", { name: "Start without the tutorial", exact: true }).click();
    await until(() => p.evaluate(() => !!window.jevAnts?.game.world), "a game for the fog checks", 20_000, 100);
    await p.getByRole("button", { name: "Pause", exact: true }).click();
    return { c, p };
  };
  const { c: gctx, p: gp } = await fogPage("");
  // The landing (docs/fog-of-war.md §5.4): before the first step only the landing patch is explored; the builder turns the fog off.
  const patch = await gp.evaluate(() => window.jevAnts.game.fungus.patchOn(0));
  check(patch.length >= 2, "the fungus has landed on a patch");
  const landed = await gp.evaluate(([gx, gy]) => window.jevAnts.fogCell("above", gx, gy), [patch[0], patch[1]]);
  check(landed === 2 || landed === 1, `the landing patch is explored at the start (state ${landed})`);
  check((await gp.evaluate(() => window.jevAnts.fogCell("above", 5, 5))) === 0, "and a cell far from it is not");
  // PRD §94 (ja-77si.1): no drawer on the play rail lists colonies the fungus has not sensed; The fungus drawer lists the known ones.
  check(
    (await gp.getByRole("navigation", { name: "panels" }).getByRole("button", { name: "Colonies", exact: true }).count()) === 0,
    "the play rail has no Colonies drawer (the whole table is the Lab's)",
  );
  await menuItem(gp, "Builder mode", "click");
  await until(() => gp.evaluate(() => window.jevAnts.fogCell("above", 5, 5) === null), "the fog to go off with the builder", 3000, 50);
  check(true, "while the builder is on the fog is off (everything shows)");
  await gp.getByRole("button", { name: "Done building" }).click();
  await until(() => gp.evaluate(() => window.jevAnts.fogCell("above", 5, 5) === 0), "the fog to come back with Done", 3000, 50);
  check(true, "and it is back, as it was, when the builder is closed");
  // The Lab sees everything too (PRD §94 D1): the fog lifts while it is open, the Lab's header says so, and it comes back, as it was, with the Lab closed.
  await gp.keyboard.press("l");
  await until(() => gp.evaluate(() => window.jevAnts.fogCell("above", 5, 5) === null), "the fog to lift with the Lab", 3000, 50);
  check(
    await gp.getByRole("region", { name: "lab" }).getByText("you see everything", { exact: true }).isVisible(),
    "while the Lab is open the fog is off and its header says it sees everything",
  );
  await gp.keyboard.press("l");
  await until(() => gp.evaluate(() => window.jevAnts.fogCell("above", 5, 5) === 0), "the fog to come back with the Lab closed", 3000, 50);
  check(
    (await gp.getByText("you see everything", { exact: true }).count()) === 0,
    "and it is back, as it was, with the Lab closed, and the line is gone",
  );
  // Every living host on the plane: its cell. The real frames before the Pause make which ant is first, and where, vary from run to run.
  const hostCells = () =>
    gp.evaluate(() => {
      const out = [];
      for (const c of window.jevAnts.game.colonies)
        for (let i = 0; i < c.n; i++) if (c.alive[i] && c.load[i] >= 0.05 && (c.layer[i] ?? 0) === 0) out.push([c.x[i], c.y[i]]);
      return out;
    });
  const stateAt = (x, y) => gp.evaluate(([a, b]) => window.jevAnts.fogState("above", a, b), [x, y]);
  let seen = [];
  for (let round = 0; round < 30 && seen.length === 0; round++) {
    await gp.evaluate(() => window.jevAnts.step(100));
    seen = await hostCells();
  }
  check(seen.length > 0, "a host is found on the plane");
  check((await stateAt(...seen[0])) === 2, "the cell under a host is live");
  check((await stateAt(0.5, 0.5)) === 0, "a cell nothing has sensed is unknown");
  // Hosts walk away (or die): of the cells hosts have stood on, one turns remembered (live only while a host or the fungus's body is near), and none is unknown.
  let left = null;
  for (let round = 0; round < 200 && !left; round++) {
    await gp.evaluate(() => window.jevAnts.step(30));
    for (const c of await hostCells()) if (seen.length < 60) seen.push(c);
    for (const c of seen) if ((await stateAt(...c)) === 1) left = c;
  }
  check(left !== null, `a cell a host stood on is remembered once nothing senses it (${seen.length} cells watched)`);
  await gp.evaluate(() => window.jevAnts.step(300));
  for (const c of seen) check((await stateAt(...c)) !== 0, "every cell a host stood on stays explored");
  check((await stateAt(0.5, 0.5)) === 0, "while the ground no host has been near is still unknown");
  const nofog = await fogPage("?fog=0");
  check((await nofog.p.evaluate(() => window.jevAnts.fogState("above", 5, 5))) === null, "with ?fog=0 the page has no fog");
  // The frame time: the same game time on both pages (the sim is deterministic only from the Pause), zoomed in to hexagons, paused (so a frame
  // draws alone), the CPU slowed 4× on both so a cost shows over vsync (a phone's frame rate was lost to it, PR #408). The mean, for the median sits on the vsync tick.
  const timeOf = (p) => p.evaluate(() => window.jevAnts.game.time);
  for (const [lag, p] of [
    [(await timeOf(gp)) - (await timeOf(nofog.p)), nofog.p],
    [(await timeOf(nofog.p)) - (await timeOf(gp)), gp],
  ])
    if (lag > 0) await p.evaluate((n) => window.jevAnts.step(n), Math.round(lag * 30)); // REHEARSE_DT is 1/30
  const frames = async (p) => {
    await (await p.context().newCDPSession(p)).send("Emulation.setCPUThrottlingRate", { rate: 4 });
    await p.mouse.move(640, 450);
    for (let i = 0; i < 6; i++) await p.mouse.wheel(0, -300);
    await p.waitForTimeout(800);
    const zoom = await p.evaluate(() => window.jevAnts.camera("above").zoom);
    const mean = await p.evaluate(
      () =>
        new Promise((done) => {
          const ds = [];
          let last = performance.now();
          const t = () => {
            const n = performance.now();
            ds.push(n - last);
            last = n;
            if (ds.length < 61) requestAnimationFrame(t);
            else done(ds.slice(1).reduce((a, b) => a + b, 0) / (ds.length - 1));
          };
          requestAnimationFrame(t);
        }),
    );
    return { zoom, mean };
  };
  const fogF = await frames(gp);
  const baseF = await frames(nofog.p);
  console.log(`  mean frame, paused, zoomed in, CPU 4× slower: fog ${fogF.mean.toFixed(1)} ms, no fog ${baseF.mean.toFixed(1)} ms`);
  check(
    fogF.zoom >= 12 && baseF.zoom >= 12,
    `both pages are zoomed in to hexagons (zoom ${fogF.zoom.toFixed(1)}, ${baseF.zoom.toFixed(1)}; HEX_ZOOM is 12)`,
  );
  check(
    fogF.mean <= Math.max(baseF.mean * 1.5, baseF.mean + 15),
    `the fog's frame time (${fogF.mean.toFixed(1)} ms) is within noise of the game without it (${baseF.mean.toFixed(1)} ms)`,
  );
  // "And no ants" (ja-1ypq.3.6): the checks above read the fog's state; this one reads the picture. A host that has left leaves remembered
  // ground, and a plain ant standing on it is not drawn: a fixed crop at the middle of the field with the ant on the cell is byte-identical
  // to the crop with it sent away. The control runs the same two crops on live ground, where the ant's being there changes the picture, so
  // the check could have failed (and a cell the camera cannot centre on fails the control, not the check).
  await (await gp.context().newCDPSession(gp)).send("Emulation.setCPUThrottlingRate", { rate: 1 }); // the frame check is done
  const interior = (c) =>
    gp.evaluate(([x, y]) => {
      const m = window.jevAnts.game.world.plane;
      return x > m.x0 + 30 && x < m.x0 + m.size.w - 30 && y > 30 && y < m.size.h - 30;
    }, c);
  /** [colony, slot] of the first living ant on the plane that is a host, or of one that is not. */
  const antWhere = (host) =>
    gp.evaluate((host) => {
      const cs = window.jevAnts.game.colonies;
      for (let k = 0; k < cs.length; k++)
        for (let i = 0; i < cs[k].n; i++) if (cs[k].alive[i] && cs[k].load[i] >= 0.05 === host) return [k, i];
      return null;
    }, host);
  const putAnt = ([k, i], [x, y]) => gp.evaluate(([k, i, x, y]) => window.jevAnts.game.colonies[k].putAnt(i, 0, x, y), [k, i, x, y]);
  const lone = await antWhere(false);
  const hostAnt = await antWhere(true);
  check(lone !== null && hostAnt !== null, "a plain ant and a host are found to move");
  const far = [0.5, 0.5]; // unknown ground, out of the crop
  // A remembered cell well inside the map, made on purpose: the cells the hosts happened to stand on lie near the holes, often within 30 of the
  // plane's edge, so looking among them failed on some runs (ja-avkn). A host is put on a cell near the middle (live), then sent to a corner and
  // given the grace time to turn it remembered. Two more cells are tried in case a host of the game is by the first.
  const cornerOf = await gp.evaluate(() => {
    const m = window.jevAnts.game.world.plane;
    return {
      corner: [m.x0 + m.size.w - 5, m.size.h - 5],
      tries: [
        [m.x0 + m.size.w * 0.5, m.size.h * 0.5],
        [m.x0 + m.size.w * 0.35, m.size.h * 0.4],
        [m.x0 + m.size.w * 0.65, m.size.h * 0.6],
      ],
    };
  });
  let there = null;
  for (const c of cornerOf.tries) {
    await putAnt(hostAnt, c);
    await gp.evaluate(() => window.jevAnts.step(1));
    await putAnt(hostAnt, cornerOf.corner);
    await gp.evaluate(() => window.jevAnts.step(60));
    if ((await stateAt(...c)) === 1 && (await interior(c))) {
      there = c;
      break;
    }
  }
  check(there !== null, "a remembered cell well inside the map is made to look at");
  const twoFrames = () => gp.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  if (SHOTS) mkdirSync(SHOTS, { recursive: true });
  // The picture of the field at the middle of the screen, once it holds still: two crops in a row are the same (the game is paused, so what
  // moves is only the frame catching up with the change just made; two animation frames let the draw run, and no fixed wait guesses how long).
  const crop = async (name) => {
    let last = null;
    return until(
      async () => {
        await twoFrames();
        const b = await gp.screenshot({
          clip: { x: 490, y: 300, width: 300, height: 300 },
          ...(SHOTS ? { path: join(SHOTS, `fog-${name}.png`) } : {}),
        });
        const same = last !== null && b.equals(last);
        last = b;
        return same ? b : null;
      },
      `the field's picture (${name}) to hold still`,
      8000,
      50,
    );
  };
  /** The fog page's camera once it has held still for three polls (as steadyCam does for the first page). */
  const settledCam = async () => {
    let last = "";
    let same = 0;
    return until(
      async () => {
        const cam = await gp.evaluate(() => window.jevAnts.camera("above"));
        const key = JSON.stringify(cam);
        same = key === last ? same + 1 : 0;
        last = key;
        return same >= 2 && cam ? cam : null;
      },
      "the fog page's camera to hold still",
      5000,
      60,
    );
  };
  await gp.evaluate(() => window.jevAnts.goNest(1)); // the camera is the player's from here on
  await settledCam();
  await gp.evaluate(([x, y]) => {
    const c = window.jevAnts.camera("above");
    c.x = x;
    c.y = y;
    c.zoom = 30;
  }, there);
  const cam18 = await settledCam();
  check(near(cam18.x, there[0], 1e-6) && near(cam18.y, there[1], 1e-6), "the camera is on the remembered cell");
  check((await stateAt(...there)) === 1, "the cell is still remembered, not live");
  await putAnt(lone, there);
  const withAnt = await crop("remembered-with-ant");
  await putAnt(lone, far);
  const withoutAnt = await crop("remembered-without-ant");
  check(withAnt.equals(withoutAnt), "an ant on remembered ground is not drawn: the picture is the same with it and without it");
  await putAnt(hostAnt, there);
  await gp.evaluate(() => window.jevAnts.step(1));
  check((await stateAt(...there)) === 2, "a host put on the cell makes it live again");
  await putAnt(lone, there);
  const liveWith = await crop("live-with-ant");
  await putAnt(lone, far);
  const liveWithout = await crop("live-without-ant");
  check(!liveWith.equals(liveWithout), "the same ant on live ground is drawn: the picture differs with it and without it");
  check(!liveWith.equals(withAnt), "and live ground is drawn unlike remembered ground");
  await gctx.close();
  await nofog.c.close();
  // ——— 19. Line picking: a click on a second line shows that line's curtain (E5.6, ja-qpv.4.6) ———
  section("19. line picking");
  const lnctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 });
  const lnp = await lnctx.newPage();
  await lnp.addInitScript(`window.__onField = ${onField.toString()};`);
  lnp.on("pageerror", (e) => errors.push(String(e)));
  await lnp.goto(url);
  await setSeed(lnp, SEED);
  await lnp.getByRole("button", { name: "Start without the tutorial", exact: true }).click();
  await until(() => lnp.evaluate(() => !!window.jevAnts?.game.world), "a game for line picking", 20_000, 100);
  await lnp.getByRole("button", { name: "Pause", exact: true }).click();
  // The bounded game grows one line; the endless world will start more. Here the page's own game is given a second line by the founding rule with new
  // lines on (what the endless plane does): a colony founded far from the first line, in the first free place of a few fractions of the map.
  const made = await lnp.evaluate(() => {
    const g = window.jevAnts.game;
    g.newLines = true;
    const { w, h } = g.world.plane.size;
    for (const [fx, fy] of [
      [0.2, 0.5],
      [0.5, 0.8],
      [0.15, 0.15],
      [0.85, 0.85],
    ]) {
      const at = { x: w * fx, y: h * fy };
      const s = g.settleAt(at);
      if (s.ok && s.newLine) {
        g.addColony({
          ...at,
          antCount: 10,
          odour: Array.from(g.colonies[0].nestVec),
          spot: { cell: s.cell, end: s.end, line: s.line, newLine: s.newLine },
        });
        return g.world.lines.length;
      }
    }
    return 0;
  });
  check(made === 2, `a colony founded far away starts a second line (${made} lines)`);
  await lnp.locator("canvas").first().focus();
  await lnp.keyboard.press("Digit0");
  // The click spot: a cell of line 2 in the open map, clear of every plane ant (a click on an ant follows it) and of line 1's cells.
  const spot2 = await lnp.evaluate(async () => {
    const g = window.jevAnts.game;
    const line = g.world.lines[1].line;
    const other = g.world.lines[0].line;
    const c = window.jevAnts.camera("above");
    const cv = document.querySelector("canvas");
    const r = cv.getBoundingClientRect();
    const k = cv.width / r.width;
    const reach = (14 * 1.2 * k) / c.zoom;
    const R = Math.sqrt(3) / 2;
    let best = null;
    for (let s = line.sMin; s <= line.sMax; s++) {
      const i = s - line.sMin;
      const cx = line.cells[2 * i];
      const cy = line.cells[2 * i + 1];
      const wx = cx + 0.5 + 0.5 * (cy & 1);
      const wy = (cy + 0.5) * R;
      const sx = r.left + ((wx - c.x) * c.zoom + cv.width / 2) / k;
      const sy = r.top + ((wy - c.y) * c.zoom + cv.height / 2) / k;
      if (sx < r.left + 30 || sx > r.right - 30 || sy < r.top + 50 || sy > r.bottom - 30 || !window.__onField(sx, sy)) continue;
      let room = Infinity;
      for (const col of g.colonies)
        for (let a = 0; a < col.n; a++)
          if (col.alive[a] && col.layer[a] === 0) room = Math.min(room, Math.hypot(col.x[a] - wx, col.y[a] - wy));
      let apart = Infinity;
      for (let j = 0; j < other.cells.length / 2; j++)
        apart = Math.min(apart, Math.hypot(other.cells[2 * j] + 0.5 - wx, (other.cells[2 * j + 1] + 0.5) * R - wy));
      if (room > reach && apart > reach && (!best || room > best.room)) best = { s, sx, sy, room };
    }
    return best;
  });
  check(spot2 !== null, "a spot on line 2 in the open map, clear of ants and of line 1");
  check((await lnp.evaluate(() => window.jevAnts.view())) === "above", "above before the click");
  await lnp.mouse.click(spot2.sx, spot2.sy);
  await until(async () => (await lnp.evaluate(() => window.jevAnts.view())) === "below", "below after a click on line 2");
  // the page's own record of which line the side view shows (the click's controls, ColonyApp showAt): line 2 is index 1
  check((await lnp.evaluate(() => window.jevAnts.line())) === 1, "the side view shows line 2 (controls.line is 1)");
  const c2 = await until(() => lnp.evaluate(() => window.jevAnts.camera("below", 1)), "line 2's curtain has a camera", 5000, 60);
  const cur2 = await lnp.evaluate(() => {
    const m = window.jevAnts.game.world.lines[1].curtain;
    return { x0: m.x0, w: m.size.w };
  });
  check(
    c2.x >= cur2.x0 && c2.x <= cur2.x0 + cur2.w + 1,
    `the side view looks at curtain 2's columns (x ${c2.x.toFixed(1)} in ${cur2.x0}..${cur2.x0 + cur2.w})`,
  );
  const c1 = await lnp.evaluate(() => window.jevAnts.camera("below", 0));
  check(c1 === null || c1.x !== c2.x || c1.y !== c2.y, "line 1's curtain keeps a camera of its own, not moved to line 2's");
  await lnctx.close();
  // ——— 19. The endless world, the page's default (PRD §66 E6, ja-qpv.5.1) ———
  section("19. the endless world, the page's default");
  // A page with no `world` in its address plays the endless world. Frame times are the page's own: a requestAnimationFrame loop run beside
  // the game (its ticks run inside those frames), in headless Chromium without a GPU, so the numbers say how the two worlds compare here, not what a
  // machine with a GPU does. They are printed for the PRD; the checks hold only that a pan over unmade ground costs no more than the start.
  const openEndless = async (query, { name = "Start without the tutorial", seed = SEED } = {}) => {
    const c = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 });
    const p = await c.newPage();
    p.on("pageerror", (e) => errors.push(String(e)));
    await p.goto(`${base}${query}`);
    await setSeed(p, seed);
    await p.getByRole("button", { name, exact: true }).click();
    await until(
      () => p.evaluate(() => !!window.jevAnts?.game.world && window.jevAnts.game.landed !== null),
      "a game on the endless page",
      60_000,
      100,
    );
    return { c, p };
  };
  const frameTimes = (p, ms) =>
    p.evaluate(
      (ms) =>
        new Promise((resolve) => {
          const d = [];
          let last = performance.now();
          const end = last + ms;
          const f = (t) => {
            d.push(t - last);
            last = t;
            if (t < end) requestAnimationFrame(f);
            else {
              const s = [...d].sort((a, b) => a - b);
              resolve({
                n: d.length,
                p50: s[s.length >> 1],
                p90: s[Math.floor(s.length * 0.9)],
                max: s[s.length - 1],
                fps: (1000 * d.length) / d.reduce((a, b) => a + b, 0),
              });
            }
          };
          requestAnimationFrame(f);
        }),
      ms,
    );
  const fmt = (f) =>
    `${f.fps.toFixed(1)} fps, frame p50 ${f.p50.toFixed(1)} ms, p90 ${f.p90.toFixed(1)} ms, max ${f.max.toFixed(0)} ms (${f.n} frames)`;
  /**
   * A page's frame times as a player has them, in one run: at the start and after `pan`, at the default 4× (several ticks a frame: the loop keeps the game's speed), at 1×
   * (one tick a frame) and paused (the draw alone). Leaves the page playing at 4×.
   */
  const frameReport = async (p, label, pan) => {
    const speed = (name) => p.getByRole("group", { name: "speed" }).getByRole("button", { name, exact: true }).click();
    const out = {};
    const at = async (key, text, ms) => {
      out[key] = await frameTimes(p, ms);
      console.log(`  ${label}, ${text}: ${fmt(out[key])}`);
    };
    await at("start4", "at the start, 4× playing", 4000);
    await speed("1×");
    await at("start1", "at the start, 1× playing", 3000);
    await p.getByRole("button", { name: "Pause", exact: true }).click();
    await at("startDraw", "at the start, paused (the draw alone)", 3000);
    await pan();
    await at("panDraw", "after the pan, paused (the draw alone)", 3000);
    await p.getByRole("button", { name: "Play", exact: true }).click();
    await at("pan1", "after the pan, 1× playing", 3000);
    await speed("4×");
    await at("pan4", "after the pan, 4× playing", 4000);
    return out;
  };
  /** Every count a read could change on the plane: its layers' chunks and the generator's misses and prefetches. */
  const planeCounts = (p) =>
    p.evaluate(() => {
      const m = window.jevAnts.game.world.plane;
      return JSON.stringify([
        m.rock.count,
        m.food.count,
        m.quality?.count,
        m.spoil?.count,
        m.chambers?.cell.count,
        m.gen.misses,
        m.gen.prefetched,
      ]);
    });
  const startNest = (p) =>
    p.evaluate(() => {
      const n = window.jevAnts.game.colonies[0].layers[0].nest;
      return { x: n.x, y: n.y };
    });
  const U = 140; // a unit (about a mature colony's spacing)

  const { c: ec, p: ep } = await openEndless("?fog=0");
  const world = await ep.evaluate(() => {
    const g = window.jevAnts.game;
    return {
      endless: g.map.endless === true,
      colonies: g.colonies.length,
      cap: g.sleepRule?.params.cap,
      flight: g.flightLength,
      newLines: g.newLines,
      sites: g.sites.length,
      ants: g.params.antCount,
    };
  });
  check(world.endless, "a page with no world in its address plays the endless plane");
  check(
    world.colonies === 2 && world.newLines && world.sites > 0,
    `two start colonies, new lines on, the wild sites listed (${world.sites})`,
  );
  check(
    world.cap === 6 && world.flight === 280,
    `the awake rule is on with cap ${world.cap} (600 ants a colony) and a queen flies ${world.flight} cells`,
  );
  await ep.getByRole("button", { name: "Go to ▾" }).click();
  check(
    (await ep.getByRole("button", { name: "Start", exact: true }).count()) === 1 &&
      (await ep.getByRole("button", { name: "Whole map", exact: true }).count()) === 0,
    "the Go to menu says Start where a bounded map says Whole map: there is no whole map",
  );
  await ep.keyboard.press("Escape");
  await until(() => ep.evaluate(() => window.jevAnts.game.time > 4), "four seconds of the endless game", 60_000, 200);
  // The camera pans 20 U: no clamp to a box, and the minimap's window follows it. The frame report takes the pan as a step, so the frames before and after it are read
  // in one run: at the default 4× (several ticks a frame), at 1× (one tick a frame) and paused (the draw alone).
  const n0 = await startNest(ep);
  const mini0 = await ep.evaluate(() => window.jevAnts.miniWindow());
  let camFar = null;
  let mini1 = null;
  const fr = await frameReport(ep, "endless", async () => {
    await ep.evaluate(([x, y]) => window.jevAnts.centreOn("above", x, y), [n0.x + 20 * U, n0.y]);
    camFar = await until(
      async () => {
        const c = await ep.evaluate(() => window.jevAnts.camera("above"));
        return c && Math.abs(c.x - (n0.x + 20 * U)) < 1 ? c : null;
      },
      "the camera 20 U east of the start nest",
      5000,
      60,
    );
    mini1 = await until(
      async () => {
        const w = await ep.evaluate(() => window.jevAnts.miniWindow());
        return w && w.x0 > mini0.x0 + 19 * U ? w : null;
      },
      "the minimap's window to follow the camera",
      5000,
      60,
    );
  });
  check(fr.start4.n > 3 && fr.pan4.n > 3, "the endless page draws frames at the start and after the pan");
  check(Math.abs(camFar.y - n0.y) < U, `the camera is 20 U east of the start (x ${camFar.x.toFixed(0)}, no clamp)`);
  check(
    camFar.x >= mini1.x0 && camFar.x <= mini1.x0 + mini1.w && Math.abs(mini1.w - mini0.w) < 1e-9 && Math.abs(mini1.h - mini0.h) < 1e-9,
    `the minimap's window (x ${mini1.x0.toFixed(0)}, ${mini1.w.toFixed(0)} wide, the same size as at the start) holds the camera`,
  );
  check(
    fr.panDraw.p50 <= fr.startDraw.p50 * 1.5 + 20 && fr.pan1.p50 <= fr.start1.p50 * 1.5 + 20,
    `a pan over unmade ground costs no more a frame than the start (paused p50 ${fr.panDraw.p50.toFixed(1)} against ${fr.startDraw.p50.toFixed(1)} ms, 1× ${fr.pan1.p50.toFixed(1)} against ${fr.start1.p50.toFixed(1)})`,
  );
  // A click far from the nests makes no chunk (the ground the click reads is peeked, not made), nor does the lens on far ground.
  await ep.getByRole("button", { name: "Pause", exact: true }).click();
  const chunksBefore = await planeCounts(ep);
  const cv = ep.locator("canvas").first();
  for (const [x, y] of [
    [640, 450],
    [400, 300],
    [900, 520],
    [200, 700],
  ])
    await cv.click({ position: { x, y } });
  await cv.focus();
  await ep.keyboard.press("i");
  for (const [x, y] of [
    [640, 450],
    [700, 380],
  ]) {
    await ep.mouse.move(x, y);
    await ep.mouse.click(x, y);
  }
  await ep.keyboard.press("i");
  check((await planeCounts(ep)) === chunksBefore, "clicks and the lens on ground 20 U from the nests make no chunk");
  // A save and a load round-trip: the save says its world, a reload offers it, and Continue plays it as an endless game.
  await openMenu(ep, "click");
  await ep.getByRole("button", { name: "Save here" }).first().click();
  await until(async () => (await ep.getByText(/^Slot 1 · empty/).count()) === 0, "the endless save", 5000, 100);
  const saved = await ep.evaluate(() => ({
    time: window.jevAnts.game.time,
    colonies: window.jevAnts.game.colonies.length,
    rock: window.jevAnts.game.world.plane.rock.count,
  }));
  // the reload asks for the bounded world: the save carries its own
  await ep.goto(`${base}?fog=0&world=bounded`);
  await ep.getByRole("button", { name: "Continue" }).first().click();
  await until(
    () => ep.evaluate(() => !!window.jevAnts?.game.world && window.jevAnts.game.landed !== null),
    "the endless game continued",
    60_000,
    100,
  );
  const back = await ep.evaluate(() => {
    const g = window.jevAnts.game;
    return {
      endless: g.map.endless === true,
      time: g.time,
      colonies: g.colonies.length,
      cap: g.sleepRule?.params.cap,
      flight: g.flightLength,
    };
  });
  check(
    back.endless && back.cap === 6 && back.flight === 280,
    "an endless save loads as the endless game, whatever the page's address says",
  );
  check(
    back.colonies === saved.colonies && back.time >= saved.time && back.time < saved.time + 30,
    `with its colonies and its time (${saved.time.toFixed(1)} s saved, ${back.time.toFixed(1)} s now)`,
  );
  await ec.close();
  // The other way: a bounded save loads as the bounded game on a page that plays the endless world by default.
  {
    const { c: bc, p: bp2 } = await openEndless("?fog=0&world=bounded");
    check(
      await bp2.evaluate(() => window.jevAnts.game.map.endless !== true && window.jevAnts.game.flightLength === 140),
      "?world=bounded plays the bounded game, flight 140",
    );
    await bp2.getByRole("button", { name: "Pause", exact: true }).click();
    await openMenu(bp2, "click");
    await bp2.getByRole("button", { name: "Save here" }).first().click();
    await until(async () => (await bp2.getByText(/^Slot 1 · empty/).count()) === 0, "the bounded save", 5000, 100);
    await bp2.goto(`${base}?fog=0`);
    await bp2.getByRole("button", { name: "Continue" }).first().click();
    await until(
      () => bp2.evaluate(() => !!window.jevAnts?.game.world && window.jevAnts.game.landed !== null),
      "the bounded game continued",
      60_000,
      100,
    );
    check(
      await bp2.evaluate(() => window.jevAnts.game.map.endless !== true && window.jevAnts.game.sleepRule === null),
      "a bounded save loads as the bounded game on the endless-default page",
    );
    await bc.close();
  }
  // The bounded game's frames under the same conditions, to compare: its start and the same pan, clamped to its box (the plane's east end).
  {
    const { c: bc, p: bp3 } = await openEndless("?fog=0&world=bounded");
    await until(() => bp3.evaluate(() => window.jevAnts.game.time > 4), "four seconds of the bounded game", 60_000, 200);
    const br = await frameReport(bp3, "bounded", () => bp3.evaluate(() => window.jevAnts.centreOn("above", 1e6, 100)));
    check(br.start4.n > 3 && br.pan4.n > 3, "the bounded page draws frames, for comparison (its pan is clamped to the box's east end)");
    await bc.close();
  }
  // The fog on an endless plane (the page's default): the landing patch lies at negative y, and it is explored there, a cell far off is not.
  {
    const { c: fc, p: fp2 } = await openEndless("");
    await fp2.getByRole("button", { name: "Pause", exact: true }).click();
    // The landing patch is a few cells at the hole's rim: grid coordinates, as section 18 reads them. On the endless plane the start's rows are negative.
    // The fog marks the fungus's body every BODY_EVERY (2 s of game time), so the check steps the paused game past the first mark.
    await fp2.evaluate(() => window.jevAnts.step(90));
    const patch = await fp2.evaluate(() => window.jevAnts.game.fungus.patchOn(0));
    check(patch.length >= 2 && patch[1] < 0, `the landing patch lies at negative y (row ${patch[1]}): the rows the fog once skipped`);
    const here = await fp2.evaluate(([gx, gy]) => window.jevAnts.fogCell("above", gx, gy), [patch[0], patch[1]]);
    check(here === 1 || here === 2, `the fog reveals ground at negative y under the host (state ${here})`);
    check(
      (await fp2.evaluate(([gx, gy]) => window.jevAnts.fogCell("above", gx, gy), [patch[0] + 8 * U, patch[1] - 4 * U])) === 0,
      "and ground 8 U away, at negative y too, is not revealed",
    );
    // The fog is saved with an endless game (F7): ground the hosts explored and left (remembered, state 1) is still remembered after a reload and Continue. A game whose fog
    // was not carried would show only what its hosts sense now.
    const probe = [];
    for (let dx = -160; dx <= 160; dx += 8) for (let dy = -160; dy <= 160; dy += 8) probe.push([patch[0] + dx, patch[1] + dy]);
    const states = () => fp2.evaluate((cells) => cells.map(([gx, gy]) => window.jevAnts.fogCell("above", gx, gy) ?? 0), probe);
    let s0 = await states();
    for (let round = 0; round < 6 && !s0.includes(1); round++) {
      await fp2.evaluate(() => window.jevAnts.step(600));
      s0 = await states();
    }
    const remembered = s0.flatMap((v, i) => (v === 1 ? [i] : []));
    check(
      remembered.length > 0,
      `the hosts have explored and left ground round the landing (${remembered.length} remembered of ${probe.length} probes)`,
    );
    await openMenu(fp2, "click");
    await fp2.getByRole("button", { name: "Save here" }).first().click();
    await until(async () => (await fp2.getByText(/^Slot 1 · empty/).count()) === 0, "the endless save under the fog", 5000, 100);
    await fp2.goto(base);
    await fp2.getByRole("button", { name: "Continue" }).first().click();
    await until(
      () => fp2.evaluate(() => !!window.jevAnts?.game.world && window.jevAnts.game.landed !== null),
      "the endless game continued under the fog",
      60_000,
      100,
    );
    check(await fp2.evaluate(() => window.jevAnts.game.map.endless === true), "an endless save under the fog loads as the endless game");
    const s1 = await states();
    check(
      remembered.every((i) => s1[i] > 0),
      `and the ground it had left is still remembered (${remembered.filter((i) => s1[i] > 0).length} of ${remembered.length})`,
    );
    await fc.close();
  }
  // The first game's tutorial plays the page's world (PRD §66 E6: on the endless plane the first host is found on all 20 seeds, 2-15 s in, and cleared 31-137 s after): its cards
  // run on to the first host, which pauses the game and is followed, and on into the watch.
  {
    const { c: tc, p: tp } = await openEndless("?fog=0", { name: "Start the tutorial" });
    const card = tp.getByRole("dialog", { name: "tutorial" });
    await until(async () => /You are a fungus/.test((await card.textContent()) ?? ""), "the tutorial's first card on the endless world");
    check(
      (await tp.evaluate(() => window.jevAnts.game.map.endless === true)) &&
        (await tp.getByRole("button", { name: "Play", exact: true }).count()) === 1,
      "the tutorial's landing card waits, paused, on the endless world",
    );
    await card.getByRole("button", { name: "Let it play", exact: true }).click();
    await until(async () => /carries you/.test((await card.textContent()) ?? ""), "the first host on the endless world", 90_000);
    check((await tp.getByRole("button", { name: "Play", exact: true }).count()) === 1, "the first host pauses the endless game");
    check((await tp.getByRole("region", { name: "followed ant" }).count()) === 1, "and is followed");
    await card.getByRole("button", { name: "Follow it", exact: true }).click();
    await until(async () => /groom it/.test((await card.textContent()) ?? ""), "the watch card on the endless world");
    await tc.close();
  }
  // ——— 20. The colour of a four-axis odour (ja-zg1u.8, PRD §91) ———
  // The page colours a colony by all four of its odour numbers, not the first alone: two colonies that are strangers by the other three axes are drawn in
  // different colours on the field (the ants' strokes) and on the minimap (their dots). The second colony is made a stranger of the first that agrees with it on
  // axis 0 ((0, 0, 0, 0) against (0, 1, 1, 1), sqrt(3) = 1.7 apart): the old reading, by axis 0, drew them in one colour.
  section("20. the colour of a four-axis odour");
  {
    const { c: oc, p: op } = await openEndless("?fog=0");
    await op.getByRole("button", { name: "Pause", exact: true }).click();
    check((await op.evaluate(() => window.jevAnts.game.colonies[0].odourAxes)) === 4, "the endless page's colonies smell in four axes");
    const theme = await op.evaluate(() => {
      const css = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
      return { ink: css("--ink"), warn: css("--warn") };
    });
    const hexRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
    const [ink, warn] = [hexRgb(theme.ink), hexRgb(theme.warn)];
    const odours = [
      [0, 0, 0, 0],
      [0, 1, 1, 1],
    ];
    check(odours[0][0] === odours[1][0], "the two odours agree on axis 0, where the old colouring looked");
    check(
      odourRgb(ink, warn, odours[0][0]).join() === odourRgb(ink, warn, odours[1][0]).join(),
      "so the old colouring drew the two colonies in one colour",
    );
    // What the page should draw: a colony's nest and dot in the tone of its nest odour (the minimap), an ant's stroke in the tone of its band's centre on the grid.
    const nestTone = odours.map((o) => nestRgb(ink, warn, { nestVec: o, odourAxes: 4 }));
    const antTone = odours.map((o) =>
      quantiseTone(
        odourToneRgb(
          ink,
          warn,
          o.map((v) => binCentre(binOf(v))),
          0,
          4,
        ),
      ),
    );
    const css = (t) => `rgb(${t[0]}, ${t[1]}, ${t[2]})`;
    check(
      nestTone[0].join() !== nestTone[1].join() && antTone[0].join() !== antTone[1].join(),
      "the four-axis tones of the two colonies differ",
    );
    // Put each colony's ants in view, a way apart (the minimap draws the first colony's over the second's on one pixel), the camera on them, zoomed out of the sprites.
    await op.evaluate(
      ([odours]) => {
        const g = window.jevAnts.game;
        const cam = window.jevAnts.camera("above");
        cam.zoom = 6;
        odours.forEach((o, k) => {
          const c = g.colonies[k];
          c.nestVec.set(o);
          let put = 0;
          for (let i = 0; i < c.n && put < 3; i++) {
            if (!c.alive[i]) continue;
            c.odour.set(o, i * c.odourAxes);
            c.putAnt(i, 0, cam.x + (k === 0 ? -20 : 20) + put * 3, cam.y);
            put++;
          }
        });
        // Record every stroke colour the field sets and every minimap pixel colour it paints, from here.
        window.__strokes = new Set();
        window.__wanted = [];
        window.__found = {};
        const proto = CanvasRenderingContext2D.prototype;
        const d = Object.getOwnPropertyDescriptor(proto, "strokeStyle");
        Object.defineProperty(proto, "strokeStyle", {
          ...d,
          set(v) {
            window.__strokes.add(String(v));
            d.set.call(this, v);
          },
        });
        const put = proto.putImageData;
        proto.putImageData = function (img, ...rest) {
          const px = img.data;
          for (let i = 0; i < px.length; i += 4)
            for (const w of window.__wanted)
              if (px[i] === w[0] && px[i + 1] === w[1] && px[i + 2] === w[2] && px[i + 3] === 255)
                window.__found[w.join()] = (window.__found[w.join()] ?? 0) + 1;
          return put.call(this, img, ...rest);
        };
      },
      [odours],
    );
    await op.evaluate((w) => void (window.__wanted = w), nestTone);
    await sleep(500); // a few frames: the field and the minimap draw what is now there
    await op.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
    const strokes = await op.evaluate(() => [...window.__strokes]);
    check(strokes.includes(css(antTone[0])), `the field strokes colony 0's ants in ${css(antTone[0])}`);
    check(strokes.includes(css(antTone[1])), `and colony 1's, a stranger that shares its axis 0, in ${css(antTone[1])}: another colour`);
    const found = await op.evaluate(() => window.__found);
    check((found[nestTone[0].join()] ?? 0) > 0, `the minimap paints colony 0's dots in ${css(nestTone[0])}`);
    check((found[nestTone[1].join()] ?? 0) > 0, `and colony 1's in ${css(nestTone[1])}: another colour`);
    // The ant's card and the Lab's Odour card show the four numbers beside the tone.
    await op.evaluate(() => {
      const g = window.jevAnts.game;
      const c = g.colonies[1];
      const i = [...Array(c.n).keys()].find((j) => c.alive[j]);
      window.jevAnts.follow(1, i);
    });
    const card = op.getByRole("region", { name: "followed ant" });
    await until(async () => (await card.getByLabel("the ant's odour").count()) === 1, "the followed ant's odour readout", 5000, 100);
    check(
      (await card.getByRole("group", { name: "odour axes" }).locator("[data-axis]").count()) === 4,
      "the followed ant's card shows its four odour axes",
    );
    check(
      /from its nest, (within|past) the tolerance 0\.35: a (nestmate|stranger)/.test((await card.textContent()) ?? ""),
      "and its distance to its nest against the tolerance",
    );
    await oc.close();
  }
  // ——— 21. the Menu (PRD §94 D3, review of #458 S1): starting over asks first; the start screen offers the builder, once ———
  section("21. the Menu");
  {
    const mctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 });
    const mp = await mctx.newPage();
    mp.on("pageerror", (e) => errors.push(String(e)));
    await mp.goto(`${base}?fog=0&world=bounded`);
    await setSeed(mp, SEED);
    await mp.getByRole("button", { name: "Start without the tutorial", exact: true }).click();
    await until(() => mp.evaluate(() => !!window.jevAnts?.game.world), "a game for the Menu checks", 20_000, 100);
    await mp.getByRole("button", { name: "Pause", exact: true }).click();
    const startDialog = mp.getByRole("dialog", { name: "Start" });
    const trayUp = async () => (await mp.getByRole("navigation", { name: "builder tools" }).count()) === 1;
    // New world asks first: nothing ends, focus lands on the safe answer, and every way out shows the plain buttons again.
    let menu = await openMenu(mp);
    const time0 = await mp.evaluate(() => window.jevAnts.game.time);
    await menu.getByRole("button", { name: "New world", exact: true }).click();
    const ask = menu.getByRole("group", { name: "start over" });
    await ask.waitFor({ timeout: 3000 });
    check(
      (await startDialog.count()) === 0 && (await mp.evaluate(() => window.jevAnts.game.time)) === time0,
      "New world asks first: the game goes on, nothing ended",
    );
    check(
      await mp.evaluate(() => document.activeElement?.textContent === "Keep playing"),
      "and the keyboard's focus is on the safe answer",
    );
    await ask.getByRole("button", { name: "Keep playing" }).click();
    check(
      (await ask.count()) === 0 && (await menu.getByRole("button", { name: "New world", exact: true }).isVisible()),
      "Keep playing shows the plain buttons again",
    );
    await menu.getByRole("button", { name: "Restart", exact: true }).click();
    await ask.waitFor({ timeout: 3000 });
    await mp.keyboard.press("Escape");
    await until(() => menu.count().then((n) => n === 0), "Escape closes the Menu with a question open", 3000, 50);
    menu = await openMenu(mp);
    check((await ask.count()) === 0, "and reopened, the question is gone");
    // Yes ends this game and begins another at once (New world keeps the page started: no start screen), with a different seed.
    await mp.evaluate(() => void (window.__menuGame = window.jevAnts.game));
    const seed0 = await mp.evaluate(() => window.jevAnts.game.map.seed);
    await menu.getByRole("button", { name: "New world", exact: true }).click();
    await menu.getByRole("button", { name: "Yes, new world", exact: true }).click();
    await until(() => menu.count().then((n) => n === 0), "Yes closes the Menu", 3000, 50);
    await until(() => mp.evaluate((t) => window.jevAnts.game.time < t, time0), "a new game under way (its clock starts over)", 10_000, 100);
    await until(() => mp.evaluate(() => window.jevAnts.game !== window.__menuGame), "another world", 5000, 100);
    check(
      (await startDialog.count()) === 0 && !(await trayUp()) && (await mp.evaluate(() => window.jevAnts.game.map.seed)) !== seed0,
      "Yes starts a new world at once: another game and another seed, no start screen, no builder tray",
    );
    // Restart: the same world again, as a new game.
    const seed1 = await mp.evaluate(() => window.jevAnts.game.map.seed);
    await mp.evaluate(() => void (window.__menuGame = window.jevAnts.game));
    menu = await openMenu(mp);
    await menu.getByRole("button", { name: "Restart", exact: true }).click();
    await menu.getByRole("button", { name: "Yes, restart", exact: true }).click();
    await until(() => mp.evaluate(() => window.jevAnts.game !== window.__menuGame), "Restart begins another game", 5000, 100);
    check((await mp.evaluate(() => window.jevAnts.game.map.seed)) === seed1, "of the same world (the seed stays)");
    // The start screen's "Build a world": a game with the tray open and no tutorial card.
    await mp.reload();
    await startDialog.waitFor({ timeout: 8000 });
    await mp.getByRole("button", { name: "Build a world (for young players)" }).click();
    await mp.getByRole("navigation", { name: "builder tools" }).waitFor({ timeout: 8000 });
    check(
      (await startDialog.count()) === 0 && (await mp.getByRole("dialog", { name: "tutorial" }).count()) === 0,
      "Build a world opens the builder on a started game, with no tutorial",
    );
    check((await mp.getByRole("dialog", { name: "tutorial" }).count()) === 0, "and no tutorial card waits behind the tray");
    // The builder's screen is clean: no clock, speed or goal line (the view switch stays), only the bell; and a build start is a child's, 1× and Bell only.
    check(
      (await mp.getByLabel("speed", { exact: true }).count()) === 0 && (await mp.getByLabel("goal", { exact: true }).count()) === 0,
      "while building there is no goal line, and the game bar holds only the view switch",
    );
    check(
      (await mp.evaluate(() => localStorage.getItem("jevants.notices"))) === "bell",
      "a game started from Build a world keeps notices in the bell only",
    );
    // A paused game shows its Play while building (nothing else would say it is paused).
    const play = mp.getByRole("button", { name: "Play", exact: true });
    const before = await play.count();
    await mp.keyboard.press("Space");
    await until(async () => (await play.count()) === 1, "Space pauses and the builder shows a Play button", 3000, 50);
    await mp.keyboard.press("Space");
    await until(async () => (await play.count()) === 0, "Space again resumes and the Play button goes", 3000, 50);
    check(before === 0, "a running game shows no Play button while building");
    // A lens left on has its off switch while building (the bar is otherwise gone): the key turns it on, the button turns it off.
    await mp.keyboard.press("i");
    const lensButton = mp.getByRole("button", { name: /^Lens: say what is under the pointer/ });
    await until(async () => (await lensButton.count()) === 1, "a lens left on shows its button while building", 3000, 50);
    await lensButton.click();
    await until(async () => (await lensButton.count()) === 0, "and the button turns it off, and goes", 3000, 50);
    // Done, and a new world in the same session does not open the tray again.
    await mp.getByRole("button", { name: "Done building" }).click();
    await until(async () => !(await trayUp()), "Done building closes the tray", 3000, 50);
    check((await mp.getByLabel("game bar").count()) === 1, "closing the builder brings the game bar back");
    check((await mp.evaluate(() => localStorage.getItem("jevants.notices"))) !== "bell", "and gives back the notices level the player had");
    check(
      (await mp.getByRole("button", { name: "1×", exact: true }).getAttribute("aria-pressed")) === "true",
      "and the game runs at 1× (a Build a world start)",
    );
    menu = await openMenu(mp);
    await menu.getByRole("button", { name: "New world", exact: true }).click();
    await menu.getByRole("button", { name: "Yes, new world", exact: true }).click();
    await until(() => menu.count().then((n) => n === 0), "the second Yes closes the Menu", 3000, 50);
    await mp.waitForTimeout(800);
    check(!(await trayUp()), "a later new world does not open the builder again");
    // And a plain Start after a reload opens none.
    await mp.reload();
    await startDialog.waitFor({ timeout: 8000 });
    await mp.getByRole("button", { name: "Start", exact: true }).click();
    await until(() => mp.evaluate(() => !!window.jevAnts?.game.world), "a plain start", 20_000, 100);
    await mp.waitForTimeout(800);
    check(!(await trayUp()), "a plain Start opens no builder");
    await mctx.close();
  }
  section("22. the colony size on the start screen (PRD §95)");
  {
    const sc = await browser.newContext({ viewport: { width: 1000, height: 700 } });
    const sp = await sc.newPage();
    sp.on("pageerror", (e) => errors.push(String(e)));
    await sp.goto(`${base}?fog=0`);
    check((await sp.getByLabel("colony size").inputValue()) === "600", "the start screen's colony size is the full 600 by default");
    await setColonySize(sp, 200);
    await sp.getByRole("button", { name: "Start without the tutorial", exact: true }).click();
    await until(() => sp.evaluate(() => !!window.jevAnts?.game.world && window.jevAnts.game.landed !== null), "the small game, landed");
    const ants = await sp.evaluate(() => window.jevAnts.game.colonies.map((c) => c.population));
    check(ants.length >= 2 && ants.every((n) => n === 200), `each colony starts with 200 ants, not 600 (${ants.join(", ")})`);
    await sc.close();
    // "Build a world" takes the chosen size too (review of #455, S1): the start screen is the one place it is chosen.
    const bc = await browser.newContext({ viewport: { width: 1000, height: 700 } });
    const bp = await bc.newPage();
    bp.on("pageerror", (e) => errors.push(String(e)));
    await bp.goto(`${base}?fog=0`);
    await setColonySize(bp, 200);
    await bp.getByRole("button", { name: "Build a world (for young players)" }).click();
    await until(() => bp.evaluate(() => !!window.jevAnts?.game.world), "the built world's game");
    const built = await bp.evaluate(() => window.jevAnts.game.colonies.map((c) => c.population));
    check(
      built.length >= 2 && built.every((n) => n === 200),
      `Build a world starts both colonies with the chosen 200 (${built.join(", ")})`,
    );
    await bc.close();
  }
  section("23. the Last walk button (PRD §99, ja-xolq.1.9)");
  {
    const lc = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const lp = await lc.newPage();
    lp.on("pageerror", (e) => errors.push(String(e)));
    await lp.goto(url);
    await setColonySize(lp, 200);
    await lp.getByRole("button", { name: "Start without the tutorial", exact: true }).click();
    await until(() => lp.evaluate(() => !!window.jevAnts?.game.world && window.jevAnts.game.landed !== null), "the Last walk game, landed");
    await lp.getByRole("button", { name: "Pause", exact: true }).click(); // nothing moves but by the steps below
    // A host: an ant of colony 0 outside on the plane, carrying the player's strain at 0.8 (the node test's host(), ui/tests/lastWalkPage.test.ts).
    const host = await lp.evaluate((plane) => {
      const { game } = window.jevAnts;
      const c = game.colonies[0];
      for (let n = 0; n < 120; n++) {
        for (let i = 0; i < c.n; i++) {
          if (!c.alive[i] || c.layer[i] !== plane) continue;
          c.load[i] = 0.8;
          c.strain[i] = game.fungus.evolution.strain;
          window.jevAnts.follow(0, i);
          return { i, gen: c.gen[i] };
        }
        window.jevAnts.step(30);
      }
      return null;
    }, PLANE);
    check(host !== null, "an ant of the first colony is outside on the plane within 120 s of game time (a host to follow)");
    const card = lp.getByRole("region", { name: "followed ant" });
    await card.waitFor({ timeout: 5000 });
    const walkButton = (name) => card.getByRole("button", { name, exact: true });
    const siteSelect = card.getByLabel("Where a host taken for its last walk goes");
    check(
      (await walkButton("Take for its last walk").count()) === 0 && (await siteSelect.count()) === 0,
      "with Last walk not kept, the followed ant's card has no Last walk button and no place to choose (the player cannot see ahead)",
    );
    // Keep Last walk: mutations to spend (as section 8's panel does), then each upgrade on its path, through the game's own fungus.
    const levels = await lp.evaluate(() => {
      const e = window.jevAnts.game.fungus.evolution;
      e.growth = 2e7;
      e.ground = 1e7;
      return e.save().levels;
    });
    const bought = await lp.evaluate((ids) => ids.every((id) => window.jevAnts.game.fungus.upgrade(id)), pathTo(levels, "lastwalk"));
    check(bought, "the dev page's game keeps Last walk and the upgrades it needs");
    check(await lp.evaluate(() => window.jevAnts.game.lastWalkKept), "game.lastWalkKept is true once Last walk is kept");
    await until(
      async () => (await walkButton("Take for its last walk").count()) === 1,
      "the 'Take for its last walk' button on the card, once kept",
      5000,
      100,
    );
    check((await siteSelect.count()) === 1, "and the place a host goes is chosen beside it");
    await siteSelect.selectOption({ label: "to rock" }); // the site is wired too: SITE.rock is 3, the default (a trail) 1
    await noNotices(lp, "an empty field before the press raises its notice");
    const state = (h) =>
      lp.evaluate(
        ([k, i]) => {
          const c = window.jevAnts.game.colonies[k];
          return {
            alive: c.alive[i] === 1,
            taken: c.taken[i],
            kind: c.takenKind[i],
            corpses: window.jevAnts.game.fungus.corpsesOn(0).size,
          };
        },
        [0, h.i],
      );
    const before = await state(host);
    check(before.taken === TAKEN.none, "the host is not taken before the press");
    await walkButton("Take for its last walk").click();
    // The wiring first: the press must reach Game.takeHost (an unplugged button or handler leaves the ant as it was, whatever the page says).
    const taken = await state(host);
    check(
      taken.alive && taken.taken === TAKEN.loosen,
      `pressing the button takes the host in the game (c.taken[${host.i}] is ${taken.taken}, wanted ${TAKEN.loosen}): the button's onClick or the page's take did not reach Game.takeHost`,
    );
    check(taken.kind === SITE.rock, `and it goes where the place chose (c.takenKind is ${taken.kind}, wanted ${SITE.rock}, to rock)`);
    await until(
      () =>
        lp.evaluate(
          (i) => new RegExp(`Ant #${i} is on its last walk, to rock`).test(document.querySelector("[role=status]")?.textContent ?? ""),
          host.i,
        ),
      "the notice 'Ant #i is on its last walk, to rock'",
      3000,
      100,
    );
    await until(async () => (await walkButton("On its last walk").count()) === 1, "the card's button saying 'On its last walk'", 3000, 100);
    check((await walkButton("Take for its last walk").count()) === 0, "the card's button no longer offers to take it");
    // Stepped on, the host wanders, walks, holds and dies (LAST_WALK: 4 + 8 + 4 s), and the fungus roots where it lay.
    const end = await lp.evaluate(
      ([k, i, gen]) => {
        const c = window.jevAnts.game.colonies[k];
        let cell = [c.cellX[i], c.cellY[i]];
        for (let t = 0; t < 1200 && c.alive[i] && c.gen[i] === gen; t++) {
          cell = [c.cellX[i], c.cellY[i]];
          window.jevAnts.step(1);
        }
        return { gone: !c.alive[i] || c.gen[i] !== gen, cell };
      },
      [0, host.i, host.gen],
    );
    check(end.gone, "the taken host is gone within 40 s of game time (it died on its walk)");
    const keys = [-1, 0, 1].flatMap((dx) => [-1, 0, 1].map((dy) => cellKey(end.cell[0] + dx, end.cell[1] + dy)));
    const patch = await lp.evaluate((keys) => {
      const corpses = window.jevAnts.game.fungus.corpsesOn(0);
      return { size: corpses.size, at: keys.some((k) => corpses.has(k)) };
    }, keys);
    check(
      patch.size > before.corpses && patch.at,
      `the fungus rooted a new patch where the host lay, cell (${end.cell.join(", ")}) (${before.corpses} corpse patches before, ${patch.size} after)`,
    );
    await lc.close();
  }
  check(errors.length === 0, `no page errors${errors.length ? `: ${errors.join("; ")}` : ""}`);
  console.log(`e2e-one-world: all passed in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  await stop();
  process.exit(0);
} catch (e) {
  const why = `${e instanceof Error ? e.message : e}${errors.length ? `\npage errors: ${errors.join("\n")}` : ""}`;
  console.error(`e2e-one-world: FAILED after ${((Date.now() - t0) / 1000).toFixed(1)} s in "${step}": ${why}`);
  if (process.env.GITHUB_ACTIONS === "true") {
    const line = `in "${step}", after "${lastOk ?? "no check"}": ${why}`.replace(/%/g, "%25").replace(/\r/g, "").replace(/\n/g, "%0A");
    console.log(`::error title=e2e-one-world failed::${line}`);
  }
  await saveFailure().catch((err) => console.error(`e2e-one-world: could not save the failure's pages: ${err}`));
  await stop();
  process.exit(1);
}
