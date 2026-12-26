// Imported by render-arcade-icons.mjs in headless Chrome, never in the app.
import * as T from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { build } from "./models";
import { sculpt } from "./emblems";

const colors = {
  finger: "#138877",
  reef: "#0c83b5",
  vault: "#394cb1",
  bridge: "#187abc",
  catch: "#b94613",
  roulette: "#873897",
  ladder: "#2264ae",
  pick: "#6535ca",
  dice: "#8342e1",
  bomb: "#c44616",
  mission: "#de5f19",
  reaction: "#118683",
  slot: "#127f9d",
  balloon: "#b82767",
  timer: "#2059c6",
  stop: "#0d88a5",
  russian: "#397a94",
  tap: "#d33c32",
  voice: "#8c44c6",
  number: "#c64328",
  memory: "#7233c6",
};
const white = "#fff8e7",
  gold = "#ffb123",
  ink = "#162140",
  aqua = "#15e6ef",
  red = "#ff3446";
function pose(id) {
  const model = new T.Group();
  const animate = build(model, id);
  const time = {
    finger: 3.96,
    catch: 1.1,
    reef: 0.48,
    stop: 0,
    dice: 0.47,
    ladder: 3.1,
    number: 0,
    memory: 0.52,
    mission: 0,
    slot: 0,
    roulette: 0.8,
    timer: 1.65,
  };
  animate(
    time[id] ?? 0.3,
    { phase: "setup", count: 4, pulse: -99999, value: 0 },
    1.5,
  );
  const root = model.children.find((o) => o.isGroup);
  const { block, rim, orb, disk, star, group, line, relief } = sculpt(root);
  if (id === "finger") {
    // Emphasise the touch gesture while keeping the game's actual viper.
    const badge = sculpt(model);
    const touch = badge.group(-1.18, -1.35, 1.12, 0.18);
    const a = sculpt(touch);
    a.disk("#04354d", 0, 0, 0, 1.11, 0.21);
    a.rim("#0cf2cb", 0, 0, 0.13, 1.05, 0.073);
    for (let i = 0; i < 4; i++) {
      const r = 0.69 - i * 0.156;
      const arc = Array.from({ length: 15 }, (_, j) => {
        const p = (j / 14) * 3.6 - 0.27;
        return [r * Math.cos(p), r * Math.sin(p) + 0.068, 0.18];
      });
      arc.unshift([r - 0.05, -0.4, 0.18]);
      arc.push([-r + 0.024, -0.37, 0.18]);
      a.line("#8bfff6", 0.044, arc);
    }
    for (const x of [-0.157, 0, 0.157, 0.314, 0.471])
      a.line("#8bfff6", 0.044, [
        [x, x === 0 ? 0.04 : -0.319, 0.18],
        [x - 0.064, -0.47, 0.18],
        [x - 0.214, -0.693 + Math.abs(x) * 0.19, 0.18],
      ]);
    root.scale.multiplyScalar(1.24);
    root.rotation.y = -0.36;
  } else if (id === "catch") {
    // The target is the head, so frame it in a capture reticle.
    model.children[0].visible = false;
    root.position.set(0, 0, 0);
    root.scale.setScalar(2.38);
    root.rotation.set(0.19, -0.19, -0.13);
    const target = sculpt(model);
    target.rim("#ffc53d", 0, 0, -0.18, 2.09, 0.091);
    for (let i = 0; i < 4; i++) {
      const tick = target.group(0, 0, 0, (i * Math.PI) / 2);
      sculpt(tick).block("#fff6b4", 0, 2.09, 0.11, 0.21, 0.99, 0.21);
    }
  } else if (id === "reef") {
    for (const o of model.children) o.visible = o === root;
    for (const [x, y, r] of [
      [-2, 1.33, 0.21],
      [-2.4, 0.97, 0.1],
      [1.98, 1.57, 0.13],
      [2.35, 1.91, 0.24],
    ]) {
      const bubble = orb("#6ddaff", x, y, 0.45, r);
      bubble.material.opacity = 0.48;
      bubble.material.transparent = true;
      orb(white, x - r * 0.31, y + r * 0.38, 0.45 + r * 0.85, r * 0.17);
    }
  } else if (id === "bridge") {
    root.clear();
    root.rotation.set(0.48, -0.29, -0.12);
    for (let i = 0; i < 3; i++)
      for (const s of [-1, 1]) {
        const platform = group(
          s * (1.08 - i * 0.126),
          i * 1.57 - 1.56,
          0,
          s * (0.04 - i * 0.035),
        );
        platform.scale.setScalar(1 - i * 0.125);
        const a = sculpt(platform);
        const floe = [
          [-0.86, -0.35],
          [-0.53, -0.64],
          [0.49, -0.66],
          [0.86, -0.27],
          [0.79, 0.38],
          [0.22, 0.65],
          [-0.68, 0.54],
          [-0.87, 0.21],
        ];
        a.relief("#007ace", 0, 0, -0.78, floe, 0.57, 0.065);
        a.relief("#57d8ff", 0, 0, -0.37, floe, 0.22, 0.08);
        a.relief("#dbfeff", 0, 0, -0.06, floe, 0.13, 0.077);
        if ((i === 0 && s === 1) || (i === 1 && s === -1))
          a.line("#2caecf", 0.051, [
            [-0.61, -0.59, 0.155],
            [0.03, -0.17, 0.155],
            [-0.17, 0.08, 0.155],
            [0.53, 0.49, 0.155],
          ]);
      }
    block("#ffe9b0", 0.65, 2.51, 0.18, 0.125, 2, 0.125);
    relief(
      red,
      0.69,
      3.27,
      0.21,
      [
        [0, -0.77],
        [1.31, -0.39],
        [0, 0.1],
      ],
      0.14,
      0.052,
    );
    orb(gold, 0.65, 3.56, 0.18, 0.14);
  } else if (id === "ladder") {
    root.rotation.set(0.19, 0.25, -0.42);
    for (const s of [-1, 1]) {
      block("#e7812d", s * 1.09, 0, 0, 0.49, 5.37, 0.46, 0.19);
      for (let i = 0; i < 6; i++)
        orb("#fff3be", s * 1.09, i * 0.84 - 2.1, 0.21, 0.09);
      for (const u of [-1, 1])
        block(ink, s * 1.09, u * 2.52, 0.01, 0.51, 0.36, 0.48, 0.094);
    }
    for (const y of [1.16, -0.2, -1.56]) {
      relief(
        "#ff3535",
        0,
        y,
        0.48,
        [
          [-0.6, 0.35],
          [0, -0.034],
          [0.6, 0.35],
          [0.6, 0.01],
          [0, -0.4],
          [-0.6, 0.01],
        ],
        0.16,
        0.055,
      );
    }
  } else if (id === "vault") {
    root.rotation.set(0.24, -0.45, -0.12);
    for (const x of [-1, 1])
      for (const y of [-1, 1]) disk(ink, x * 1.37, y * 1.37, 1.32, 0.1, 0.06);
    disk(gold, 0, 0, 1.81, 0.22, 0.13);
    for (let i = 0; i < 24; i++) {
      const a = (i * Math.PI) / 12;
      block(
        ink,
        1.38 * Math.sin(a),
        1.38 * Math.cos(a),
        1.32,
        0.055,
        i % 3 ? 0.101 : 0.21,
        0.06,
      ).rotation.z = -a;
    }
    star(white, 1.44, 1.67, 1.45, 0.39, 4);
  } else if (id === "roulette") {
    root.rotation.set(0.13, -0.24, -0.07);
    const wheel = root.children[0];
    const pal = [
      "#fd2872",
      "#ff9825",
      "#ffda35",
      "#00c18e",
      "#11baff",
      "#6647ff",
    ];
    let idx = 0;
    for (const m of wheel.children)
      if (m.geometry.type === "CircleGeometry")
        m.material.color.set(pal[idx++ % 6]);
    disk("#fb5c16", 0, 0, 0.67, 0.47, 0.26);
    rim(gold, 0, 0, 0.78, 0.44, 0.091);
    star("#fff699", 0, 0, 0.81, 0.29);
    relief(
      red,
      0,
      2.21,
      0.59,
      [
        [-0.28, 0.23],
        [0.28, 0.23],
        [0, -0.47],
      ],
      0.1,
      0.069,
    );
    block("#532b91", 0, -2.1, -0.54, 1.61, 0.91, 0.71);
    block(gold, 0, -2.5, -0.33, 2.63, 0.35, 0.94);
  } else if (id === "dice") {
    root.rotation.set(0.5, -0.61, -0.22);
    root.children.find((o) => o.isMesh).material.color.set("#863bff");
    for (const f of root.children.filter((o) => o.isGroup))
      for (const pip of f.children) {
        pip.scale.set(1.29, 1.29, 0.44);
      }
    star("#ffe281", 2.14, 1.46, 1.42, 0.37, 4);
    star(white, -2.35, -1.04, 1.2, 0.24, 4);
  } else if (id === "bomb") {
    root.rotation.set(0.1, -0.23, 0.19);
    const fuse = root.children[0];
    fuse.clear();
    star("#ff5d15", 1.18, 2.1, 0.05, 0.96, 8);
    star("#ffed55", 1.18, 2.1, 0.29, 0.55, 6);
    for (let i = 0; i < 6; i++) {
      const a = 0.39 + i * 0.89;
      orb(
        gold,
        1.18 + 1.13 * Math.cos(a),
        2.1 + 1.13 * Math.sin(a),
        0.09,
        0.087,
      );
    }
    for (const s of [-1, 1]) {
      orb("#ff6e12", s * 0.59, -0.54, 1.8, 0.163);
      block("#ffb522", s * 0.59, -0.27, 1.86, 0.67, 0.14, 0.12).rotation.z =
        s * 0.43;
    }
    rim("#ffe272", 0, 0, 0, 0.56, 0.082).rotation.x = 1.57;
    root.children.at(-1).position.y = 1.47;
  } else if (id === "balloon") {
    root.rotation.set(0.06, 0, -0.16);
    root.children.find((o) => o.position.y === -2.38).visible = false;
    line("#fff1d9", 0.04, [
      [0, -1.76, 0],
      [-0.18, -2.36, 0],
      [0.33, -2.66, 0],
      [0.42, -2.29, 0],
      [0, -2.74, 0],
      [0.29, -3.16, 0],
    ]);
    for (const s of [-1, 1]) {
      line(gold, 0.086, [
        [0, -1.59, 0.11],
        [s * 0.58, -1.38, 0.05],
        [s * 0.63, -1.71, 0.1],
        [0, -1.62, 0.22],
        [s * 0.32, -2.11, 0.12],
      ]);
      star("#ffdd48", s * 2.03, 0.12 + s * 0.71, 0.44, 0.32, 4);
      for (let i = 0; i < 3; i++)
        block(
          [aqua, gold, "#ff6255"][i],
          s * (1.7 + i * 0.23),
          -1.69 + i * 1.71,
          0,
          0.17,
          0.38,
          0.17,
        ).rotation.z = s * (i - 0.65);
    }
  } else if (id === "timer") {
    root.rotation.set(0.22, -0.34, -0.29);
    disk("#1547a2", 0, 0, -0.22, 2.22, 0.5);
    rim("#6ae7ff", 0, 0, 0.14, 2.16, 0.19);
    for (let i = 0; i < 60; i++) {
      const a = (i * Math.PI) / 30,
        r = i % 5 ? 1.85 : 1.73;
      block(
        i % 5 ? "#5c91d9" : white,
        r * Math.sin(a),
        r * Math.cos(a),
        0.199,
        0.065,
        i % 5 ? 0.13 : 0.24,
        0.08,
      ).rotation.z = -a;
    }
    for (const s of [-1, 1])
      block(
        s === 1 ? red : aqua,
        s * 1.69,
        1.86,
        0,
        0.67,
        0.46,
        0.53,
      ).rotation.z = -s * 0.67;
    root.children[0].rotation.z = -0.86;
    root.children[0].children[0].material.color.set("#ff4252");
    rim(aqua, 0, 0, 0.19, 1.55, 0.037);
  } else if (id === "russian") {
    root.rotation.set(0.19, 0.42, -0.13);
    block("#15bcab", 0, 1.85, 0.35, 3.32, 0.91, 1.06, 0.4);
    for (const s of [-1, 1]) {
      block("#253458", s * 0.97, 1.86, 0.39, 0.24, 0.98, 1.13, 0.14);
      block(gold, s * 0.95, 0.86, 1.07, 0.48, 0.39, 0.15);
      block("#cb3835", s * 1.64, -0.71, 0.08, 0.76, 1.53, 1.34, 0.32);
    }
    block("#6bdffa", 1.72, 0.39, 0.01, 0.56, 1.09, 0.68, 0.26);
    block(ink, 1.72, 0.99, 0.01, 0.41, 0.25, 0.45);
    block(gold, -0.87, -0.64, 1.44, 0.17, 0.5, 0.095).rotation.z = -0.18;
  } else if (id === "voice") {
    root.rotation.set(0.14, 0.13, -0.53);
    for (const s of [-1, 1])
      for (let i = 0; i < 3; i++) {
        const bar = block(
          ["#43e4ff", "#ff6eea", "#ffd547"][i],
          s * (1.73 + i * 0.37),
          0.28,
          0.24,
          0.192,
          [0.73, 1.59, 0.91][i],
          0.24,
        );
        bar.material.emissive.copy(bar.material.color);
        bar.material.emissiveIntensity = 0.28;
      }
    block("#e68af6", 0, -2.21, 0, 0.7, 0.18, 0.74);
  }
  return model;
}

