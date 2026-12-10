import { readFileSync } from "node:fs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { centreX, centreY, CURTAIN, INFECTED, MODES, PLANE } from "../../colony/index.ts";
import {
  ALL_KEY,
  codexNumbers,
  cues,
  GuideNotices,
  guideNotice,
  MUTATION_AFTER,
  MUTATION_ALONE,
  hostEntryFirst,
  MutationNotice,
  listed,
  loadAll,
  loadSeen,
  newlyOpen,
  saveAll,
  saveSeen,
  SEEN_KEY,
  UNITY_SEEN,
  UNLOCK,
} from "../codex.ts";
import { GUIDE } from "../guide.ts";
import { buildGame } from "../useColony.ts";

// The Codex (PRD §69.4): guide entries open as the game first shows what each is about, through the fungus's hosts.

const calm = { deaths: 0, unityGap: 1, mutations: 0 };

test("every guide entry has its cue and a hint, and every row names a guide entry", () => {
  for (const e of GUIDE) {
    const u = UNLOCK[e.id];
    assert.ok(u, `${e.id}: add its row to UNLOCK (which cue opens it, and the hint its locked card says)`);
    assert.ok(u.hint.length > 0, e.id);
  }
  const ids = new Set(GUIDE.map((e) => e.id));
  for (const id of Object.keys(UNLOCK)) assert.ok(ids.has(id), `UNLOCK names ${id}, which the guide has not`);
});

test("newlyOpen: the entries the cues open that were not seen, in order; an entry with no row opens at the start", () => {
  const ids = ["fungus", "jobs", "food-trail", "alarm", "made-up"];
  assert.deepEqual(newlyOpen(ids, new Set(), new Set(["start"])), ["fungus", "made-up"]);
  assert.deepEqual(newlyOpen(ids, new Set(["fungus", "made-up"]), new Set(["start", "host", "alarm"])), ["jobs", "alarm"]);
  assert.deepEqual(newlyOpen(ids, new Set(ids), new Set(["start", "host", "hostCarrying", "alarm"])), [], "seen stays seen");
});

test("the game's numbers: a death, the odours drawing together, a mutation to keep", () => {
  const g = buildGame({ species: "generic", seed: 3, antCount: 30, rival: true, generation: 0 });
  assert.deepEqual([...cues(g.colonies, calm)], ["start"], "a new game: no host, nothing else");
  assert.ok(cues(g.colonies, { ...calm, deaths: 1 }).has("death"));
  // A queen her own nurses have bitten (PRD §97, ja-gb3t.8).
  const q = g.colonies[0]!.queen!;
  q.harm = 0.1;
  assert.ok(cues(g.colonies, calm).has("queenBitten"), "a bitten queen opens her entry");
  q.harm = 0;
  assert.ok(cues(g.colonies, { ...calm, unityGap: UNITY_SEEN }).has("unity"));
  assert.ok(!cues(g.colonies, { ...calm, unityGap: UNITY_SEEN + 0.01 }).has("unity"));
  assert.ok(cues(g.colonies, { ...calm, mutations: 1 }).has("mutation"));
  assert.ok(!cues(g.colonies, calm).has("commit"), "Commit not kept: its entry stays shut");
  assert.ok(cues(g.colonies, { ...calm, commit: true }).has("commit"), "Commit kept opens its entry");
  assert.ok(!cues(g.colonies, calm).has("fever"), "Fever not kept: its entry stays shut");
  assert.ok(cues(g.colonies, { ...calm, fever: true }).has("fever"), "Fever kept opens its entry");
  assert.deepEqual(
    newlyOpen(["fever"], new Set(), cues(g.colonies, { ...calm, fever: true })),
    ["fever"],
    "and it is Fever's own cue that opens it",
  );
});

