import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { STRIKE_SECONDS } from "./chase";
import type { Motion } from "./catalog";

function skin(gold: boolean) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 1024;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#17180c";
  ctx.fillRect(0, 0, 512, 1024);
  for (let j = -1; j <= 64; j++)
    for (let i = -1; i <= 24; i++) {
      const x = ((i + (j % 2) * 0.5) * 512) / 24,
        y = j * 16;
      const d =
        Math.abs(x / 512 - 0.5) * 3.5 + Math.abs(((j + 16) % 16) - 8) / 8;
      const l =
        d < 0.64
          ? 15
          : d < 0.85
            ? 71
            : d < 1
              ? 12
              : x < 76 || x > 436
                ? 65
                : 37;
      const h = gold ? 36 : 86 + 9 * Math.cos(j * 0.25);
      const g = ctx.createLinearGradient(x - 6, y - 8, x + 5, y + 13);
      const v = l + Math.random() * 8;
      g.addColorStop(0, "hsl(" + h + ",46%," + v + "%)");
      g.addColorStop(0.4, "hsl(" + h + ",54%," + (v + 10) + "%)");
      g.addColorStop(1, "hsl(" + h + ",50%," + v * 0.42 + "%)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(x, y + 15);
      ctx.quadraticCurveTo(x - 21, y - 5, x, y - 12);
      ctx.quadraticCurveTo(x + 21, y - 5, x, y + 15);
      ctx.fill();
    }
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.wrapT = T.RepeatWrapping;
  return t;
}
export function viper(scene: T.Scene, gold: boolean) {
  const tex = skin(gold);
  const hide = new T.MeshStandardMaterial({
    map: tex,
    bumpMap: tex,
    bumpScale: 0.15,
    roughness: 0.38,
  });
  const links = 88,
    sides = 16,
    stride = sides + 1;
  const body = new T.PlaneGeometry(1, 1, sides, links);
  const uv = body.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * 1.65);
  // Ring order runs from the neck towards the tail. Orient faces outwards.
  const index = body.index!.array;
  for (let i = 0; i < index.length; i += 3) {
    const b = index[i + 1];
    index[i + 1] = index[i + 2];
    index[i + 2] = b;
  }
  const pos = body.getAttribute("position") as T.BufferAttribute;
  const normal = body.getAttribute("normal") as T.BufferAttribute;
  pos.setUsage(T.DynamicDrawUsage);
  normal.setUsage(T.DynamicDrawUsage);
  const sin = new Float32Array(stride),
    cos = new Float32Array(stride);
  for (let j = 0; j < stride; j++) {
    const a = (j / sides - 0.5) * 2 * Math.PI;
    sin[j] = Math.sin(a);
    cos[j] = Math.cos(a);
  }
  const radius = new Float32Array(links + 1);
  for (let i = 0; i <= links; i++) {
    const u = i / links;
    radius[i] = (0.244 + 0.057 * Math.sin(5 * u)) * Math.min(1, (1 - u) * 2.7);
  }
  const tube = new T.Mesh(body, hide);
  tube.frustumCulled = false;
  scene.add(tube);
  const skull = new T.Group();
  scene.add(skull);
  function oval(
    p: T.Object3D,
    color: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    const o = new T.Mesh(
      Math.max(w, h, d) > 0.3
        ? new T.SphereGeometry(1, 24, 16)
        : new T.SphereGeometry(1, 14, 10),
      color ? new T.MeshStandardMaterial({ color, roughness: 0.26 }) : hide,
    );
    o.position.set(x, y, z);
    o.scale.set(w, h, d);
    p.add(o);
    return o;
  }
  // Local +Z faces the viewer. The upper and lower jaws hinge independently.
  const upper = new T.Group(),
    lower = new T.Group();
  skull.add(upper, lower);
  oval(upper, "", 0, 0.19, 0, 0.615, 0.3, 0.73);
  oval(upper, "", 0, 0.166, 0.48, 0.475, 0.245, 0.58);
  oval(lower, "#b8a578", 0, -0.14, 0.22, 0.52, 0.16, 0.8);
  oval(lower, "#932139", 0, -0.04, 0.27, 0.48, 0.11, 0.73);
  oval(upper, "#5f1427", 0, 0, 0.29, 0.47, 0.09, 0.72);
  oval(skull, "#37091a", 0, 0, 0.19, 0.43, 0.32, 0.4);
  const tongue = new T.Group();
  skull.add(tongue);
  oval(tongue, "#b81944", 0, -0.055, 1.17, 0.045, 0.03, 0.49);
  for (const side of [-1, 1]) {
    const x = 0.444 * side;
    oval(upper, "#181509", x, 0.26, 0.48, 0.18, 0.16, 0.17);
    oval(upper, "#ffae18", x, 0.29, 0.54, 0.155, 0.143, 0.146);
    oval(upper, "#080402", x * 1.09, 0.32, 0.66, 0.033, 0.121, 0.031);
    oval(upper, "#ffffff", x * 1.09 - 0.03, 0.387, 0.67, 0.025, 0.029, 0.024);
    oval(upper, "", x, 0.36, 0.36, 0.163, 0.082, 0.235).rotation.z =
      side * 0.32;
    oval(upper, "#120c06", side * 0.224, 0.219, 0.975, 0.048, 0.035, 0.025);
    oval(upper, "#8b3140", side * 0.285, -0.033, 0.76, 0.101, 0.062, 0.108);
    const tooth = new T.ConeGeometry(0.075, 0.48, 16, 6);
    const vertices = tooth.attributes.position;
    for (let i = 0; i < vertices.count; i++) {
      const u = vertices.getY(i) / 0.48 + 0.5;
      vertices.setZ(i, vertices.getZ(i) + u * u * 0.064);
    }
    tooth.computeVertexNormals();
    const fang = new T.Mesh(
      tooth,
      new T.MeshStandardMaterial({ color: 0xfff8da }),
    );
    fang.position.set(side * 0.285, -0.25, 0.76);
    fang.rotation.x = 3.21;
    upper.add(fang);
    oval(
      tongue,
      "#eb1948",
      side * 0.095,
      -0.052,
      1.78,
      0.019,
      0.021,
      0.26,
    ).rotation.y = side * 0.42;
  }
  // Batch static details in the space of their own moving joint. Each jaw
  // and the tongue can still move independently, including the shadow pass.
  const painted = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.29,
  });
  for (const joint of [skull, upper, lower, tongue]) {
    const groups = new Map<T.Material, T.BufferGeometry[]>();
    for (const piece of [...joint.children]) {
      if (!(piece instanceof T.Mesh)) continue;
      const g = piece.geometry as T.BufferGeometry;
      piece.updateMatrix();
      g.applyMatrix4(piece.matrix);
      const mat = piece.material === hide ? hide : painted;
      if (mat === hide) {
        // Align scales over the brows and snout without a UV pole on the crown.
        const v = g.attributes.position;
        for (let i = 0; i < v.count; i++)
          g.attributes.uv.setXY(
            i,
            0.5 + v.getX(i) * 0.405,
            0.24 + 0.19 * v.getZ(i) - 0.12 * v.getY(i),
          );
      }
      if (mat === painted) {
        const colors = new Float32Array(g.attributes.position.count * 3);
        for (let i = 0; i < colors.length; i += 3)
          piece.material.color.toArray(colors, i);
        g.setAttribute("color", new T.BufferAttribute(colors, 3));
        piece.material.dispose();
      }
      joint.remove(piece);
      if (!groups.has(mat)) groups.set(mat, []);
      groups.get(mat)!.push(g);
    }
    for (const [mat, parts] of groups) {
      joint.add(new T.Mesh(mergeGeometries(parts), mat));
      for (const g of parts) g.dispose();
    }
  }

  const chain = Array.from({ length: links + 1 }, () => new T.Vector3());
  const spine = chain.map(() => new T.Vector3());
  const delta = new T.Vector3();
  skull.rotation.order = "ZXY";
  let last = 0,
    heading = 0,
    wasTracking = false;
  const smooth = (x: number) => T.MathUtils.smoothstep(x, 0, 1);
  return (t: number, m: Motion, aspect: number) => {
    const pt = m.points?.at(-1);
    const dt = Math.min(0.08, Math.max(0, t - last));
    last = t;
    const age = m.bite ? Math.max(0, t - m.pulse / 1000) : 0;
    const jump = m.mild
      ? 0
      : smooth(age / STRIKE_SECONDS) * (1 - smooth((age - 0.56) / 0.55));
    const x = pt ? (pt[0] - 0.5) * 6 * aspect : 0.38 * Math.sin(t * 0.9);
    const y = pt ? (0.5 - pt[1]) * 6 : 0.35 + 0.13 * Math.cos(t * 1.3);
    // Fit to the shorter side in portrait so the head never fills a lane.
    const fit = Math.min(1, Math.max(0.78, aspect));
    const scale = fit * (pt ? (gold ? 0.47 : 0.49) : 0.9);
    const step = (scale * 7.25) / links;
    // Keep the travelling spine on the floor during a strike. Only the
    // front coils lift towards the camera, then settle back on their path.
    if (!pt || !wasTracking) {
      for (let i = 0; i <= links; i++) {
        const u = i / links;
        chain[i].set(
          x +
            Math.sin(u * 8.5 + 0.75 * Math.sin(t * 0.74)) *
              smooth(u * 5) *
              1.12 *
              fit,
          y - u * 3.15 * fit,
          0.59 - smooth(u * 3) * 0.5,
        );
      }
    }
    if (pt) {
      const dx = x - chain[0].x,
        dy = y - chain[0].y;
      // Resolve long moves in short lengths, so a dropped frame cannot
      // pull the tail straight through the inside of a turn.
      const steps = Math.min(
        12,
        Math.max(1, Math.ceil(Math.hypot(dx, dy) / step)),
      );
      const bend = 0.34 * Math.min(1, Math.hypot(dx, dy) / (steps * step));
      for (let s = 0; s < steps; s++) {
        const neckX = chain[1].x - chain[0].x,
          neckY = chain[1].y - chain[0].y;
        const strideLength = Math.sqrt(neckX * neckX + neckY * neckY);
        const maxYaw = (dt * 9) / steps;
        chain[0].x += dx / steps;
        chain[0].y += dy / steps;
        for (let i = 1; i <= links; i++) {
          const p = chain[i],
            prev = chain[i - 1];
          let ax = p.x - prev.x,
            ay = p.y - prev.y;
          if (ax * ax + ay * ay < 1e-9) ay = -step;
          // Resist folds on tight turns, especially at the base of the skull.
          if (i > 1) {
            ax += (prev.x - chain[i - 2].x) * bend;
            ay += (prev.y - chain[i - 2].y) * bend;
          }
          const k = step / Math.sqrt(ax * ax + ay * ay + 1e-12);
          let vx = ax * k,
            vy = ay * k;
          if (i === 1 && wasTracking && strideLength > 1e-6) {
            const ax0 = neckX / strideLength,
              ay0 = neckY / strideLength;
            const c = Math.cos(maxYaw);
            if (ax0 * vx + ay0 * vy < step * c) {
              const s = Math.sin(maxYaw) * (ax0 * vy >= ay0 * vx ? 1 : -1);
              vx = step * (ax0 * c - ay0 * s);
              vy = step * (ay0 * c + ax0 * s);
            }
          }
          if (i > 1) {
            // A finite bend radius prevents the skin turning inside out.
            const ux = prev.x - chain[i - 2].x,
              uy = prev.y - chain[i - 2].y;
            if (ux * vx + uy * vy < step * step * 0.98) {
              const s = ux * vy >= uy * vx ? 0.19899749 : -0.19899749;
              vx = ux * 0.98 - uy * s;
              vy = uy * 0.98 + ux * s;
            }
          }
          p.x = prev.x + vx;
          p.y = prev.y + vy;
        }
      }
      const angle = Math.atan2(
        chain[0].x - chain[5].x,
        chain[5].y - chain[0].y,
      );
      const diff = angle - heading;
      const turn = Math.atan2(Math.sin(diff), Math.cos(diff));
      heading = wasTracking ? heading + turn * (1 - Math.exp(-dt * 22)) : angle;
      heading = Math.atan2(Math.sin(heading), Math.cos(heading));
      for (let i = 0; i <= links; i++) {
        const p = chain[i];
        p.z = -0.267 + scale * radius[i] + 0.32 * (1 - smooth(i / 14));
      }
    }
    // Filter only the body. The head stays exactly on the touch target.
    const lag = Math.exp(-dt * 17);
    for (let i = 0; i <= links; i++) {
      if (pt && wasTracking) spine[i].lerp(chain[i], 1 - lag * smooth(i / 10));
      else spine[i].copy(chain[i]);
    }
    wasTracking = !!pt;
    const lift = (i: number) => jump * (1 - smooth(i / 36));
    for (let i = 0; i <= links; i++) {
      const p = spine[i],
        a = Math.max(0, i - 1),
        b = Math.min(links, i + 1);
      const f = lift(i),
        g = lift(a) - lift(b);
      delta.subVectors(spine[a], spine[b]);
      delta.x -= x * g;
      delta.y -= y * g;
      delta.z += 2 * g;
      delta.normalize();
      const flat = Math.sqrt(delta.x * delta.x + delta.y * delta.y);
      const sx = flat > 1e-6 ? -delta.y / flat : 1,
        sy = flat > 1e-6 ? delta.x / flat : 0;
      const r = radius[i] * scale;
      // Orthonormal cross-section follows the neck even when raised.
      // No triangle accumulation, trigonometry or allocation per vertex.
      for (let j = 0; j < stride; j++) {
        const nx = sx * sin[j] - sy * delta.z * cos[j],
          ny = sy * sin[j] + sx * delta.z * cos[j],
          nz = flat * cos[j];
        const k = i * stride + j;
        normal.setXYZ(k, nx, ny, nz);
        pos.setXYZ(
          k,
          p.x - x * f + r * nx,
          p.y - y * f + r * ny,
          p.z + 2 * f + r * nz,
        );
      }
    }
    pos.needsUpdate = normal.needsUpdate = true;
    skull.position.set(x * (1 - jump), y * (1 - jump), chain[0].z + jump * 2);
    const headScale = pt ? scale * 0.66 : scale;
    skull.scale.setScalar(headScale + (1.72 * fit - headScale) * jump);
    skull.rotation.z = pt ? heading * (1 - jump) : Math.sin(t) * 0.1;
    skull.rotation.x = pt ? 1.28 * (1 - jump) : 0.29;
    skull.rotation.y = pt ? 0 : 0.29 * Math.sin(t * 0.92);
    const close = smooth((age - STRIKE_SECONDS) / 0.12);
    const gape = jump * (0.87 - 0.6 * close) + (!pt ? 0.19 : 0) + 0.035;
    upper.rotation.x = -gape;
    lower.rotation.x = gape;
    tongue.visible = jump < 0.1;
    tongue.scale.z = 0.73 + 0.28 * Math.sin(t * 11) + 0.17 * Math.cos(t * 4);
    tongue.rotation.y = Math.sin(t * 14) * 0.085;
  };
}
