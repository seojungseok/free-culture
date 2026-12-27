// A match is serializable at every decision, including elections and landings.
export const regions = ["숲", "산호", "눈꽃", "달빛"];
export const portNames = [
  "솔잎",
  "도토리",
  "초록",
  "새싹",
  "조개",
  "진주",
  "노을",
  "복숭아",
  "빙하",
  "고드름",
  "은설",
  "눈송이",
  "유성",
  "초승",
  "은하",
  "별똥",
];
export const colors = [
  "#ff947c",
  "#67e6ff",
  "#f5d56c",
  "#bd9aff",
  "#6af2ba",
  "#ffa0dd",
  "#bcf976",
  "#ffc286",
  "#b4caff",
  "#f1fcfa",
];
export const laws = [
  ["건축제", "항구 건설과 등대 증축에 별 2개 추가"],
  ["교류제", "방문하거나 손님을 맞으면 별 2개 추가"],
  ["탐험제", "새 도장을 받을 때마다 별 2개 추가"],
  ["나무 축제", "목재 보급 시 별 2개와 목재 1개 추가"],
];
export const wrap = (n: number) => (n + 16) % 16;
export const place = (n: number) =>
  n < 4 ? [n, 0] : n < 8 ? [4, n - 4] : n < 12 ? [12 - n, 4] : [0, 16 - n];
