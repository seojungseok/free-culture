import { island, flagship } from "./harborModel";
import * as T from "three";
import { sculpt } from "./emblems";
import type { Board } from "./catalog";

const white = "#fff6d9",
  red = "#fa3843",
  leaf = "#2cc562",
  gold = "#ffb123",
  ink = "#192449";

// Individual pieces are also rendered offline for the touch targets. A full
// table uses one set of shared sprites, never a WebGL context per square.
export const pieces = [
  "rose",
  "daisy",
  "violet",
  "apple",
  "grapes",
  "orange",
  "pear",
  "gem",
  "ship",
  "tower",
  "star",
  "spade",
  "sailboat",
  ...Array.from({ length: 12 }, (_, i) => "isle" + i),
];
export function piece(node: T.Group, key: string) {
  const { orb, block, disk, rim, solid, star, group } = sculpt(node);
  if (key === "sailboat") {
    flagship(node);
    node.rotation.set(0.18, 0.22, -0.04);
    return;
  }
  if (key.startsWith("isle")) {
    const i = Number(key.slice(4));
    island(node, i % 4, Math.floor(i / 4));
    return;
  }
  const flower = pieces.indexOf(key);
  if (flower >= 0 && flower < 3) {
    const n = [6, 10, 5][flower];
    for (let i = 0; i < n; i++) {
      const a = (2 * Math.PI * i) / n;
      const petal = orb(
        [red, white, "#ae65ff"][flower],
        0.58 * Math.sin(a),
        0.58 * Math.cos(a),
        0,
        0.38,
      );
      petal.scale.set(flower === 1 ? 0.52 : 1, 1.18, 0.64);
      petal.rotation.z = -a;
    }
    orb(gold, 0, 0, 0.21, 0.4).scale.z = 0.74;
    orb("#fff5ab", -0.1, 0.12, 0.485, 0.068);
  } else if (["apple", "orange", "grapes", "pear"].includes(key)) {
    if (key === "grapes") {
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 3 - i; j++)
          orb(
            "#9046df",
            0.59 * (j - 1 + i * 0.5),
            0.35 - 0.51 * i,
            0.23 * (j % 2),
            0.39,
          );
    } else if (key === "orange") orb("#ff8f09", 0, -0.12, 0, 0.85);
    else if (key === "pear") {
      orb("#adce28", 0, -0.37, 0, 0.72);
      orb("#badf37", 0, 0.11, 0, 0.515).scale.y = 1.45;
    } else
      for (const d of [-1, 1])
        orb(red, d * 0.26, -0.13, 0, 0.63).scale.y = 1.19;
    block("#7c4520", 0.02, 0.78, 0, 0.12, 0.45, 0.13).rotation.z = -0.28;
    orb(leaf, -0.28, 0.84, 0, 0.24).scale.set(1.55, 0.69, 0.58);
    node.children.at(-1)!.rotation.z = -0.45;
  } else if (key === "star") star(gold, 0, 0, 0, 0.93);
  else if (key === "gem") {
    const g = solid(new T.OctahedronGeometry(1), "#20e2e9", 0, 0, 0);
    g.scale.set(0.82, 1.08, 0.85);
    g.rotation.set(0.28, 0.47, -0.18);
    star(white, -0.53, 0.53, 0.44, 0.27, 4);
  } else if (key === "ship") {
    orb(white, 0, 0.12, 0, 0.5).scale.y = 1.9;
    for (const d of [-1, 1]) orb(red, d * 0.48, -0.48, 0, 0.25).scale.y = 1.85;
    solid(new T.ConeGeometry(0.405, 0.52, 26), red, 0, 0.95, 0);
    disk(ink, 0, 0.2, 0.49, 0.29, 0.1);
    disk("#42dffa", 0, 0.2, 0.56, 0.21, 0.085);
    orb(gold, 0, -0.98, 0, 0.23).scale.y = 1.75;
    node.rotation.z = -0.55;
  } else if (key === "tower") {
    for (let i = 0; i < 4; i++)
      solid(
        new T.CylinderGeometry(
          0.54 - (i + 1) * 0.055,
          0.54 - i * 0.055,
          0.42,
          24,
        ),
        i % 2 ? red : white,
        0,
        -1 + 0.42 * i,
        0,
      );
    solid(new T.CylinderGeometry(0.62, 0.58, 0.135, 32), ink, 0, 0.5, 0);
    const lantern = solid(
      new T.CylinderGeometry(0.31, 0.31, 0.56, 20),
      gold,
      0,
      0.84,
      0,
    );
    lantern.material.emissive.set("#f59915");
    for (const d of [-1, 1]) block(ink, d * 0.34, 0.84, 0, 0.079, 0.66, 0.079);
    solid(new T.ConeGeometry(0.6, 0.53, 24), red, 0, 1.39, 0);
    orb(gold, 0, 1.67, 0, 0.09);
    for (const y of [-0.94, -0.1])
      disk(ink, 0, y, 0.54 - y * 0.04, 0.105, 0.04);
  } else {
    const h = sculpt(group(0, 0, 0, -0.62));
    h.block("#c87532", 0, 0.24, 0, 0.21, 1.2, 0.22);
    h.rim(gold, 0, 0.88, 0, 0.29, 0.09);
    h.relief("#a1c8ef", 0, -0.26, 0, [
      [-0.47, 0.02],
      [0.47, 0.02],
      [0.37, -0.65],
      [0, -0.88],
      [-0.37, -0.65],
    ]);
    h.block("#e2fbff", 0, -0.53, 0.15, 0.1, 0.72, 0.1);
  }
}
export function boardModel(scene: T.Scene, id: Board) {
  const root = new T.Group();
  scene.add(root);
  const { group, block, orb, line, solid, rim } = sculpt(root);
  function add(key: string, x: number, y: number, z: number, scale: number) {
    const g = group(x, y, z);
    g.scale.setScalar(scale);
    piece(g, key);
    return g;
  }
  if (id === "bloom") {
    solid(new T.CylinderGeometry(1.9, 1.55, 0.75, 12), "#b46237", 0, -1.29, 0);
    solid(new T.CylinderGeometry(1.98, 1.91, 0.36, 12), leaf, 0, -0.82, 0);
    for (const i of [-1, 0, 1]) {
      const x = 1.24 * i,
        y = i === 0 ? 1.12 : 0.14;
      block(leaf, x, -0.34, 0, 0.19, 1.91, 0.19);
      orb("#95ea46", x + 0.3, -0.56, 0.36, 0.3).scale.set(1.39, 0.6, 0.62);
      add(["violet", "daisy", "rose"][i + 1], x, y, 0.4, i === 0 ? 1.06 : 0.79);
    }
  } else if (id === "orbit") {
    add("ship", 0.06, 0.12, 0, 1.68);
    rim("#8c69ff", 0, 0, -0.33, 2, 0.09).rotation.set(1.14, 0.33, -0.38);
    for (const [x, y, r] of [
      [-1.43, 1.35, 0.46],
      [1.42, -1.41, 0.67],
      [-2, 0.4, 0.22],
    ])
      add("star", x, y, 0.25, r);
  } else if (id === "orchard") {
    rim("#e59c4a", 0, -0.23, -0.42, 1.75, 0.14);
    for (let i = 0; i < 3; i++)
      block(
        i === 1 ? "#bd602a" : "#efa346",
        0,
        -1.53 + i * 0.42,
        0.4,
        3.3 + i * 0.26,
        0.43,
        1.56,
      );
    add("grapes", 0.12, 1.13, 0, 1);
    add("apple", -0.95, 0.26, 0.48, 1);
    add("orange", 1, 0.24, 0.41, 1.06);
    block("#ffe0a5", 0, -1.1, 1.21, 1.02, 0.75, 0.07);
    add("pear", 0, -1.12, 1.39, 0.3);
  } else if (id === "relic") {
    add("gem", -0.55, 0.11, 0, 1.84);
    add("spade", 1.17, 0.05, 0.84, 1.91);
    for (let i = 0; i < 6; i++)
      solid(
        new T.DodecahedronGeometry(0.37 + (i % 3) * 0.055),
        i % 2 ? "#945230" : "#f2ac49",
        -0.96 + i * 0.49,
        -1.6,
        0.19 + Math.sin(i),
      );
  } else {
    add("tower", 0, 0.04, 0, 1.3);
    solid(new T.CylinderGeometry(1.86, 1.8, 0.5, 24), "#2488f5", 0, -1.69, 0);
    for (const d of [-1, 1]) {
      line("#91f4ff", 0.12, [
        [d * 0.32, -1.48, 0.95],
        [d * 1.08, -1.21, 0.63],
        [d * 1.89, -1.43, 0.34],
      ]);
      solid(
        new T.ConeGeometry(0.52, 1.49, 20),
        gold,
        d * 1.23,
        1.15,
        0,
      ).rotation.z = d * 1.57;
    }
  }
  return (t: number, _motion: unknown, aspect: number) => {
    root.scale.setScalar(Math.min(1, aspect * 1.33));
    root.rotation.set(
      0.14 + 0.03 * Math.sin(t * 1.6),
      -0.16 + 0.14 * Math.sin(t),
      0,
    );
    root.position.y = 0.065 * Math.sin(t * 2) - 0.09;
  };
}
