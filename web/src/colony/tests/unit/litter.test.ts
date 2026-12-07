import { test } from "node:test";
import assert from "node:assert/strict";
import { Evolution, MUTATION } from "../../evolution.ts";
import { cellKey, keyCell } from "../../hex.ts";
import { Fungus, STRAINS } from "../../fungus.ts";
import { DIGEST, digestAt, LITTER, Litter, litterAt } from "../../litter.ts";
import { generateWorld, OPEN, ROCK, rockAt, type WorldMap } from "../../world.ts";

// Litter (docs/energy.md §7, PRD §93, ja-a2no.10): the mass a cell's litter can give a hypha lying on it, drawn down once.

const cells = (map: WorldMap, n: number): [number, number][] => {
  const out: [number, number][] = [];
  for (let y = 10; y < map.size.h && out.length < n; y++)
    for (let x = map.x0 + 10; x < map.x0 + map.size.w && out.length < n; x++) if (rockAt(map, x, y) === OPEN) out.push([x, y]);
  return out;
};

test("litter is a pure hash: the same on every look, none on rock, patches rich and the ground between poor", () => {
  const map = generateWorld(3);
  let rich = 0,
    poor = 0,
    open = 0;
  for (let y = 0; y < map.size.h; y++)
    for (let x = map.x0; x < map.x0 + map.size.w; x++) {
      const v = litterAt(map, x, y, null);
      assert.equal(v, litterAt(map, x, y, null));
      if (rockAt(map, x, y) === ROCK) assert.equal(v, 0, "none on rock");
      else {
        open++;
        if (v === LITTER.poor) poor++;
        else {
          rich++;
          assert.ok(v >= LITTER.rich * 0.5 && v <= LITTER.rich * 1.5, `a rich cell holds ${v}`);
        }
      }
    }
  assert.ok(rich > 0 && poor > rich, `rich ${rich}, poor ${poor} of ${open}`);
  assert.ok(rich / open < 0.4, "rich ground is the minority");
});

test("the landing disc holds LITTER.landing a cell, and only within its radius", () => {
  const map = generateWorld(3);
  const [land] = cells(map, 1) as [[number, number]];
  const at = (dx: number): [number, number] => [land[0] + dx, land[1]];
  const inside = at(LITTER.landingRadius);
  if (rockAt(map, inside[0], inside[1]) !== ROCK) assert.equal(litterAt(map, inside[0], inside[1], land), LITTER.landing);
  const outside = at(LITTER.landingRadius + 1);
  assert.notEqual(litterAt(map, outside[0], outside[1], land), LITTER.landing);
});

test("a hypha cell draws its litter at LITTER.rate and no more than the cell holds; a cell is drawn down once", () => {
  const map = generateWorld(3);
  const [cell] = cells(map, 1) as [[number, number]];
  const l = new Litter();
  const held = litterAt(map, cell[0], cell[1], null);
  const first = l.draw(map, [cell], null, 1);
  assert.ok(Math.abs(first - Math.min(held, LITTER.rate)) < 1e-12);
  let total = first;
  for (let k = 0; k < 100000 && total < held - 1e-9; k++) total += l.draw(map, [cell], null, 10);
  assert.ok(Math.abs(total - held) < 1e-9, `drew ${total} of ${held}`);
  assert.equal(l.draw(map, [cell], null, 10), 0, "nothing left");
  const back = Litter.load(JSON.parse(JSON.stringify(l.save())));
  assert.deepEqual([...back.taken], [...l.taken]);
});

test("forage adds mass, growth and ground, and is counted in the ledger", () => {
  const e = new Evolution(0);
  const [m, g, gr] = [e.mass, e.growth, e.ground];
  e.forage(7);
  assert.equal(e.mass, m + 7);
  assert.equal(e.growth, g + 7);
  assert.equal(e.ground, gr + 7);
  assert.equal(e.ledger.litter, 7);
});

