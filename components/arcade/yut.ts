// 0 is the bench, 20 is the last intersection, 30 is safely home.
// A shortcut is taken only at the START of a move. Passing the centre
// preserves the current diagonal. Stopping there unlocks the short exit.
export const faces = ["", "도", "개", "걸", "윷", "모"];
export const teamColors = ["#e7483f", "#1571ca", "#14885a", "#8a45bc"];
export const sides = ["홍팀", "청팀", "녹팀", "보라팀"];
export const paths = [
  [
    0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20,
    30,
  ],
  [5, 21, 22, 23, 24, 25, 15, 16, 17, 18, 19, 20, 30],
  [10, 26, 27, 23, 28, 29, 20, 30],
];
export const zones = Array.from({ length: 29 }, (_, i) => i + 1);
export function point(i: number) {
  if (i <= 5) return [325, 325 - i * 58];
  if (i <= 10) return [325 - (i - 5) * 58, 35];
  if (i <= 15) return [35, 35 + (i - 10) * 58];
  if (i <= 20) return [35 + (i - 15) * 58, 325];
  if (i <= 25) return [180 - ((i - 23) * 145) / 3, 180 + ((i - 23) * 145) / 3];
  const d = i < 28 ? i - 28 : i - 27;
  return [180 + (d * 145) / 3, 180 + (d * 145) / 3];
}
export function route(start: number, distance: number) {
  const path =
    paths[
      start === 5 ||
      start === 21 ||
      start === 22 ||
      start === 24 ||
      start === 25
        ? 1
        : start === 10 || start === 23 || start >= 26
          ? 2
          : 0
    ];
  const i = path.indexOf(start);
  return start === 30 || i < 0 || distance < 1 || distance > 5
    ? []
    : path.slice(i + 1, i + 1 + distance);
}
export function value(sticks: number) {
  return [1, 2, 4, 8].filter((mask) => sticks & mask).length || 5;
}
export function newYut(names: string[], teams: number, size: number) {
  const roster = Array.from({ length: teams }, (_, i) =>
    names.filter((_, j) => j % teams === i),
  );
  return {
    roster,
    size,
    team: 0,
    turn: 0,
    pawns: roster.map(() => Array<number>(size).fill(0)),
    pending: [] as number[],
    bonus: true,
    sticks: -1,
    winner: -1,
    summary: "",
    events: [] as string[],
    caught: roster.map(() => 0),
  };
}
export type Yut = ReturnType<typeof newYut>;
export const player = (s: Yut) =>
  s.roster[s.team][
    Math.floor(s.turn / s.roster.length) % s.roster[s.team].length
  ];
export const own = (s: Yut) =>
  [...new Set(s.pawns[s.team].filter((k) => k !== 30))].sort((a, b) => a - b);
export const home = (a: number[]) => a.filter((i) => i === 30).length;
export function toss(s: Yut, sticks: number) {
  if (
    !s.bonus ||
    s.winner >= 0 ||
    !Number.isInteger(sticks) ||
    sticks < 0 ||
    sticks > 15
  )
    return s;
  const v = value(sticks);
  return {
    ...s,
    sticks,
    pending: [...s.pending, v],
    bonus: v >= 4,
    summary:
      faces[v] +
      "! " +
      v +
      "칸" +
      (v >= 4 ? " · 한 번 더 던져요" : " · 움직일 말을 고르세요"),
  };
}
export function plan(s: Yut, from: number, index: number) {
  const steps = route(from, s.pending[index]);
  const to = steps.at(-1)!;
  return {
    steps,
    to,
    group: from === 0 ? 1 : s.pawns[s.team].filter((k) => k === from).length,
    join: to === 30 ? 0 : s.pawns[s.team].filter((k) => k === to).length,
    take:
      to === 30
        ? 0
        : s.pawns.reduce(
            (n, ps, i) =>
              n + (i === s.team ? 0 : ps.filter((k) => k === to).length),
            0,
          ),
  };
}
export function walk(s: Yut, from: number, index: number) {
  if (
    s.winner >= 0 ||
    s.bonus ||
    !own(s).includes(from) ||
    !Number.isInteger(index) ||
    !s.pending[index]
  )
    return s;
  const { to, join, take, group } = plan(s, from, index);
  const t = structuredClone(s),
    v = t.pending.splice(index, 1)[0];
  t.pawns.forEach((ps, i) => {
    if (i !== t.team) {
      if (to !== 30) t.pawns[i] = ps.map((k) => (k === to ? 0 : k));
      return;
    }
    if (from === 0) ps[ps.indexOf(0)] = to;
    else t.pawns[i] = ps.map((k) => (k === from ? to : k));
  });
  t.caught[t.team] += take;
  t.winner = home(t.pawns[t.team]) === s.size ? t.team : -1;
  t.bonus = take > 0 && v < 4 && t.winner < 0;
  t.summary =
    faces[v] +
    " · " +
    (to === 30
      ? group + "말 완주!"
      : take
        ? take + "말 잡기!" + (t.bonus ? " 한 번 더" : "")
        : join
          ? "업기! " + (join + group) + "말이 함께 가요"
          : [5, 10, 23].includes(to)
            ? "지름길 도착!"
            : v + "칸 전진");
  t.events = [player(s) + " · " + t.summary, ...s.events].slice(0, 16);
  return t;
}
export function passed(s: Yut) {
  return s.winner < 0 && !s.bonus && !s.pending.length;
}
export function handoff(s: Yut) {
  if (!passed(s)) return s;
  return {
    ...s,
    team: (s.team + 1) % s.roster.length,
    turn: s.turn + 1,
    bonus: true,
    sticks: -1,
    summary: "",
  };
}
