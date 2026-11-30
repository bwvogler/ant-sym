import { test } from "node:test";
import assert from "node:assert/strict";
import { INFECTED, LAST_WALK, pathTo, PLANE, SITES, TAKEN, type Game } from "../../colony/index.ts";
import { cues, newlyOpen, UNLOCK } from "../codex.ts";
import { GUIDE } from "../guide.ts";
import { hostSight } from "../fog/observers.ts";
import { REACH_MARGIN } from "../fungusSight.ts";
import { homeLine, lastWalkNotice, lastWalkState, loadSite, SITE_ORDER, SITE_TEXT } from "../lastWalk.ts";
import { buildGame, GAME_STRAIN } from "../useColony.ts";

// The Last walk on the page (PRD §95, ja-xolq.1.7): the card's button, the Codex entry that opens on its first use, and a taken host
// seeing through the fog as it walks.

const DT = 1 / 30;
const calm = { deaths: 0, unityGap: 1, mutations: 0 };

function landed(): Game {
  const g = buildGame({ species: "generic", seed: 1, antCount: 60, rival: true, generation: 0 });
  g.land(0, GAME_STRAIN, { evolve: true });
  return g;
}

/** Keep Last walk and everything it needs. */
function unlock(g: Game): void {
  const e = g.fungus.evolution!;
  e.growth = 2e7;
  e.ground = 1e7;
  for (const id of pathTo(e.save().levels, "lastwalk")) assert.ok(g.fungus.upgrade(id), id);
}

/** An ant of colony 0 outside on the plane carrying the player's strain at `load`. */
function host(g: Game, load = 0.8): number {
  const c = g.colonies[0]!;
  const find = () => {
    for (let i = 0; i < c.n; i++) if (c.alive[i] && c.layer[i] === PLANE) return i;
    return -1;
  };
  let i = find();
  for (let t = 0; i < 0 && t < 60 * 30; t++) {
    g.tick(DT);
    i = find();
  }
  assert.ok(i >= 0, "no ant outside");
  c.load[i] = load;
  c.strain[i] = g.fungus.evolution!.strain;
  return i;
}

test("the button shows nothing until Last walk is kept: the player cannot see ahead", () => {
  const g = landed();
  const i = host(g);
  assert.equal(lastWalkState(g, 0, i).show, false);
  unlock(g);
  assert.equal(lastWalkState(g, 0, i).show, true);
});

test("the button: pressable for a host, disabled with the reason for a clean ant, and 'on its last walk' once taken", () => {
  const g = landed();
  unlock(g);
  const c = g.colonies[0]!;
  const i = host(g);
  const ok = lastWalkState(g, 0, i);
  assert.deepEqual(
    { ...ok, hint: "", home: null },
    { show: true, label: "Take for its last walk", why: null, disabled: false, hint: "", home: null },
  );
  assert.match(ok.hint, /takes this host/, "its tooltip says what it does");
  c.load[i] = LAST_WALK.load - 0.1;
  const weak = lastWalkState(g, 0, i);
  assert.equal(weak.disabled, true);
  assert.match(weak.why!, /enough of the fungus/);
  assert.equal(weak.hint, weak.why, "the reason is the tooltip, and a press says it in a notice (the button stays pressable)");
  c.load[i] = 0.8;
  // Asking changes nothing: the host is still takeable, and the clock was not started.
  assert.equal(c.taken[i], TAKEN.none);
  assert.equal(g.takeHost(0, i), null);
  const on = lastWalkState(g, 0, i);
  assert.deepEqual(
    { ...on, hint: "", home: null },
    { show: true, label: "On its last walk", why: null, disabled: true, hint: "", home: null },
  );
  assert.match(on.hint, /on its last walk/, "its tooltip says so, not the long description");
  // Another ant at once: refused, the wait is the reason.
  g.tick(DT);
  const j = (() => {
    for (let q = 0; q < c.n; q++) if (q !== i && c.alive[q] && c.layer[q] === PLANE && !c.taken[q]) return q;
    return -1;
  })();
  if (j >= 0) {
    c.load[j] = 0.9;
    c.strain[j] = g.fungus.evolution!.strain;
    const wait = lastWalkState(g, 0, j);
    assert.equal(wait.disabled, true);
    assert.match(wait.why!, /a moment ago/);
  }
});

