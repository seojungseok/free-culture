import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { Game, Motion } from "./catalog";

const ink = "#142143",
  ivory = "#fff7df",
  gold = "#ffb123",
  coral = "#ff384a",
  aqua = "#13dcb7",
  blue = "#1479df";
type Point = [number, number];
type Vertex = [number, number, number];

// All dimensions are in camera units. The same solids are used by the offline
// thumbnail renderer and the lightweight, animated WebGL game previews.
export function sculpt(parent: T.Object3D) {
  function group(x = 0, y = 0, z = 0, angle = 0) {
    const child = new T.Group();
    child.position.set(x, y, z);
    child.rotation.z = angle;
    parent.add(child);
    return child;
  }
  function solid(
    g: T.BufferGeometry,
    color: string,
    x: number,
    y: number,
    z: number,
  ) {
    const mesh = new T.Mesh(
      g,
      new T.MeshStandardMaterial({
        color,
        metalness: color === gold ? 0.48 : 0.1,
        roughness: 0.28,
      }),
    );
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }
  function block(
    c: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r = 0.12,
  ) {
    return solid(new RoundedBoxGeometry(w, h, d, 3, r), c, x, y, z);
  }
  function orb(c: string, x: number, y: number, z: number, r: number) {
    return solid(new T.SphereGeometry(r, 32, 20), c, x, y, z);
  }
  function rim(
    c: string,
    x: number,
    y: number,
    z: number,
    r: number,
    w: number,
  ) {
    return solid(new T.TorusGeometry(r, w, 12, 56), c, x, y, z);
  }
  function disk(
    c: string,
    x: number,
    y: number,
    z: number,
    r: number,
    d: number,
  ) {
    const m = solid(new T.CylinderGeometry(r, r, d, 64), c, x, y, z);
    m.rotation.x = Math.PI / 2;
    return m;
  }
  function line(c: string, r: number, points: Vertex[]) {
    const curve = new T.CatmullRomCurve3(
      points.map((v) => new T.Vector3(...v)),
    );
    const m = solid(
      new T.TubeGeometry(curve, points.length * 6, r, 12),
      c,
      0,
      0,
      0,
    );
    for (const p of [points[0], points.at(-1)!]) orb(c, ...p, r);
    return m;
  }
  function relief(
    c: string,
    x: number,
    y: number,
    z: number,
    points: Point[],
    d = 0.12,
    b = 0.045,
  ) {
    const s = new T.Shape(points.map((v) => new T.Vector2(...v)));
    const g = new T.ExtrudeGeometry(s, {
      depth: d,
      bevelSegments: 4,
      bevelSize: b,
      bevelThickness: b,
    });
    return solid(g, c, x, y, z);
  }
  function star(c: string, x: number, y: number, z: number, r: number, n = 5) {
    return relief(
      c,
      x,
      y,
      z,
      Array.from({ length: n * 2 }, (_, i) => {
        const a = (i * Math.PI) / n,
          l = i % 2 ? r * (n === 4 ? 0.31 : 0.54) : r;
        return [Math.sin(a) * l, Math.cos(a) * l] as Point;
      }),
      r * 0.23,
      r * 0.095,
    );
  }
  function question(c: string, x: number, y: number, z: number, size: number) {
    const node = group(x, y, z);
    node.scale.setScalar(size);
    const q = sculpt(node);
    q.line(c, 0.205, [
      [-0.55, 0.57, 0],
      [-0.34, 0.88, 0],
      [0.12, 0.95, 0],
      [0.48, 0.76, 0],
      [0.53, 0.39, 0],
      [0.3, 0.13, 0],
      [0, -0.07, 0],
      [-0.04, -0.31, 0],
    ]);
    q.orb(c, -0.04, -0.92, 0, 0.244);
    return node;
  }
  return { group, solid, block, orb, rim, disk, line, relief, star, question };
}

