import { test } from "node:test";
import assert from "node:assert/strict";
import { DIGGING } from "../../params.ts";
import { loseFlights, nestLabGame } from "../../nestLab.ts";

// Every key of ColonyParams.digging is read from the colony's own params by the game (PRD §98, ja-ksqx.2; review of #484, S1).
// At the defaults a use site that went back to its constant is equal to the setting, so the golden masters cannot see it: only a
// swept value, or a record of what the game reads, does. This is the record: a lab game of four minutes with the colony's
// `digging` wrapped to log each key read, and every key must have been read. Mutations checked when written: `fork`, `widen`
// or `receptionAbove` back on a literal, `walkTunnel`'s digChance call without its tuning argument (digAlone, digCrowd), and
// a key added to DIGGING that no use site reads.

test("every key of ColonyParams.digging is read from the colony's params during a game", () => {
  const g = nestLabGame({ seed: 1, workers: 150, minutes: 4 });
  const c = g.colonies[0]!;
  // key -> the functions that read it (the frame above the proxy's getter)
  const read = new Map<string, Set<string>>();
  c.params.digging = new Proxy(c.params.digging, {
    get(target, key, receiver) {
      if (typeof key === "string") {
        const frame = new Error().stack?.split("\n")[2] ?? "";
        const fn = /at (?:async )?([\w.$]+)/.exec(frame)?.[1] ?? "?";
        (read.get(key) ?? read.set(key, new Set()).get(key)!).add(fn);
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
  // The function that reads each key, pinned: one use site back on a literal leaves the key read by its other sites, so "every key
  // was read" alone would miss it. A refactor that moves a read updates this table.
  const SITES: Record<string, string[]> = {
    floorPerAnt: ["Colony.crowded"],
    widen: ["hug", "walkTunnel"],
    broodPull: ["hug"],
    widenDepth: ["widenWay"],
    newChamber: ["newChamberWay"],
    chamberDepth: ["newChamberWay"],
    chamberMinDepth: ["Colony.chamberSpot", "newChamberWay"],
    chamberGap: ["Colony.chamberRoom"],
    chamberGapGrowth: ["Colony.chamberRoom"],
    chamberSpread: ["Colony.chamberRoom"],
    roomyDig: ["hug", "moveDig", "walkTunnel"],
    digAlone: ["digChance"],
    digCrowd: ["digChance"],
    fork: ["walkTunnel"],
    start: ["moveDig"],
    startHug: ["hug"],
    receptionAbove: ["roleFor"],
    storeBelow: ["roleFor"],
  };
  assert.deepEqual(Object.keys(SITES).sort(), Object.keys(DIGGING).sort(), "SITES names every key of DIGGING");
  for (const [key, fns] of Object.entries(SITES)) assert.deepEqual([...(read.get(key) ?? [])].sort(), [...fns].sort(), `${key} is read by`);
});
