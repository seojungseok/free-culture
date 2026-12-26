"use client";
import { useEffect, useRef, useState } from "react";
import type { Game, Motion } from "./catalog";
export default function Stage({
  id,
  motion,
  bug,
}: {
  id: Game;
  motion: Motion;
  bug?: import("./bugs").Bug;
}) {
  const canvas = useRef<HTMLCanvasElement>(null),
    live = useRef(motion);
  const [fallback, set] = useState(false);
  live.current = motion;
  useEffect(() => {
    if (!canvas.current) return;
    const el = canvas.current!;
    delete el.dataset.drawn;
    let dead = false,
      dispose = () => {};
    const lost = () => {
      dispose();
      set(true);
    };
    el.addEventListener("webglcontextlost", lost);
    Promise.all([import("three"), import("./models"), import("./habitat")])
      .then(([T, { build }, { habitat }]) => {
        if (dead) return;
        const gl = new T.WebGLRenderer({
          canvas: el,
          antialias: true,
          alpha: true,
          powerPreference: "low-power",
        });
        const scene = new T.Scene(),
          cam = new T.OrthographicCamera(-4, 4, 3, -3, 0.01, 50);
        cam.position.z = 14;
        scene.add(new T.HemisphereLight(0xfff7ff, 0x7869ae, 1.58));
        let key: import("three").DirectionalLight | undefined;
        for (const [x, y, z, color, intensity] of [
          [-3, 6, 5, 0xffefcf, 2.7],
          [5, 3, -3, 0x85eaff, 4],
          [-4, -1, -2, 0xff8ba0, 2.4],
        ]) {
          const l = new T.DirectionalLight(color, intensity);
          l.position.set(x, y, z);
          scene.add(l);
          key ??= l;
        }
        const update = build(scene, id, bug);
        const clean =
          key && (id === "finger" || id === "catch")
            ? habitat(scene, gl, key)
            : undefined;
        let raf = 0,
          last = -100,
          aspect = 1;
        const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
        let limit = matchMedia("(pointer:coarse)").matches ? 1.45 : 1.75;
        let visible = true,
          slow = 0,
          dirty = true;
        const watch = new IntersectionObserver(([entry]) => {
          visible = entry.isIntersecting;
          dirty = true;
        });
        watch.observe(el);
        const fit = () => {
          dirty = true;
          const w = el.clientWidth,
            h = el.clientHeight;
          if (!w || !h) return;
          aspect = w / h;
          cam.left = -3 * aspect;
          cam.right = 3 * aspect;
          cam.updateProjectionMatrix();
          gl.setPixelRatio(
            Math.min(devicePixelRatio, limit, Math.sqrt(1450000 / (w * h))),
          );
          gl.setSize(w, h, false);
        };
        const resize = new ResizeObserver(fit);
        fit();
        resize.observe(el);
        function tick(now: number) {
          raf = requestAnimationFrame(tick);
          if (!visible || document.hidden) return;
          const phase = live.current.phase;
          if (
            phase === "done" &&
            live.current.pulse &&
            now - live.current.pulse > 1700 &&
            !dirty &&
            el.dataset.drawn
          )
            return;
          const idle = [
            "ready",
            "setup",
            "done",
            "between",
            "idle",
            "bitten",
          ].includes(phase);
          const elapsed = now - last;
          if (!dirty && elapsed < (idle ? (reduced ? 130 : 40) : 14)) return;
          if (!idle && elapsed > 38 && elapsed < 150) {
            slow++;
          } else slow = Math.max(0, slow - 1);
          if (slow > 14 && limit > 1) {
            limit = 1;
            fit();
            slow = 0;
            gl.shadowMap.enabled = false;
          }
          dirty = false;
          update(now / 1000, live.current, aspect);
          gl.render(scene, cam);
          last = now;
          if (!el.dataset.drawn) el.dataset.drawn = "yes";
        }
        raf = requestAnimationFrame(tick);
        dispose = () => {
          cancelAnimationFrame(raf);
          resize.disconnect();
          watch.disconnect();
          scene.traverse((o) => {
            if (
              o instanceof T.Mesh ||
              o instanceof T.Points ||
              o instanceof T.InstancedMesh
            ) {
              if (o instanceof T.InstancedMesh) o.dispose();
              o.geometry.dispose();
              o.material.map?.dispose();
              o.material.dispose();
            }
          });
          clean?.();
          gl.dispose();
        };
      })
      .catch(() => {
        if (!dead) set(true);
      });
    return () => {
      dead = true;
      el.removeEventListener("webglcontextlost", lost);
      dispose();
    };
  }, [id, bug]);
  const pt = motion.points?.at(-1);
  return fallback ? (
    <div
      className="absolute inset-0"
      style={{
        background: pt ? "none" : "center/cover url(/arcade/" + id + ".webp)",
      }}
    >
      {pt && (
        <div
          style={{
            position: "absolute",
            left: pt[0] * 100 + "%",
            top: pt[1] * 100 + "%",
            transform: "translate(-50%,-50%)",
            fontSize: 48,
          }}
        >
          {bug === "ant" ? "🐜" : bug === "roach" ? "🪳" : bug ? "🐛" : "🐍"}
        </div>
      )}
    </div>
  ) : (
    <canvas
      aria-hidden
      ref={canvas}
      className="absolute inset-0 h-full w-full pointer-events-none"
    />
  );
}
