import * as T from "three";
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
    side: T.DoubleSide,
  });
  const body = new T.PlaneGeometry(1, 1, 20, 100);
  const uv = body.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * 1.65);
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
      new T.SphereGeometry(1, 36, 24),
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
  oval(upper, "", 0, 0.17, 0, 0.67, 0.34, 0.82);
  oval(upper, "", 0, 0.15, 0.54, 0.46, 0.25, 0.52);
  oval(lower, "#b8a578", 0, -0.14, 0.22, 0.52, 0.16, 0.8);
  oval(lower, "#932139", 0, -0.04, 0.27, 0.48, 0.11, 0.73);
  oval(upper, "#5f1427", 0, 0, 0.29, 0.47, 0.09, 0.72);
  oval(skull, "#30091a", 0, 0, 0.09, 0.44, 0.39, 0.41);
  const tongue = new T.Group();
  skull.add(tongue);
  oval(tongue, "#b81944", 0, -0.055, 1.17, 0.045, 0.03, 0.49);
  for (const side of [-1, 1]) {
    const x = 0.444 * side;
    oval(upper, "#181509", x, 0.26, 0.48, 0.18, 0.16, 0.17);
    oval(upper, "#ffae18", x, 0.29, 0.54, 0.155, 0.143, 0.146);
    oval(upper, "#080402", x * 1.09, 0.32, 0.66, 0.033, 0.121, 0.031);
    oval(upper, "#ffffff", x * 1.09 - 0.03, 0.387, 0.67, 0.025, 0.029, 0.024);
    oval(upper, "", x, 0.42, 0.36, 0.197, 0.078, 0.29).rotation.z = side * 0.32;
    oval(upper, "#120c06", side * 0.224, 0.219, 0.975, 0.048, 0.035, 0.025);
    const fang = new T.Mesh(
      new T.ConeGeometry(0.082, 0.54, 16),
      new T.MeshStandardMaterial({ color: 0xfff8da }),
    );
    fang.position.set(side * 0.285, -0.2, 0.76);
    fang.rotation.x = 3.34;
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
  let start = -1;
  const pos = body.attributes.position;
  const chain = Array.from(
    { length: 101 },
    (_, i) => new T.Vector3(0, -i * 0.063, 0),
  );
  let last = 0;
  return (t: number, m: Motion, aspect: number) => {
    const pt = m.points?.at(-1);
    if (m.bite && start < 0) start = t;
    if (!m.bite) start = -1;
    const dt = Math.min(0.05, t - last);
    last = t;
    const age = start < 0 ? 0 : t - start;
    const jump = m.mild
      ? 0
      : Math.min(1, age * 6) * Math.max(0, Math.min(1, (1.12 - age) * 3));
    const x = pt ? (pt[0] - 0.5) * 6 * aspect : 0.38 * Math.sin(t * 0.9);
    const y = pt ? (0.5 - pt[1]) * 6 : 0.35 + 0.13 * Math.cos(t * 1.3);
    const scale = pt ? (gold ? 0.64 : 0.83) : 1.22;
    chain[0].set(x * (1 - jump), y * (1 - jump), 0.7 + jump * 2);
    const delta = new T.Vector3();
    for (let i = 1; i <= 100; i++) {
      const a = chain[i],
        prev = chain[i - 1],
        u = i / 100;
      if (!pt)
        a.set(
          x + Math.sin(u * 10 + t * 0.74) * Math.min(1, u * 6) * 1.53,
          y - u * 3.7 + 0.7 * Math.sin(u * 9),
          0.35 - u * 0.7,
        );
      else {
        delta.subVectors(a, prev);
        delta.x += Math.sin(i * 0.26 - t * 7) * dt * 0.046;
        if (delta.lengthSq() < 0.00001) delta.y = -1;
        a.copy(prev).addScaledVector(delta.normalize(), 0.066 * scale);
        a.z += (0.02 - a.z) * Math.min(1, dt * 7);
      }
    }
    for (let i = 0; i <= 100; i++) {
      const p = chain[i],
        u = i / 100;
      delta.subVectors(chain[Math.max(0, i - 1)], chain[Math.min(100, i + 1)]);
      const angle = Math.atan2(delta.y, delta.x),
        r =
          scale *
          (0.244 + 0.057 * Math.sin(5 * u)) *
          Math.min(1, (1 - u) * 2.7);
      for (let j = 0; j <= 20; j++) {
        const a = (j / 20 - 0.5) * Math.PI * 2,
          b = Math.sin(a) * r;
        pos.setXYZ(
          i * 21 + j,
          p.x - b * Math.sin(angle),
          p.y + b * Math.cos(angle),
          p.z + Math.cos(a) * r,
        );
      }
    }
    pos.needsUpdate = true;
    body.computeVertexNormals();
    skull.position.copy(chain[0]);
    skull.scale.setScalar(scale + (2.52 - scale) * jump);
    const dir = chain[0].clone().sub(chain[4]).normalize();
    skull.rotation.order = "ZXY";
    skull.rotation.z = pt
      ? (Math.atan2(dir.y, dir.x) + Math.PI / 2) * (1 - jump)
      : Math.sin(t) * 0.1;
    skull.rotation.x = pt ? 0.97 * (1 - jump) : 0.29;
    skull.rotation.y = pt ? 0 : 0.29 * Math.sin(t * 0.92);
    const gape = jump * 0.87 + (!pt ? 0.19 : 0) + 0.035;
    upper.rotation.x = -gape;
    lower.rotation.x = gape;
    tongue.visible = jump < 0.1;
    tongue.scale.z = 0.73 + 0.28 * Math.sin(t * 11) + 0.17 * Math.cos(t * 4);
    tongue.rotation.y = Math.sin(t * 14) * 0.085;
  };
}
