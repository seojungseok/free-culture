import { toothX } from "./round";
import { water } from "./water";
import * as T from "three";
import { toothCount, type Motion } from "./catalog";

const blue = 0x42657b,
  milk = 0xc4d4d6,
  navy = 0x061932;
const lip = (u: number, top: boolean) =>
  -0.35 +
  (top ? 0.91 : -1.37) * Math.sqrt(Math.max(0, 1 - u * u)) +
  0.12 * u * u;
const depth = (u: number) => 1.88 - 0.53 * u * u;
export function shark(scene: T.Scene) {
  const underwater = water(scene);
  const root = new T.Group();
  scene.add(root);
  const mat = (color: number) =>
    new T.MeshStandardMaterial({ color, roughness: 0.33, side: T.DoubleSide });
  function oval(
    color: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    const a = new T.Mesh(new T.SphereGeometry(1, 48, 24), mat(color));
    a.position.set(x, y, z);
    a.scale.set(w, h, d);
    root.add(a);
    return a;
  }
  function fin(x: number, y: number, z: number, angle: number, size: number) {
    const shape = new T.Shape();
    shape.moveTo(-0.57, 0);
    shape.quadraticCurveTo(-0.31, 0.89, 0.51, 1.36);
    shape.quadraticCurveTo(0.62, 1.39, 0.57, 1.21);
    shape.quadraticCurveTo(0.33, 0.46, 0.78, 0);
    const a = new T.Mesh(
      new T.ExtrudeGeometry(shape, {
        depth: 0.23,
        bevelSize: 0.105,
        bevelThickness: 0.17,
        bevelSegments: 5,
      }),
      mat(blue),
    );
    a.position.set(x, y, z);
    a.rotation.z = angle;
    a.scale.setScalar(size);
    root.add(a);
    return a;
  }
  const fins: T.Mesh[] = [];
  fin(-0.15, 1.44, -0.37, -0.03, 0.89);
  for (const s of [-1, 1]) {
    const finSide = fin(s * 1.78, -0.54, -0.63, -s * 1.93, 1.26);
    finSide.scale.x *= s;
    fins.push(finSide);
    oval(navy, s * 1.68, 0.813, 0.78, 0.232, 0.25, 0.254);
    oval(0x051027, s * 1.68, 0.813, 0.86, 0.225, 0.21, 0.19);
    oval(0xffffff, s * 1.64, 0.889, 1.038, 0.041, 0.033, 0.016);
    oval(0x90dfff, s * 1.78, 0.819, 1.037, 0.016, 0.017, 0.015);
    oval(0x12416a, s * 0.648, 0.83, 1.76, 0.109, 0.037, 0.053).rotation.z =
      s * 0.39;
  }
  // Continuous rings run from inside the throat around the lips to the back of the head.
  const N = 120;
  const rings = [
    [0, 0, -0.48, -0.4, 0x0e050b],
    [0.54, 0.53, -0.19, -0.21, 0x170812],
    [0.84, 0.81, 0.71, -0.12, 0x330b1a],
    [0.964, 0.945, 1.56, 0, 0x8f3038],
    [0.984, 0.975, 1.797, 0, 0xc55461],
    [1, 1, 1.882, 0, 0xd96972],
    [1.018, 1.034, 1.925, 0, milk],
    [1.04, 1.056, 1.935, 0, milk],
    [1.084, 1.14, 1.878, 0, milk],
    [1.15, 1.25, 1.746, 0.016, milk],
    [1.217, 1.38, 1.46, 0, blue],
    [1.31, 1.55, 1.086, 0, blue],
    [1.38, 1.72, 0.63, 0, blue],
    [1.4, 1.76, 0.125, 0, blue],
    [1.36, 1.71, -0.42, 0, blue],
    [1.17, 1.56, -0.95, 0, blue],
    [0.79, 0.93, -1.5, 0, blue],
    [0, 0, -1.94, 0, blue],
  ];
  const geom = new T.PlaneGeometry(1, 1, N, rings.length - 1),
    pos = geom.attributes.position;
  const colors = new T.BufferAttribute(new Float32Array(pos.count * 3), 3);
  geom.setAttribute("color", colors);
  function sculpt(open: number) {
    rings.forEach(([w, h, z, offset, tint], j) => {
      for (let i = 0; i <= N; i++) {
        const a = (i / N) * Math.PI * 2,
          u = Math.sin(a),
          v = Math.cos(a),
          idx = j * (N + 1) + i;
        const k = T.MathUtils.smoothstep(j, 7, 13);
        const jaw =
          lip(u, v > 0) * h +
          offset +
          (1 - open) * (v > 0 ? -0.53 : 1.04) * Math.abs(v);
        const y = T.MathUtils.lerp(jaw, 0.07 + 1.11 * h * v, k);
        const col = new T.Color(tint);
        if (j >= 8)
          col
            .set(milk)
            .lerp(
              new T.Color(blue),
              T.MathUtils.smoothstep(
                v + 0.16 * Math.sin(u * 8) * k + 0.15 * (j - 11),
                -0.28,
                0.15,
              ),
            );
        if (j >= 8 && j < 11)
          col.lerp(new T.Color(milk), Math.max(0, (10 - j) * 0.42));
        colors.setXYZ(idx, col.r, col.g, col.b);
        pos.setXYZ(idx, 1.62 * u * w, y, z - 0.53 * u * u * (1 - k));
      }
    });
    pos.needsUpdate = true;
    geom.computeVertexNormals();
  }
  sculpt(1);
  const skin = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.58,
  });
  skin.onBeforeCompile = (shader) => {
    shader.uniforms.oceanTime = { value: 0 };
    skin.userData.shader = shader;
    shader.vertexShader =
      "varying vec3 localP;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n localP=position;",
      );
    shader.fragmentShader =
      "varying vec3 localP; uniform float oceanTime;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `
   #include <color_fragment>
   vec2 q=localP.xy*6.+localP.z;
   float caustic=sin(q.x+sin(q.y+oceanTime))+sin(1.36*q.y+sin(q.x*.67+oceanTime*.8))+sin((q.x+q.y)*.8+oceanTime*.3);
   float grain=fract(sin(dot(floor(localP*154.),vec3(12.98,78.23,39.21)))*43758.54);
   diffuseColor.rgb*=.86+.19*grain;
   diffuseColor.rgb+=vec3(.09,.17,.19)*smoothstep(0.,1.7,localP.y)*pow(max(0.,1.-abs(caustic)*.52),5.);
  `,
      );
  };
  root.add(new T.Mesh(geom, skin));
  oval(0x190710, 0, -0.37, 0.55, 1.17, 0.82, 0.21);
  for (let i = 0; i < 4; i++)
    oval(
      i % 2 ? 0x712334 : 0x582034,
      0,
      -1.29 + i * 0.094,
      1.37 - i * 0.119,
      0.77 - 0.05 * i,
      0.128,
      0.098,
    );
  const tongue = oval(0x9c3445, 0, -1.49, 1.14, 1.05, 0.323, 0.44);
  const teeth: { mesh: T.Mesh; u: number; top: boolean; index: number }[] = [];
  for (const top of [true, false]) {
    const n = top ? 10 : 9;
    for (let i = 0; i < n; i++) {
      const u = ((i - (n - 1) / 2) * 1.88) / n;
      const shape = new T.Shape(),
        w = (top ? 0.139 : 0.135) * (1 - 0.19 * u * u),
        h =
          (top ? 0.51 : 0.38) *
          (1 - 0.32 * u * u) *
          (1 + 0.09 * Math.cos(i * 4));
      shape.moveTo(-w, 0.085);
      shape.lineTo(w, 0.085);
      shape.lineTo(w, 0.012);
      shape.quadraticCurveTo(w * 0.53, -h * 0.57, 0.006, -h);
      shape.quadraticCurveTo(0, -h - 0.016, -0.006, -h);
      shape.quadraticCurveTo(-w * 0.53, -h * 0.57, -w, 0.012);
      shape.closePath();
      const mesh = new T.Mesh(
        new T.ExtrudeGeometry(shape, {
          depth: 0.048,
          bevelSize: 0.017,
          bevelThickness: 0.039,
          bevelSegments: 4,
        }),
        mat(0xeee7d7),
      );
      mesh.rotation.z = top ? -0.32 * u : Math.PI + u * 0.74;
      mesh.rotation.y = -u * 0.45;
      root.add(mesh);
      teeth.push({ mesh, u, top, index: i });
    }
  }
  let lastOpen = 1;
  return (t: number, m: Motion) => {
    underwater(t);
    const swim = Math.sin(t * 1.9);
    fins.forEach((f, i) => {
      f.rotation.x = swim * 0.26;
      f.rotation.z = (i ? -1 : 1) * (1.94 + swim * 0.092);
    });
    root.rotation.z = m.phase === "setup" ? swim * 0.036 : 0;
    if (skin.userData.shader)
      skin.userData.shader.uniforms.oceanTime.value = t * 0.63;
    const hit = Math.max(0, 1 - (performance.now() - m.pulse) / 450);
    const open =
      m.phase === "done" ? 0.13 + 0.87 * Math.pow(hit, 3) : 1 - hit * 0.13;
    if (open !== lastOpen) {
      sculpt(open);
      lastOpen = open;
    }
    tongue.position.y = -1.49 + (1 - open) * 1.08;
    teeth.forEach(({ mesh, u, top, index }) => {
      const n = toothCount(m.count || 2);
      if (top) {
        u = toothX(index, n);
        mesh.rotation.z = -0.32 * u;
        mesh.rotation.y = -u * 0.45;
        mesh.scale.x = 10 / n;
      }
      mesh.visible =
        !top || (index < n && (!m.used?.includes(index) || m.phase === "done"));
      if (!mesh.visible) return;
      mesh.position.set(
        u * 1.62,
        lip(u, top) + (1 - open) * (top ? -0.53 : 1.04) * Math.sqrt(1 - u * u),
        depth(u) - (top ? 0.144 : 0.224),
      );
    });
    root.rotation.y = m.phase === "setup" ? 0.24 * Math.sin(t) : 0;
    root.position.y =
      -0.19 + (m.phase === "setup" ? 0.043 * Math.sin(t * 2.2) : 0);
    root.scale.setScalar(
      m.phase === "done"
        ? 1.13 + 0.48 * hit
        : m.phase === "setup"
          ? 0.94 + 0.049 * swim
          : 1,
    );
  };
}