const BLOOM = STRAINS.findIndex((s) => s.id === "bloom");
const grown = (params: { hungry: boolean; litter: boolean }, seconds = 60): Fungus => {
  const map = generateWorld(3);
  const f = new Fungus(map, { hyphae: true, ...params });
  f.evolve(BLOOM);
  const [land] = cells(map, 1) as [[number, number]];
  f.root(land[0], land[1], 2, 0);
  f.paint([], land[0], land[1], 0.5, 4, 0, BLOOM, 0);
  for (let k = 0; k < seconds * 30; k++) f.stepLayers([], [[]], 1 / 30);
  return f;
};

test("a hungry fungus on litter lives on the ground: the free term pays only the start reserve and the litter feeds the body", () => {
  const on = grown({ hungry: true, litter: true });
  const e = on.evolution!;
  assert.equal(e.litter, true);
  assert.ok(e.ledger.litter > 0, `it drew ${e.ledger.litter} from the ground`);
  assert.ok(e.ledger.free <= LITTER.start + 1e-9, `the free term pays no more than the start reserve: ${e.ledger.free}`);
  assert.ok(e.ledger.free > 0, "the Fungus hands the start reserve to its evolution (litterStart)");
  assert.equal((on.saveState().evolution as { litter?: boolean }).litter, true);
  const reserve = grown({ hungry: true, litter: false }).evolution!;
  assert.equal(reserve.litter, false);
  assert.equal(reserve.ledger.litter, 0);
  assert.ok(reserve.ledger.free > 0, "without litter a hungry fungus lives on its reserve");
  const plain = grown({ hungry: false, litter: true }).evolution!;
  assert.equal(plain.litter, false, "litter without hungry does nothing");
  assert.equal(plain.ledger.litter, 0);
});

test("litter state saves and loads, and a game without litter saves no litter key", () => {
  const on = grown({ hungry: true, litter: true });
  const s = JSON.parse(JSON.stringify(on.saveState()));
  assert.ok(Array.isArray(s.litter) && s.litter.length > 0);
  const map = generateWorld(3);
  const g = new Fungus(map, { hyphae: true, hungry: true, litter: true });
  g.evolve(BLOOM);
  g.loadState(s);
  assert.deepEqual(g.saveState().litter, on.saveState().litter);
  assert.ok(!("litter" in grown({ hungry: true, litter: false }).saveState()));
  assert.ok(!("litter" in grown({ hungry: false, litter: false }).saveState()));
});

test("a fungus that keeps the web draws the floor from poor ground as it grows (Fungus.step's draw; review of #518, N3)", () => {
  // Poor cells off the landing disc a hypha drew from: with the web each can give up to digestAt(2); without it, LITTER.poor.
  const drawnPoor = (web: boolean): number[] => {
    const map = generateWorld(3);
    const f = new Fungus(map, { hyphae: true, hungry: true, litter: true });
    f.evolve(BLOOM);
    const e = f.evolution!;
    if (web) {
      e.growth = 2e7;
      e.ground = 1e7;
      assert.ok(e.buy("mycelium") && e.buy("mycelium"));
    }
    const [land] = cells(map, 1) as [[number, number]];
    f.root(land[0], land[1], 2, 0);
    f.paint([], land[0], land[1], 0.5, 4, 0, BLOOM, 0);
    for (let k = 0; k < 60 * 30; k++) f.stepLayers([], [[]], 1 / 30);
    const far = (x: number, y: number) => Math.max(Math.abs(x - land[0]), Math.abs(y - land[1])) > LITTER.landingRadius + 2;
    return ((f.saveState().litter ?? []) as [number, number][])
      .filter(([k]) => {
        const [x, y] = keyCell(k);
        return far(x, y) && litterAt(map, x, y, null) === LITTER.poor;
      })
      .map(([, v]) => v);
  };
  const off = drawnPoor(false);
  assert.ok(
    off.every((v) => v <= LITTER.poor + 1e-9),
    `without the web a poor cell gives at most ${LITTER.poor}`,
  );
  const on = drawnPoor(true);
  assert.ok(
    on.some((v) => v > LITTER.poor + 1e-9),
    `with the web some poor cell gives more than ${LITTER.poor}: ${on.length} drawn`,
  );
  assert.ok(
    on.every((v) => v <= digestAt(2) + 1e-9),
    `never more than the floor ${digestAt(2)}`,
  );
});

