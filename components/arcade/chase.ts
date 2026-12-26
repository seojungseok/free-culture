// The impact sound and the start of the closing jaw share this cue.
export const STRIKE_SECONDS = 0.14;
type Pt = [number, number];

// Build a distance table once per round. Short, tightly spaced stops must
// not produce a burst of speed or a discontinuity at the next tangent.
export function chasePath(
  way: Pt[],
  width: number,
  height: number,
  snake = false,
) {
  const points: Pt[] = [way[0]],
    dist = [0];
  const length = (a: Pt, b: Pt) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  const last = way.length - 1;
  let sprint = 0;
  for (let i = 0; i < last; i++) {
    const a = way[i],
      b = way[i + 1],
      prev = way[Math.max(0, i - 1)],
      next = way[Math.min(last, i + 2)];
    if (i === last - 1) sprint = dist.at(-1)!;
    const len = length(a, b);
    if (len < 0.001) continue;
    const count = Math.max(8, Math.ceil(len / 6));
    const span = Math.min(width, height);
    // Bend long runs across the line of travel. The wave and its first
    // derivative both vanish at the approach to each fingertip.
    const amplitude = snake
      ? Math.min(span * 0.058, len * 0.106) * (i === last - 1 ? 0.42 : 1)
      : 0;
    const waves = Math.max(1, len / (span * 0.46));
    const left = -(b[1] - a[1]) / len,
      up = (b[0] - a[0]) / len;
    const start = len / (length(prev, a) + len),
      end = len / (length(b, next) + len);
    for (let j = 1; j <= count; j++) {
      const k = j / count,
        kr = 1 - k;
      const offset =
        amplitude *
        16 *
        k *
        k *
        kr *
        kr *
        Math.sin(2 * Math.PI * k * waves + i * 1.92);
      const curve = (n: number, bound: number) =>
        Math.min(
          bound - 10,
          Math.max(
            10,
            a[n] +
              (n === 0 ? left : up) * offset +
              (b[n] - a[n]) * k * k * (3 - 2 * k) +
              k *
                kr *
                (kr * start * (b[n] - prev[n]) - k * end * (next[n] - a[n])),
          ),
        );
      const pt: Pt = [curve(0, width), curve(1, height)];
      const distance = length(points.at(-1)!, pt);
      if (distance > 0) {
        points.push(pt);
        dist.push(dist.at(-1)! + distance);
      }
    }
  }
  let index = 1;
  const total = dist.at(-1)!;
  return (progress: number, out: Pt) => {
    if (progress >= 1 || total === 0) {
      out[0] = way[last][0];
      out[1] = way[last][1];
      return;
    }
    const roam = progress / 0.86;
    const run = Math.max(0, (progress - 0.86) / 0.14);
    const d =
      roam < 1
        ? sprint * (roam - 0.025 * Math.sin(roam * 6 * Math.PI))
        : sprint + (total - sprint) * run * run;
    while (index < dist.length - 1 && dist[index] < d) index++;
    const p = points[index - 1],
      q = points[index];
    const u = (d - dist[index - 1]) / (dist[index] - dist[index - 1]);
    out[0] = p[0] + (q[0] - p[0]) * u;
    out[1] = p[1] + (q[1] - p[1]) * u;
  };
}
