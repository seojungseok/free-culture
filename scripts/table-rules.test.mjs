import assert from "node:assert/strict";
import { boards } from "../components/arcade/catalog.ts";
import {
  beds,
  edges,
  create,
  move,
  advance,
  last,
  seat,
  ranking,
  slots,
  shot,
  harvest,
} from "../components/arcade/table.ts";
assert.equal(beds.length, 7);
assert.equal(edges.length, 30);
for (const b of beds) assert.equal(new Set(b.sides).size, 6);
assert.deepEqual(harvest([9, 10, 11, 12], [0, 1, 0, 1], 1), [4, 6, 11, 12]);
let seed = 321;
const pick = (a) =>
  a[(seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) % a.length];
for (const id of boards) {
  let count = 0,
    turns = 0;
  for (let n = 2; n <= 10; n++)
    for (const laps of [4, 6, 10])
      for (let trial = 0; trial < 4; trial++) {
        let s = create(id, n, laps);
        for (let i = 0; i < n * laps; i++) {
          assert.equal(s.turn, i);
          assert.equal(seat(s), i % n);
          let actions = 0;
          while (!s.complete) {
            assert(++actions <= 7);
            const before = s;
            if (id === "bloom") {
              const choices = s.garden.fence.flatMap((x, j) =>
                x === -1 ? [j] : [],
              );
              s = move(s, { type: "fence", index: pick(choices) });
            } else if (id === "orchard") {
              s = move(s, { type: "fruit", index: pick([0, 1, 2, 3, 2]) });
              if (i % n < n - 1) assert.deepEqual(s.scores, before.scores);
            } else if (id === "beacon") {
              const l = s.lens;
              const index = l.rot.findIndex(
                (d) => !slots(d).includes(l.target),
              );
              const direction = slots(l.rot[index] + 1).includes(l.target)
                ? 1
                : -1;
              s = move(s, { type: "wheel", index, direction });
            } else if (id === "relic") {
              if (s.mine.depth === 1 && s.special[seat(s)])
                s = move(s, { type: "brace" });
              else if (s.mine.depth === 3 && i % 2 === 0)
                s = move(s, { type: "surface" });
              else s = move(s, { type: "tunnel", index: pick([0, 1]) });
            } else {
              const { frames } = shot(
                s.rink,
                seat(s),
                pick([-50, -7, 0, 2, 47]),
                pick([32, 55, 74, 99]),
              );
              const discs = frames.at(-1);
              assert.equal(discs.length, seat(s) + 1);
              assert(
                discs.every(
                  (d) =>
                    Number.isFinite(d.x + d.y) &&
                    Math.min(d.x, d.y) >= 10 &&
                    Math.max(d.x, d.y) <= 350,
                ),
              );
              s = move(s, { type: "launch", discs });
            }
            assert.notEqual(s, before);
            assert(s.scores.every((v) => Number.isInteger(v) && v >= 0));
          }
          assert.equal(move(s, { type: "fence", index: 0 }), s);
          if (!last(s)) s = advance(s);
          turns++;
        }
        assert(last(s));
        assert.equal(advance(s), s);
        assert.equal(new Set(ranking(s)).size, n);
        count++;
      }
  console.log(id, count, "games", turns, "turns");
}
