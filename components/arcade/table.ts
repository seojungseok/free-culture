// The five boards share seats and scoring, never a grid or a set of face-down pieces.
import type { Board } from "./catalog";
const rand = (n: number) => Math.floor(Math.random() * n);
export const list = (n: number) => Array.from({ length: n }, (_, i) => i);
function shuffle<T>(items: T[]) {
  const a = items.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = rand(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export const colors = [
  "#ff7f93",
  "#59ddff",
  "#ffcf55",
  "#ae9aff",
  "#77edab",
  "#ffa261",
  "#f8a9f9",
  "#c6f761",
  "#9fbfff",
  "#ffe4ae",
];
export const fruitNames = ["사과", "포도", "오렌지", "배"];
export const fruitIds = ["apple", "grapes", "orange", "pear"];
export const flowers = ["daisy", "violet", "rose"];
export function polar(x: number, y: number, r: number, d: number) {
  return {
    x: x + Math.sin((d * Math.PI) / 180) * r,
    y: y - Math.cos((d * Math.PI) / 180) * r,
  };
}
type Point = { x: number; y: number };
export const edges: { a: Point; b: Point }[] = [];
export const beds = [
  { x: 180, y: 180 },
  ...list(6).map((i) => polar(180, 180, 56 * Math.sqrt(3), i * 60)),
].map((center) => {
  const vertices = list(6).map((i) =>
    polar(center.x, center.y, 56, i * 60 + 30),
  );
  const sides = vertices.map((a, i) => {
    const b = vertices[(i + 1) % 6];
    const common = edges.findIndex(
      (e) =>
        Math.hypot(e.a.x - b.x, e.a.y - b.y, e.b.x - a.x, e.b.y - a.y) < 0.01,
    );
    return common < 0 ? edges.push({ a, b }) - 1 : common;
  });
  return { ...center, vertices, sides };
});
function garden() {
  const fence = edges.map(() => -1);
  // Start with at most four rails per garden. Never auto-claim a bed.
  for (const i of shuffle(list(edges.length))) {
    if (
      beds.every(
        (b) =>
          !b.sides.includes(i) ||
          b.sides.filter((j) => fence[j] === -2).length < 4,
      )
    )
      fence[i] = -2;
    if (fence.filter((x) => x === -2).length === 14) break;
  }
  return {
    fence,
    owner: beds.map(() => -1),
    prizes: shuffle([3, 3, 4, 4, 5, 5, 6]),
    left: 2,
    season: 1,
  };
}

// Fixed-step disc dynamics, independent of refresh rate. World units match the SVG viewBox.
export type Disc = Point & { seat: number };
export const launch = { x: 180, y: 315 };
function rink() {
  const target = { x: 130 + rand(101), y: 93 + rand(46) };
  const rocks = [
    { x: 64 + rand(51), y: 200 + rand(32) },
    { x: 249 + rand(46), y: 192 + rand(45) },
  ];
  return { target, rocks, discs: [] as Disc[] };
}
export const distance = (a: Point, b: Point) =>
  Math.hypot(a.x - b.x, a.y - b.y);
export function shot(
  r: ReturnType<typeof rink>,
  seat: number,
  angle: number,
  power: number,
) {
  const v = polar(0, 0, 1.25 + power * 0.04, angle);
  const p = [
    ...r.discs.map((d) => ({ ...d, vx: 0, vy: 0 })),
    { ...launch, seat, vx: v.x, vy: v.y },
  ];
  const frames: Disc[][] = [],
    impacts: number[] = [];
  const capture = () =>
    frames.push(p.map(({ seat, x, y }) => ({ seat, x, y })));
  capture();
  for (let step = 0; step < 340; step++) {
    let hit = false;
    for (const a of p) {
      a.x += a.vx;
      a.y += a.vy;
      a.vx *= 0.985;
      a.vy *= 0.985;
      for (const axis of ["x", "y"] as const) {
        const k = axis === "x" ? "vx" : "vy";
        if (a[axis] < 20 || a[axis] > 340) {
          a[axis] = Math.max(20, Math.min(340, a[axis]));
          a[k] *= -0.85;
          hit = true;
        }
      }
      for (const rock of r.rocks) {
        const d = distance(a, rock) || 0.001;
        if (d >= 31) continue;
        const x = (a.x - rock.x) / d,
          y = (a.y - rock.y) / d,
          vel = a.vx * x + a.vy * y;
        a.x = rock.x + 31 * x;
        a.y = rock.y + 31 * y;
        if (vel < 0) {
          a.vx -= 1.86 * vel * x;
          a.vy -= 1.86 * vel * y;
          hit = true;
        }
      }
    }
    for (let i = 0; i < p.length; i++)
      for (let j = i + 1; j < p.length; j++) {
        const a = p[i],
          b = p[j],
          d = distance(a, b);
        if (d >= 26) continue;
        const x = d ? (a.x - b.x) / d : 1,
          y = d ? (a.y - b.y) / d : 0;
        const u = (a.vx - b.vx) * x + (a.vy - b.vy) * y;
        a.x += (x * (26 - d)) / 2;
        a.y += (y * (26 - d)) / 2;
        b.x -= (x * (26 - d)) / 2;
        b.y -= (y * (26 - d)) / 2;
        if (u < 0) {
          a.vx -= x * u * 0.96;
          a.vy -= y * u * 0.96;
          b.vx += x * u * 0.96;
          b.vy += y * u * 0.96;
          hit = true;
        }
      }
    if (hit && (!impacts.length || frames.length - impacts.at(-1)! > 5))
      impacts.push(frames.length);
    if (step % 3 === 2) capture();
    if (step > 60 && p.every((d) => Math.hypot(d.vx, d.vy) < 0.04)) break;
  }
  capture();
  return { frames, impacts };
}
export function rings(dist: number) {
  return dist < 22 ? 7 : dist < 48 ? 4 : dist < 77 ? 2 : 0;
}
function orchard(n: number) {
  return {
    crop: shuffle([5, 7, 9, 11]).map((v) => v + Math.floor(n / 2)),
    votes: list(n).map(() => -1),
    baskets: list(n).map(() => 0),
    weather: rand(4),
  };
}
export function harvest(crop: number[], votes: number[], weather: number) {
  const crowd = crop.map((_, i) => votes.filter((v) => v === i).length);
  return crop.map((c, i) =>
    Math.floor((c + (weather === i ? 3 : 0)) / Math.max(1, crowd[i])),
  );
}
function mine() {
  return {
    depth: 0,
    bag: 0,
    rope: false,
    protected: 0,
    cart: 0,
    vein: rand(2),
    rescues: 0,
    route: [] as number[],
  };
}
export function track(m: ReturnType<typeof mine>, way: number) {
  const hard = way === 1;
  return {
    risk: Math.min(85, (hard ? 23 : 0) + m.depth * 11),
    yield: (hard ? 5 : 2) + (m.vein === way ? 2 : 0) + Math.floor(m.depth / 2),
  };
}
// A convoy waits on three bearings. Each wheel has three openings, one per sector.
export const slots = (phase: number) =>
  [0, 3, 8].map((v) => (v + phase + 120) % 12);
export function reach(rot: number[], target: number) {
  const i = rot.findIndex((p) => !slots(p).includes(target));
  return i < 0 ? 3 : i;
}
function lens(exclude = -1) {
  const target = shuffle(list(12).filter((i) => i !== exclude))[0];
  const rot = shuffle([target - 1, target + 1, target + 2]).map(
    (i) => i + rand(2) * -3,
  );
  return {
    target,
    rot: rot.map((i) => (slots(i).includes(target) ? target + 1 : i)),
    left: 2,
    assist: -1,
    rescued: 0,
  };
}
export function create(id: Board, n: number, laps: number) {
  return {
    id,
    n,
    laps,
    turn: 0,
    scores: list(n).map(() => 0),
    priority: shuffle(list(n)),
    special: list(n).map(() => true),
    note: "",
    history: [] as string[],
    gain: list(n).map(() => 0),
    garden: garden(),
    rink: rink(),
    orchard: orchard(n),
    mine: mine(),
    lens: lens(),
    complete: false,
  };
}
export type Match = ReturnType<typeof create>;
export const seat = (s: Match) => s.turn % s.n;
export const last = (s: Match) => s.turn + 1 === s.laps * s.n;
export const lap = (s: Match) => 1 + Math.floor(s.turn / s.n);
export const ranking = (s: Match) =>
  list(s.n).sort(
    (a, b) => s.scores[b] - s.scores[a] || s.priority[a] - s.priority[b],
  );
export type Action =
  | {
      type: "fence" | "fruit" | "tunnel" | "wheel";
      index: number;
      direction?: number;
    }
  | { type: "surface" | "brace" }
  | { type: "launch"; discs: Disc[] };
export function move(state: Match, action: Action): Match {
  if (state.complete) return state;
  const s = structuredClone(state),
    p = seat(s);
  function give(value: number, i = p) {
    s.gain[i] += value;
    s.scores[i] += value;
  }
  function finish(note: string) {
    s.complete = true;
    s.note = note;
    s.history = [lap(s) + "R · " + (p + 1) + "번 " + note, ...s.history].slice(
      0,
      12,
    );
    return s;
  }
  switch (s.id) {
    case "bloom": {
      if (action.type !== "fence" || s.garden.fence[action.index] !== -1)
        return state;
      const g = s.garden;
      g.fence[action.index] = p;
      g.left--;
      const closed = beds.filter((b, i) => {
        if (g.owner[i] !== -1 || b.sides.some((j) => g.fence[j] === -1))
          return false;
        g.owner[i] = p;
        give(g.prizes[i]);
        return true;
      });
      give(1);
      s.note =
        (closed.length
          ? "꽃밭 " + closed.length + "곳 완성! "
          : "울타리 설치 ") +
        "이번 차례 +" +
        s.gain[p];
      return g.left && g.fence.includes(-1) ? s : finish(s.note);
    }
    case "orbit": {
      if (action.type !== "launch" || action.discs.length !== p + 1)
        return state;
      const r = s.rink;
      r.discs = action.discs;
      if (p < s.n - 1) return finish("착륙! 모두 던지면 점수를 계산해요.");
      const sorted = r.discs
        .slice()
        .sort((a, b) => distance(a, r.target) - distance(b, r.target));
      for (const d of sorted)
        give(rings(distance(d, r.target)) + (d === sorted[0] ? 3 : 0), d.seat);
      return finish(
        "과녁에 가장 가까운 " + (sorted[0].seat + 1) + "번에게 추가 3점!",
      );
    }
    case "orchard": {
      if (
        action.type !== "fruit" ||
        !Number.isInteger(action.index) ||
        action.index < 0 ||
        action.index > 3
      )
        return state;
      const o = s.orchard;
      o.votes[p] = action.index;
      if (p < s.n - 1)
        return finish("선택을 숨겼어요. 다음 분만 화면을 보세요.");
      const portions = harvest(o.crop, o.votes, o.weather);
      const full: number[] = [];
      o.votes.forEach((f, i) => {
        o.baskets[i] |= 1 << f;
        give(portions[f], i);
        if (o.baskets[i] === 15) {
          full.push(i + 1);
          give(8, i);
          o.baskets[i] = 0;
        }
      });
      return finish(
        full.length
          ? full.join("·") + "번이 네 과일 완성! +8점"
          : "수확 공개! 같은 나무는 나눠 가졌어요.",
      );
    }
    case "relic": {
      const m = s.mine;
      if (action.type === "brace" && m.bag > 0 && s.special[p]) {
        s.special[p] = false;
        m.protected = m.bag;
        s.note = "보관함에 " + m.bag + "개를 지켰어요.";
        return s;
      }
      if (action.type === "surface" && m.depth > 0) {
        give(m.bag);
        m.rope = m.depth >= 2;
        return finish(
          "보석 " +
            m.bag +
            "개 회수!" +
            (m.rope && !last(s) ? " 다음 사람에게 안전줄 전달" : ""),
        );
      }
      if (action.type !== "tunnel" || ![0, 1].includes(action.index))
        return state;
      const t = track(m, action.index);
      const fall = rand(100) < t.risk;
      m.cart = action.index;
      m.route.push(m.cart);
      m.depth++;
      m.vein = rand(2);
      if (fall && !m.rope) {
        give(m.protected);
        m.rope = true;
        return finish(
          "낙석! " +
            m.protected +
            "개 보관" +
            (!last(s) ? " · 다음 사람에게 안전줄" : ""),
        );
      }
      if (fall) {
        m.rope = false;
        m.rescues++;
      }
      m.bag += t.yield;
      s.note =
        (fall ? "안전줄로 구조! " : "") +
        t.yield +
        "개 발견 · 광차에 " +
        m.bag +
        "개";
      if (m.depth < 5) return s;
      m.rope = true;
      give(m.bag + 5);
      return finish("광맥 돌파! " + m.bag + "개 회수 + 완주 5점");
    }
    case "beacon": {
      if (
        action.type !== "wheel" ||
        ![0, 1, 2].includes(action.index) ||
        Math.abs(action.direction ?? 0) !== 1
      )
        return state;
      const l = s.lens,
        i = action.index;
      const had = slots(l.rot[i]).includes(l.target);
      if (had) return state;
      l.rot[i] += action.direction!;
      l.left--;
      const open = slots(l.rot[i]).includes(l.target);
      if (open) give(2);
      if (reach(l.rot, l.target) === 3) {
        give(4);
        l.rescued++;
        const assist = l.assist >= 0 && l.assist !== p;
        if (assist) give(2, l.assist);
        return finish(
          "구조 성공! +4점" +
            (assist ? " · " + (l.assist + 1) + "번도 도움 +2점" : ""),
        );
      }
      if (open) l.assist = p;
      s.note = open ? "통로 고정! +2점" : "렌즈 한 칸 회전";
      return l.left ? s : finish(s.note + " · 이번 차례 +" + s.gain[p]);
    }
  }
}
export function advance(state: Match) {
  if (!state.complete || last(state)) return state;
  const s = structuredClone(state);
  s.turn++;
  s.complete = false;
  s.note = "";
  s.gain.fill(0);
  if (s.id === "bloom") {
    if (!s.garden.fence.includes(-1))
      s.garden = { ...garden(), season: s.garden.season + 1 };
    s.garden.left = 2;
  }
  if (s.id === "orbit" && seat(s) === 0) s.rink = rink();
  if (s.id === "orchard" && seat(s) === 0) {
    const o = s.orchard;
    o.crop = o.crop.map((v, i) =>
      o.votes.includes(i)
        ? 4 + rand(4) + Math.floor(s.n / 2)
        : Math.min(22, v + 4),
    );
    o.weather = rand(4);
    o.votes.fill(-1);
  }
  if (s.id === "relic")
    s.mine = { ...mine(), rope: s.mine.rope, rescues: s.mine.rescues };
  if (s.id === "beacon") {
    const l = s.lens;
    if (reach(l.rot, l.target) === 3)
      s.lens = { ...lens(l.target), rescued: l.rescued };
    else l.left = 2;
  }
  return s;
}
