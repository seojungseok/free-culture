// node scripts/table-rules.test.mjs
import assert from "node:assert/strict";
import { boards } from "../components/arcade/catalog.ts";
import {
  choices,
  light,
  move,
  makeTable,
  nextTable,
  lowest,
  finalPick,
  suggest,
  goalFor,
} from "../components/arcade/table.ts";
let seed = 1481;
Math.random = () =>
  (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
assert.deepEqual(lowest([8, 1, 2, 1]), [1, 3]);
assert.equal(finalPick([500, 10, 40], [1, 2]).index, 2);
assert.equal(finalPick([200, 200, 100], [0, 1]).tied, true);
for (const id of boards) {
  let turns = 0,
    goals = 0,
    best = 0,
    games = 0;
  for (let n = 2; n <= 10; n++)
    for (const laps of [3, 5, 7])
      for (let run = 0; run < 12; run++) {
        let b = makeTable(id),
          sum = 0;
        const scores = Array(n).fill(0);
        for (let i = 0; i < n * laps; i++) {
          let result;
          if (id === "beacon") assert(!light(b.cells).hit);
          assert.equal(move(b, -1), null);
          for (let k = 0; k < 3; k++) {
            const before = JSON.stringify(b),
              options = choices(b);
            assert(options.length > 0);
            const hint = suggest(b);
            assert(options.includes(hint));
            const j =
              run % 2
                ? hint
                : options[Math.floor(Math.random() * options.length)];
            result = move(b, j);
            assert.equal(JSON.stringify(b), before);
            b = result.board;
            if (!["orbit", "orchard"].includes(id) || b.picked.length === 3)
              break;
            assert(!choices(b).includes(j));
          }
          if (id === "orchard" && run % 2) assert.equal(result.points, 5);
          assert(Number.isFinite(result.points) && result.points >= 0);
          scores[i % n] += result.points;
          sum += result.points;
          b = nextTable(result, (i + 1) % n === 0);
          turns++;
        }
        assert(lowest(scores).length > 0);
        if (sum >= goalFor(id, n, laps)) {
          goals++;
          if (run % 2) best++;
        }
        games++;
      }
  console.log({ id, games, turns, goals, best });
}
for (let k = 0; k < 400; k++) {
  let b = makeTable("beacon");
  for (let n = 0; n < 4 && !light(b.cells).hit; n++)
    b = move(b, suggest(b)).board;
  assert(light(b.cells).hit);
}
console.log("OK");