test("a host's cues: where it is, what it carries, what it does, the alarm where it stands", () => {
  const g = buildGame({ species: "generic", seed: 3, antCount: 30, rival: true, generation: 0 });
  const c = g.colonies[1]!;
  const i = c.alive.indexOf(1);
  // An ant that is not a host shows nothing, whatever it does.
  c.carrying[i] = 1;
  assert.ok(!cues(g.colonies, calm).has("hostCarrying"));
  c.load[i] = INFECTED;
  const below = cues(g.colonies, calm);
  assert.equal(c.layer[i], CURTAIN, "ants start underground");
  for (const k of ["host", "hostCarrying", "hostBelow"] as const) assert.ok(below.has(k), k);
  for (const k of ["hostOut", "hostFighting", "hostTired", "alarm"] as const) assert.ok(!below.has(k), k);

  const h = c.holeCells[1]!;
  c.putAnt(i, PLANE, centreX(h.px + 3, h.py), centreY(h.py));
  c.carrying[i] = 0;
  c.mode[i] = MODES.indexOf("fight");
  assert.ok(!cues(g.colonies, calm).has("hostFighting"), "the policy's fight mode is not a fight (review of #206, S1)");
  c.foes[i] = 1; // strangers met (battle.ts)
  c.tired[i] = 1;
  const out = cues(g.colonies, calm);
  for (const k of ["hostOut", "hostFighting", "hostTired"] as const) assert.ok(out.has(k), k);
  assert.ok(!out.has("hostBelow") && !out.has("hostCarrying"));
  // Alarm where the host stands, from either colony, past what the field shows.
  const other = g.colonies[0]!.layers[PLANE]!.ph.fields.alarm;
  other.set(c.cellX[i]!, c.cellY[i]!, 0.17);
  assert.ok(!cues(g.colonies, calm).has("alarm"), "under the field's threshold (0.18): not shown, not seen");
  other.set(c.cellX[i]!, c.cellY[i]!, 0.5);
  assert.ok(cues(g.colonies, calm).has("alarm"));
  other.set(c.cellX[i]!, c.cellY[i]!, 0);

  // A dead host shows nothing: a dead slot keeps its load (review of #206, S2).
  c.alive[i] = 0;
  assert.deepEqual([...cues(g.colonies, calm)], ["start"]);
});

test("below, the alarm is the curtain's at the host's cell, not the plane's (review of #206, S2)", () => {
  const g = buildGame({ species: "generic", seed: 3, antCount: 30, rival: true, generation: 0 });
  const c = g.colonies[0]!;
  const i = c.alive.indexOf(1);
  c.load[i] = INFECTED;
  assert.equal(c.layer[i], CURTAIN);
  const [x, y] = [c.cellX[i]!, c.cellY[i]!];
  g.colonies[1]!.layers[PLANE]!.ph.fields.alarm.set(x, y, 5);
  assert.ok(!cues(g.colonies, calm).has("alarm"), "alarm on the plane at the same cell numbers: not where the host is");
  g.colonies[1]!.layers[CURTAIN]!.ph.fields.alarm.set(x, y, 5);
  assert.ok(cues(g.colonies, calm).has("alarm"));
});

/** A localStorage stand-in; `broken` throws on every call, as blocked storage can. */
function fakeStorage(broken = false) {
  const m = new Map<string, string>();
  const fail = () => {
    throw new Error("blocked");
  };
  return {
    getItem: (k: string) => (broken ? fail() : (m.get(k) ?? null)),
    setItem: (k: string, v: string) => (broken ? fail() : void m.set(k, v)),
    removeItem: (k: string) => (broken ? fail() : void m.delete(k)),
    m,
  };
}

test("what is seen, and the show-all switch, outlive the page; missing, blocked or bad storage starts empty", () => {
  const st = fakeStorage();
  saveSeen(() => st, new Set(["jobs", "alarm"]));
  assert.deepEqual([...loadSeen(() => st)].sort(), ["alarm", "jobs"]);
  assert.equal(
    loadAll(() => st),
    false,
  );
  saveAll(() => st, true);
  assert.equal(st.m.get(ALL_KEY), "1");
  assert.equal(
    loadAll(() => st),
    true,
  );
  saveAll(() => st, false);
  assert.equal(st.m.has(ALL_KEY), false);

  st.m.set(SEEN_KEY, "{not json");
  assert.deepEqual([...loadSeen(() => st)], []);
  st.m.set(SEEN_KEY, JSON.stringify(["jobs", 7, null]));
  assert.deepEqual([...loadSeen(() => st)], ["jobs"], "only names are kept");

  const broken = fakeStorage(true);
  assert.deepEqual([...loadSeen(() => broken)], []);
  assert.equal(
    loadAll(() => broken),
    false,
  );
  assert.doesNotThrow(() => saveSeen(() => broken, new Set(["x"])));
  assert.doesNotThrow(() => saveAll(() => broken, true));
  assert.deepEqual([...loadSeen(() => null)], []);
});

test("one notice names what opened together", () => {
  assert.equal(listed(["Home trail"]), "Home trail");
  assert.equal(listed(["Home trail", "Choosing a branch"]), "Home trail and Choosing a branch");
  assert.equal(listed(["a", "b", "c"]), "a, b and c");
  assert.equal(listed([]), "");
});

test("the game's numbers from the page's stats: the odours' gap only while two colonies stand (review of #206, N4, N9)", () => {
  const side = (population: number, losses = 0) => ({ population, losses });
  assert.deepEqual(codexNumbers(null), { deaths: 0, unityGap: 1, mutations: 0 }, "before the first stats");
  const st = { sides: [side(40, 2), side(30, 1)], unity: { gap: 0.4 }, evolution: { mutations: 3 } };
  assert.deepEqual(codexNumbers(st), { deaths: 3, unityGap: 0.4, mutations: 3 });
  // A wipe-out: Game.unity's gap is 0 once fewer than two stand; that is not the odours drawing together.
  assert.equal(codexNumbers({ ...st, sides: [side(40), side(0, 30)], unity: { gap: 0 } }).unityGap, 1);
  assert.equal(codexNumbers({ ...st, sides: [side(40), side(0), side(12)] }).unityGap, 0.4, "a third colony still standing: two stand");
  assert.equal(codexNumbers({ ...st, evolution: null }).mutations, 0);
});

