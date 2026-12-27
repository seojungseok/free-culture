// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/mind-rules.test.mjs
import assert from "node:assert/strict";
import {
  fresh,
  makeFloe,
  routes,
  trace,
  makeMystery,
  suspects,
  sites,
  seat,
  actor,
  lots,
  control,
  raise,
  advanceMind,
  over,
} from "../components/arcade/mind.ts";
let seed = 912;
const rng = () =>
  (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 2 ** 32;
const pick = (a) => a[Math.floor(rng() * a.length)];
const gen = (id, n = 2, rounds = 12) => ({
  pos: fresh(id, rng),
  turn: 0,
  rounds,
  team: Array.from({ length: n }, (_, i) => i + 1 + "번"),
  scores: Array(id === "spires" ? 2 : n).fill(0),
  log: [],
  first: 0,
  mission: "test",
});
// Check displayed Korean clues independently from the generator.
function matches(m, k, i) {
  const a = m.marks[i],
    b = m.marks[(i + 1) % 3],
    t = m.clues[i].text;
  const d = (j) =>
    Math.abs((k % 5) - (j % 5)) + Math.abs(((k / 5) | 0) - ((j / 5) | 0));
  if (t.includes("왼쪽")) return k % 5 < a % 5;
  if (t.includes("오른쪽")) return k % 5 > a % 5;
  if (t.includes("위쪽")) return ((k / 5) | 0) < ((a / 5) | 0);
  if (t.includes("아래쪽")) return ((k / 5) | 0) > ((a / 5) | 0);
  if (t.includes("이상")) return d(a) >= 4;
  if (t.includes("이내")) return d(a) <= 2;
  if (t.includes("딱")) return d(a) === 3;
  if (t.includes("가까움")) {
    assert(t.startsWith(sites[(i + 1) % 3]));
    return d(a) < d(b);
  }
  assert(t.includes("가로줄"));
  return k % 5 === a % 5 || ((k / 5) | 0) === ((a / 5) | 0);
}
let randomRoute = 0,
  optimal = 0,
  greedy = 0;
const fs = new Set(),
  ms = new Set();
const trials = 1200;
for (let trial = 0; trial < trials; trial++) {
  const r = trial === 0 ? () => 0 : rng;
  const f = makeFloe(r),
    m = makeMystery(r);
  fs.add(JSON.stringify(f));
  ms.add(JSON.stringify(m));
  const answers = Array.from({ length: 25 }, (_, i) => i).filter(
    (k) => !m.marks.includes(k) && m.clues.every((_, i) => matches(m, k, i)),
  );
  assert.equal(answers.length, 1);
  assert.deepEqual(answers, suspects(m));
  for (let i = 0; i < 3; i++)
    assert(
      suspects(
        m,
        m.clues.filter((_, j) => j !== i),
      ).length >= 2,
    );
  const paths = routes(f);
  assert(paths.every((p) => !p.slice(0, 2).includes(f.port)));
  const vals = paths.map((p) => trace(f, p));
  assert(vals.some((v) => v.delivered && v.score === 10));
  assert.equal(Math.max(...vals.map((v) => v.score)), 10);
  assert(!trace(f, [-3]));
  randomRoute += pick(vals).score;
  let options = paths;
  for (let d = 1; d <= 3; d++) {
    const grades = options.map((p) => trace(f, p.slice(0, d)).score);
    const high = Math.max(...grades);
    const best = pick(options.filter((_, i) => grades[i] === high));
    options = options.filter((p) => p[d - 1] === best[d - 1]);
  }
  greedy += trace(f, options[0]).score;
  optimal += 10;
}
console.log(
  "maps",
  fs.size,
  ms.size,
  "route mean random/greedy/lookahead",
  ...[randomRoute, greedy, optimal].map((n) => +(n / trials).toFixed(3)),
);
assert(ms.size > 1100 && fs.size > 1100);
assert(optimal > greedy && greedy > randomRoute);
for (const id of ["sleuth", "floe", "spires"])
  for (let n = 2; n <= 10; n++) {
    let m = gen(id, n, id === "spires" ? 16 : 4);
    while (!over(m)) {
      const s = m.pos;
      if (m.turn < 2) assert.equal(actor(m), m.turn + 1 + "번");
      const invalid = { id, at: -1, ends: [] };
      assert.equal(advanceMind(m, invalid), m);
      const a =
        id === "sleuth"
          ? { id, at: suspects(s)[0], hint: seat(m) === 0 }
          : id === "floe"
            ? { id, ends: routes(s).find((p) => trace(s, p).score === 10) }
            : { id, at: lots.find((i) => s.layers[i].length < 3) };
      const old = JSON.stringify(m);
      const next = advanceMind(m, a, rng);
      assert.equal(next.turn, m.turn + 1);
      assert.equal(JSON.stringify(m), old);
      m = JSON.parse(JSON.stringify(next));
      if (over(m)) assert.equal(advanceMind(m, a), m);
    }
    if (id === "sleuth")
      assert.deepEqual(
        m.scores,
        m.team.map((_, i) => (i === 0 ? 8 : 16)),
      );
    if (id === "floe") assert(m.scores.every((n) => n === 40));
  }
function duel(smart, rounds) {
  let m = gen("spires", 2, rounds);
  while (!over(m)) {
    const s = m.pos,
      t = seat(m);
    const cells = lots.filter((k) => s.layers[k].length < 3);
    let at;
    if (smart === -1 || smart === t) {
      const weights = cells.map((k) => {
        const c = control(raise(s, k, t));
        return c[t] - c[1 - t] + (s.layers[k].length === 2 ? 2 : 0);
      });
      const best = Math.max(...weights);
      at = pick(cells.filter((_, i) => weights[i] === best));
    } else at = pick(cells);
    m = advanceMind(m, { id: "spires", at }, rng);
  }
  return Math.sign(m.scores[0] - m.scores[1]);
}
for (const length of [8, 12, 16]) {
  let outcome = [0, 0, 0],
    wins = 0;
  for (let k = 0; k < 500; k++) {
    outcome[1 + duel(-1, length)]++;
    if (duel(k % 2, length) === (k % 2 ? -1 : 1)) wins++;
  }
  console.log(
    "spires",
    length,
    "second/draw/first",
    outcome,
    "greedy over random",
    wins + "/500",
  );
  assert(wins > 300);
  assert(outcome[0] >= 150 && outcome[2] >= 150 && outcome[1] < 150);
}