export function emblem(scene: T.Scene, id: Game) {
  const root = new T.Group();
  const { group, block, orb, rim, disk, line, relief, star, question } =
    sculpt(root);
  let tilt = -0.24,
    pitch = 0.14,
    roll = 0,
    width = 5.2;
  let animate: ((t: number, m: Motion, hit: number) => void) | undefined;
  switch (id) {
    case "number": {
      // Three separate glyphs with real depth, readable down to a 90px card.
      const two = group(-1.76, -0.46, -0.55, 0.09);
      const a = sculpt(two);
      a.line("#2adcff", 0.26, [
        [-0.7, 0.68, 0],
        [-0.51, 1.05, 0],
        [0, 1.19, 0],
        [0.54, 0.99, 0],
        [0.65, 0.52, 0],
        [0.32, 0.06, 0],
        [-0.41, -0.63, 0],
        [-0.62, -1.04, 0],
        [-0.25, -1.075, 0],
        [0.59, -1.09, 0],
      ]);
      const seven = group(1.7, -0.18, -0.38, -0.24);
      sculpt(seven).relief(
        "#ff5340",
        0,
        0,
        0,
        [
          [-0.85, 1.21],
          [0.88, 1.21],
          [0.88, 0.86],
          [-0.12, -1.27],
          [-0.64, -1.27],
          [0.36, 0.84],
          [-0.85, 0.84],
        ],
        0.45,
        0.084,
      );
      const q = question("#ffbd13", 0, 0.32, 0.66, 1.58);
      star(ivory, -1.86, 1.71, 0, 0.31, 4);
      star(ivory, 1.65, 1.61, 0.2, 0.19, 4);
      tilt = -0.13;
      roll = 0.06;
      animate = (t) => {
        q.position.y = 0.32 + 0.13 * Math.sin(t * 2.6);
      };
      break;
    }
    case "memory": {
      // Two hemispheres and rounded convolutions, with a moving recall cue.
      for (const s of [-1, 1]) {
        const hemisphere = group(s * 0.96, 0, 0);
        const a = sculpt(hemisphere);
        a.orb("#e34287", 0, 0.04, 0, 1).scale.set(1.04, 1.69, 1);
        for (const [x, y, r] of [
          [-0.3, 1.13, 0.64],
          [0.41, 0.67, 0.79],
          [0.56, -0.33, 0.77],
          [-0.04, -1, 0.83],
          [-0.45, 0.12, 0.48],
        ]) {
          a.orb("#ff79ac", x * s, y, 0.05, r);
        }
        const fold = (p: Vertex[]) =>
          a.line(
            "#ff89b8",
            0.225,
            p.map(([x, y, z]) => [x * s, y, z]),
          );
        fold([
          [-0.52, 0.34, 0.84],
          [-0.5, 0.86, 0.75],
          [-0.22, 1.13, 0.72],
          [0.13, 1.13, 0.58],
        ]);
        fold([
          [0.63, 0.71, 0.76],
          [0.29, 0.49, 0.92],
          [0.25, 0.16, 0.98],
          [-0.04, -0.14, 0.97],
          [-0.49, -0.28, 0.87],
        ]);
        fold([
          [0.98, -0.14, 0.62],
          [0.68, -0.4, 0.8],
          [0.22, -0.65, 0.91],
          [0.06, -1.17, 0.83],
        ]);
        fold([
          [-0.5, -0.86, 0.74],
          [-0.44, -1.18, 0.72],
          [-0.23, -1.44, 0.65],
        ]);
      }
      const flash = star("#ffcd39", 1.59, 1.36, 1.03, 0.68, 4);
      star(ivory, 2.23, 0.76, 1, 0.23, 4);
      star(ivory, -1.94, 1.36, 0.63, 0.32, 4);
      tilt = 0.09;
      roll = 0.11;
      pitch = 0.05;
      animate = (t) => {
        flash.scale.setScalar(0.92 + 0.16 * Math.sin(t * 3.5));
      };
      break;
    }
    case "mission": {
      block("#ff6926", 0, 0, 0, 3.5, 4.25, 0.52, 0.25);
      block(ivory, 0, -0.07, 0.29, 3.05, 3.76, 0.14, 0.14);
      block("#433880", 0, 1.91, 0.42, 1.65, 0.68, 0.33, 0.15);
      block("#8f8bc4", 0, 1.88, 0.6, 1.14, 0.11, 0.045);
      for (let i = 0; i < 3; i++) {
        const y = 0.85 - 0.89 * i;
        for (const s of [-1, 1])
          block(
            "#97afd6",
            0.46,
            y + s * 0.121,
            0.38,
            s === 1 ? 1.38 : 1.04,
            0.132,
            0.1,
          );
        block(i === 2 ? "#ffd591" : "#2dba96", -0.89, y, 0.4, 0.62, 0.62, 0.14);
        if (i !== 2) {
          block(ivory, -1, y - 0.05, 0.5, 0.135, 0.32, 0.09).rotation.z = 0.78;
          block(ivory, -0.77, y + 0.036, 0.5, 0.14, 0.54, 0.09).rotation.z =
            -0.63;
        }
      }
      for (const s of [-1, 1])
        block(
          coral,
          1.29 + s * 0.31,
          -1.86,
          0.6,
          0.49,
          1.22,
          0.15,
          0.04,
        ).rotation.z = s * 0.35;
      disk("#f58513", 1.29, -1.11, 0.72, 0.94, 0.27);
      rim(gold, 1.29, -1.11, 0.864, 0.81, 0.118);
      star("#ffe35b", 1.29, -1.11, 0.89, 0.57);
      roll = -0.16;
      tilt = -0.3;
      break;
    }
    case "pick": {
      for (let i = -1; i <= 1; i++) {
        const card = group(
          i * 1.36,
          -0.16 * Math.abs(i),
          i === 0 ? 0.42 : -0.23,
          -i * 0.42,
        );
        const a = sculpt(card);
        a.block(ivory, 0, 0, 0, 2.29, 3.36, 0.22, 0.17);
        a.block(
          i === 0 ? "#972bea" : i > 0 ? "#186fff" : "#fa265c",
          0,
          0,
          0.105,
          2.08,
          3.15,
          0.13,
          0.13,
        );
        if (!i) a.question("#ffdc4c", 0, 0, 0.28, 0.93);
        for (const s of [-1, 1])
          a.star(ivory, s * 0.71, -s * 1.18, 0.18, 0.18, 4);
      }
      tilt = 0.08;
      width = 6.2;
      roll = 0.11;
      break;
    }
    case "slot": {
      for (const s of [-1, 1]) {
        const frame = group(s * 0.95, s * 0.22, s * 0.56, -s * 0.24);
        const a = sculpt(frame);
        a.block(ivory, 0, 0, 0, 2.97, 3.62, 0.28, 0.16);
        a.block("#54d8ff", 0, 0.18, 0.147, 2.59, 2.79, 0.11, 0.1);
        a.disk("#ffb92b", 0.63, 0.97, 0.25, 0.38, 0.12);
        a.relief("#2563be", 0, 0.1, 0.24, [
          [-1.23, -0.95],
          [-1.23, -0.33],
          [-0.48, 0.89],
          [0.87, -0.95],
        ]);
        a.relief(
          "#fffeee",
          -0.47,
          0.97,
          0.39,
          [
            [-0.23, -0.34],
            [0, 0],
            [0.26, -0.34],
            [0.06, -0.28],
            [-0.09, -0.4],
          ],
          0.04,
          0.015,
        );
        a.relief("#17b38f", 0, 0.12, 0.35, [
          [-0.79, -0.92],
          [0.53, 0.34],
          [1.23, -0.42],
          [1.23, -0.92],
        ]);
        a.block("#1687e7", 0, -0.96, 0.44, 2.56, 0.5, 0.16, 0.08);
        a.block("#79f5ff", -0.57, -0.9, 0.52, 1.08, 0.095, 0.04);
        a.block("#79f5ff", 0.36, -1.06, 0.52, 0.63, 0.076, 0.05);
        a.block("#fbc446", 0, 1.75, 0.28, 1.14, 0.36, 0.1, 0.03).rotation.z =
          -0.11;
      }
      width = 5.9;
      tilt = -0.17;
      break;
    }
    case "reaction": {
      block(ink, 0, 0, 0, 2.26, 4.97, 1.19, 0.44);
      block("#374264", 0, 0, 0.44, 2.07, 4.79, 0.46, 0.26);
      const colors = [coral, "#ffb718", "#02e554"];
      const lights = colors.map((c, i) => {
        const y = 1.49 - i * 1.49;
        rim(ink, 0, y, 0.75, 0.682, 0.132);
        const lamp = orb(c, 0, y, 0.74, 0.61);
        lamp.scale.z = 0.57;
        return lamp.material;
      });
      tilt = -0.42;
      roll = -0.22;
      animate = (_, m) => {
        const preview = m.phase === "setup";
        const on = m.phase === "play" ? 2 : m.phase === "wait" ? 0 : -1;
        lights.forEach((a, i) => {
          a.color
            .set(colors[i])
            .multiplyScalar(preview || on === i ? 1 : 0.065);
          a.emissive.set(colors[i]);
          a.emissiveIntensity = preview
            ? i === 2
              ? 0.24
              : 0.035
            : on === i
              ? 0.78
              : 0;
        });
        if (!preview) {
          root.rotation.set(0, 0, 0);
          root.scale.multiplyScalar(0.8);
          root.position.y = 0.34;
        }
      };
      break;
    }
    case "tap": {
      disk(ink, 0, 0, -0.45, 2.21, 0.8);
      rim("#48669d", 0, 0, -0.82, 2.06, 0.154);
      rim(gold, 0, 0, -0.08, 2, 0.19);
      disk("#b61138", 0, 0, 0.25, 1.63, 0.7);
      rim("#ff2441", 0, 0, 0.6, 1.43, 0.2);
      disk("#ff2543", 0, 0, 0.65, 1.44, 0.27);
      relief(
        ivory,
        0,
        0,
        0.8,
        [
          [-0.04, 1.07],
          [0.53, 1.07],
          [0.04, 0.24],
          [0.7, 0.24],
          [-0.27, -1.1],
          [-0.07, -0.14],
          [-0.68, -0.14],
        ],
        0.06,
      );
      for (let i = -1; i <= 1; i++)
        block(
          "#ffe034",
          i * 1.03,
          2.4 - Math.abs(i) * 0.33,
          0.66,
          0.19,
          0.72,
          0.21,
        ).rotation.z = -i * 0.54;
      pitch = -0.68;
      tilt = -0.14;
      roll = 0.12;
      animate = (_, m, hit) => {
        root.scale.z *= 1 - 0.31 * hit;
        root.position.y -= 0.17 * hit;
      };
      break;
    }
    case "stop": {
      block(ink, 0, 0, 0, 5.54, 1.88, 0.83, 0.38);
      block("#475882", 0, 0, 0.41, 5.28, 1.6, 0.22, 0.18);
      block("#131d40", 0, 0, 0.57, 4.97, 1.28, 0.21, 0.16);
      for (let i = -6; i <= 6; i++) {
        block(
          i === 0 ? gold : Math.abs(i) > 4 ? coral : aqua,
          i * 0.362,
          0,
          0.7,
          0.298,
          i === 0 ? 1.03 : 0.78,
          0.21,
          0.083,
        );
      }
      const pin = group(0, 0, 0);
      const pointer = sculpt(pin);
      pointer.block(ivory, 0, 0, 0.97, 0.137, 2.09, 0.18);
      for (const s of [-1, 1]) {
        pointer.relief(
          "#ff4435",
          0,
          s * 1.24,
          0.9,
          [
            [-0.44, s * 0.36],
            [0.44, s * 0.36],
            [0, -s * 0.25],
          ],
          0.2,
          0.075,
        );
      }
      tilt = -0.23;
      roll = 0.18;
      width = 5.76;
      animate = (t, m) => {
        const preview = m.phase === "setup";
        if (!preview) {
          root.rotation.set(0, 0, 0);
          root.position.y = 0;
        }
        pin.position.x = (preview ? 0.88 * Math.sin(t * 1.9) : m.value) * 2.31;
      };
      break;
    }
    default:
      return;
  }
  scene.add(root);
  return (t: number, m: Motion, aspect: number) => {
    const hit = Math.max(0, 1 - (performance.now() - m.pulse) / 240);
    const settle = m.phase === "setup";
    root.scale.setScalar(
      Math.min(1, (aspect * 5.55) / width) *
        (1 + (id === "tap" ? hit * 0.05 : 0)),
    );
    root.position.y = settle ? 0.075 * Math.sin(t * 2) : 0;
    root.rotation.set(
      pitch,
      tilt + (settle ? 0.12 * Math.sin(t * 1.25) : 0),
      roll,
    );
    animate?.(t, m, hit);
  };
}