test("the unity cue scales with the odour space: the gap starts at sqrt(axes), and 0.9 of that, not 0.9, is drawing together (ja-zg1u.8)", () => {
  const g = buildGame({ species: "generic", seed: 3, antCount: 30, rival: true, generation: 0 });
  const K4 = { deaths: 0, mutations: 0, span: 2 };
  assert.ok(!cues(g.colonies, { ...K4, unityGap: 2 }).has("unity"), "the start: the gap is the span");
  assert.ok(!cues(g.colonies, { ...K4, unityGap: 1.81 }).has("unity"));
  assert.ok(cues(g.colonies, { ...K4, unityGap: 1.8 }).has("unity"), "0.9 of 2");
  // At the old reading (1 at the start, 0.9 to fire) a four-axis game's gap of 1.5 was already 'drawing together': 1.9 is not now.
  assert.ok(!cues(g.colonies, { ...K4, unityGap: 1.9 }).has("unity"));
  // One axis, with or without a span: as it was.
  assert.ok(cues(g.colonies, { deaths: 0, mutations: 0, unityGap: 0.9, span: 1 }).has("unity"));
  assert.ok(!cues(g.colonies, { deaths: 0, mutations: 0, unityGap: 0.91, span: 1 }).has("unity"));
  assert.ok(cues(g.colonies, { ...calm, unityGap: UNITY_SEEN }).has("unity"));
  assert.ok(!cues(g.colonies, { ...calm, unityGap: UNITY_SEEN + 0.01 }).has("unity"));
});

test("the Codex's numbers from the stats carry the span, and a lone colony's gap reads as the span (no cue), not 1", () => {
  const side = (population: number, losses = 0) => ({ population, losses });
  const st = { sides: [side(40), side(0, 30)], unity: { gap: 0 }, evolution: null };
  assert.deepEqual(codexNumbers(null, 2), { deaths: 0, unityGap: 2, mutations: 0, span: 2 });
  assert.equal(codexNumbers(st, 2).unityGap, 2, "a wipe-out is not the odours drawing together at four axes either");
  assert.deepEqual(codexNumbers(st), { deaths: 30, unityGap: 1, mutations: 0 }, "one axis: no span key, as before");
});

test("the field guide's notice names up to three entries, else two and a count (PRD §94, ja-77si.4)", () => {
  assert.equal(guideNotice(["A"]), "New in the field guide: A. The Codex has it.");
  assert.equal(guideNotice(["A", "B", "C"]), "New in the field guide: A, B and C. The Codex has it.");
  assert.equal(guideNotice(["A", "B", "C", "D", "E"]), "New in the field guide: A, B and 3 more. The Codex has it.");
});

test("GuideNotices tells the first batch at once, then holds what opens for 30 s of game time and tells it as one", () => {
  const n = new GuideNotices();
  assert.equal(n.take(5), null, "nothing held, nothing to tell");
  n.add(["Jobs by age"]);
  assert.equal(n.take(5), "New in the field guide: Jobs by age. The Codex has it.", "the first one is not made to wait");
  n.add(["Food trail"]);
  assert.equal(n.take(20), null, "15 s on: held");
  n.add(["Home trail", "The way home"]);
  assert.equal(n.take(34), null, "29 s after the last: still held");
  assert.equal(
    n.take(35),
    "New in the field guide: Food trail, Home trail and The way home. The Codex has it.",
    "30 s on: one notice for the three",
  );
  assert.equal(n.take(100), null, "and nothing again");
});

test("the page holds the guide's notices and the mutation notice until a host is in (the lines the pure tests cannot reach; PRD §94)", () => {
  const watch = readFileSync(new URL("../useCodex.ts", import.meta.url), "utf8");
  assert.match(watch, /const hosted = hasHost\(now\.current\(\)\);/);
  assert.match(watch, /fever: game\.feverKept/, "the page tells the Codex when Fever is kept");
  assert.match(watch, /const text = notices\.take\(game\.time, hosted\);/);
  assert.match(
    watch,
    /new GuideNotices\(\(id\) => titles\.get\(id\) \?\? id\)/,
    "and a first host's notice names the host's own entry first, by title",
  );
  const app = readFileSync(new URL("../../ColonyApp.tsx", import.meta.url), "utf8");
  assert.match(app, /mutationNotice\.current!\.step\(affordable, hosted\)/, "the mutation notice waits for the first host too");
  assert.match(app, /new MutationNotice\(affordable\)/, "and a page that mounts with some to keep says nothing for them");
});

