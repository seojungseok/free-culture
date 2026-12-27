"use client";
import { useEffect, useRef, useState } from "react";
import { iconUrl, type Game, type Motion } from "./catalog";
export default function Stage({
  id,
  motion,
  bug,
  sample,
}: {
  id: Game;
  motion: Motion;
  bug?: import("./bugs").Bug;
  sample?: (now: number) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null),
    live = useRef(motion);
  const [fallback, set] = useState(false);
  const callbacks = useRef(sample);
  const wake = useRef<(() => void) | null>(null);
  useEffect(() => {
    wake.current?.();
  }, [motion.phase]);
  const marker = useRef<HTMLDivElement>(null);
  callbacks.current = sample;
  live.current = motion;
  useEffect(() => {
    if (!fallback) return;
    if (id === "finger" ? motion.phase !== "hunting" : id !== "catch" || motion.phase !== "play")
      return;
    let raf = 0;
    function move(now: number) {
      raf = requestAnimationFrame(move);
      if (document.hidden) return;
      callbacks.current?.(now);
      const pt = live.current.points?.at(-1);
      if (pt && marker.current) {
        marker.current.style.left = pt[0] * 100 + "%";
        marker.current.style.top = pt[1] * 100 + "%";
      }
    }
    raf = requestAnimationFrame(move);
    return () => cancelAnimationFrame(raf);
  }, [fallback, id, motion.phase]);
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
            ? habitat(scene, gl, key, !bug)
            : undefined;
        let raf = 0,
          last = -100,
          aspect = 1;
        const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
        let limit = matchMedia("(pointer:coarse)").matches ? 1.45 : 1.75;
        let prevPhase = "";
        let visible = true,
          slow = 0,
          dirty = true;
        // A covered, hidden or finished board should not run an idle frame loop.
        function resume() {
          if (!dead && visible && !document.hidden && !raf)
            raf = requestAnimationFrame(tick);
        }
        wake.current = resume;
        document.addEventListener("visibilitychange", resume);
        const watch = new IntersectionObserver(([entry]) => {
          visible = entry.isIntersecting;
          dirty = true;
          resume();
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
          resume();
        };
        const resize = new ResizeObserver(fit);
        fit();
        resize.observe(el);
        function tick(now: number) {
          raf = 0;
          if (dead || !visible || document.hidden) return;
          const phase = live.current.phase;
          if (
            phase === "done" &&
            live.current.pulse &&
            now - live.current.pulse > 1700 &&
            !dirty &&
            el.dataset.drawn
          )
            return;
          const strike = phase === "bitten" && now - live.current.pulse < 1200;
          const idle =
            phase === "ready" ||
            phase === "setup" ||
            phase === "done" ||
            phase === "between" ||
            phase === "pass" ||
            phase === "idle" ||
            phase === "counting" ||
            (phase === "bitten" && !strike);
          const masked = id === "timer" && phase === "play" && live.current.value >= 1.5;
          const still =
            masked ||
            phase === "ready" ||
            phase === "between" ||
            phase === "pass" ||
            (reduced && idle && !strike);
          if (still && !masked && !dirty && prevPhase === phase && el.dataset.drawn)
            return;
          if (!still) resume();
          const elapsed = now - last;
          const changed = prevPhase !== phase;
          prevPhase = phase;
          if (
            !dirty &&
            !changed &&
            !still &&
            elapsed < (idle ? (reduced ? 130 : 40) : 14)
          )
            return;
          const chase = id === "finger" || id === "catch";
          if (
            !dirty &&
            !changed &&
            !idle &&
            !strike &&
            elapsed > (chase ? 27 : 38)
          )
            slow++;
          else slow = Math.max(0, slow - 1);
          if (slow > 12 && limit > 1) {
            limit = 1;
            fit();
            slow = 0;
            if (!chase) gl.shadowMap.enabled = false;
          } else if (chase && slow > 24 && gl.shadowMap.enabled) {
            gl.shadowMap.enabled = false;
            slow = 0;
          }
          dirty = false;
          callbacks.current?.(now);
          update(now / 1000, live.current, aspect);
          gl.render(scene, cam);
          last = now;
          if (!el.dataset.drawn) el.dataset.drawn = "yes";
        }
        resume();
        dispose = () => {
          wake.current = null;
          document.removeEventListener("visibilitychange", resume);
          dispose = () => {};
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
        background: pt
          ? "none"
          : "center/contain no-repeat url(" + iconUrl(id) + ")",
      }}
    >
      {pt && (
        <div
          ref={marker}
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
