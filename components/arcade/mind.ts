// Pure rule engine. No timers, browser storage or layout dependencies.
export type Mind = "floe" | "sleuth" | "spires";
export type Rand = () => number;
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const choose = <T>(a: T[], rng: Rand) => a[Math.floor(rng() * a.length)];
function shuffle<T>(a: T[], rng: Rand) {
  const items = a.slice();
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}
export function coord(k: number, n = 5) {
  return "ABCDEF"[k % n] + (Math.floor(k / n) + 1);
}
function step(k: number, d: number, n: number) {
  if (
    k < 0 ||
    k >= n * n ||
    (d === 1 && k % n === n - 1) ||
    (d === -1 && k % n === 0)
  )
    return -1;
  return k + d < 0 || k + d >= n * n ? -1 : k + d;
}
export const near = (k: number, n = 5) =>
  [-n, 1, n, -1].map((d) => step(k, d, n)).filter((i) => i >= 0);
const distance = (a: number, b: number) =>
  Math.abs((a % 5) - (b % 5)) + Math.abs(Math.floor(a / 5) - Math.floor(b / 5));
export type Floe = {
  id: "floe";
  rocks: number[];
  start: number;
  port: number;
  mail: number[];
};
export function lanes(f: Floe, at: number) {
  return [-6, 1, 6, -1]
    .map((d) => {
      const path: number[] = [];
      for (
        let i = step(at, d, 6);
        i >= 0 && !f.rocks.includes(i);
        i = step(i, d, 6)
      )
        path.push(i);
      return path;
    })
    .filter((p) => p.length);
}
export function trace(f: Floe, moves: number[]) {
  let at = f.start;
  const trail: number[] = [];
  for (const end of moves) {
    const path = lanes(f, at).find((p) => p.at(-1) === end);
    if (!path || moves.length > 3) return null;
    trail.push(...path);
    at = end;
  }
  const letters = [...new Set(trail)].reduce((a, k) => a + f.mail[k], 0);
  const delivered = moves.length === 3 && at === f.port;
  return {
    at,
    trail,
    letters,
    delivered,
    score: letters + (delivered ? 4 : 0),
  };
}
export function routes(f: Floe) {
  let paths: number[][] = [[]];
  for (let depth = 0; depth < 3; depth++) {
    paths = paths.flatMap((p) =>
      lanes(f, p.at(-1) ?? f.start).map((l) => [...p, l.at(-1)!]),
    );
  }
  return paths;
}
export function makeFloe(rng: Rand = Math.random): Floe {
  // Every captain gets an achievable 10. No dock can be reached in 1 or 2 slides.
  for (let rep = 0; rep < 64; rep++) {
    const [start, ...water] = shuffle(range(36), rng);
    const f: Floe = {
      id: "floe",
      start,
      rocks: water.slice(0, 6),
      port: -1,
      mail: range(36).map(() => 0),
    };
    if (lanes(f, start).length < 3) continue;
    const paths = routes(f);
    const early = new Set([start, ...paths.flatMap((p) => p.slice(0, 2))]);
    const finals = paths.filter(
      (p) => !early.has(p[2]) && new Set(trace(f, p)!.trail).size >= 6,
    );
    if (!finals.length || paths.length < 14) continue;
    const best = choose(finals, rng);
    f.port = best[2];
    const line = shuffle(
      [...new Set(trace(f, best)!.trail)].filter(
        (k) => k !== start && k !== f.port,
      ),
      rng,
    );
    // Distribute ordinary and gold envelopes on the best route and on detours.
    if (line.length < 4) continue;
    line.slice(0, 4).forEach((k, i) => (f.mail[k] = i < 2 ? 2 : 1));
    const extra = shuffle(
      [...new Set(paths.flatMap((p) => trace(f, p)!.trail))].filter(
        (k) => k !== start && k !== f.port && !line.includes(k),
      ),
      rng,
    );
    if (extra.length < 4) continue;
    extra.slice(0, 6).forEach((k, i) => (f.mail[k] = i < 2 ? 2 : 1));
    if (paths.every((p) => trace(f, p)!.score <= 10)) return f;
  }
  return {
    id: "floe",
    start: 22,
    rocks: [13, 7, 25, 29, 4, 11],
    port: 3,
    mail: [
      0, 2, 1, 0, 0, 0, 2, 0, 0, 1, 1, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 2, 2,
      0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0,
    ],
  };
}
export type Clue = { text: string; cells: number[] };
export type Mystery = { id: "sleuth"; marks: number[]; clues: Clue[] };
export const sites = ["성", "나무", "우물"];
export function suspects(m: Mystery, clues = m.clues) {
  return range(25).filter(
    (k) => !m.marks.includes(k) && clues.every((c) => c.cells.includes(k)),
  );
}
export function makeMystery(rng: Rand = Math.random): Mystery {
  for (let attempt = 0; attempt < 20; attempt++) {
    const marks = shuffle(range(25), rng).slice(0, 3);
    if (marks.some((k, i) => distance(k, marks[(i + 1) % 3]) < 2)) continue;
    const m: Mystery = { id: "sleuth", marks, clues: [] };
    const cells = suspects(m);
    const pools = marks.map((a, i) => {
      const b = marks[(i + 1) % 3],
        name = sites[i],
        other = sites[(i + 1) % 3];
      const pool: Clue[] = [];
      function add(text: string, fn: (k: number) => boolean) {
        const list = cells.filter(fn);
        if (list.length >= 5 && list.length <= 15)
          pool.push({ text, cells: list });
      }
      add(name + " 왼쪽", (k) => k % 5 < a % 5);
      add(name + " 오른쪽", (k) => k % 5 > a % 5);
      add(name + " 위쪽", (k) => Math.floor(k / 5) < Math.floor(a / 5));
      add(name + " 아래쪽", (k) => Math.floor(k / 5) > Math.floor(a / 5));
      add(name + "까지 2칸 이내", (k) => distance(k, a) <= 2);
      add(name + "까지 4칸 이상", (k) => distance(k, a) >= 4);
      add(name + "까지 딱 3칸", (k) => distance(k, a) === 3);
      add(
        other + "보다 " + name + "에 가까움",
        (k) => distance(k, a) < distance(k, b),
      );
      add(
        name + "과 같은 가로줄 또는 세로줄",
        (k) => k % 5 === a % 5 || Math.floor(k / 5) === Math.floor(a / 5),
      );
      return shuffle(pool, rng);
    });
    for (const a of pools[0])
      for (const b of pools[1])
        for (const c of pools[2]) {
          const triple = [a, b, c];
          if (suspects(m, triple).length !== 1) continue;
          const pairs = triple.map(
            (_, i) =>
              suspects(
                m,
                triple.filter((_, j) => j !== i),
              ).length,
          );
          if (pairs.every((n) => n >= 2 && n <= 6) && pairs[2] <= 4)
            return { ...m, clues: triple };
        }
  }
  return {
    id: "sleuth",
    marks: [2, 19, 22],
    clues: [
      { text: "성까지 4칸 이상", cells: [10, 14, 15, 16, 18, 20, 21, 23, 24] },
      { text: "우물보다 나무에 가까움", cells: [3, 4, 8, 9, 13, 14, 18, 24] },
      { text: "우물까지 4칸 이상", cells: [0, 1, 3, 4, 5, 6, 8, 9, 10, 14] },
    ],
  };
}
export type Sky = { id: "spires"; layers: number[][]; gold: number[] };
export const lots = range(25).filter((i) => i % 2 === 0);
export const towns = range(25).filter((i) => i % 2 === 1);
export function makeSky(rng: Rand = Math.random): Sky {
  const gold = shuffle(towns, rng).slice(0, 2);
  return { id: "spires", layers: range(25).map(() => []), gold };
}
export function raise(s: Sky, k: number, team: number): Sky {
  if (!lots.includes(k) || s.layers[k].length >= 3) return s;
  return { ...s, layers: s.layers.map((l, i) => (i === k ? [...l, team] : l)) };
}
export function influence(s: Sky, k: number) {
  return near(k)
    .flatMap((i) => s.layers[i])
    .reduce((a, t) => a + (t === 0 ? 1 : -1), 0);
}
export function control(s: Sky) {
  const score = [0, 0];
  for (const k of towns) {
    const v = influence(s, k);
    if (v !== 0) score[v > 0 ? 0 : 1] += s.gold.includes(k) ? 2 : 1;
  }
  return score;
}
export type Position = Floe | Mystery | Sky;
export type Move =
  | { id: "floe"; ends: number[] }
  | { id: "sleuth"; at: number; hint: boolean }
  | { id: "spires"; at: number };
