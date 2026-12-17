import { test } from "node:test";
import assert from "node:assert/strict";
import { Game } from "../../game.ts";
import { RESPONSE_HOOKS, responseKey, responseSlot } from "../../colonyBrain.ts";
import { TOUCH_SCHEMA, type Touch } from "../../responses.ts";
import { mulberry32 } from "../../world.ts";
import { unitOf } from "../../weighted.ts";
import { smallOne } from "../builders.ts";

// The response path made once per situation (PRD §95, ja-xsqv): a hook's key and its draw's salt come from a memo by situation code
// (colonyBrain.responseSlot), and an ant's draw keeps its hash state up to the epoch (Colony.antDraw). Both must give what the strings
// gave, bit for bit: the page's games hash as before.

/** Touch situations over every field's values, drawn at random from the whole schema. */
function touches(n: number, seed: number): Touch[] {
  const rng = mulberry32(seed);
  return Array.from({ length: n }, () => ({
    ...TOUCH_SCHEMA.decode(Math.floor(rng() * TOUCH_SCHEMA.size)),
    sun: "unseen",
  })) as Touch[];
}

test("responseSlot gives responseKey's key and the salt `${hook}|${key}`, for every hook over the whole schema", () => {
  for (const hook of RESPONSE_HOOKS)
    for (const t of touches(4000, 7)) {
      const slot = responseSlot(hook, t);
      const key = responseKey(hook, t);
      assert.equal(slot.key, key, `${hook}: ${JSON.stringify(t)}`);
      assert.equal(slot.salt, `${hook}|${key}`);
      assert.equal(responseSlot(hook, { ...t }), slot, "made once: the same slot for the same situation");
    }
});

test("responseSlot: a raider's leave and a forager's are different keys (the schema follows the mode)", () => {
  const [t] = touches(1, 3);
  const raider = responseSlot("leave", { ...t!, mode: "fight", raid: "faint" });
  const forager = responseSlot("leave", { ...t!, mode: "explore", returns: "few" });
  assert.match(raider.key, /raid:faint/);
  assert.match(forager.key, /returns:few/);
});

test("responseSlot: a value outside its field's list is keyed as responseKey keys it, not as another situation", () => {
  const [t] = touches(1, 5);
  const odd = { ...t!, place: "moon" } as unknown as Touch;
  for (const hook of RESPONSE_HOOKS) {
    assert.equal(responseSlot(hook, odd).key, responseKey(hook, odd));
    assert.match(responseSlot(hook, odd).key, /moon/);
  }
});

test("schema codeOf is encode where every value is listed, and −1 where one is not", () => {
  for (const t of touches(2000, 11)) assert.equal(TOUCH_SCHEMA.codeOf(t), TOUCH_SCHEMA.encode(t));
  const [t] = touches(1, 13);
  assert.equal(TOUCH_SCHEMA.codeOf({ ...t!, mode: "nap" } as unknown as Touch), -1);
});

test("an ant's draw is the hash of `${drawSalt}|${i}|${gen}|${epoch}|${salt}`, across epochs, generations and a new salt", () => {
  const c = new Game(smallOne(1), {}, mulberry32(3), [{ antCount: 40 }]).colonies[0]!;
  const expected = (i: number, salt: string): number => {
    const part = `${c.drawSalt}|${i}|${c.gen[i]}`;
    const r = c.params.reroll;
    const epoch = r > 0 ? Math.floor(c.time / r + unitOf(part)) : 0;
    return unitOf(`${part}|${epoch}|${salt}`);
  };
  const salts = ["contact|explore|none|-|-|out|none|enemy|forage", "drop|return|food|-|-|nest|none|clear|forage|rich", "get|k"];
  const check = (what: string) => {
    for (let i = 0; i < 40; i++) for (const s of salts) assert.equal(c.antDraw(i)(s), expected(i, s), `${what}: ant ${i}, ${s}`);
  };
  check("first");
  for (let k = 0; k < 12; k++) {
    c.time += c.params.reroll / 5;
    check(`at ${c.time.toFixed(2)} s`);
  }
  c.gen[3]!++;
  c.gen[17]!++;
  check("new ants in two slots");
  c.drawSalt = 0.25;
  check("a loaded salt");
  c.params.reroll = 0;
  check("reroll 0");
});
