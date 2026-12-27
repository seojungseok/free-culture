import type { Board } from "./catalog";

export const tiles = Array.from({ length: 25 }, (_, i) => i);
export const col = (i: number) => i % 5;
export const row = (i: number) => Math.floor(i / 5);
const distance = (i: number, j: number) =>
  Math.abs(col(i) - col(j)) + Math.abs(row(i) - row(j));
const near = tiles.map((i) => tiles.filter((j) => distance(i, j) === 1));
const around = tiles.map((i) =>
  tiles.filter(
    (j) =>
      j !== i &&
      Math.abs(col(i) - col(j)) <= 1 &&
      Math.abs(row(i) - row(j)) <= 1,
  ),
);
const rand = (n: number) => Math.floor(Math.random() * n);
function sample<T>(a: T[]) {
  return a[rand(a.length)];
}
function shuffle<T>(values: T[]) {
  const a = values.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = rand(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export type Table = {
  id: Board;
  cells: number[];
  picked: number[];
  order: number[];
  position: number;
  gems: number[];
  opened: number[];
  gates: number[];
};
type Result = { board: Table; points: number; note: string; renew: boolean };
export const goalRate: Record<Board, number> = {
  bloom: 2.5,
  orbit: 6.5,
  orchard: 4,
  relic: 2.5,
  beacon: 2.4,
};
export const flowerNames = ["장미", "데이지", "제비꽃"];
export const fruitNames = ["사과", "포도", "귤", "배"];
export const goalFor = (id: Board, n: number, laps: number) =>
  Math.ceil(goalRate[id] * n * laps);
export function lowest(scores: number[]) {
  const min = Math.min(...scores);
  return scores.flatMap((s, i) => (s === min ? [i] : []));
}
export function finalPick(errors: number[], participants: number[]) {
  const worst = Math.max(...participants.map((i) => errors[i]));
  const tied = participants.filter((i) => errors[i] === worst);
  return { index: sample(tied), tied: tied.length > 1 };
}

// Encode mirrors as +1 (backslash), -1 (slash). Trace from the left edge.
// A new port always has a four-corner solution, including both top/bottom variants.
export function light(cells: number[]) {
  let x = 0,
    y = 2,
    dx = 1,
    dy = 0;
  const lit: number[] = [],
    line = [[0, 50]];
  while (x >= 0 && x < 5 && y >= 0 && y < 5 && lit.length < 100) {
    const i = y * 5 + x,
      m = cells[i];
    if (i === 14) break;
    if (m) {
      lit.push(i);
      line.push([10 + x * 20, 10 + y * 20]);
      [dx, dy] = [m * dy, m * dx];
    }
    x += dx;
    y += dy;
  }
  const hit = x === 4 && y === 2;
  line.push([
    Math.max(0, Math.min(100, 10 + x * 20)),
    Math.max(0, Math.min(100, 10 + y * 20)),
  ]);
  return { line, lit, hit };
}

export function makeTable(id: Board): Table {
  const t: Table = {
    id,
    cells: tiles.map(() => 0),
    picked: [],
    order: [],
    position: 12,
    gems: [],
    opened: [],
    gates: [],
  };
  if (id === "bloom") {
    const seed = shuffle([0, 2, 4, 10, 12, 14, 20, 22, 24]);
    seed.forEach((i, k) => (t.cells[i] = 1 + (k % 3)));
    t.order = [1 + rand(3)];
  } else if (id === "orbit") {
    t.cells = tiles.map(() => rand(3) + 1);
    t.gates = shuffle(tiles.filter((i) => i !== 12)).slice(0, 5);
    t.cells[12] = 0;
  } else if (id === "orchard") {
    t.cells = tiles.map(() => rand(4));
    t.order = newOrder(t.cells);
  } else if (id === "relic") {
    t.opened = [0, 4, 12, 20, 24];
    t.gems = shuffle(tiles.filter((i) => !t.opened.includes(i))).slice(0, 6);
    t.cells = around.map((a) => a.filter((i) => t.gems.includes(i)).length);
  } else {
    const d = sample([-1, 1]),
      y = 2 + d * (1 + rand(2)),
      a = rand(2),
      b = 2 + rand(2);
    const path = [10 + a, 5 * y + a, 5 * y + b, 10 + b];
    path.forEach((i, k) => (t.cells[i] = k < 2 ? d : -d));
    for (const i of shuffle(path).slice(0, 2 + rand(3))) t.cells[i] *= -1;
  }
  return t;
}

function newOrder(cells: number[]) {
  // Construct a reachable recipe, including orders with duplicate fruit.
  const a = rand(25),
    b = sample(near[a]),
    c = sample(near[b].filter((i) => i !== a));
  return shuffle([cells[a], cells[b], cells[c]]);
}
export function remaining(t: Table) {
  const order = t.order.slice();
  for (const i of t.picked) {
    const j = order.indexOf(t.cells[i]);
    if (j >= 0) order.splice(j, 1);
  }
  return order;
}
export function choices(t: Table): number[] {
  switch (t.id) {
    case "bloom":
      return tiles.filter((i) => !t.cells[i]);
    case "orchard":
      return t.picked.length
        ? near[t.picked.at(-1)!].filter((i) => !t.picked.includes(i))
        : tiles;
    case "relic":
      return tiles.filter((i) => !t.opened.includes(i));
    case "beacon":
      return tiles.filter((i) => !!t.cells[i]);
    case "orbit": {
      const last = t.picked.at(-1) ?? t.position;
      return tiles.filter(
        (i) =>
          i !== t.position &&
          !t.picked.includes(i) &&
          (distance(i, last) === 1 ||
            (t.gates.includes(last) &&
              distance(i, last) === 2 &&
              (col(i) === col(last) || row(i) === row(last)))),
      );
    }
  }
}
function petals(t: Table, i: number) {
  return near[i].filter((j) => t.cells[j] === t.order[0]).length;
}
function rotate(t: Table, i: number) {
  return t.cells.map((v, k) => (k === i ? -v : v));
}
export function suggest(t: Table): number {
  const options = choices(t);
  if (t.id === "beacon") {
    const lit = light(t.cells).lit;
    return (
      lit.find((i) => {
        const next = light(rotate(t, i));
        return next.hit || next.lit.length > lit.length;
      }) ?? lit.at(-1)!
    );
  }
  if (t.id === "relic") {
    // Use only publicly known clues to suggest a likely square.
    const rank = (i: number) =>
      around[i].reduce((v, k) => {
        if (!t.opened.includes(k) || t.gems.includes(k)) return v;
        const left =
          t.cells[k] -
          around[k].filter((j) => t.opened.includes(j) && t.gems.includes(j))
            .length;
        const unseen = around[k].filter((j) => !t.opened.includes(j)).length;
        return left === 0 ? -10 : v + left / unseen;
      }, 0);
    return options.sort((a, b) => rank(b) - rank(a))[0];
  }
  if (t.id === "bloom")
    return options.sort((a, b) => petals(t, b) - petals(t, a))[0];
  function value(b: Table): number {
    if (b.picked.length === 3)
      return b.id === "orchard"
        ? 3 - remaining(b).length
        : b.picked.reduce((v, k) => v + b.cells[k], 0);
    return Math.max(
      ...choices(b).map((i) => value({ ...b, picked: [...b.picked, i] })),
    );
  }
  const ratings = options.map((i) => value({ ...t, picked: [...t.picked, i] }));
  return options[ratings.indexOf(Math.max(...ratings))];
}

// A tap either extends the visible path or commits exactly one turn. The
// completed table remains visible until the next player takes the device.
export function move(t: Table, i: number): Result | null {
  if (!choices(t).includes(i)) return null;
  const b = { ...t, cells: t.cells.slice(), picked: [...t.picked, i] };
  function end(points: number, note: string, renew = false) {
    return { board: b, points, note, renew };
  }
  switch (t.id) {
    case "bloom": {
      const links = petals(t, i);
      b.cells[i] = t.order[0];
      return end(
        1 + links + (links >= 2 ? 2 : 0),
        links > 1 ? "꽃길 완성!" : links ? "꽃 연결" : "새 꽃 심기",
        !b.cells.includes(0),
      );
    }
    case "orbit":
      if (b.picked.length < 3) return end(0, "");
      return end(
        b.picked.reduce((v, k) => v + b.cells[k], 0),
        "별 수집",
      );
    case "orchard": {
      if (b.picked.length < 3) return end(0, "");
      const matches = 3 - remaining(b).length;
      return end(
        matches === 3 ? 5 : matches,
        matches === 3 ? "주문 완성!" : matches + "개 일치",
      );
    }
    case "relic": {
      b.opened = [...t.opened, i];
      const found = t.gems.includes(i);
      return end(
        found ? 4 : b.cells[i] ? 2 : 1,
        found ? "보석 발견!" : b.cells[i] ? "단서 발견" : "빈 땅",
        b.gems.every((g) => b.opened.includes(g)),
      );
    }
    case "beacon": {
      b.cells = rotate(t, i);
      const path = light(b.cells),
        more = path.lit.length > light(t.cells).lit.length;
      return end(
        path.hit ? 6 : more ? 3 : 1,
        path.hit ? "등대 점등!" : more ? "빛 연장" : "거울 회전",
        path.hit,
      );
    }
  }
}

export function nextTable(result: Result, newLap = false): Table {
  const t = result.board;
  if (result.renew) return makeTable(t.id);
  const b = { ...t, picked: [] as number[], cells: t.cells.slice() };
  if (t.id === "bloom") {
    const colors = [1, 2, 3].filter((c) =>
      choices(b).some((i) => near[i].some((j) => b.cells[j] === c)),
    );
    b.order = [sample(colors)];
  } else if (t.id === "orbit") {
    b.position = t.picked.at(-1)!;
    for (const i of newLap ? tiles : [t.position, ...t.picked])
      b.cells[i] = i === b.position ? 0 : rand(3) + 1;
  } else if (t.id === "orchard") {
    t.picked.forEach((i) => (b.cells[i] = rand(4)));
    b.order = newOrder(b.cells);
  }
  return b;
}
