import { test } from "node:test";
import assert from "node:assert/strict";
import { CURTAIN, PLANE } from "../../colony.ts";
import { STRAINS } from "../../fungus.ts";
import { DIGGING } from "../../params.ts";
import { Game, gameRng, type GameSave } from "../../game.ts";
import { centreX, centreY } from "../../hex.ts";
import { CRUST, generateOneWorld } from "../../oneWorld.ts";
import { gridsFromLiving, hashGame } from "../saveHash.ts";
import { DT, run } from "../builders.ts";

// One-world saves (U4b): each part of a save is needed. One save of one game, and one unbroken hash: take a part away or
// put a stale one in, and the load must refuse it or run on to another hash. And a save into the wrong kind of game,
// or another world, is refused.

const GARDEN = STRAINS.findIndex((s) => s.id === "garden");

/** The fork and start rates of before 2026-12-12 (PRD §103): at the default's fifth no spoil is on the plane by the save, and it needs a mound. */
const digging = { ...DIGGING, fork: 0.15, start: 0.05, startHug: 0.1 };
/** The founded colony takes the same rates (a founding takes no colony params, and a save holds none). */
const pin = (g: Game): void => g.colonies.forEach((c) => Object.assign(c.params.digging, digging));
const small = (seed = 7, w = 160): Game =>
  new Game(generateOneWorld(seed, { plane: { size: { w, h: 100 } } }), {}, gameRng(seed), [
    { antCount: 60, colony: { digging } },
    { antCount: 60, colony: { digging } },
  ]);
const copy = (s: GameSave): GameSave => JSON.parse(JSON.stringify(s)) as GameSave;

/**
 * The game every mutation starts from: seed 7's small plane, Garden landed and spores in the curtain, a stranger colony
 * founded beyond V₀ (the line grows there, so `founded` has a spot and the curtain a negative x0), run 47 s (30 s until the 2026-12-11 digging default, which digs and heaps spoil later) and on to the
 * first tick with a fight death; saved there, and its hash 5 s on. (Which death: one whose dead ant lies where a step reads
 * the grids within 5 s, or grids rebuilt from the living run on to the same hash. From U5.1's strip to the odometer law's
 * last day that was the second; with piErrorLaw 1 the game takes another path, and the first is, the second not.)
 */
function setUp(): { saved: GameSave; unbroken: string } {
  const g = small();
  g.land(0, GARDEN, { evolve: true });
  const c = g.colonies[0]!;
  const h = c.holeCells[c.params.nest]!;
  g.fungus.paint([], centreX(h.col, CRUST + 3), centreY(CRUST + 3), 2, 3, 0, GARDEN, CURTAIN);
  run(g, 2);
  const v = g.world!.line.holes[0]!;
  g.addColony({ x: centreX(v.x, v.y) - 20, y: centreY(v.y), antCount: 40, odour: 1 });
  assert.equal(g.founded[0]?.spot?.end, "start", "founded beyond V₀");
  pin(g);
  run(g, 45);
  for (let death = 0; death < 1; death++) {
    let last = g.unity().deathsPerMinute;
    for (let k = 0; k < 600; k++) {
      g.tick(DT);
      const d = g.unity().deathsPerMinute;
      if (d > last) break;
      last = d;
    }
    assert.ok(g.unity().deathsPerMinute > last, "saved on a tick with a fight death");
  }
  assert.ok((g.map.moundCells ?? 0) > 0, "the mound has begun");
  assert.ok(g.fungus.sporeCells > 0);
  assert.ok(
    g.colonies.every((k) => k.layers[PLANE]!.ph.total("home") > 0),
    "every colony has trails on the plane",
  );
  const saved = copy(g.save());
  run(g, 5);
  return { saved, unbroken: hashGame(g) };
}

const { saved, unbroken } = setUp();

/** Load s into a fresh game and run 5 s: the hash, or the error the load threw. */
function outcome(s: GameSave): { hash?: string; error?: string } {
  const g = small();
  try {
    g.load(copy(s));
  } catch (e) {
    return { error: (e as Error).message };
  }
  pin(g);
  run(g, 5);
  return { hash: hashGame(g) };
}

test("one world, the control: the save as made runs on to the unbroken hash", () => {
  assert.deepEqual(outcome(saved), { hash: unbroken });
});

const diverge: [string, (s: GameSave) => void][] = [
  ["without the colonies' other layers (the plane's trails)", (s) => s.colonies.forEach((c) => delete c.layers)],
  ["without the fungus's other maps (the curtain's spores)", (s) => delete s.fungus.layers],
  [
    "with the curtain of a world freshly grown by the same foundings",
    (s) => {
      const g = small();
      for (const f of s.founded ?? []) g.addColony(f);
      s.world!.curtain = copy(g.save()).world!.curtain;
    },
  ],
  [
    "with the grids built again from the living, saved on a tick with a fight death",
    (s) => {
      const g = small();
      g.load(copy(s));
      s.grids = gridsFromLiving(g);
    },
  ],
  ["with the mound's spoil zeroed", (s) => ((s.map as Record<string, unknown>).spoil = { $chunks: [] })],
];

for (const [what, mutate] of diverge)
  test(`one world: a save ${what} runs on to another hash`, () => {
    const s = copy(saved);
    mutate(s);
    const o = outcome(s);
    assert.ok(o.error === undefined, `loads (${o.error ?? ""})`);
    assert.notEqual(o.hash, unbroken);
  });

const refused: [string, (s: GameSave) => void, RegExp][] = [
  ["a founding without its spot", (s) => delete s.founded![0]!.spot, /needs its spot/],
  ["another line (V₀'s column moved)", (s) => (s.world!.line.s0 += 1), /another world's line/],
  ["another line (a hole moved)", (s) => (s.world!.line.holes[0]!.x += 1), /another world's line/],
];

for (const [what, mutate, why] of refused)
  test(`one world: a save with ${what} is refused`, () => {
    const s = copy(saved);
    mutate(s);
    assert.match(outcome(s).error ?? "loaded", why);
  });

test("one world: a save of another world is refused", () => {
  assert.throws(() => small(8).load(copy(saved)), /another world \(seed 7/, "another seed");
  assert.throws(() => small(7, 176).load(copy(saved)), /another world/, "another plane size");
});
