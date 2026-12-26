import * as T from "three";
import type { Motion } from "./catalog";
export type Bug = "roach" | "ant" | "centipede";
export function insect(scene: T.Scene, kind: Bug) {
  const long = kind === "centipede",
    ant = kind === "ant";
  const root = new T.Group();
  scene.add(root);
  const shell = ant ? 0x35150f : long ? 0xc58a37 : 0x712911;
  const dark = ant ? 0x120a0c : long ? 0x412518 : 0x2b0c06;
  const amber = long ? 0xe9c577 : 0xab5221;
  const sphere = new T.SphereGeometry(1, 28, 18),
    rod = new T.CylinderGeometry(0.62, 1, 1, 8);
  const materials = new Map<number, T.MeshStandardMaterial>();
  function mat(c: number) {
    if (!materials.has(c))
      materials.set(
        c,
        new T.MeshStandardMaterial({
          color: c,
          metalness: 0.16,
          roughness: c === dark ? 0.25 : 0.35,
        }),
      );
    return materials.get(c)!;
  }
  function blob(
    p: T.Object3D,
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    const b = new T.Mesh(sphere, mat(c));
    b.scale.set(w, h, d);
    b.position.set(x, y, z);
    p.add(b);
    return b;
  }
  const up = new T.Vector3(0, 1, 0);
  function limb(p: T.Object3D, c: number, r: number) {
    const b = new T.Mesh(rod, mat(c));
    p.add(b);
    const dir = new T.Vector3();
    return (a: T.Vector3, end: T.Vector3) => {
      dir.subVectors(end, a);
      b.scale.set(r, dir.length() + 0.008, r);
      b.position.lerpVectors(a, end, 0.5);
      b.quaternion.setFromUnitVectors(up, dir.normalize());
    };
  }
  const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
  const segments = Array.from({ length: long ? 15 : 3 }, (_, i) => {
    const p = new T.Group();
    root.add(p);
    p.position.y = long ? 1.49 - i * 0.22 : 0.36 - i * 0.34;
    if (long) {
      const w = 0.24 - 0.064 * Math.pow((i - 6) / 9, 2);
      blob(p, dark, 0, -0.049, 0, w, 0.21, 0.161);
      blob(p, shell, 0, 0, 0.035, w, 0.184, 0.163);
      for (const s of [-1, 0, 1])
        blob(
          p,
          s ? dark : 0x855324,
          s * w * 0.56,
          0,
          0.175 - Math.abs(s) * 0.021,
          0.027,
          0.161,
          0.025,
        );
    }
    return p;
  });
  const head = new T.Group();
  root.add(head);
  head.position.y = long ? 1.76 : ant ? 0.95 : 1.14;
  const size = long ? 0.238 : ant ? 0.49 : 0.39;
  blob(head, shell, 0, 0, 0, size, size * 0.95, size * 0.72);
  if (ant) {
    blob(root, dark, 0, -1.15, 0, 0.64, 0.86, 0.61);
    blob(root, shell, 0, -0.35, 0, 0.21, 0.29, 0.22);
    blob(root, dark, 0, 0.13, 0, 0.37, 0.51, 0.39);
    for (let i = -2; i <= 2; i++) {
      const a = new T.Mesh(
        new T.TorusGeometry(
          Math.sqrt(1 - (i * 0.31) ** 2) * 0.62,
          0.019,
          6,
          42,
        ),
        mat(0x613326),
      );
      a.position.y = -1.15 + i * 0.267;
      a.rotation.x = Math.PI / 2;
      root.add(a);
    }
  } else if (!long) {
    blob(root, dark, 0, -0.36, 0, 0.817, 1.46, 0.38);
    for (let i = 0; i < 8; i++)
      blob(
        root,
        i % 2 ? dark : shell,
        0,
        0.48 - i * 0.265,
        0.02,
        0.816 - 0.01 * (i - 3) ** 2,
        0.29,
        0.34,
      );
    for (const s of [-1, 1]) {
      blob(
        root,
        shell,
        s * 0.319,
        -0.527,
        0.227,
        0.433,
        1.272,
        0.236,
      ).rotation.z = -s * 0.077;
      for (let j = 0; j < 10; j++) {
        const f = j / 10;
        const curve = new T.CatmullRomCurve3([
          v(s * 0.16, 0.58, 0.36),
          v(s * (0.06 + 0.61 * f), -0.35, 0.47 - 0.49 * (f - 0.43) ** 2),
          v(s * (0.17 + 0.38 * f), -1.59 + 0.19 * f, 0.34),
        ]);
        root.add(
          new T.Mesh(
            new T.TubeGeometry(curve, 16, 0.009, 5),
            mat(j % 2 ? 0x913f15 : 0x491c07),
          ),
        );
      }
      limb(root, dark, 0.059)(v(s * 0.29, -1.51, 0), v(s * 0.48, -2.02, 0.04));
    }
    blob(root, amber, 0, 0.792, 0.176, 0.66, 0.563, 0.285);
    blob(root, dark, 0, 0.8, 0.21, 0.578, 0.511, 0.369);
    blob(root, shell, 0, 0.73, 0.25, 0.41, 0.412, 0.36);
  }
  const moves: ((t: number) => void)[] = [];
  for (const s of [-1, 1]) {
    blob(
      head,
      0x080304,
      s * size * 0.78,
      size * 0.29,
      size * 0.42,
      size * 0.26,
      size * 0.34,
      size * 0.28,
    );
    const jaw = new T.Group();
    head.add(jaw);
    jaw.position.set(s * size * 0.45, size * 0.64, 0);
    limb(jaw, dark, 0.106)(v(0, 0, 0), v(s * 0.051, 0.207, 0.031));
    limb(
      jaw,
      dark,
      0.073,
    )(v(s * 0.051, 0.207, 0.031), v(-s * 0.126, 0.316, 0.076));
    moves.push((t) => (jaw.rotation.z = s * (0.16 + 0.33 * Math.sin(t * 17))));
    const feelers = Array.from({ length: 12 }, (_, i) =>
      limb(head, i % 2 ? dark : shell, 0.034 - i * 0.002),
    );
    moves.push((t) => {
      let prev = v(s * size * 0.49, size * 0.56, size * 0.39);
      feelers.forEach((line, i) => {
        const a =
          (ant ? (i < 5 ? 1.21 : -0.26) : 0.29 + i * 0.08) +
          0.27 * Math.sin(t * 4 + s + i * 0.24) +
          0.09 * Math.cos(t * 10 + s);
        const l = ant ? 0.119 : long ? 0.156 : 0.195;
        const end = prev
          .clone()
          .add(
            v(s * Math.sin(a) * l, Math.cos(a) * l, 0.018 * Math.sin(i + t)),
          );
        line(prev, end);
        prev = end;
      });
    });
    segments.forEach((p, i) => {
      const r = long ? 0.024 : ant ? 0.064 : 0.081;
      const bones = [
        limb(p, shell, r * 1.27),
        limb(p, dark, r),
        limb(p, long ? amber : shell, r * 0.78),
        limb(p, dark, r * 0.59),
      ];
      const spikes = Array.from({ length: long ? 0 : 5 }, () =>
        limb(p, dark, 0.021),
      );
      moves.push((t) => {
        const a =
          t * (long ? 13 : 18) +
          i * (long ? 0.9 : Math.PI) +
          (s === 1 ? 0 : Math.PI);
        const sweep = long ? 0.36 - i * 0.096 : 1 - i * 1.21;
        const reach =
          (long ? 0.96 + i * 0.048 : ant ? 1.49 : 1.57) + 0.12 * Math.cos(a);
        const knee = v(
          s * reach * 0.56,
          sweep * 0.48 + 0.146 * Math.sin(a),
          0.36,
        );
        const foot = v(
          s * reach,
          sweep + 0.35 * Math.sin(a),
          -0.21 + 0.25 * Math.max(0, Math.cos(a)),
        );
        if (long && i === 14) {
          foot.y -= 1.21;
          foot.x *= 0.68;
        }
        bones[0](v(s * (long ? 0.14 : 0.29), 0, 0), knee);
        const joint = knee.clone().lerp(foot, 0.68);
        bones[1](knee, joint);
        bones[2](joint, foot);
        bones[3](foot, foot.clone().add(v(s * 0.162, sweep * 0.255, 0.022)));
        spikes.forEach((line, j) => {
          const u = knee.clone().lerp(foot, 0.16 * j + 0.1);
          line(u, u.clone().add(v(s * 0.091, -0.116, 0.045)));
        });
      });
    });
  }
  let bite = -1,
    heading = 0,
    prev = new T.Vector2(0.5, 0.5);
  // Pose the articulated hierarchy off scene. Render one batch per shared
  // geometry/material instead of a draw call for every leg joint and hair.
  const batches = new Map<
    string,
    T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>[]
  >();
  root.traverse((node) => {
    if (!(node instanceof T.Mesh)) return;
    const key = node.geometry.id + "-" + node.material.id;
    if (!batches.has(key)) batches.set(key, []);
    batches.get(key)!.push(node);
  });
  scene.remove(root);
  const poses = Array.from(batches.values(), (parts) => {
    const batch = new T.InstancedMesh(
      parts[0].geometry,
      parts[0].material,
      parts.length,
    );
    batch.frustumCulled = false;
    batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
    scene.add(batch);
    return { parts, batch };
  });
  let prevTime = 0;
  return (t: number, m: Motion, aspect: number) => {
    const dt = Math.min(0.08, Math.max(0.001, t - prevTime));
    prevTime = t;
    const pt = m.points?.at(-1);
    if (m.bite && bite < 0) bite = t;
    if (!m.bite) bite = -1;
    const age = bite < 0 ? 0 : t - bite,
      jump = m.mild
        ? 0
        : Math.min(1, age * 7) * Math.min(1, Math.max(0, (1.04 - age) * 3));
    if (pt) {
      const dx = (pt[0] - prev.x) * aspect,
        dy = pt[1] - prev.y;
      if (Math.hypot(dx, dy) > 0.0001) {
        const d = Math.atan2(-dx, -dy) - heading;
        heading +=
          Math.atan2(Math.sin(d), Math.cos(d)) * (1 - Math.exp(-dt * 15));
      }
      prev.set(pt[0], pt[1]);
    } else heading = 0.44 * Math.sin(t * 1.23) - 0.45;
    const sway = (pt ? 0.024 : 0.009) * Math.sin(t * (pt ? 17 : 6));
    root.rotation.set(
      0.19 + jump * 0.58,
      0.17 * Math.cos(t * 2) + sway,
      Math.atan2(Math.sin(heading + sway), Math.cos(heading + sway)) *
        (1 - jump),
    );
    const base = pt ? (long ? 0.31 : 0.396) : long ? 0.679 : 0.84;
    root.scale.setScalar(base + jump * 1.18);
    const y = head.position.y * base;
    root.position.set(
      pt
        ? ((pt[0] - 0.5) * 6 * aspect + Math.sin(heading) * y) * (1 - jump)
        : 0,
      pt
        ? ((0.5 - pt[1]) * 6 - Math.cos(heading) * y) * (1 - jump) - jump * 1.29
        : -0.24,
      0.15,
    );
    if (pt) {
      // Keep the actual head under the hit target even while banking.
      const offset = head.position
        .clone()
        .multiplyScalar(root.scale.x)
        .applyQuaternion(root.quaternion);
      root.position.x = ((pt[0] - 0.5) * 6 * aspect - offset.x) * (1 - jump);
      root.position.y =
        ((0.5 - pt[1]) * 6 - offset.y) * (1 - jump) - jump * 1.29;
    }
    if (long)
      segments.forEach((p, i) => {
        p.position.x = (0.21 * Math.sin(t * 6 - i * 0.44) * i) / 15;
        p.rotation.z = (-0.32 * Math.cos(t * 6 - i * 0.44) * i) / 15;
      });
    moves.forEach((f) => f(pt ? t : t * 0.38));
    root.updateMatrixWorld(true);
    for (const { parts, batch } of poses) {
      parts.forEach((part, i) => batch.setMatrixAt(i, part.matrixWorld));
      batch.instanceMatrix.needsUpdate = true;
    }
  };
}
