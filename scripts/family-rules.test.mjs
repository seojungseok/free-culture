// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/family-rules.test.mjs
import assert from "node:assert/strict";
import {
  newYut,
  point,
  route,
  zones,
  toss,
  walk,
  home,
  own,
  passed,
  handoff,
  value,
  player,
} from "../components/arcade/yut.ts";
import {
  newGates,
  run,
  block,
  legal,
  blocks,
  runs,
  nodes,
  actor,
} from "../components/arcade/gates.ts";
const names = Array.from({ length: 10 }, (_, i) => i + 1 + "번");
let seed = 1345;
const random = (n) =>
  (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) % n;
const any = (a) => a[random(a.length)];
assert.equal(new Set(zones.map((i) => point(i).join(","))).size, 29);
assert.deepEqual(route(4, 3), [5, 6, 7]);
assert.deepEqual(route(5, 4), [21, 22, 23, 24]);
assert.deepEqual(route(10, 5), [26, 27, 23, 28, 29]);
assert.deepEqual(route(23, 5), [28, 29, 20, 30]);
assert.deepEqual(route(20, 2), [30]);
assert.equal(value(0), 5);
assert.deepEqual(
  [1, 2, 3, 4, 5].map(
    (v) =>
      Array.from({ length: 16 }, (_, i) => value(i)).filter((n) => n === v)
        .length,
  ),
  [4, 6, 4, 1, 1],
);
let game = newYut(names.slice(0, 5), 2, 4);
game.pawns = [
  [0, 0, 2, 2],
  [0, 4, 4, 4],
];
game = walk(toss(game, 3), 2, 0);
assert(game.bonus);
assert.deepEqual(game.pawns, [
  [0, 0, 4, 4],
  [0, 0, 0, 0],
]);
game = toss(toss(game, 15), 1);
assert.deepEqual(game.pending, [4, 1]);
game = walk(game, 4, 1);
assert.deepEqual(game.pending, [4]);
game = walk(game, 5, 0);
assert.deepEqual(game.pawns[0], [0, 0, 24, 24]);
assert.equal(player(handoff(game)), "2번");
let total = 0,
  captures = 0;
for (let i = 0; i < 720; i++) {
  const seats = 2 + (i % 9);
  const n = 2 + random(Math.min(4, seats) - 1);
  let s = newYut(names.slice(0, seats), n, i % 2 ? 2 : 4);
  let steps = 0;
  while (s.winner < 0) {
    assert(steps++ < 5000);
    const p = s.team;
    if (passed(s)) s = handoff(s);
    else if (s.bonus) s = toss(s, (random(65536) >> 9) & 15);
    else s = walk(s, any(own(s)), random(s.pending.length));
    assert.equal(s.pawns[p].length, s.size);
    assert.equal(s.team, s.turn % n);
    assert(s.pawns.flat().every((v) => v >= 0 && v <= 30));
  }
  assert.equal(home(s.pawns[s.winner]), s.size);
  captures += s.caught.reduce((a, v) => a + v, 0);
  total += steps;
}
console.log("Yut", 720, "matches", total, "steps", captures, "captured");
assert.equal(nodes.length, 37);
let jumps = 0,
  closed = 0,
  wins = [0, 0];
for (let i = 0; i < 900; i++) {
  let s = newGates(names.slice(0, 2 + (i % 9)), i % 2);
  let n = 0;
  while (s.winner < 0) {
    assert(++n < 52);
    const opts = legal(s);
    assert(opts.length);
    const { from, to } = any(opts);
    assert(s.teams[s.side].includes(actor(s)));
    if (Math.abs(nodes[from].r - nodes[to].r) === 2) jumps++;
    s = run(s, from, to);
    if (s.building) {
      const place = any([...blocks(s), -1]);
      s = block(s, place);
      if (place !== -1) {
        closed++;
        assert(!legal(s).some((m) => m.to === place));
      }
    }
    assert(s.walls.every((x) => x >= 0));
    const live = s.pawns.flat().filter((x) => x >= 0);
    assert.equal(live.length, new Set(live).size);
  }
  wins[s.winner]++;
  assert(runs(s, s.winner) === 2 || s.note.includes("봉쇄"));
}
console.log("Gates", 900, "matches", jumps, "jumps", closed, "walls", wins);
