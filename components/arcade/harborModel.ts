import * as T from "three";
import { sculpt } from "./emblems";
const sand = "#ffcf80",
  foam = "#c2fbff",
  red = "#ff4147",
  gold = "#ffc13b",
  white = "#fff7dd",
  navy = "#142e58";
const greens = ["#71d34c", "#ff789e", "#90e4ff", "#be91fa"];

export function island(node: T.Group, kind: number, level: number) {
  const { solid, block, orb, star } = sculpt(node);
  const base = (color: string, y: number, r: number, h: number, top = 1) =>
    solid(new T.CylinderGeometry(r * top, r, h, 12), color, 0, y, 0);
  base(foam, -0.34, 1.69, 0.07);
  base("#27a8bb", -0.28, 1.58, 0.2);
  base("#c48050", -0.16, 1.49, 0.29);
  base(sand, 0, 1.54, 0.18, 0.93);
  base(greens[kind], 0.13, 1.33, 0.14, 0.93);
  for (const [x, z, r] of [
    [1.22, 0.15, 0.26],
    [-0.95, 0.63, 0.25],
    [0.84, 0.82, 0.18],
    [-1.22, -0.52, 0.19],
  ]) {
    orb(kind === 2 ? white : greens[kind], x, 0.25, z, r);
  }
  if (kind === 0) {
    for (const [x, z, h] of [
      [-0.82, -0.4, 1],
      [0.54, -0.45, 1.32],
      [-0.19, 0.33, 0.87],
    ]) {
      if (level && x > -0.5) continue;
      block("#8c4a28", x, 0.4, z, 0.16, 0.55, 0.16);
      for (let j = 0; j < 2; j++)
        solid(
          new T.ConeGeometry((0.44 - 0.07 * j) * h, 0.91 * h, 9),
          j ? "#8aec40" : "#1bb968",
          x,
          0.45 + (0.37 + j * 0.44) * h,
          z,
        );
    }
  } else if (kind === 1) {
    for (const x of level ? [-0.91] : [-0.82, 0.06, 0.81]) {
      const y = x === 0.06 ? 1.36 : 0.91;
      block("#92472d", x, y / 2 + 0.17, -0.35, 0.19, y, 0.19);
      for (let j = 0; j < 5; j++) {
        const a = (j * 2 * Math.PI) / 5;
        orb(
          j % 2 ? "#ff3e65" : "#ff99bd",
          x + 0.29 * Math.sin(a),
          y + 0.29 * Math.cos(a),
          -0.23,
          0.27,
        );
      }
      orb(gold, x, y, -0.05, 0.23);
    }
  } else if (kind === 2) {
    for (const [x, h] of [
      [-0.68, 1.38],
      [0.32, 1.95],
      [0.9, 1],
    ]) {
      if (level && x > 0) continue;
      solid(
        new T.ConeGeometry(h * 0.45, h, 7),
        "#437ad3",
        x,
        0.17 + h / 2,
        -0.37,
      );
      solid(
        new T.ConeGeometry(h * 0.25, h * 0.52, 7),
        white,
        x,
        0.24 + h * 0.74,
        -0.37,
      );
    }
  } else {
    for (const x of level ? [-0.86] : [-0.73, 0.08, 0.81]) {
      const c = solid(
        new T.OctahedronGeometry(0.69),
        x === 0.08 ? "#ffd853" : "#853af5",
        x,
        0.85,
        -0.3,
      );
      c.rotation.z = -0.43 * x;
      c.scale.set(0.68, x === 0.08 ? 1.72 : 1.21, 0.65);
    }
    star(gold, -0.97, 1.67, -0.17, 0.25, 4);
  }
  if (level) {
    for (let i = 0; i < 4; i++)
      block("#aa5827", 0, 0.21, 0.93 + i * 0.27, 0.69, 0.14, 0.23, 0.03);
    for (const x of [-0.4, 0.4])
      block("#7e4628", x, 0.21, 1.64, 0.13, 0.65, 0.13);
    if (level === 1) {
      block(white, 0.27, 0.64, 0.22, 1.23, 0.91, 1.14);
      solid(
        new T.ConeGeometry(1.17, 0.97, 4),
        red,
        0.27,
        1.5,
        0.22,
      ).rotation.y = Math.PI / 4;
      block(navy, 0.22, 0.55, 0.8, 0.4, 0.65, 0.1);
      block(gold, 0.67, 0.7, 0.81, 0.26, 0.3, 0.1);
    } else {
      for (let j = 0; j < 4; j++)
        base(j % 2 ? white : red, 0.41 + j * 0.43, 0.6 - 0.05 * j, 0.45, 0.91);
      base(navy, 1.97, 0.61, 0.14);
      base(gold, 2.2, 0.39, 0.39);
      for (const d of [-1, 1])
        block(navy, d * 0.31, 2.22, 0.22, 0.08, 0.5, 0.1);
      solid(new T.ConeGeometry(0.61, 0.48, 12), red, 0, 2.64, 0);
      orb(gold, 0, 2.95, 0, 0.11);
    }
  }
  node.rotation.set(0.49, -0.32, 0.02);
}

