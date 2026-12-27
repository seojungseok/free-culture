import * as T from "three";
import { sculpt } from "./emblems";
export function yutModel(scene: T.Scene) {
  const root = new T.Group();
  scene.add(root);
  const { group, disk, rim } = sculpt(root);
  const sticks = [0, 1, 2, 3].map((i) => {
    const a = group(
      (i - 1.5) * 0.82,
      i % 2 ? 0.16 : -0.12,
      0,
      (1.5 - i) * 0.13 - 0.28,
    );
    const { solid, block } = sculpt(a);
    const shape = new T.Shape();
    shape.absarc(0, 0, 0.327, 0, Math.PI, false);
    shape.closePath();
    const stick = solid(
      new T.ExtrudeGeometry(shape, {
        depth: 3.55,
        bevelThickness: 0.05,
        bevelSize: 0.026,
        bevelSegments: 4,
      }),
      "#cf7632",
      0,
      1.775,
      0,
    );
    stick.rotation.x = Math.PI / 2;
    block("#ffcf7c", 0, 0, -0.022, 0.65, 3.56, 0.08, 0.04);
    for (const h of [-1.27, 1.27])
      block("#a03917", 0, h, -0.069, 0.64, 0.085, 0.02);
    for (const h of [-1, 0, 1])
      for (const d of [-1, 1])
        block("#67240c", 0, h, 0.32, 0.077, 0.65, 0.088, 0.03).rotation.z =
          d * 0.64;
    a.rotation.y = i % 2 === 0 ? 2.85 : -0.04;
    return a;
  });
  for (const i of [-1, 1]) {
    disk("#ffdf84", 1.66 + 0.53 * i, -1.29 - 0.24 * i, 0.79, 0.53, 0.36);
    disk(
      i < 0 ? "#fe343a" : "#1873e5",
      1.66 + 0.53 * i,
      -1.29 - 0.24 * i,
      1,
      0.45,
      0.12,
    );
    rim("#ffe9a0", 1.66 + 0.53 * i, -1.29 - 0.24 * i, 1.09, 0.26, 0.032);
  }
  return (t: number, _motion: unknown, aspect: number) => {
    root.scale.setScalar(Math.min(1, aspect * 1.02));
    root.rotation.set(0.21, -0.16 + 0.09 * Math.cos(t), 0.14);
    sticks.forEach((stick, i) => {
      stick.position.y = (i % 2 ? 0.16 : -0.12) + 0.1 * Math.sin(t * 2 + i);
    });
  };
}