// Review of #508, S2: the paths the first tests did not hold.

const richCell = (map: WorldMap): [number, number] => {
  for (let y = 10; y < map.size.h; y++)
    for (let x = map.x0 + 10; x < map.x0 + map.size.w; x++) if (litterAt(map, x, y, null) > LITTER.rate * 4) return [x, y];
  throw new Error("no rich cell");
};

test("on a rich cell the rate binds: a second draws LITTER.rate, not the cell", () => {
  const map = generateWorld(3);
  const cell = richCell(map);
  const l = new Litter();
  assert.ok(Math.abs(l.draw(map, [cell], null, 1) - LITTER.rate) < 1e-12, "one second draws the rate");
  assert.ok(Math.abs(l.draw(map, [cell], null, 2) - 2 * LITTER.rate) < 1e-12, "two seconds draw twice the rate");
  assert.ok(Math.abs((l.taken.get(cellKey(cell[0], cell[1])) ?? 0) - 3 * LITTER.rate) < 1e-12);
});

test("the start reserve caps the free term of a hungry fungus on litter at litterStart, not at the 4a reserve", () => {
  const e = new Evolution(0);
  e.hungry = true;
  e.litter = true;
  e.litterStart = LITTER.start;
  e.patches = 10;
  e.mass = 4;
  for (let k = 0; k < 4000; k++) e.grow(0.5);
  assert.ok(Math.abs(e.ledger.free - LITTER.start) < 1e-6, `the free term paid ${e.ledger.free}, the start reserve is ${LITTER.start}`);
  const lone = new Evolution(0); // litter without hungry is not a mode: it grows as a plain fungus, bounded by its capacity
  lone.litter = true;
  lone.litterStart = LITTER.start;
  lone.patches = 10;
  lone.mass = 4;
  for (let k = 0; k < 4000; k++) lone.grow(0.5);
  assert.equal(lone.reserveUsed, 0);
  assert.ok(lone.ledger.free > LITTER.start * 2, `litter without hungry is no cap: the free term paid ${lone.ledger.free}`);
});

test("through the Fungus: the landing disc feeds the body, and the draw follows the clock between rounds", () => {
  // 60 s on the landing: the hyphae lie on the disc, so the litter drawn is tens of mass, far over what poor ground gives
  // (the same game with no landing passed draws about 8; drawing with one tick's dt about 1.5: review of #508).
  const e = grown({ hungry: true, litter: true }).evolution!;
  assert.ok(e.ledger.litter > 25, `drew ${e.ledger.litter} in 60 s on the landing disc`);
  assert.ok(e.ledger.litter < 121 * LITTER.landing + 5, "no more than the disc and a little poor ground hold"); // Early on no cell is empty yet, so the rate is the bound: in t seconds a hypha cell draws at most LITTER.rate × t
  // (a clock that is never reset would draw the seconds over again each round).
  const early = grown({ hungry: true, litter: true }, 6);
  const n = early.hyphaeOn(0)!.parent.size;
  assert.ok(early.evolution!.ledger.litter > 0);
  assert.ok(
    early.evolution!.ledger.litter <= LITTER.rate * 6 * n + 1e-9,
    `in 6 s ${n} cells drew ${early.evolution!.ledger.litter}, over the rate's ${LITTER.rate * 6 * n}`,
  );
});

const play = (f: Fungus, seconds: number): void => {
  for (let k = 0; k < seconds * 30; k++) f.stepLayers([], [[]], 1 / 30);
};