type Sailor = {
  name: string;
  at: number;
  stars: number;
  wood: number;
  stamps: number[];
  sets: number;
  sail: boolean;
  guests: number;
};
type Isle = { key: number; kind: number; owner: number; level: number };
export type Match = {
  players: Sailor[];
  islands: Isle[];
  rounds: number;
  turn: number;
  phase: "ready" | "play" | "land" | "offer" | "vote" | "done";
  dice: number[];
  sunny: number[];
  cards: number[][];
  priority: number[];
  policies: number[];
  ballots: number[];
  dir: number;
  boost: boolean;
  history: string[];
};
const rand = (n: number) => Math.floor(Math.random() * n);
function shuffled(a: number[]) {
  const out = a.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = rand(i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
export const who = (s: Match) => s.turn % s.players.length;
export const lap = (s: Match) => 1 + Math.floor(s.turn / s.players.length);
export const proposals = (s: Match) => s.cards[Math.floor((lap(s) - 3) / 3)];
export const face = (s: Match) => s.dice[s.turn];
export const where = (s: Match, dir = s.dir, boost = s.boost) =>
  wrap(s.players[who(s)].at + dir * (face(s) + Number(boost)));
export function voyage(names: string[], rounds: number): Match {
  if (names.length < 2 || names.length > 10 || ![6, 10, 14].includes(rounds))
    throw Error("Invalid voyage");
  const keys = Array.from({ length: 16 }, (_, i) => i);
  const islands = shuffled(keys).map((key) => ({
    key,
    kind: Math.floor(key / 4),
    owner: -1,
    level: 0,
  }));
  const players = names.map((name, i) => ({
    name,
    at: Math.floor((i * 16) / names.length),
    stars: 0,
    wood: 3,
    stamps: [],
    sets: 0,
    sail: true,
    guests: 0,
  }));
  const deck = () => shuffled([0, 1, 2, 3]);
  return {
    players,
    islands,
    rounds,
    turn: 0,
    phase: "ready",
    dice: Array.from({ length: rounds * names.length }, () => 1 + rand(6)),
    sunny: Array.from({ length: 4 }, deck).flat(),
    cards: Array.from({ length: 4 }, () => deck().slice(0, 2)),
    priority: shuffled(players.map((_, i) => i)),
    policies: [],
    ballots: [],
    dir: 0,
    boost: false,
    history: [],
  };
}
export function depart(s: Match): Match {
  if (s.phase !== "ready") return s;
  return { ...s, phase: "play" };
}
export function sail(s: Match, dir: number, boost: boolean): Match {
  if (
    s.phase !== "play" ||
    Math.abs(dir) !== 1 ||
    (boost && !s.players[who(s)].sail)
  )
    return s;
  return { ...s, phase: "land", dir, boost };
}
function log(s: Match, text: string) {
  return [text, ...s.history].slice(0, 30);
}
export function vote(s: Match, option: number): Match {
  if (s.phase !== "vote" || ![0, 1].includes(option)) return s;
  const ballots = [...s.ballots, option];
  if (ballots.length < s.players.length) return { ...s, ballots };
  const right = ballots.filter(Boolean).length,
    left = ballots.length - right;
  const cards = proposals(s);
  const policies = left === right ? cards : [cards[right > left ? 1 : 0]];
  return {
    ...s,
    phase: "ready",
    policies,
    ballots: [],
    history: log(
      s,
      left +
        " 대 " +
        right +
        " · " +
        policies.map((i) => laws[i][0]).join(" + ") +
        " 개최!",
    ),
  };
}
export const ports = (s: Match, i: number) =>
  s.islands.filter((t) => t.owner === i).length;
export const order = (s: Match) =>
  s.priority
    .slice()
    .sort(
      (i, j) =>
        s.players[j].stars - s.players[i].stars ||
        ports(s, j) - ports(s, i) ||
        s.players[j].sets - s.players[i].sets,
    );
export function arrival(s: Match, at: number) {
  const i = who(s),
    p = s.players[i],
    t = s.islands[at];
  const stamp = !p.stamps.includes(t.kind);
  const set = stamp && p.stamps.length === 3;
  const sun = s.sunny[lap(s) - 1] === t.kind;
  const extra = (law: number) => (s.policies.includes(law) ? 2 : 0);
  const bonus = (sun ? 2 : 0) + (stamp ? 1 + extra(2) : 0) + (set ? 5 : 0);
  const linked = [wrap(at - 1), wrap(at + 1)].some(
    (j) => s.islands[j].owner === i,
  );
  const special =
    t.owner === -1
      ? {
          name: "항구 건설",
          desc: linked ? "이웃 연결 +2 포함" : "손님이 오면 별 +1",
          wood: -2,
          points: 3 + extra(0) + (linked ? 2 : 0),
          gift: 0,
          build: true,
        }
      : t.owner !== i
        ? {
            name: "교류 방문",
            desc:
              s.players[t.owner].name + "에게도 별 +" + (t.level + extra(1)),
            wood: 0,
            points: 3 + t.level + extra(1),
            gift: t.level + extra(1),
            build: false,
          }
        : t.level === 1
          ? {
              name: "등대 증축",
              desc: "손님이 오면 별 +2",
              wood: -2,
              points: 6 + extra(0),
              gift: 0,
              build: true,
            }
          : {
              name: "야간 개장",
              desc: "등대 축제 열기",
              wood: 0,
              points: 5 + extra(0),
              gift: 0,
              build: false,
            };
  const options = [
    special,
    {
      name: "목재 보급",
      desc: "다음 건축 준비",
      wood: 2 + extra(3) / 2,
      points: 1 + extra(3),
      gift: 0,
      build: false,
    },
  ].map((o) => ({
    ...o,
    points: o.points + bonus,
    enabled: o.wood + p.wood >= 0,
  }));
  if (t.owner >= 0 && t.owner !== i && t.level === 1 && p.wood >= 2) {
    options.push({
      name: "공동 등대",
      desc: "주인 동의 필요",
      wood: -2,
      points: bonus + 6 + extra(0),
      gift: 2 + extra(0),
      build: true,
      enabled: true,
    });
  }
  return { stamp, set, sun, bonus, options };
}
export function settle(s: Match, choice: number): Match {
  if (s.phase !== "land" && s.phase !== "offer") return s;
  if (s.phase === "offer" && choice !== 2 && choice !== 0) return s;
  const i = who(s),
    at = where(s),
    tile = s.islands[at],
    p = s.players[i];
  const { stamp, set, options } = arrival(s, at);
  const opt = options[choice];
  if (!opt?.enabled) return s;
  // The owner answers before either player receives points or pays wood.
  if (s.phase === "land" && choice === 2) return { ...s, phase: "offer" };
  const players = s.players.slice(),
    islands = s.islands.slice();
  players[i] = {
    ...p,
    at,
    stars: p.stars + opt.points,
    wood: p.wood + opt.wood,
    stamps: set ? [] : stamp ? [...p.stamps, tile.kind] : p.stamps,
    sets: p.sets + Number(set),
    sail: p.sail && !s.boost,
  };
  if (opt.build)
    islands[at] = {
      ...tile,
      owner: tile.owner < 0 ? i : tile.owner,
      level: tile.level + 1,
    };
  if (opt.gift) {
    const owner = players[tile.owner];
    players[tile.owner] = {
      ...owner,
      stars: owner.stars + opt.gift,
      guests: owner.guests + 1,
    };
  }
  const turn = s.turn + 1,
    done = turn === s.rounds * players.length;
  const elect = !done && turn % players.length === 0 && (lap(s) + 1) % 3 === 0;
  const note =
    p.name +
    " · " +
    portNames[tile.key] +
    "섬 " +
    opt.name +
    " +" +
    opt.points +
    (set ? " · 도장 완성!" : "") +
    (opt.gift ? " · " + players[tile.owner].name + " +" + opt.gift : "");
  return {
    ...s,
    players: elect ? players.map((x) => ({ ...x, sail: true })) : players,
    islands,
    turn: done ? s.turn : turn,
    phase: done ? "done" : elect ? "vote" : "ready",
    dir: 0,
    boost: false,
    history: log(s, note),
  };
}
