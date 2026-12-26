import { spinProgress } from "./round";
import { ladder } from "./ladder";
import { shark } from "./shark";
import { insect, Bug } from "./bugs";
import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { games, Game, Motion } from "./catalog";
import { viper } from "./viper";
export function build(scene: T.Scene, id: Game, bug?: Bug) {
  if (id === "reef") return shark(scene);
  if (bug) return insect(scene, bug);
  if (id === "finger" || id === "catch") return viper(scene, id === "catch");
  const root = new T.Group();
  scene.add(root);
  const climb = id === "ladder" ? ladder(scene) : null;
  const c = games[id][2],
    black = "#161930",
    white = "#f9f7ed",
    gold = "#ffbe49",
    red = "#ff385c";
  const make = (
    g: T.BufferGeometry,
    color: string,
    x: number,
    y: number,
    z: number,
    p: T.Object3D = root,
  ) => {
    const mesh = new T.Mesh(
      g,
      new T.MeshStandardMaterial({
        color,
        metalness: color === gold ? 0.57 : 0.19,
        roughness: 0.28,
      }),
    );
    mesh.position.set(x, y, z);
    p.add(mesh);
    return mesh;
  };
  const box = (
    color: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r = 0.12,
    p: T.Object3D = root,
  ) => make(new RoundedBoxGeometry(w, h, d, 3, r), color, x, y, z, p);
  const ball = (
    color: string,
    x: number,
    y: number,
    z: number,
    r: number,
    p: T.Object3D = root,
  ) => make(new T.SphereGeometry(r, 40, 28), color, x, y, z, p);
  const ring = (
    color: string,
    r: number,
    w: number,
    z: number,
    p: T.Object3D = root,
  ) => make(new T.TorusGeometry(r, w, 12, 72), color, 0, 0, z, p);
  const face = (color: string, r: number, z: number) => {
    const a = make(new T.CylinderGeometry(r, r, 0.33, 64), color, 0, 0, z);
    a.rotation.x = Math.PI / 2;
    return a;
  };
  const knob = new T.Group();
  root.add(knob);
  const parts: T.Object3D[] = [];
  const tau = Math.PI * 2;
  let tilt = 0.31;
  switch (id) {
    case "vault":
      box("#375076", 0, 0, 0, 4, 4, 2, 0.34);
      box(black, 0, 0, 1, 3.6, 3.6, 0.23, 0.25);
      box("#607f94", 0, 0, 1.18, 3.32, 3.32, 0.22);
      for (const s of [-1, 1]) box(gold, -1.72, s * 1, 1.22, 0.28, 0.72, 0.38);
      ring(gold, 1.05, 0.13, 1.45, knob);
      ball(black, 0, 0, 1.39, 0.38);
      for (let i = 0; i < 3; i++)
        box(gold, 0, 0, 1.45, 0.16, 2.51, 0.16, 0.08, knob).rotation.z =
          (i * Math.PI) / 3;
      break;
    case "bridge":
    case "ladder":
      if (id === "ladder")
        for (const s of [-1, 1]) box("#b26436", s * 1.09, 0, 0, 0.29, 5, 0.32);
      for (let i = 0; i < 6; i++)
        for (const s of id === "bridge" ? [-1, 1] : [0]) {
          const ice = id === "bridge";
          const a = box(
            ice ? ((i + s) % 3 ? c : "#328cdc") : gold,
            s * 0.91,
            i * 0.84 - 2.1,
            0,
            ice ? 1.68 : 2.32,
            ice ? 0.72 : 0.24,
            0.39,
          );
          parts.push(a);
          if (ice)
            box(
              "#efffff",
              s * 0.91 - 0.48,
              i * 0.84 - 1.93,
              0.21,
              0.52,
              0.047,
              0.02,
            );
        }
      root.rotation.z = -0.36;
      break;
    case "dice": {
      box(c, 0, 0, 0, 3.39, 3.39, 3.39, 0.36);
      const dots = [
        [4],
        [0, 8],
        [0, 4, 8],
        [0, 2, 6, 8],
        [0, 2, 4, 6, 8],
        [0, 2, 3, 5, 6, 8],
      ];
      dots.forEach((ns, i) => {
        const f = new T.Group();
        root.add(f);
        f.rotation.y = ([0, 1, -1, 0, 0, 2][i] * Math.PI) / 2;
        f.rotation.x = ([0, 0, 0, 1, -1, 0][i] * Math.PI) / 2;
        for (const n of ns)
          ball(
            white,
            ((n % 3) - 1) * 0.89,
            (1 - Math.floor(n / 3)) * 0.89,
            1.68,
            0.23,
            f,
          ).scale.z = 0.32;
      });
      tilt = 0.58;
      break;
    }
    case "pick":
    case "slot":
      for (let i = -1; i <= 1; i++) {
        const card = new T.Group();
        root.add(card);
        card.position.set(i * 1.43, -Math.abs(i) * 0.24, -Math.abs(i) * 0.44);
        card.rotation.z = -i * 0.37;
        box(white, 0, 0, 0, 2.36, 3.32, 0.22, 0.14, card);
        box(i ? black : c, 0, 0, 0.11, 2.1, 3.06, 0.09, 0.1, card);
        box(gold, 0, 0, 0.21, 0.89, 0.89, 0.13, 0.07, card).rotation.z = 0.785;
        if (id === "slot") {
          ball(white, 0.5, 0.92, 0.21, 0.24, card);
          box(
            "#375976",
            -0.29,
            -0.46,
            0.38,
            1.02,
            1.02,
            0.12,
            0.1,
            card,
          ).rotation.z = 0.785;
        }
        parts.push(card);
      }
      break;
    case "bomb":
    case "balloon":
      if (id === "bomb") {
        ball("#31334b", 0, -0.45, 0, 1.89);
        box(gold, 0, 1.45, 0, 1, 0.5, 1);
        make(
          new T.TubeGeometry(
            new T.CatmullRomCurve3([
              new T.Vector3(0, 1.5, 0),
              new T.Vector3(0.32, 2.22, 0),
              new T.Vector3(1.18, 2.09, 0),
            ]),
            24,
            0.093,
            10,
          ),
          white,
          0,
          0,
          0,
        );
        for (let i = 0; i < 5; i++)
          box(
            i % 2 ? gold : c,
            1.2,
            2.08,
            0,
            0.09,
            1.24,
            0.1,
            0.04,
            knob,
          ).rotation.z = i * 0.63;
        for (const s of [-1, 1])
          box(red, s * 0.58, -0.27, 1.76, 0.68, 0.24, 0.16).rotation.z =
            s * 0.43;
      } else {
        ball(c, 0, 0.4, 0, 1.8).scale.y = 1.16;
        make(new T.ConeGeometry(0.26, 0.45, 24), red, 0, -1.75, 0);
        box(white, 0, -2.38, 0, 0.04, 0.89, 0.04);
        ball(white, -0.85, 1.27, 1.32, 0.29).scale.set(0.45, 1.57, 0.31);
      }
      break;
    case "voice":
      box(black, 0, -1, 0, 0.68, 3.12, 0.71, 0.32);
      ball("#9b99bf", 0, 0.98, 0, 1.39);
      for (let i = -5; i <= 5; i++) {
        const a = ring(
          i === 0 ? c : black,
          Math.sqrt(1.93 - i * i * 0.052),
          i === 0 ? 0.13 : 0.038,
          0,
        );
        a.rotation.x = 1.57;
        a.position.y = 0.98 + i * 0.228;
      }
      box(c, 0, -1.24, 0.35, 0.27, 0.57, 0.12);
      root.rotation.z = -0.52;
      break;
    case "russian":
      box(gold, 0, 1.78, 0, 1.42, 1.06, 0.48, 0.23);
      box(c, 0, 0, 0, 3.36, 3.92, 1.76, 0.72);
      box("#9e3548", 0, -0.69, 0.93, 2.85, 1.82, 0.89, 0.37);
      box(gold, 0, -0.37, 1.39, 2.43, 0.099, 0.09);
      for (const s of [-1, 1])
        box(black, s * 0.93, 0.97, 0.91, 0.32, 1.16, 0.29);
      box(white, 0, 0.97, 0.94, 0.66, 0.66, 0.11).rotation.z = 0.785;
      break;
    case "tap":
    case "reaction":
      face(black, 2.21, 0);
      ring(gold, 2, 0.11, 0.18);
      face(c, 1.67, 0.41);
      ring(id === "reaction" ? white : c, 1.54, 0.12, 0.56);
      for (const s of [-1, 1])
        box(white, s * 0.21, -s * 0.41, 0.64, 0.49, 1.27, 0.14).rotation.z =
          -0.61;
      root.rotation.x = 0.28;
      tilt = 0.06;
      break;
    case "memory":
    case "number":
      for (let i = 0; i < 9; i++)
        parts.push(
          box(
            [c, "#3676ef", gold, "#fa587c"][i % 4],
            ((i % 3) - 1) * 1.38,
            (1 - Math.floor(i / 3)) * 1.38,
            0,
            1.25,
            1.25,
            0.71,
            0.21,
          ),
        );
      root.rotation.z = -0.22;
      break;
    default: {
      const wheel = id === "mission" || id === "roulette";
      face(black, 2.18, 0);
      ring(gold, 2.19, 0.13, 0.16);
      for (let i = 0; i < 12; i++) {
        const a = (i * tau) / 12;
        if (wheel)
          make(
            new T.CircleGeometry(2.04, 10, a, tau / 12),
            [c, "#593acf", "#168faf", "#e83f74"][i % 4],
            0,
            0,
            0.18,
            knob,
          );
        ball(
          white,
          Math.cos(a) * 1.89,
          Math.sin(a) * 1.89,
          0.22,
          0.078,
          wheel ? knob : root,
        );
      }
      if (wheel)
        make(
          new T.ConeGeometry(0.28, 0.66, 3),
          white,
          0,
          2.15,
          0.39,
        ).rotation.z = Math.PI;
      else {
        box(
          id === "stop" ? gold : c,
          0,
          0.77,
          0.23,
          0.17,
          1.81,
          0.17,
          0.07,
          knob,
        );
        box(gold, 0, 2.48, 0, 0.87, 0.36, 0.46);
      }
      ball(gold, 0, 0, 0.32, 0.41);
      tilt = 0.12;
    }
  }
  const buttonMaterial =
    id === "reaction"
      ? (
          root.children.find(
            (o) => o instanceof T.Mesh && o.position.z === 0.41,
          ) as T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>
        )?.material
      : undefined;
  const base = root.rotation.x;
  let at = -1,
    initialX = 0,
    initialY = 0;
  const dieAngles = (face: number) => [
    (-[0, 0, 0, 0, 1, -1, 0][face] * Math.PI) / 2 + 0.09,
    (-[0, 0, 1, -1, 0, 0, 2][face] * Math.PI) / 2 + 0.09,
  ];
  const burst =
    id === "bomb" || id === "balloon"
      ? Array.from({ length: 32 }, (_, i) =>
          box(
            [c, gold, white, red][i % 4],
            0,
            0,
            2.1,
            0.09,
            0.26,
            0.08,
            0.03,
            scene,
          ),
        )
      : [];
  return (t: number, m: Motion, aspect: number) => {
    if (climb) {
      root.visible = m.phase === "setup";
      scene.children
        .filter((o) => o instanceof T.Group && o !== root)
        .forEach((o) => (o.visible = !root.visible));
      if (!root.visible) {
        climb(t, m, aspect);
        return;
      }
    }
    const spin = m.phase === "spin",
      active = m.phase === "play";
    root.position.y = 0.065 * Math.sin(t * 2);
    root.rotation.y = tilt + 0.16 * Math.sin(t * 1.46);
    root.rotation.x = base + 0.21 + 0.07 * Math.sin(t);
    const hit = Math.max(0, 1 - (performance.now() - m.pulse) / 320);
    root.scale.setScalar(
      (id === "balloon" && active ? 0.54 + m.value * 0.034 : 1) + hit * 0.075,
    );

    if (buttonMaterial)
      buttonMaterial.color.set(
        m.phase === "wait" ? red : active ? "#4fff8a" : c,
      );
    if (id === "tap" || id === "reaction") root.position.y -= hit * 0.19;
    if (burst.length) {
      const age = Math.max(0, (performance.now() - m.pulse) / 1000);
      const exploded = m.phase === "done";
      root.visible = !exploded;
      burst.forEach((chip, i) => {
        chip.visible = exploded && age < 1.4;
        if (!chip.visible) return;
        const a = i * 2.4,
          r = (2 + (i % 6)) * (1 - Math.exp(-age * 4));
        chip.position.set(
          Math.cos(a) * r,
          Math.sin(a) * r + age * 2 - age * age * 5,
          1,
        );
        chip.rotation.set(a * age, age * 6, a + age * 4);
        chip.scale.setScalar(1.6 - age);
      });
      if (id === "bomb") {
        knob.rotation.z = 0;
        root.rotation.z = 0;
        const left = ((m.until ?? 0) - performance.now()) / 1000;
        if (active)
          root.rotation.z = 0.04 * Math.sin(t * 24) * Math.max(0, 1 - left / 6);
      }
    }
    if (id === "dice") {
      if (spin && m.face) {
        if (at !== m.started) {
          at = m.started!;
          initialX = 0.52;
          initialY = tilt + 0.16 * Math.sin((at / 1000) * 1.46);
        }
        const p = Math.max(0, Math.min(1, (performance.now() - at) / 1470));
        const ease = spinProgress(p),
          [x, y] = dieAngles(m.face);
        root.rotation.set(
          initialX + (x + 2 * tau - initialX) * ease,
          initialY + (y + tau * 2 - initialY) * ease,
          0.29 * Math.sin(p * 3 * Math.PI) * (1 - p),
        );
        root.position.y =
          0.65 * Math.abs(Math.sin(p * 3.5 * Math.PI)) * (1 - p);
        root.scale.setScalar(0.9 + 0.1 * ease);
      } else if (m.face) {
        const [x, y] = dieAngles(m.face);
        root.rotation.set(x, y, 0);
        root.position.y = 0;
        root.scale.setScalar(1);
      } else {
        root.rotation.set(0.52, root.rotation.y, 0);
      }
    }
    const frozen = m.phase === "between" || m.phase === "done";
    if ((id === "timer" || id === "stop") && (active || frozen)) {
      root.rotation.set(0, 0, 0);
      root.position.y = 0;
      root.scale.setScalar(1);
    }
    knob.rotation.z =
      id === "stop" && frozen
        ? -m.value * 1.4
        : id === "timer" && frozen
          ? (-m.value * tau) / 5
          : id === "bomb"
            ? 0
            : id === "stop" && active
              ? -m.value * 1.4
              : id === "timer" && active && m.value >= 1.5
                ? (-1.5 * tau) / 5
                : id === "timer" && active
                  ? (-m.value * tau) / 5
                  : spin
                    ? -t * 12
                    : id === "vault"
                      ? active
                        ? m.value * 0.35 - hit * 0.44
                        : t * 0.27
                      : -t * 0.6;
    if (id === "voice" && active)
      root.scale.setScalar(0.85 + Math.min(0.32, m.value * 0.006));
    if (id === "bridge")
      parts.forEach((p, i) => (p.position.z = m.used?.includes(i) ? 0.44 : 0));
    if (id === "memory" || id === "number")
      parts.forEach((p, i) => (p.position.z = i === m.value ? 0.35 : 0));
  };
}