for (const at of [0.5, 1.9, 21])
  test(`a game saved at ${at} s and loaded plays on exactly as the one that was not (the litter and its clock)`, () => {
    const map = generateWorld(3);
    const make = (): Fungus => {
      const f = new Fungus(map, { hyphae: true, hungry: true, litter: true });
      f.evolve(BLOOM);
      return f;
    };
    const a = make();
    const [land] = cells(map, 1) as [[number, number]];
    a.root(land[0], land[1], 2, 0);
    a.paint([], land[0], land[1], 0.5, 4, 0, BLOOM, 0);
    for (let k = 0; k < Math.round(at * 30); k++) a.stepLayers([], [[]], 1 / 30);
    const b = make();
    b.loadState(JSON.parse(JSON.stringify(a.saveState())));
    play(a, 30);
    play(b, 30);
    assert.deepEqual(JSON.parse(JSON.stringify(b.saveState())), JSON.parse(JSON.stringify(a.saveState())));
  });

test("litterLeft is what the renderer shows: the ground's litter less what the hyphae took; none when not hungry, without litter, or on rock (review of #512, S4)", () => {
  const map = generateWorld(3);
  const [land] = cells(map, 1) as [[number, number]];
  const make = (params: { hungry: boolean; litter: boolean }): Fungus => {
    const f = new Fungus(map, { hyphae: true, ...params });
    f.evolve(BLOOM);
    f.root(land[0], land[1], 2, 0);
    f.paint([], land[0], land[1], 0.5, 4, 0, BLOOM, 0);
    return f;
  };
  const f = make({ hungry: true, litter: true });
  // Before anything is drawn: the pure hash, with the landing's disc round the root.
  assert.equal(f.litterLeft(land[0], land[1]), LITTER.landing);
  for (let y = 0; y < map.size.h; y += 3)
    for (let x = map.x0; x < map.x0 + map.size.w; x += 3) assert.equal(f.litterLeft(x, y), litterAt(map, x, y, land), `at ${x}, ${y}`);
  let rock: [number, number] | null = null;
  for (let y = 0; y < map.size.h && !rock; y++)
    for (let x = map.x0; x < map.x0 + map.size.w && !rock; x++) if (rockAt(map, x, y) === ROCK) rock = [x, y];
  assert.equal(f.litterLeft(...(rock as [number, number])), 0);
  // After a minute the cells its hyphae lay on hold less, by what was taken, and never less than nothing.
  for (let k = 0; k < 60 * 30; k++) f.stepLayers([], [[]], 1 / 30);
  const taken = new Map(f.saveState().litter as [number, number][]);
  assert.ok(taken.size > 0);
  let less = 0;
  for (const key of f.hyphaeOn(0)!.parent.keys()) {
    const [x, y] = keyCell(key);
    const held = litterAt(map, x, y, land);
    const left = f.litterLeft(x, y);
    assert.ok(left >= 0);
    assert.ok(Math.abs(left - Math.max(0, held - (taken.get(cellKey(x, y)) ?? 0))) < 1e-12);
    if (left < held) less++;
  }
  assert.ok(less > 0, "no cell under a hypha holds less than the ground gave it");
  for (const params of [
    { hungry: false, litter: false },
    { hungry: true, litter: false },
    { hungry: false, litter: true },
  ])
    assert.equal(make(params).litterLeft(land[0], land[1]), 0, JSON.stringify(params));
});

test("the panel's mutation rate counts what the pools earn: a hungry fungus's growth at its share, a plain one's at MUTATION (reviews of #438 N2 and #512 N1)", () => {
  const map = generateWorld(3);
  const [land] = cells(map, 1) as [[number, number]];
  for (const params of [
    { hungry: true, litter: true },
    { hungry: false, litter: false },
  ]) {
    const f = new Fungus(map, { hyphae: true, ...params });
    f.evolve(BLOOM);
    f.root(land[0], land[1], 2, 0);
    f.paint([], land[0], land[1], 0.5, 4, 0, BLOOM, 0);
    const e = f.evolution!;
    let paced = 0;
    const pace = e.pace.bind(e);
    e.pace = (made: number, dt: number) => {
      paced += made;
      pace(made, dt);
    };
    const [earned, growth] = [e.earned, e.growth];
    for (let k = 0; k < 60 * 30; k++) f.stepLayers([], [[]], 1 / 30);
    assert.ok(e.growth > growth && e.rate > 0, "it grew");
    // `pace` turns what it is given into mutations at MUTATION; the pools earned e.earned.
    assert.ok(
      Math.abs(MUTATION * paced - (e.earned - earned)) < 1e-6 * e.earned,
      `${JSON.stringify(params)}: paced ${MUTATION * paced}, earned ${e.earned - earned}`,
    );
    // The share is not MUTATION, so the growth alone (what the rate read before) is a different number.
    if (params.hungry) assert.ok(Math.abs(paced - (e.growth - growth)) > 0.1 * paced, `paced ${paced}, grew ${e.growth - growth}`);
  }
});

