// Round rules shared by the display, scoring and simulation tests.
const pick = (n: number) => Math.floor(Math.random() * n);
export function makeLadder(n: number) {
  // Two columns have just one possible crossing. Vary its parity as well.
  if (n === 2) return Array(5 + pick(4)).fill(0) as number[];
  const edges: number[] = [];
  const size = Math.max(7, n + 3) + pick(3);
  const pool = Array.from({ length: n - 1 }, (_, i) => i);
  while (edges.length < size) {
    const missing = pool.filter((k) => !edges.includes(k));
    const choices = missing.length
      ? missing
      : pool.filter((k) => k !== edges.at(-1));
    edges.push(choices[pick(choices.length)]);
  }
  return edges;
}
export function trace(path: number[], start: number, progress = 1) {
  const lines = path.length + 1;
  const crossings: number[] = [];
  let end = start;
  path.forEach((edge, i) => {
    if (edge === end || edge + 1 === end) {
      crossings.push(i);
      end += edge === end ? 1 : -1;
    }
  });
  // Move continuously along unused junctions. Only spend travel time on
  // horizontal edges actually crossed by this player.
  let remaining =
    Math.max(0, Math.min(1, progress)) * (lines + crossings.length * 1.8);
  let col = start,
    row = 0;
  const y = (r: number) => 2.25 - (4.5 * r) / lines;
  for (const i of crossings) {
    const drop = i + 1 - row;
    if (remaining < drop) return { col, y: y(row + remaining) };
    remaining -= drop;
    row = i + 1;
    const direction = col === path[i] ? 1 : -1;
    if (remaining < 1.8) {
      const f = remaining / 1.8;
      return { col: col + direction * f * f * (3 - 2 * f), y: y(row) };
    }
    remaining -= 1.8;
    col += direction;
  }
  return { col: end, y: y(Math.min(lines, row + remaining)) };
}
// Every player sees the same number of repeats, with an independently drawn order.
export function recallPath(ice: boolean, repeats: number, previous: number[]) {
  const symbols = ice ? 2 : 4,
    size = ice ? 6 : 8;
  const result: number[] = [];
  const remaining = Array<number>(symbols).fill(size / symbols);
  function draw(left: number): boolean {
    if (left < 0 || left > size - result.length) return false;
    if (result.length === size)
      return !left && result.some((x, i) => x !== previous[i]);
    const options = remaining.map((_, i) => i);
    while (options.length) {
      const k = options.splice(pick(options.length), 1)[0];
      if (!remaining[k] || (result.at(-1) === k && result.at(-2) === k))
        continue;
      const same = Number(result.at(-1) === k);
      result.push(k);
      remaining[k]--;
      if (draw(left - same)) return true;
      result.pop();
      remaining[k]++;
    }
    return false;
  }
  if (!draw(repeats)) throw new Error("Invalid recall rules");
  return result;
}
export function worstScore(game: string, scores: number[]) {
  const high = ["timer", "reaction", "slot", "stop"].includes(game);
  const worst = high ? Math.max(...scores) : Math.min(...scores);
  const pool = scores
    .map((v, i) => (v === worst ? i : -1))
    .filter((i) => i >= 0);
  return { worst, loser: pool[pick(pool.length)], ties: pool.length };
}
export function wheelAngle(index: number, size: number) {
  return 4 * 360 - (index * 360) / size;
}
export const spinTime = 2600;
export const spinProgress = (progress: number) =>
  1 - Math.pow(1 - Math.min(1, Math.max(0, progress)), 3);
export const gauge = (seconds: number) => -Math.cos(seconds * 3.65);
export const toothX = (i: number, n: number) => ((i - (n - 1) / 2) * 1.88) / n;
export const toothY = (u: number) =>
  -0.79 + 0.91 * Math.sqrt(1 - u * u) + 0.12 * u * u;
