import { test } from "node:test";
import assert from "node:assert/strict";
import { Evolution } from "../../evolution.ts";
import { Fungus, STRAINS } from "../../fungus.ts";
import { LITTER, Litter, litterAt } from "../../litter.ts";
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