test("DIGEST: a Mycelium level raises the least litter a non-rock cell gives, never on rock, never over a richer cell; level 0 is the ground as it was (ja-a2no.13)", () => {
  const map = generateWorld(3);
  assert.equal(digestAt(0), 0);
  assert.deepEqual([1, 2].map(digestAt), [...DIGEST.slice(1)]);
  assert.equal(digestAt(9), DIGEST[DIGEST.length - 1]);
  for (let y = 0; y < map.size.h; y += 2)
    for (let x = map.x0; x < map.x0 + map.size.w; x += 2) {
      const bare = litterAt(map, x, y, null);
      assert.equal(litterAt(map, x, y, null, 0), bare);
      const web = litterAt(map, x, y, null, digestAt(2));
      if (rockAt(map, x, y) === ROCK) assert.equal(web, 0);
      else assert.equal(web, Math.max(bare, digestAt(2)));
    }
  // A hypha on poor ground draws up to the floor, and no more.
  let poor: [number, number] | null = null;
  for (let y = 10; y < map.size.h && !poor; y++)
    for (let x = map.x0 + 10; x < map.x0 + map.size.w && !poor; x++) if (litterAt(map, x, y, null) === LITTER.poor) poor = [x, y];
  const l = new Litter();
  let got = 0;
  for (let k = 0; k < 100; k++) got += l.draw(map, [poor!], null, 1, digestAt(1));
  assert.ok(Math.abs(got - digestAt(1)) < 1e-9, `drew ${got}`);
});

test("litterFloor follows the Mycelium level, and only for a hungry fungus on litter", () => {
  const map = generateWorld(3);
  const f = new Fungus(map, { hyphae: true, hungry: true, litter: true });
  f.evolve(BLOOM);
  const e = f.evolution!;
  e.growth = 2e7;
  e.ground = 1e7;
  assert.equal(f.litterFloor(), 0);
  for (const level of [1, 2]) {
    assert.ok(e.buy("mycelium"));
    assert.equal(f.litterFloor(), digestAt(level));
  }
  for (const off of [
    { hungry: false, litter: false },
    { hungry: true, litter: false },
  ]) {
    const plain = new Fungus(map, { hyphae: true, ...off });
    plain.evolve(BLOOM);
    plain.evolution!.growth = 2e7;
    plain.evolution!.ground = 1e7;
    assert.ok(plain.evolution!.buy("mycelium"));
    assert.equal(plain.litterFloor(), 0, JSON.stringify(off));
  }
});

test("a fungus's litterLeft on poor ground is the floor of its Mycelium level (review of #518, N3)", () => {
  const map = generateWorld(3);
  const f = new Fungus(map, { hyphae: true, hungry: true, litter: true });
  f.evolve(BLOOM);
  const e = f.evolution!;
  e.growth = 2e7;
  e.ground = 1e7;
  // a poor cell far from any landing, untouched by hyphae
  let poor: [number, number] | null = null;
  for (let y = 10; y < map.size.h && !poor; y++)
    for (let x = map.x0 + 10; x < map.x0 + map.size.w && !poor; x++)
      if (litterAt(map, x, y, null) === LITTER.poor && f.litterLeft(x, y) === LITTER.poor) poor = [x, y];
  assert.ok(poor);
  for (const level of [1, 2]) {
    assert.ok(e.buy("mycelium"));
    assert.equal(f.litterLeft(...poor), digestAt(level));
  }
});