export function flagship(node: T.Group) {
  const { relief, block, disk, orb, line, star } = sculpt(node);
  relief(
    "#9c4627",
    0,
    0,
    -0.51,
    [
      [-1.58, -0.05],
      [1.7, -0.05],
      [1.03, -0.82],
      [-1, -0.82],
    ],
    1,
    0.09,
  );
  block(gold, 0, -0.09, 0, 3.35, 0.19, 1.22);
  block(white, 0, -0.29, 0.565, 2.86, 0.1, 0.06);
  for (const x of [-0.86, -0.28, 0.3, 0.86])
    disk(navy, x, -0.53, 0.58, 0.125, 0.09);
  block("#743d22", -0.29, 1.06, 0, 0.13, 2.58, 0.14);
  orb(gold, -0.29, 2.45, 0, 0.13);
  relief(
    red,
    -0.29,
    2.23,
    0,
    [
      [0, 0.13],
      [-0.9, -0.08],
      [0, -0.24],
    ],
    0.08,
  );
  relief(
    white,
    -0.13,
    0.14,
    0,
    [
      [0, 0],
      [1.62, 0],
      [0, 2.03],
    ],
    0.09,
  );
  relief(
    "#ff6336",
    -0.48,
    0.18,
    0,
    [
      [0, 0],
      [-1.06, 0.03],
      [0, 1.59],
    ],
    0.08,
  );
  star("#ff9922", 0.35, 0.79, 0.16, 0.38);
  line(foam, 0.084, [
    [-1.78, -0.65, 0.42],
    [-0.84, -0.91, 0.66],
    [0.7, -0.9, 0.62],
    [1.62, -0.5, 0.36],
  ]);
}
export function harborModel(scene: T.Scene) {
  const root = new T.Group();
  scene.add(root);
  const isle = new T.Group();
  island(isle, 0, 2);
  root.add(isle);
  isle.position.set(1.14, -0.7, -0.53);
  const boat = new T.Group();
  flagship(boat);
  root.add(boat);
  boat.position.set(-0.91, -1, 1);
  const { orb, star } = sculpt(root);
  orb("#16bbd2", 0, -1.52, -0.6, 1).scale.set(2.88, 0.6, 2.93);
  star(gold, -2.2, 1.53, 0, 0.39, 4);
  star(white, -1.6, 1.97, 0, 0.16, 4);
  return (t: number, _: unknown, aspect: number) => {
    boat.rotation.set(0.18, 0.21, Math.sin(t * 2.1) * 0.08);
    boat.position.y = -0.92 + Math.sin(t * 2.1) * 0.105;
    root.rotation.set(0.16, 0.12 * Math.sin(t), 0.02);
    root.scale.setScalar(Math.min(0.93, aspect * 0.93));
  };
}
