// Run with Node 22.18+ or Node 24. Deterministic random stream for reproducible checks.
import assert from "node:assert/strict";
import {
  makeLadder,
  trace,
  recallPath,
  worstScore,
  wheelAngle,
  spinProgress,
} from "../components/arcade/round.ts";
import { random, mix, toothCount } from "../components/arcade/catalog.ts";
import { chasePath } from "../components/arcade/chase.ts";

// Simulate a tight reversal, repeated points, edge targets and dropped frames.
for (const [w, h] of [
  [320, 420],
  [1380, 720],
]) {
  const center = [w / 2, h / 2];
  for (const target of [[20, h - 20], center, [w - 20, 20]]) {
    const path = [
      center,
      [20, 20],
      [w - 20, h - 20],
      [20, 21],
      center,
      center,
      target,
    ];
    const sample = chasePath(path, w, h, true);
    const point = [0, 0];
    const length = path
      .slice(1)
      .reduce(
        (d, p, i) => d + Math.hypot(p[0] - path[i][0], p[1] - path[i][1]),
        0,
      );
    let last = center,
      prev = 0;
    for (let j = 0; j <= 600; j++) {
      if (j % 41 === 1) continue;
      sample(j / 600, point);
      assert.ok(
        point[0] >= 10 &&
          point[0] <= w - 10 &&
          point[1] >= 10 &&
          point[1] <= h - 10,
      );
      assert.ok(
        Math.hypot(last[0] - point[0], last[1] - point[1]) <=
          (length * 3 * (j - prev)) / 600,
      );
      last = [...point];
      prev = j;
    }
    assert.deepEqual(point, target);
  }
}
console.log("Snake routes and exact final targets passed");
import { packRound, checkPack, trips } from "../components/arcade/packing.ts";
let seed = 1249;
const saved = Math.random;
try {
  Math.random = () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  let previous = -1;
  for (let i = 0; i < 1000; i++) {
    const { trip, seq } = packRound(previous);
    assert.notEqual(trip, previous);
    previous = trip;
    assert.equal(new Set(trips[trip].items).size, 9);
    assert.equal(new Set(seq).size, 6);
    assert.equal(checkPack(trip, seq, [...seq].reverse()).hits, 6);
    const extra = trips[trip].items
      .map((_, k) => k)
      .filter((k) => !seq.includes(k));
    assert.equal(checkPack(trip, seq, [...extra, ...seq.slice(0, 3)]).hits, 3);
  }
  console.log("1000 packing lists passed");
  for (let n = 2; n <= 10; n++) {
    const indexes = Array.from({ length: n }, (_, i) => i);
    const hist = () => Array(n).fill(0);
    const ladder = hist(),
      teeth = hist(),
      discs = hist();
    const trials = 10000;
    for (let i = 0; i < trials; i++) {
      const team = mix(indexes);
      const path = makeLadder(n);
      assert.equal(new Set(path).size, n - 1);
      if (n > 2) assert.ok(path.every((v, j) => v !== path[j - 1]));
      const exits = indexes.map((k) => trace(path, k).col);
      assert.deepEqual(
        [...exits].sort((a, b) => a - b),
        indexes,
      );
      assert.deepEqual(
        exits,
        indexes.map((i) =>
          path.reduce((x, k) => (x === k ? x + 1 : x === k + 1 ? x - 1 : x), i),
        ),
      );
      ladder[team[exits.indexOf(random(n))]]++;
      assert.equal(toothCount(n) % n, 0);
      teeth[team[random(toothCount(n)) % n]]++;
      const target = random(n);
      assert.equal(
        Math.round(
          ((1440 - wheelAngle(target, n) * spinProgress(1)) * n) / 360,
        ),
        target,
      );
      discs[team[target]]++;
      const scores = team.map(() => random(6) + 1);
      for (const id of [
        "dice",
        "timer",
        "reaction",
        "slot",
        "stop",
        "tap",
        "memory",
        "number",
        "voice",
        "catch",
        "bridge",
        "russian",
      ]) {
        const { loser } = worstScore(id, scores);
        assert.equal(
          scores[loser],
          ["timer", "reaction", "slot", "stop"].includes(id)
            ? Math.max(...scores)
            : Math.min(...scores),
        );
      }
    }
    const deviation = Math.max(
      ...[...ladder, ...teeth, ...discs].map(
        (x) => Math.abs(x / trials - 1 / n) * 100,
      ),
    );
    assert.ok(deviation < 1.5);
    console.log(
      n,
      "players",
      trials,
      "rounds, max deviation pp",
      deviation.toFixed(2),
    );
  }
  for (const ice of [false, true])
    for (const repeats of [1, 2]) {
      let prev = [];
      for (let i = 0; i < 2500; i++) {
        const path = recallPath(ice, repeats, prev);
        assert.equal(path.length, ice ? 6 : 8);
        assert.equal(path.filter((k, j) => path[j - 1] === k).length, repeats);
        assert.ok(
          path.every(
            (k, j) =>
              path.filter((x) => x === k).length === (ice ? 3 : 2) &&
              !(k === path[j - 1] && k === path[j - 2]),
          ),
        );
        assert.notDeepEqual(path, prev);
        prev = path;
      }
    }
  console.log("10,000 balanced independent recall paths passed");
} finally {
  Math.random = saved;
}
