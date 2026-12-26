import * as T from "three";
import type { Motion } from "./catalog";
export function ladder(scene: T.Scene) {
  const group = new T.Group();
  scene.add(group);
  const rails: T.Mesh[] = [],
    rungs: T.Mesh[] = [],
    pads: T.Mesh<T.BoxGeometry, T.MeshStandardMaterial>[] = [];
  const silver = new T.MeshStandardMaterial({
    color: 0xb7e0ff,
    metalness: 0.33,
    roughness: 0.28,
  });
  const copper = new T.MeshStandardMaterial({ color: 0xfaac36 });
  const geo = new T.CylinderGeometry(0.042, 0.042, 1, 14);
  for (let i = 0; i < 10; i++) {
    const bar = new T.Mesh(geo, silver);
    group.add(bar);
    rails.push(bar);
    bar.scale.y = 4.55;
    const pad = new T.Mesh(
      new T.BoxGeometry(0.38, 0.25, 0.18),
      new T.MeshStandardMaterial(),
    );
    pads.push(pad);
    group.add(pad);
  }
  for (let i = 0; i < 12; i++) {
    const step = new T.Mesh(geo, copper);
    group.add(step);
    rungs.push(step);
    step.rotation.z = Math.PI / 2;
  }
  const marble = new T.Mesh(
    new T.SphereGeometry(0.16, 24, 16),
    new T.MeshStandardMaterial({ color: 0xafff55, emissive: 0x34620a }),
  );
  group.add(marble);
  return (_: number, m: Motion, aspect: number) => {
    const n = m.count || 4,
      step = Math.min(1.45, (5 * aspect) / (n - 1));
    const x = (i: number) => (i - (n - 1) * 0.5) * step;
    rails.forEach((bar, i) => {
      bar.visible = pads[i].visible = i < n;
      bar.position.x = x(i);
      pads[i].position.set(x(i), -2.35, 0);
      pads[i].material.color.set(
        (m.phase === "trace" || m.phase === "done") && i === m.exit
          ? 0xff275a
          : 0x20d2ab,
      );
    });
    const seq = m.path || [];
    rungs.forEach((r, i) => {
      r.visible = i < seq.length;
      r.scale.y = step;
      r.position.set(x(seq[i] + 0.5), 1.87 - i * 0.34, 0);
    });
    marble.visible = m.phase === "trace" || m.phase === "done";
    const v = m.phase === "trace" ? m.value : 1;
    let col = m.used?.at(-1) || 0;
    for (let i = 0; i < seq.length; i++) {
      const k = seq[i],
        delta = col === k ? 1 : col === k + 1 ? -1 : 0;
      col +=
        delta *
        T.MathUtils.smoothstep(
          v * 4.45,
          2.25 - (1.87 - i * 0.34) - 0.145,
          2.25 - (1.87 - i * 0.34) + 0.145,
        );
    }
    marble.position.set(x(col), 2.25 - 4.45 * v, 0.12);
  };
}
