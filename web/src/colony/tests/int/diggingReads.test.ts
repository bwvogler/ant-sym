import { test } from "node:test";
import assert from "node:assert/strict";
import { DIGGING } from "../../params.ts";
import { loseFlights, nestLabGame } from "../../nestLab.ts";

// Every key of ColonyParams.digging is read from the colony's own params by the game (PRD §98, ja-ksqx.2; review of #484, S1).
// At the defaults a use site that went back to its constant is equal to the setting, so the golden masters cannot see it: only a
// swept value, or a record of what the game reads, does. This is the record: a lab game of 4 minutes (the last key, storeBelow, is
// first read after 2.5 min under the 2026-12-11 digging default, which starts fewer chambers) with the colony's `digging` wrapped to log each key read, and every key must have been read. Mutations
// checked when written: `fork`, `widen` or `receptionAbove` back on a literal, a key added to DIGGING that no use site reads,
// one of a function's two reads of a key back on a literal. (digChance's tuning argument is now required by the type.)
//
// A read is pinned as `function:n`, n the distinct source lines of that function that read the key: a line shift does not
// break it, a second read going back on a literal does. The function name is taken from the stack frame above the proxy's
// getter (`stack[2]`: line 0 is the message, 1 the getter, 2 its caller); if the harness changes the frame layout that index
// moves, and the failure says so.

test("every key of ColonyParams.digging is read from the colony's params during a game", () => {
  // Forks and tunnel starts at their rates of before 2026-12-12 (PRD §103): at a fifth, 150 ants reach only one of walkTunnel's
  // two reads of roomyDig even in 8 minutes. What is checked is where each key is read from, which the values don't change.
  // Seed 2: with followers climbing out (followClimb, PRD §103) seed 1's game no longer places a store in 4 minutes, so storeBelow went unread.
  const g = nestLabGame({ seed: 2, workers: 150, minutes: 4, colony: { digging: { ...DIGGING, fork: 0.15, start: 0.05, startHug: 0.1 } } });
  const c = g.colonies[0]!;
  // key -> function -> the source lines of it that read the key (the frame above the proxy's getter)
  const read = new Map<string, Map<string, Set<string>>>();
  c.params.digging = new Proxy(c.params.digging, {
    get(target, key, receiver) {
      if (typeof key === "string") {
        const frame = new Error().stack?.split("\n")[2] ?? "";
        const m = /at (?:async )?([\w.$]+) \(.*:(\d+):\d+\)/.exec(frame);
        assert.ok(m, `stack frame above the getter is not "at fn (file:line:col)": ${frame} (the stack index in this test moved?)`);
        const byFn = read.get(key) ?? read.set(key, new Map()).get(key)!;
        (byFn.get(m[1]!) ?? byFn.set(m[1]!, new Set()).get(m[1]!)!).add(m[2]!);
      }
      return Reflect.get(target, key, receiver);
    },
  });
  for (let t = 0; t < 4 * 60 * 30; t++) {
    g.tick(1 / 30);
    if (g.flights.length) loseFlights(g);
  }
  const unread = Object.keys(DIGGING).filter((k) => !read.has(k));
  assert.deepEqual(unread, [], "keys no use site read from the colony's own params (a literal, or the constant, still in use)");
  // The function and its read lines for each key, pinned: one use site back on a literal leaves the key read by its other sites,
  // so "every key was read" alone would miss it. A refactor that adds, drops or moves a read updates this table.
  const SITES: Record<string, string[]> = {
    floorPerAnt: ["Colony.crowded:1"],
    widen: ["hug:1", "walkTunnel:1"],
    broodPull: ["hug:1"],
    widenDepth: ["widenWay:1"],
    newChamber: ["newChamberWay:1"],
    chamberDepth: ["newChamberWay:1"],
    chamberMinDepth: ["Colony.chamberSpot:1", "newChamberWay:1"],
    chamberGap: ["Colony.chamberRoom:1"],
    chamberGapGrowth: ["Colony.chamberRoom:1"],
    chamberSpread: ["Colony.chamberRoom:1"],
    roomyDig: ["hug:1", "moveDig:2", "walkTunnel:2"],
    digAlone: ["digChance:1"],
    digCrowd: ["digChance:1"],
    fork: ["walkTunnel:1"],
    start: ["moveDig:1"],
    startHug: ["hug:1"],
    receptionAbove: ["roleFor:1"],
    storeBelow: ["roleFor:1"],
    through: ["moveDig:1", "walkTunnel:1"],
    tip: ["moveDig:1", "walkTunnel:1"],
  };

  assert.deepEqual(Object.keys(SITES).sort(), Object.keys(DIGGING).sort(), "SITES names every key of DIGGING");
  for (const [key, fns] of Object.entries(SITES)) {
    const got = [...(read.get(key) ?? [])].map(([fn, lines]) => `${fn}:${lines.size}`);
    assert.deepEqual(got.sort(), [...fns].sort(), `${key} is read by (function:lines): if a read moved on purpose, update SITES`);
  }
});