export function studio() {
  const gl = new T.WebGLRenderer({
    alpha: true,
    antialias: true,
    preserveDrawingBuffer: true,
  });
  const W = 1800,
    H = 1200;
  gl.setSize(W, H);
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = T.PCFSoftShadowMap;
  gl.toneMapping = T.ACESFilmicToneMapping;
  gl.toneMappingExposure = 1.01;
  const pmrem = new T.PMREMGenerator(gl);
  const environment = pmrem.fromScene(new RoomEnvironment(), 0.035).texture;
  const scene = new T.Scene();
  scene.environment = environment;
  scene.environmentIntensity = 0.48;
  const camera = new T.OrthographicCamera(-4.5, 4.5, 3, -3, 0.1, 80);
  camera.position.z = 24;
  const light = (color, value, x, y, z) => {
    const l = new T.DirectionalLight(color, value);
    l.position.set(x, y, z);
    scene.add(l);
    return l;
  };
  const key = light(0xfff3e0, 2.45, -5, 8, 6);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.bias = -0.00016;
  key.shadow.normalBias = 0.021;
  light(0x67e8ff, 4.2, 5, 3, -3);
  light(0xff99cf, 2.6, -4, -2, -3);
  scene.add(new T.HemisphereLight(0xfffaff, 0x8f87cf, 0.52));
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  return (id) => {
    const model = pose(id);
    scene.add(model);
    model.updateMatrixWorld(true);
    const bounds = new T.Box3();
    model.traverseVisible((o) => {
      if (!o.isMesh) return;
      o.castShadow = o.receiveShadow = true;
      bounds.expandByObject(o, true);
    });
    const size = bounds.getSize(new T.Vector3());
    const scale = Math.min(5.07 / size.y, 6.11 / size.x);
    model.scale.setScalar(scale);
    model.position
      .copy(bounds.getCenter(new T.Vector3()))
      .multiplyScalar(-scale);
    gl.render(scene, camera);
    const sky = ctx.createRadialGradient(
      W * 0.49,
      H * 0.47,
      0,
      W * 0.5,
      H * 0.59,
      H * 0.9,
    );
    sky.addColorStop(0, colors[id]);
    sky.addColorStop(1, "#090d23");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);
    const shade = ctx.createLinearGradient(0, 0, 0, H);
    shade.addColorStop(0, "#070c291a");
    shade.addColorStop(0.54, "#090b240a");
    shade.addColorStop(1, "#080d24b8");
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.translate(W * 0.5, H * 0.89);
    ctx.scale(1, 0.105);
    const contact = ctx.createRadialGradient(0, 0, 0, 0, 0, H * 0.42);
    contact.addColorStop(0, "#05071d9e");
    contact.addColorStop(1, "#05071d00");
    ctx.fillStyle = contact;
    ctx.fillRect(-H, -H, H * 2, H * 2);
    ctx.restore();
    ctx.save();
    ctx.shadowColor = "#080b29a6";
    ctx.shadowBlur = H * 0.046;
    ctx.shadowOffsetY = H * 0.042;
    ctx.drawImage(gl.domElement, 0, 0);
    ctx.restore();
    scene.remove(model);
    model.traverse((o) => {
      o.geometry?.dispose();
      o.material?.map?.dispose();
      o.material?.dispose();
    });
    return canvas.toDataURL();
  };
}
