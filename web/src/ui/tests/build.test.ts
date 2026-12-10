import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { IMAGE_ICONS, iconUrl } from "../iconUrl.ts";
import { BUILD } from "../../colony/index.ts";
import { PAINTS } from "../paints.ts";
import { CURSOR_HOTSPOT, CURSOR_PX, toolCursor } from "../build.ts";
import { crayonChoices, crayonColonies, EXTRA_PICTURE, PICTURE, FULL, isPalm, LITTLE, PALM_PX, TRAY_PX, trayItems } from "../build.ts";

// The builder's tray, pure (docs/builder.md, PRD §73, ja-kjj8.3, ja-kjj8.5).

test("the full tray: every tool, one crayon, Move first", () => {
  const items = trayItems(false);
  assert.equal(items[0]?.tool, "move");
  assert.deepEqual(
    items.map((it) => it.key),
    ["move", "tweezers", "shovel", "pick", "dirt", "rock", "sugar", "crumb", "aphids", "crayon", "noEntry", "paint", "rain"],
  );
  for (const it of items) assert.ok(it.picture.length > 0 && it.label.length > 0, it.key);
});

test("every tray picture and menu icon is a shipped file, under the app's base path", () => {
  const dir = new URL("../../../public/ui-icons/", import.meta.url);
  const pictures = [...new Set([...Object.values(PICTURE), ...Object.values(EXTRA_PICTURE)])];
  for (const name of pictures) assert.ok(existsSync(new URL(`builder/${name}.png`, dir)), name);
  for (const name of IMAGE_ICONS) assert.ok(existsSync(new URL(`menu/${name}.png`, dir)), name);
  assert.equal(iconUrl("builder", "dig", "/"), "/ui-icons/builder/dig.png");
  assert.equal(iconUrl("menu", "saves", "/ant-sym/pr-preview/pr-7"), "/ant-sym/pr-preview/pr-7/ui-icons/menu/saves.png");
});

test("no aphids for a species that takes no honeydew (docs/aphids.md)", () => {
  assert.ok(trayItems(false).some((it) => it.tool === "aphids"));
  assert.ok(!trayItems(false, true, false).some((it) => it.tool === "aphids"));
});

test("each view offers only the tools that work there: no Dirt above (no soil: it would place rock), no aphids below", () => {
  const keys = (view?: "above" | "below") => trayItems(false, true, true, view).map((it) => it.tool);
  assert.ok(keys().includes("dirt") && keys().includes("aphids"));
  assert.ok(!keys("above").includes("dirt") && keys("above").includes("rock") && keys("above").includes("aphids"));
  assert.ok(!keys("below").includes("aphids") && keys("below").includes("dirt") && keys("below").includes("rock"));
});

test("the Shovel works soil only, so the surface offers the Pick and no Shovel; below offers both", () => {
  const tools = (view?: "above" | "below") => trayItems(false, true, true, view).map((it) => it.tool);
  assert.ok(!tools("above").includes("shovel") && tools("above").includes("pick"));
  assert.ok(tools("below").includes("shovel") && tools("below").includes("pick"));
  assert.ok(tools().includes("shovel") && tools().includes("pick"));
});

test("the little-hands tray: Move, Sugar, Dig and Rain only, and bigger", () => {
  assert.deepEqual(
    trayItems(true).map((it) => it.tool),
    ["move", "sugar", "dig", "rain"],
  );
  assert.deepEqual(LITTLE, ["move", "sugar", "dig", "rain"]);
  assert.ok(TRAY_PX.little > TRAY_PX.full && TRAY_PX.full >= 64);
  // The little tray keeps the one Dig (soil and rock): a small child is not asked to tell the shovel from the pick.
  assert.ok(LITTLE.every((t) => t === "dig" || FULL.includes(t)));
});

test("the crayon has one button: its colours are the rainbow (every colony) first, then each colony's, at most four", () => {
  assert.equal(trayItems(false).filter((it) => it.tool === "crayon").length, 1);
  const choices = crayonChoices(["a", "b", "c", "d", "e", "f"]);
  assert.deepEqual(
    choices.map((c) => c.colour),
    ["rainbow", 0, 1, 2, 3],
  );
  assert.equal(choices[2]?.label, "b");
  assert.deepEqual(
    choices.map((c) => c.name),
    ["Rainbow", "a", "b", "c", "d"],
    "each says its short name, for the crayon button's name",
  );
});

test("the spray paint has a button and as many colours as the builder takes, each a distinct dot", () => {
  assert.equal(trayItems(false).filter((it) => it.tool === "paint").length, 1);
  assert.equal(PAINTS.length, BUILD.paintColours, "the page names every colour the colony side accepts");
  assert.equal(new Set(PAINTS.map((p) => p.css)).size, PAINTS.length);
  assert.ok(!LITTLE.includes("paint"), "not on the little-hands tray");
});

test("a rainbow stroke lays a trail for every colony; a colour, for its colony only", () => {
  assert.deepEqual(crayonColonies("rainbow", 3), [0, 1, 2]);
  assert.deepEqual(crayonColonies(1, 3), [1]);
});

test("no crayon and no no-entry sign for a species with no food trail", () => {
  assert.equal(trayItems(false, false).filter((it) => it.tool === "crayon").length, 0);
  assert.equal(trayItems(false, false).filter((it) => it.tool === "noEntry").length, 0, "nor a no-entry sign");
});

test("a palm is a touch wider or taller than a fingertip; a mouse or pen never is", () => {
  assert.equal(isPalm({ pointerType: "touch", width: 12, height: 14 }), false);
  assert.equal(isPalm({ pointerType: "touch", width: PALM_PX + 1, height: 20 }), true);
  assert.equal(isPalm({ pointerType: "mouse", width: 200, height: 200 }), false);
});

test("every tool in hand has a pointer: its picture at 48 px, hot where it works, with the crosshair behind it", () => {
  const dir = new URL("../../../public/ui-icons/cursors/", import.meta.url);
  const tools = [...new Set([...FULL, ...LITTLE])].filter((t) => t !== "move");
  for (const tool of tools) {
    const file = new URL(`${PICTURE[tool]}.png`, dir);
    assert.ok(existsSync(file), `${tool}: public/ui-icons/cursors/${PICTURE[tool]}.png`);
    const png = readFileSync(file);
    assert.equal(png.readUInt32BE(16), CURSOR_PX, `${tool}: ${CURSOR_PX} px wide`);
    assert.equal(png.readUInt32BE(20), CURSOR_PX, `${tool}: ${CURSOR_PX} px high`);
    assert.match(toolCursor(tool, "/"), new RegExp(`^url\\("/ui-icons/cursors/${PICTURE[tool]}\\.png"\\) \\d+ \\d+, crosshair$`));
  }
  for (const [tool, [x, y]] of Object.entries(CURSOR_HOTSPOT))
    assert.ok(x >= 0 && x < CURSOR_PX && y >= 0 && y < CURSOR_PX, `${tool}'s hotspot is on its image`);
  // The whole table, checked against the pictures by eye (the review of #480 rendered each with its hotspot marked): a hotspot moved is a tool that
  // paints beside where its picture points.
  assert.deepEqual(CURSOR_HOTSPOT, { dig: [6, 42], shovel: [6, 42], pick: [44, 31], crayon: [8, 41], paint: [17, 12] });
  assert.match(toolCursor("rock", "/ant-sym/"), /\) 24 24, crosshair$/, "a stamp works at its centre");
  assert.match(toolCursor("shovel", "/"), /\) 6 42, crosshair$/, "a shovel at its blade");
});
