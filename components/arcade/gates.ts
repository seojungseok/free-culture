// A public-information race. Each move increases one runner's progress,
// so neither a repetition draw nor a permanently stalled round is possible.
export const rows = Array.from({ length: 7 }, (_, r) => 7 - Math.abs(3 - r));
export const nodes = rows.flatMap((n, r) =>
  Array.from({ length: n }, (_, c) => ({
    r,
    col: 2 * c - (n - 1),
    x: 180 + 25 * (2 * c - (n - 1)),
    y: 45 + 45 * r,
  })),
);
export const sides = ["해오름", "달빛"];
export function newGates(names: string[], lead = 0) {
  const teams = [0, 1].map((i) => names.filter((n, j) => j % 2 === i));
  return {
    teams,
    lead,
    side: lead,
    turn: 0,
    pawns: [
      [33, 34, 35, 36],
      [0, 1, 2, 3],
    ],
    walls: [2, 2],
    barrier: -1,
    building: false,
    lastFrom: -1,
    lastTo: -1,
    winner: -1,
    history: [] as string[],
    note: "",
  };
}
export type Game = ReturnType<typeof newGates>;
export const actor = (s: Game, side = s.side) =>
  s.teams[side][Math.floor(s.turn / 2) % s.teams[side].length];
export const runs = (s: Game, i: number) =>
  s.pawns[i].filter((v) => v === -1).length;
export function choices(s: Game, from: number) {
  if (
    s.winner !== -1 ||
    s.building ||
    from < 0 ||
    !s.pawns[s.side].includes(from)
  )
    return [];
  const d = s.side === 0 ? -1 : 1,
    a = nodes[from],
    occupied = s.pawns.flat();
  const step = (n: number, h: number) =>
    nodes.findIndex((b) => b.r === a.r + d * n && b.col === a.col + h * n);
  const end = (i: number) => nodes[i].r === (s.side === 0 ? 0 : 6);
  return [-1, 1].flatMap((h) => {
    const next = step(1, h);
    if (next < 0 || next === s.barrier) return [];
    // Reaching a gate scores immediately, even when a defender starts there.
    if (end(next) || !occupied.includes(next)) return [next];
    const hop = step(2, h);
    return hop >= 0 &&
      hop !== s.barrier &&
      (end(hop) || !occupied.includes(hop))
      ? [hop]
      : [];
  });
}
export const legal = (s: Game) =>
  s.pawns[s.side].flatMap((from) =>
    choices(s, from).map((to) => ({ from, to })),
  );
export function blocks(s: Game) {
  if (!s.building) return [];
  const next = { ...s, side: 1 - s.side, building: false };
  // A temporary wall closes one destination, never all of them.
  return [...new Set(legal(next).map((m) => m.to))].filter(
    (to) =>
      nodes[to].r > 0 &&
      nodes[to].r < 6 &&
      legal({ ...next, barrier: to }).length,
  );
}
function pass(s: Game) {
  const t = {
    ...s,
    building: false,
    turn: s.turn + 1,
    side: 1 - s.side,
    history: [actor(s) + " · " + s.note, ...s.history],
  };
  if (!legal(t).length) {
    t.winner = s.side;
    t.note = "상대가 나아갈 길이 없어 봉쇄 승리!";
  }
  return t;
}
export function run(s: Game, from: number, to: number) {
  if (!choices(s, from).includes(to)) return s;
  const t = structuredClone(s),
    i = s.side;
  const goal = nodes[to].r === (i === 0 ? 0 : 6);
  t.barrier = -1;
  t.lastFrom = from;
  t.lastTo = to;
  t.pawns[i][t.pawns[i].indexOf(from)] = goal ? -1 : to;
  t.note = goal
    ? "성문 돌파!"
    : Math.abs(nodes[from].r - nodes[to].r) > 1
      ? "두 칸 뛰어넘기"
      : "한 칸 전진";
  if (runs(t, i) === 2) {
    t.winner = i;
    return t;
  }
  t.building = t.walls[i] > 0;
  return blocks(t).length ? t : pass(t);
}
export function block(s: Game, to: number) {
  if (!s.building || (to !== -1 && !blocks(s).includes(to))) return s;
  const t = structuredClone(s);
  if (to !== -1) {
    t.walls[t.side]--;
    t.barrier = to;
    t.note += " · 길 하나 봉쇄";
  }
  return pass(t);
}
