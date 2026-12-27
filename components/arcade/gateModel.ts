import * as T from "three";
import { sculpt } from "./emblems";
export function gateModel(scene: T.Scene) {
  const root = new T.Group();
  scene.add(root);
  const { block, disk, rim } = sculpt(root);
  const blue = "#2c52a0",
    stone = "#b3cedb",
    gold = "#ffb123";
  block(blue, 0, -1.65, 0, 4.25, 0.42, 2, 0.15);
  block(stone, 0, -1.39, 0, 4.1, 0.24, 1.78);
  for (const d of [-1, 1]) {
    block(stone, d * 1.46, -0.05, 0, 1.06, 2.62, 1.32);
    block(blue, d * 1.46, 0.98, 0, 1.27, 0.25, 1.55);
    for (const k of [-1, 1])
      for (const m of [-1, 1])
        block(stone, d * 1.46 + k * 0.39, 1.25, m * 0.52, 0.41, 0.52, 0.44);
    block(blue, d * 1.46, 0.12, 0.66, 0.27, 0.85, 0.12);
    block(gold, d * 1.46, 1.85, 0, 0.08, 1.28, 0.08);
    block(
      d < 0 ? "#ff5131" : "#247eff",
      d * 1.46 + 0.38,
      2.11,
      0,
      0.82,
      0.48,
      0.15,
    );
  }
  block(blue, 0, 0.59, 0, 2.25, 0.94, 1.2);
  block(gold, 0, 1.08, 0, 2.18, 0.18, 1.29);
  disk("#e23235", 0, 0.62, 0.7, 0.34, 0.17);
  rim(gold, 0, 0.62, 0.81, 0.31, 0.06);
  for (const d of [-1, 1]) {
    block("#854225", d * 0.89, -0.56, 0.22, 0.34, 1.59, 0.89);
    const pebble = disk(
      d > 0 ? "#26aaff" : "#ff482c",
      d * 0.7,
      -1.23,
      1,
      0.54,
      0.32,
    );
    pebble.rotation.x = 0.4;
  }
  return (t: number, _m: unknown, aspect: number) => {
    root.scale.setScalar(Math.min(0.94, aspect * 1.15));
    root.rotation.set(0.23, 0.19 * Math.cos(t), -0.04);
    root.position.y = -0.22 + 0.06 * Math.sin(t * 2);
  };
}