test("hasHost: the fungus is in some ant of some colony (PRD §94)", async () => {
  const { hasHost } = await import("../statSelect.ts");
  assert.equal(hasHost(null), false);
  assert.equal(hasHost({ sides: [{ infected: 0 }, { infected: 0 }] } as never), false);
  assert.equal(hasHost({ sides: [{ infected: 0 }, { infected: 0.002 }] } as never), true, "any colony, not only the landing one");
});

test("GuideNotices tells nothing before a host is in, then the first notice at once (review of #460, S2)", () => {
  const n = new GuideNotices();
  n.add(["Chambers"]);
  assert.equal(n.take(1, false), null, "no host: held");
  assert.equal(n.take(2, false), null, "still held");
  assert.equal(n.take(3, true), "New in the field guide: Chambers. The Codex has it.", "a host: told at once, not made to wait for a gap");
});

test("MutationNotice: nothing before the host, one at the host, none while it stays affordable, again once spent and back, none for a mount that starts affordable (review of #460, S2)", () => {
  const m = new MutationNotice(false);
  assert.equal(m.step(true, false), false, "affordable but no host yet");
  assert.equal(m.step(true, true), true, "the host is in: told");
  assert.equal(m.step(true, true), false, "still affordable: not again");
  assert.equal(m.step(true, false), false, "the host leaves: not again");
  assert.equal(m.step(false, true), false, "spent");
  assert.equal(m.step(true, true), true, "affordable again with a host: told again");
  const loaded = new MutationNotice(true);
  assert.equal(loaded.step(true, true), false, "a page that starts with some to keep says nothing for them");
  assert.equal(loaded.step(false, true), false);
  assert.equal(loaded.step(true, true), true, "but the next time there are some, it does");
});

test("hostEntryFirst puts the host cue's entries first and keeps the rest in order (review of #460, N2)", () => {
  assert.deepEqual(hostEntryFirst(["chambers", "inside", "queen", "brood", "jobs"]), ["jobs", "chambers", "inside", "queen", "brood"]);
  assert.deepEqual(hostEntryFirst(["alarm"]), ["alarm"]);
});

test("GuideNotices names the host's own entry first over what was held before the host (review of #460, N6)", () => {
  const titles: Record<string, string> = {
    evolution: "The fungus's body",
    chambers: "Chambers",
    inside: "Finding the way inside",
    jobs: "Jobs by age",
  };
  const n = new GuideNotices((id) => titles[id] ?? id);
  n.add(["evolution"]); // opened at landing, before any host
  n.add(["chambers", "inside", "jobs"]); // the first host
  assert.equal(n.take(5, true), "New in the field guide: Jobs by age, The fungus's body and 2 more. The Codex has it.");
});

test("the mutation line joins the guide's news: one toast, once a host is in, held within the gap like any other (ja-77si.12)", () => {
  const n = new GuideNotices((id) => id);
  n.addMutation();
  assert.equal(n.take(0, false), null, "no host: held");
  assert.equal(n.take(1, true), MUTATION_ALONE, "alone at the host: its own line");
  n.addMutation();
  assert.equal(n.take(10, true), null, "told 9 s ago: held");
  n.add(["Chambers"]);
  assert.equal(
    n.take(31, true),
    "New in the field guide: Chambers. The Codex has it. " + MUTATION_AFTER,
    "the guide's news and the mutation line, in one toast",
  );
  assert.equal(n.take(100, true), null, "and nothing again");
  const g = new GuideNotices((id) => id);
  g.add(["Alarm"]);
  assert.equal(g.take(1, true), "New in the field guide: Alarm. The Codex has it.", "the guide's news alone has no mutation line");
});

test("the page gives one news queue to the watch and to the mutation notice (the lines the pure tests cannot reach; ja-77si.12)", () => {
  const app = readFileSync(new URL("../../ColonyApp.tsx", import.meta.url), "utf8");
  assert.match(app, /useCodexWatch\(game, onFrame, codexStats, news\);/);
  assert.match(
    app,
    /if \(mutationNotice\.current!\.step\(affordable, hosted\)\) news\.addMutation\(\);/,
    "the mutation notice no longer floats a toast of its own",
  );
  assert.doesNotMatch(app, /pushToast\("The fungus has mutations to keep/);
});

test("a notebook started afresh holds back the guide's entries but not the mutation line (ja-77si.13)", () => {
  const watch = readFileSync(new URL("../useCodex.ts", import.meta.url), "utf8");
  assert.match(watch, /const open = state\.held \? \[\] : newlyOpen\(/, "held: nothing opens");
  assert.doesNotMatch(watch, /EVERY_MS \|\| state\.held\) return;/, "and the frame still reaches take");
});
