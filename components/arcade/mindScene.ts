import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { token, sunset, dusk, gold } from "./mindModel";
import { influence, type Position } from "./mind";

// Orthographic tabletop. The same 1.08 framing and 0.88 foreshortening
// are used by the keyboard / touch grid. No permanent animation loop.
export function createTable(canvas: HTMLCanvasElement) {
  const gl = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  const scene = new T.Scene(),
    root = new T.Group(),
    camera = new T.OrthographicCamera(-3, 3, 3, -3, 0.01, 60);
  camera.position.z = 18;
  root.rotation.x = -Math.acos(0.88);
  scene.add(root, new T.HemisphereLight(0xfff6eb, 0x939ccc, 1.63));
  const sun = new T.DirectionalLight(0xffefcb, 2.14),
    rim = new T.DirectionalLight(0xc7faff, 2.12);
  sun.position.set(-5, 6, 7);
  rim.position.set(4, 5, -1);
  scene.add(sun, rim);
  const prototypes = new Map<string, T.Object3D>();
  const mats = new Map<string, T.MeshStandardMaterial>();
  const pad = new RoundedBoxGeometry(0.97, 0.97, 0.18, 2, 0.09);
  const round = new T.CylinderGeometry(0.454, 0.47, 0.18, 30);
  round.rotateX(Math.PI / 2);
  const pebble = new T.SphereGeometry(0.1, 8, 6);
  const base = new RoundedBoxGeometry(1, 1, 0.27, 3, 0.055);
  const shadow = new T.CircleGeometry(0.4, 22);
  const shade = new T.MeshBasicMaterial({
    color: "#061c36",
    transparent: true,
    opacity: 0.23,
  });
  function mat(c: string) {
    if (!mats.has(c))
      mats.set(c, new T.MeshStandardMaterial({ color: c, roughness: 0.45 }));
    return mats.get(c)!;
  }
  function draw() {
    gl.render(scene, camera);
    canvas.dataset.drawn = "1";
  }
  function fit() {
    const d = Math.min(
      1000,
      Math.max(
        1,
        Math.round(canvas.clientWidth * Math.min(2, devicePixelRatio)),
      ),
    );
    gl.setSize(d, d, false);
    draw();
  }
  const watch = new ResizeObserver(fit);
  watch.observe(canvas);
  let boat: T.Object3D | undefined;
  let version: Position | undefined;
  let raf = 0;
  function paint(p: Position, k = -1, reduced = false) {
    const n = p.id === "floe" ? 6 : 5;
    const x = (i: number) => (i % n) - (n - 1) / 2,
      y = (i: number) => (n - 1) / 2 - Math.floor(i / n);
    if (version !== p) {
      version = p;
      root.clear();
      boat = undefined;
      camera.left = camera.bottom = -n * 0.54;
      camera.top = camera.right = n * 0.54;
      camera.updateProjectionMatrix();
      const ocean = p.id === "floe",
        garden = p.id === "sleuth";
      const frame = new T.Mesh(
        base,
        mat(ocean ? "#057aab" : garden ? "#cf9556" : "#382970"),
      );
      frame.scale.set(n + 0.12, n + 0.12, 1);
      frame.position.z = -0.3;
      root.add(frame);
      for (let i = 0; i < n * n; i++) {
        const v = p.id === "spires" && i % 2 === 1 ? influence(p, i) : 0;
        const col = ocean
          ? ["#0493cc", "#117ec0", "#0885b2"][i % 3]
          : garden
            ? ["#74bd58", "#94d469"][i % 2]
            : i % 2 === 0
              ? "#8986ae"
              : v > 0
                ? sunset
                : v < 0
                  ? dusk
                  : "#e5dcd1";
        const ground = new T.Mesh(
          !garden && !ocean && i % 2 === 1 ? round : pad,
          mat(col),
        );
        if (garden) {
          ground.scale.set(0.917, 0.917, 1);
          // Offset shrubs along the footpaths, outside each coordinate label.
          if (!p.marks.includes(i))
            for (let f = 0; f < 3; f++) {
              const shrub = new T.Mesh(
                pebble,
                mat(
                  f === 2
                    ? i % 3
                      ? "#ffeb8b"
                      : "#ffeefd"
                    : f
                      ? "#239650"
                      : "#4db948",
                ),
              );
              shrub.position.set(
                x(i) + (i % 2 ? -1 : 1) * (0.31 - f * 0.07),
                y(i) + (i % 3 ? -1 : 1) * (0.25 + f * 0.045),
                0.033,
              );
              shrub.scale.setScalar(f === 2 ? 0.45 : f === 1 ? 0.79 : 1);
              root.add(shrub);
            }
        }
        if (ocean) {
          ground.scale.set(1.01, 1.01, 1);
          if (!p.mail[i] && !p.rocks.includes(i) && i !== p.port)
            for (let j = 0; j < 2; j++) {
              const foam = new T.Mesh(pebble, mat("#77ddee"));
              foam.scale.set(j ? 0.42 : 1.03, 0.14, 0.1);
              foam.position.set(
                x(i) + 0.13 - j * 0.12,
                y(i) + 0.15 - j * 0.093,
                0.01,
              );
              root.add(foam);
            }
        }
        ground.position.set(x(i), y(i), -0.09);
        root.add(ground);
        function put(name: string, z = 0.012, scale = 1) {
          if (!prototypes.has(name)) prototypes.set(name, token(name));
          const item = prototypes.get(name)!.clone();
          item.scale.setScalar(scale);
          item.position.set(x(i), y(i), z);
          if (name !== "boat" && z < 0.05) {
            const contact = new T.Mesh(shadow, shade);
            contact.position.set(x(i) + 0.044, y(i) - 0.045, 0.007);
            contact.scale.set(scale, 0.77 * scale, 1);
            root.add(contact);
          }
          root.add(item);
          return item;
        }
        if (p.id === "floe") {
          if (i === p.start) boat = put("boat", 0.09, 0.88);
          else if (i === p.port) put("dock").rotation.x = 0.3;
          else if (p.rocks.includes(i)) put("ice");
          else if (p.mail[i])
            put(p.mail[i] === 1 ? "letter" : "parcel", 0.02, 0.96).rotation.z =
              -0.18;
        } else if (p.id === "sleuth") {
          const landmark = p.marks.indexOf(i);
          if (landmark >= 0)
            put(["fort", "tree", "well"][landmark], 0.02, 0.85);
        } else if (i % 2) {
          put("town", 0.02, 0.78).rotation.set(0.56, 0, 0.25);
          if (p.gold.includes(i)) {
            const badge = new T.Mesh(shadow, mat(gold));
            badge.position.set(x(i), y(i), 0.018);
            root.add(badge);
          }
        } else
          p.layers[i].forEach((t, j) =>
            put(t === 0 ? "sun" : "moon", j * 0.19 + 0.013, 0.98),
          );
      }
    }
    cancelAnimationFrame(raf);
    if (boat && k >= 0) {
      const b = boat,
        u = b.position.x,
        v = b.position.y,
        dx = x(k) - u,
        dy = y(k) - v;
      if (dx || dy) b.rotation.z = Math.atan2(-dx, dy);
      if (!reduced && (dx || dy)) {
        const begin = performance.now();
        const move = (t: number) => {
          const progress = Math.max(0, Math.min((t - begin) / 230, 1));
          const f = progress * progress * (3 - 2 * progress);
          b.position.set(
            u + dx * f,
            v + dy * f,
            0.09 + 0.12 * Math.sin(progress * Math.PI),
          );
          draw();
          if (progress < 1) raf = requestAnimationFrame(move);
        };
        raf = requestAnimationFrame(move);
        return;
      }
      b.position.set(x(k), y(k), 0.09);
    }
    draw();
  }
  function dispose() {
    cancelAnimationFrame(raf);
    watch.disconnect();
    for (const obj of prototypes.values())
      obj.traverse((o) => {
        if (o instanceof T.Mesh) {
          o.geometry.dispose();
          o.material.dispose();
        }
      });
    for (const m of mats.values()) m.dispose();
    round.dispose();
    pebble.dispose();
    pad.dispose();
    base.dispose();
    shade.dispose();
    shadow.dispose();
    gl.dispose();
  }
  return { paint, dispose };
}
