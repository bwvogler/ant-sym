// An old forager that has put its food down follows its food trail back out (decide.ts, ja-qnx). Inside the nest that scent runs
// both ways along the carriers' routes, so it weighs the ways up more (followClimb: gravity, as an outbound explorer climbs).
// Without it, followers circled the tunnel mesh under the hole (raidStop seeds 1, 7, 9; ja-ksqx.6.42, PRD §103).
import { test } from "node:test";
import assert from "node:assert/strict";
import { Game, gameRng } from "../../game.ts";
import { CURTAIN } from "../../colony.ts";
import { walkTunnel } from "../../tunnel.ts";
import { nx as stepX, ny as stepY } from "../../hex.ts";
import { OPEN, SOIL, setRock } from "../../world.ts";
import { FOLLOW, RETURN } from "../../vocab.ts";
import { smallOne } from "../builders.ts";
import { put } from "../hexmaps.ts";

const J: [number, number] = [-27, 65];

/** One follower at a fork J, heading east (way 0, soil ahead): way 1 runs down-right, way 5 up-right, both with the same food scent. */
function fork(followClimb: number, outbound = true) {
  const g = new Game(smallOne(7), {}, gameRng(1), [{ antCount: 1, colony: { followClimb } }]);
  const c = g.colonies[0]!;
  c.bind(CURTAIN);
  c.layer[0] = CURTAIN;
  c.under[0] = 1;
  c.mode[0] = FOLLOW;
  c.carrying[0] = 0;
  c.outbound = () => outbound;
  for (let y = 61; y <= 69; y++) for (let x = -31; x <= -23; x++) setRock(c.map, x, y, SOIL);
  const [jx, jy] = J;
  setRock(c.map, jx, jy, OPEN);
  for (const d of [1, 5, 3]) setRock(c.map, stepX(jx, jy, d), stepY(jy, d), OPEN);
  for (const d of [1, 5]) c.ph.fields.food.set(stepX(jx, jy, d), stepY(jy, d), 10);
  put(c, 0, jx, jy);
  c.gx[0] = jx;
  c.gy[0] = jy;
  c.gdir[0] = 0;
  return c;
}

function way(c: ReturnType<typeof fork>): "up" | "down" {
  walkTunnel(c, 0, FOLLOW, 0.01);
  assert.notEqual(c.gy[0], J[1], "it stepped to a neighbour");
  return c.gy[0] < J[1] ? "up" : "down";
}

test("an outbound follower underground takes the way up where the food scent is the same both ways", () => {
  assert.equal(way(fork(0.9)), "up");
});

test("followClimb 0 is the old rule (scent alone: the first way it tries, here down); an ant not outbound is not bent", () => {
  assert.equal(way(fork(0)), "down");
  assert.equal(way(fork(0.9, false)), "down");
});

test("a homing ant is not bent: with the same home scent up and down it takes the first way it tries, as before", () => {
  const c = fork(0.9);
  c.mode[0] = RETURN;
  for (const d of [1, 5]) c.ph.fields.home.set(stepX(J[0], J[1], d), stepY(J[1], d), 10);
  walkTunnel(c, 0, RETURN, 0.01);
  assert.ok(c.gy[0] > J[1], "down, the first way it tries");
});

test("a much stronger scent down still wins over a faint one up", () => {
  const c = fork(0.9);
  c.ph.fields.food.set(stepX(J[0], J[1], 1), stepY(J[1], 1), 100);
  assert.equal(way(c), "down");
});