test("the notice after a press says what happened, or why not", () => {
  assert.equal(lastWalkNotice(7, null).kind, "good");
  assert.match(lastWalkNotice(7, null).text, /Ant #7 is on its last walk/);
  assert.deepEqual(lastWalkNotice(7, "that host is underground: the walk is outside"), {
    text: "Ant #7 can't be taken: that host is underground: the walk is outside.",
    kind: "info",
  });
});

test("the Codex: Last walk is in the guide, opens on the first host taken, and not before", () => {
  assert.ok(
    GUIDE.some((e) => e.id === "last-walk"),
    "the entry exists",
  );
  assert.equal(UNLOCK["last-walk"]!.cue, "lastWalk");
  const g = landed();
  unlock(g);
  const i = host(g);
  assert.equal(cues(g.colonies, calm).has("lastWalk"), false, "a host that is not taken opens nothing");
  assert.deepEqual(newlyOpen(["last-walk"], new Set(), cues(g.colonies, calm)), []);
  assert.equal(g.takeHost(0, i), null);
  assert.equal(cues(g.colonies, calm).has("lastWalk"), true);
  assert.deepEqual(newlyOpen(["last-walk"], new Set(), cues(g.colonies, calm)), ["last-walk"]);
  assert.deepEqual(newlyOpen(["last-walk"], new Set(["last-walk"]), cues(g.colonies, calm)), [], "seen stays seen");
});

test("a taken host is an observer the whole walk: the player sees where it goes, through the fog", () => {
  const g = landed();
  const c = g.colonies[0]!;
  const i = host(g);
  assert.equal(g.takeHost(0, i, { force: true }), null);
  const total = LAST_WALK.loosen + LAST_WALK.walk + LAST_WALK.hold;
  let steps = 0;
  let last: { x: number; y: number } | null = null;
  for (let t = 0; t < (total + 1) / DT && c.alive[i]; t++) {
    g.tick(DT);
    if (!c.alive[i]) break;
    assert.ok(c.load[i]! >= INFECTED, "a taken host still carries the fungus");
    let seenAt = false;
    hostSight(g.colonies, REACH_MARGIN, (l, x, y) => {
      if (l === c.layer[i] && x === c.x[i] && y === c.y[i]) seenAt = true;
    });
    assert.ok(seenAt, `step ${t}: the taken host is not an observer`);
    last = { x: c.x[i]!, y: c.y[i]! };
    steps++;
  }
  assert.ok(steps > total * 20, "it was watched for most of its walk");
  assert.ok(last, "it was seen up to its end");
});

test("the places the card offers: every site has its words, each listed once, and the default is a trail", () => {
  assert.deepEqual([...SITE_ORDER].sort(), [...SITES].sort(), "the card lists every site the game has, once");
  for (const site of SITES) {
    assert.ok(SITE_TEXT[site].label.length > 0 && SITE_TEXT[site].hint.length > 0, `${site} has its label and its hint`);
  }
  assert.equal(loadSite(), "trail", "nothing kept (no browser storage here): to a trail");
  assert.match(lastWalkNotice(3, null, "rock").text, /to rock/, "the notice names the place it was sent to");
  assert.match(lastWalkNotice(3, null, "away").text, /away from trails/);
});

test("the card says how far a host is from its own nest, and whether it is the farthest host outside (PRD §95.7, Assay C)", () => {
  const g = landed();
  unlock(g);
  const c = g.colonies[0]!;
  const nest = c.layers[PLANE]!.nest;
  const i = host(g);
  // A second host outside: any other ant on the plane, given the player's strain and enough of it.
  let j = -1;
  for (let q = 0; q < c.n && j < 0; q++) if (q !== i && c.alive[q]) j = q;
  c.layer[j] = PLANE; // set outside (the line only reads it)
  assert.ok(j >= 0, "a second ant outside");
  c.load[j] = 0.8;
  c.strain[j] = g.fungus.evolution!.strain;
  // No other ant of the colony is a host that could be taken: only these two count.
  for (let q = 0; q < c.n; q++) if (q !== i && q !== j) c.load[q] = 0;
  c.x[i] = nest.x + 100;
  c.y[i] = nest.y;
  c.x[j] = nest.x;
  c.y[j] = nest.y + 60;
  assert.equal(homeLine(g, 0, i), "100 cells from its nest · the farthest of 2 hosts outside");
  assert.equal(homeLine(g, 0, j), "60 cells from its nest · 1 of 2 hosts outside are farther out");
  assert.equal(lastWalkState(g, 0, i).home, homeLine(g, 0, i), "the card's state carries it");
  // Not a host that could be taken (too little of the fungus): the distance alone, with no rank.
  c.load[j] = LAST_WALK.load - 0.1;
  assert.equal(homeLine(g, 0, j), "60 cells from its nest");
  assert.equal(
    homeLine(g, 0, i),
    "100 cells from its nest · the farthest of 1 hosts outside",
    "and it is no longer counted among the hosts that could be taken",
  );
  // Underground: no distance to say.
  c.layer[i] = 1;
  assert.equal(homeLine(g, 0, i), null);
});

test("the home line is the card's only after Last walk is kept: the player cannot see ahead", () => {
  const g = landed();
  const i = host(g);
  assert.equal(lastWalkState(g, 0, i).home, null, "before the upgrade the state is hidden and says nothing of the nest");
  unlock(g);
  assert.ok(lastWalkState(g, 0, i).home!.endsWith(" hosts outside") || lastWalkState(g, 0, i).home!.includes("cells from its nest"));
});