export type Match = {
  pos: Position;
  turn: number;
  rounds: number;
  team: string[];
  scores: number[];
  log: string[];
  mission: string;
  first: number;
};
export function fresh(id: Mind, rng: Rand = Math.random): Position {
  return id === "spires"
    ? makeSky(rng)
    : id === "floe"
      ? makeFloe(rng)
      : makeMystery(rng);
}
export const seat = (m: Match) => (m.turn + m.first) % m.scores.length;
export function actor(m: Match) {
  if (m.pos.id !== "spires") return m.team[seat(m)];
  const people = m.team.filter((_, i) => i % 2 === seat(m));
  return people[Math.floor(m.turn / 2) % people.length];
}
export const over = (m: Match) => m.turn >= m.scores.length * m.rounds;
export function advanceMind(m: Match, a: Move, rng: Rand = Math.random): Match {
  if (over(m)) return m;
  const { pos } = m,
    t = seat(m),
    scores = m.scores.slice(),
    turn = m.turn + 1;
  let next: Position = pos,
    note = actor(m) + " · ";
  if (pos.id === "floe" && a.id === "floe") {
    const res = trace(pos, a.ends);
    if (a.ends.length !== 3 || !res) return m;
    scores[t] += res.score;
    note +=
      "우편 " +
      res.letters +
      (res.delivered ? " + 항구 4" : "") +
      " = " +
      res.score +
      "점";
  } else if (pos.id === "sleuth" && a.id === "sleuth") {
    if (
      !Number.isInteger(a.at) ||
      a.at < 0 ||
      a.at >= 25 ||
      pos.marks.includes(a.at)
    )
      return m;
    const solution = suspects(pos)[0];
    const gain = a.at === solution ? (a.hint ? 2 : 4) : 0;
    scores[t] += gain;
    const failed = pos.clues.find((c) => !c.cells.includes(a.at));
    note +=
      coord(a.at) +
      (failed
        ? " 오답 · 정답 " + coord(solution) + " (" + failed.text + ")"
        : " 정답 +" + gain + "점");
  } else if (pos.id === "spires" && a.id === "spires") {
    const s = raise(pos, a.at, t);
    if (s === pos) return m;
    next = s;
    note += coord(a.at) + "에 " + s.layers[a.at].length + "층";
    if (s.layers[a.at].length === 3) {
      scores[t] += 2;
      note += " 완성 +2점";
    }
    if (turn % 8 === 0) {
      const [sun, moon] = control(s),
        mult = turn === m.rounds * 2 ? 2 : 1;
      scores[0] += sun * mult;
      scores[1] += moon * mult;
      note += " · 정산 +" + sun * mult + " : +" + moon * mult;
    }
  } else return m;
  if (next === pos && turn < scores.length * m.rounds)
    next = fresh(pos.id, rng);
  return { ...m, turn, pos: next, scores, log: [note, ...m.log] };
}
