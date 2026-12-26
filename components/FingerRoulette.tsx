"use client";

import CreaturePicker, { Creature, animals } from "./arcade/CreaturePicker";
import Stage from "./arcade/Stage";
import { useGameBreak } from "./GameFoodBreak";

import { useRef, useState, useEffect } from "react";
import { sfx, silence } from "@/lib/sfx";

// 손가락 뱀 룰렛 — 다 같이 손가락을 올리면 가운데서 {animals[animal]} 등장! 손가락 사이를 돌아다니다가 한 명을 콱! 물어요.
// 물린 사람이 독박. 참가 인원이 많을수록 더 오래(10초+) 돌아다녀 긴장감 UP.
// 기기 최대치(아이패드 11개 등)까지 각자 다른 색이 나오도록 넉넉히. 인위적 인원 제한 없음.
const COLORS = [
  "#ff2e88",
  "#00e5ff",
  "#a6ff00",
  "#ffb020",
  "#b14bff",
  "#00ff9d",
  "#ff5252",
  "#40a9ff",
  "#ffd23f",
  "#ff7ac6",
  "#ff6b35",
  "#18e0d8",
];
type Finger = { x: number; y: number; color: string };
type Pt = [number, number];

function shuffle<T>(a: T[]): T[] {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}
const jit = (v: number, d = 26) => v + (Math.random() - 0.5) * d;

// 뱀 머리가 손가락에 가까울수록 진동을 더 자주·길게(안드로이드 등). iOS Safari는 vibrate 미지원이라 무시됨.
let lastVibeTs = 0;
function vibeNear(h: Pt, fingers: { x: number; y: number }[]) {
  if (
    typeof navigator === "undefined" ||
    typeof navigator.vibrate !== "function"
  )
    return;
  let nd = Infinity;
  for (const f of fingers) {
    const d = Math.hypot(h[0] - f.x, h[1] - f.y);
    if (d < nd) nd = d;
  }
  const NEAR = 95;
  if (nd > NEAR) return;
  const now = performance.now();
  const closeness = 1 - nd / NEAR; // 0(경계)~1(딱 붙음)
  if (now - lastVibeTs < 150 - closeness * 100) return; // 가까울수록 자주(50~150ms)
  lastVibeTs = now;
  navigator.vibrate(Math.round(12 + closeness * 55)); // 가까울수록 길게(12~67ms)
}

export default function FingerRoulette() {
  const [seats, seatMode] = useState(false);
  const [redrawn, reroll] = useState(false);
  const [resting, rest] = useState<number | null>(null);
  const [task, assign] = useState("");
  const [animal, pick] = useState<Creature>("snake");
  const [mild, setMild] = useState(false);
  useEffect(() => {
    if (navigator.maxTouchPoints < 2) seatMode(true);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      setMild(true);
  }, []);
  const showFood = useGameBreak();
  const [fingers, setFingers] = useState<Record<number, Finger>>({});
  const [phase, setPhase] = useState<
    "idle" | "counting" | "hunting" | "bitten"
  >("idle");
  const [count, setCount] = useState(3);
  const cursor = useRef<Pt>([0.5, 0.5]);

  const [chosen, setChosen] = useState<number | null>(null);
  const [frozen, setFrozen] = useState<Record<number, Finger>>({});

  const areaRef = useRef<HTMLDivElement>(null);
  const raf = useRef<number | null>(null);
  const countT = useRef<ReturnType<typeof setInterval> | null>(null);
  const beatT = useRef<ReturnType<typeof setTimeout> | null>(null);
  const biteT = useRef<ReturnType<typeof setTimeout> | null>(null);
  const doneRef = useRef(false);
  const order = useRef(0);
  const fingersRef = useRef<Record<number, Finger>>({}); // 비동기 콜백용 최신 손가락
  const phaseRef = useRef<"idle" | "counting" | "hunting" | "bitten">("idle");
  function setPh(p: "idle" | "counting" | "hunting" | "bitten") {
    phaseRef.current = p;
    setPhase(p);
  }

  const n = Object.keys(fingers).length;
  useEffect(() => {
    function hide() {
      if (document.hidden && phaseRef.current === "counting" && !seats) {
        stopAll();
        fingersRef.current = {};
        setFingers({});
        setPh("idle");
      }
      if (document.hidden && phaseRef.current === "idle" && !seats) {
        fingersRef.current = {};
        setFingers({});
      }
    }
    document.addEventListener("visibilitychange", hide);
    return () => {
      stopAll();
      document.removeEventListener("visibilitychange", hide);
    };
  }, [seats]);
  function stopAll() {
    if (raf.current) cancelAnimationFrame(raf.current);
    if (countT.current) clearInterval(countT.current);
    if (beatT.current) clearTimeout(beatT.current);
    if (biteT.current) clearTimeout(biteT.current);
  }

  const coords = useRef({ width: 1, height: 1 });
  function pos(e: React.PointerEvent): Pt {
    const r = areaRef.current!.getBoundingClientRect();
    if (!Object.keys(fingersRef.current).length)
      coords.current = { width: r.width, height: r.height };
    return [
      Math.min(
        coords.current.width - 19,
        Math.max(19, ((e.clientX - r.left) * coords.current.width) / r.width),
      ),
      Math.min(
        coords.current.height - 19,
        Math.max(19, ((e.clientY - r.top) * coords.current.height) / r.height),
      ),
    ];
  }
  function down(e: React.PointerEvent) {
    if (e.button !== 0) return;
    sfx.prime();
    if (seats) {
      if (phaseRef.current !== "idle") return;
      const [x, y] = pos(e);
      const next = { ...fingersRef.current };
      const near = Object.entries(next).find(
        ([, f]) => Math.hypot(x - f.x, y - f.y) < 34,
      );
      if (near) delete next[Number(near[0])];
      else {
        const free = Array.from({ length: 10 }, (_, i) => i + 1).find(
          (i) => !next[i],
        );
        if (!free) return;
        next[free] = {
          x: Math.max(26, Math.min(x, coords.current.width - 26)),
          y: Math.max(26, Math.min(y, coords.current.height - 26)),
          color: COLORS[free - 1],
        };
      }
      sfx.click();
      setFingers(next);
      fingersRef.current = next;
      return;
    }
    if (phaseRef.current === "hunting" || phaseRef.current === "bitten") return;
    if (Object.keys(fingersRef.current).length >= COLORS.length) return;
    e.preventDefault();
    if (e.currentTarget.hasPointerCapture(e.pointerId) === false && e.isTrusted)
      e.currentTarget.setPointerCapture(e.pointerId);
    const [x, y] = pos(e);
    const next = {
      ...fingersRef.current,
      [e.pointerId]: { x, y, color: COLORS[order.current++ % COLORS.length] },
    };
    fingersRef.current = next;
    setFingers(next);
    if (Object.keys(next).length >= 2 && phaseRef.current === "idle")
      startCount();
  }
  function move(e: React.PointerEvent) {
    if (seats) return;
    const f = fingersRef.current[e.pointerId];
    if (!f || phaseRef.current === "hunting" || phaseRef.current === "bitten")
      return;
    const [x, y] = pos(e);
    fingersRef.current = {
      ...fingersRef.current,
      [e.pointerId]: { ...f, x, y },
    };
    setFingers(fingersRef.current);
  }
  function up(e: React.PointerEvent) {
    if (seats) return;
    if (phaseRef.current === "hunting" || phaseRef.current === "bitten") return;
    const next = { ...fingersRef.current };
    delete next[e.pointerId];
    fingersRef.current = next;
    setFingers(next);
    if (Object.keys(next).length < 2 && phaseRef.current === "counting") {
      if (countT.current) clearInterval(countT.current);
      setPh("idle");
    }
  }

  function startCount() {
    if (phaseRef.current !== "idle" && phaseRef.current !== "counting") return;
    if (countT.current) clearInterval(countT.current);
    setPh("counting");
    setCount(3);
    sfx.count();
    let c = 3;
    countT.current = setInterval(() => {
      c -= 1;
      if (c > 0) {
        setCount(c);
        sfx.count();
      } else {
        if (countT.current) clearInterval(countT.current);
        startHunt();
      }
    }, 1000);
  }

  function startHunt(replay?: { skip: number[]; redraw: boolean }) {
    const snap = { ...fingersRef.current };
    const ids = Object.keys(snap).map(Number);
    if (ids.length < 2) {
      setPh("idle");
      return;
    }
    setFrozen(snap);
    const rect = coords.current;
    const center: Pt = [rect.width / 2, rect.height / 2];
    const eligible = ids.filter((id) => !replay?.skip.includes(id));
    const target = eligible[Math.floor(Math.random() * eligible.length)];
    reroll(!!replay?.redraw);
    if (!replay?.redraw) rest(replay?.skip[0] ?? null);
    const near = (id: number): Pt => [
      Math.max(20, Math.min(rect.width - 20, jit(snap[id].x, 54))),
      Math.max(20, Math.min(rect.height - 20, jit(snap[id].y, 54))),
    ]; // 근처만(정확히 안 앉음)

    // 전원(타깃 포함)을 골고루 근처까지 훑어 누가 걸릴지 못 알아채게. 인원 많을수록 더 오래.
    const rounds = replay?.redraw ? 4 : Math.max(6, eligible.length * 2);
    let seq: number[] = [];
    while (seq.length < rounds) seq = seq.concat(shuffle(eligible));
    seq = seq.slice(0, rounds);
    // 마지막 로밍이 곧장 타깃이 되지 않도록: 끝에서 두 번째는 타깃이 아닌 손가락으로
    if (ids.length > 1 && seq[seq.length - 1] === target) {
      const alt =
        seq[seq.length - 2] !== target
          ? seq[seq.length - 2]
          : ids.find((i) => i !== target)!;
      seq[seq.length - 1] = alt;
    }
    const way: Pt[] = [center];
    for (let i = 0; i < seq.length; i++) {
      way.push(near(seq[i]));
      if (i % 3 === 2) way.push([jit(center[0], 60), jit(center[1], 60)]);
    }
    way.push(center, [snap[target].x, snap[target].y]); // 마지막에만 정확히 물기

    // 세그먼트 길이
    const seg: number[] = [0];
    let total = 0;
    for (let i = 1; i < way.length; i++) {
      total += Math.hypot(way[i][0] - way[i - 1][0], way[i][1] - way[i - 1][1]);
      seg.push(total);
    }

    // 10초 + 인원당 증가
    const DUR = replay?.redraw ? 4100 : 7600 + ids.length * 750;
    cursor.current = [0.5, 0.5];
    setPh("hunting");
    setChosen(null);
    doneRef.current = false;
    sfx.crawl(animal);
    const t0 = performance.now();

    // 물기 확정(중복 방지) — rAF 종료 또는 시간 fallback 중 먼저 온 쪽이 실행
    const finalize = () => {
      if (doneRef.current) return;
      doneRef.current = true;
      if (biteT.current) clearTimeout(biteT.current);
      if (raf.current) cancelAnimationFrame(raf.current);
      if (beatT.current) clearTimeout(beatT.current);
      cursor.current = [
        snap[target].x / rect.width,
        snap[target].y / rect.height,
      ];
      if (!replay?.redraw)
        assign(
          shuffle([
            "동물 흉내로 퀴즈 내기",
            "친구 한 명 칭찬하기",
            "손으로 하트 세 가지 만들기",
            "다음 모임 장소 추천하기",
          ])[0],
        );
      setChosen(target);
      setPh("bitten");
      if (animal === "snake") sfx.snap();
      else {
        sfx.reveal();
        sfx.crawl(animal);
      }
      // 물리는 순간 강한 진동(안드로이드 등; iOS Safari는 미지원)
      if (
        typeof navigator !== "undefined" &&
        typeof navigator.vibrate === "function"
      )
        navigator.vibrate([120, 60, 200]);
    };
    biteT.current = setTimeout(finalize, DUR + 300); // 절전·백그라운드에서도 확실히 종료

    // 가속 심장박동
    let nearFinger = 0;
    const beat = () => {
      const prog = Math.min(1, (performance.now() - t0) / DUR);
      sfx.heartbeat();
      if (Math.random() < 0.3 + nearFinger * 0.3) sfx.crawl(animal);
      const delay = 780 - prog * 350 - nearFinger * 170; // 560ms → 160ms
      beatT.current = setTimeout(beat, Math.max(155, delay));
    };
    beat();

    const step = (now: number) => {
      const prog = Math.max(0, Math.min(1, (now - t0) / DUR));
      // Slow into the final turn, then accelerate through the last segment.
      const before = seg[seg.length - 2];
      const sprint = Math.max(0, (prog - 0.86) / 0.14);
      const d =
        prog < 0.86
          ? before *
            (prog / 0.86 + 0.036 * Math.sin((prog / 0.86) * 6 * Math.PI))
          : before + (total - before) * sprint * sprint;
      let i = 1;
      while (i < seg.length && seg[i] < d) i++;
      const a = way[i - 1],
        b = way[Math.min(i, way.length - 1)];
      const sl = seg[i] - seg[i - 1] || 1;
      const k = Math.min(1, (d - seg[i - 1]) / sl);
      const prev = way[Math.max(0, i - 2)],
        next = way[Math.min(way.length - 1, i + 1)];
      const curve = (j: number, bound: number) => {
        const p =
          a[j] +
          (b[j] - a[j]) * k * k * (3 - 2 * k) +
          0.36 *
            k *
            (1 - k) *
            ((1 - k) * (b[j] - prev[j]) - k * (next[j] - a[j]));
        return Math.max(0, Math.min(bound, p));
      };
      const h: Pt = [curve(0, rect.width), curve(1, rect.height)];

      nearFinger = Math.max(
        0,
        1 -
          Math.min(
            ...ids.map((id) =>
              Math.hypot(h[0] - snap[id].x, h[1] - snap[id].y),
            ),
          ) /
            120,
      );
      cursor.current[0] = h[0] / rect.width;
      cursor.current[1] = h[1] / rect.height;
      // 손가락에 가까워질수록 진동을 더 자주·강하게 → 긴장감 UP
      vibeNear(
        h,
        ids.map((id) => snap[id]),
      );
      if (prog < 1) {
        raf.current = requestAnimationFrame(step);
      } else {
        finalize();
      }
    };
    raf.current = requestAnimationFrame(step);
  }

  function reset() {
    stopAll();
    rest(null);
    reroll(false);
    setFingers({});
    fingersRef.current = {};
    setFrozen({});
    cursor.current = [0.5, 0.5];
    silence();
    setChosen(null);
    setPh("idle");
    order.current = 0;
  }

  const shown = phase === "hunting" || phase === "bitten" ? frozen : fingers;
  const board = coords.current;

  return (
    <div className="chase-panel mx-auto max-w-[520px]">
      <div className="grid grid-cols-2 gap-2 text-sm">
        {["동시에 터치", "한 명씩 자리 선택"].map((label, i) => (
          <button
            key={i}
            disabled={phase !== "idle"}
            aria-pressed={seats === !!i}
            onClick={() => {
              reset();
              seatMode(!!i);
            }}
            className={
              seats === !!i
                ? "rounded-xl bg-white py-3 font-bold text-black"
                : "rounded-xl border border-white/20 text-white"
            }
          >
            {label}
          </button>
        ))}
      </div>
      <fieldset disabled={phase !== "idle" || n > 0}>
        <CreaturePicker animal={animal} pick={pick} />
      </fieldset>
      <label className="mb-3 flex justify-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={!mild}
          onChange={() => setMild(!mild)}
        />
        물릴 때 화면 앞으로 튀어나오기
      </label>
      <div
        ref={areaRef}
        onContextMenu={(e) => e.preventDefault()}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onLostPointerCapture={up}
        className={`chase-field relative aspect-[3/4] max-h-[67svh] w-full touch-none select-none overflow-hidden rounded-3xl border border-white/12 bg-[radial-gradient(circle_at_50%_45%,rgba(40,120,60,0.28),transparent_62%)] ring-1 ring-white/10 ${phase === "bitten" && !mild ? "game-shake" : ""}`}
        style={{ touchAction: "none" }}
      >
        <Stage
          id="finger"
          bug={animal === "snake" ? undefined : animal}
          motion={{
            phase,
            value: 0,
            pulse: 0,
            mild,
            bite: phase === "bitten",
            points:
              phase === "hunting" || phase === "bitten"
                ? [cursor.current]
                : undefined,
          }}
        />
        {/* 안내 */}
        {n === 0 && phase === "idle" && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-end pb-5 px-3 text-center bg-gradient-to-t from-black/90 via-transparent">
            <p className="mt-2 text-[16px] font-black text-white">
              {seats
                ? "각자 자리를 한 번씩 누르세요"
                : "여기에 다 같이 손가락을 올려요"}
            </p>
            <p className="mt-1 text-[13px] text-white/55">
              {seats
                ? "2~10명 · 같은 자리를 다시 누르면 취소"
                : "두 명 이상 손을 올리면 추적을 시작해요"}
            </p>
          </div>
        )}
        {phase === "counting" && (
          <div className="pointer-events-none absolute left-1/2 top-6 -translate-x-1/2 text-center">
            <div className="text-[52px] font-black text-white drop-shadow-[0_0_16px_rgba(255,255,255,0.5)]">
              {count}
            </div>
            <p className="text-[13px] font-bold text-white/70">
              {seats ? "번호를 기억하세요" : "손 떼지 마세요!"} 깨어나요…
            </p>
          </div>
        )}
        {phase === "hunting" && (
          <div className="pointer-events-none absolute inset-x-0 top-4 text-center">
            <p className="text-[14px] font-black text-emerald-300 drop-shadow-[0_0_10px_rgba(0,255,157,0.6)]">
              {animals[animal]} 추적 중 · 손을 떼도 돼요{" "}
              {resting !== null ? "흐린 자리는 이번 판 휴식" : ""}
            </p>
          </div>
        )}

        {/* SVG: 손가락 + 뱀 (px 좌표계) */}
        <svg
          viewBox={"0 0 " + board.width + " " + board.height}
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          {/* 손가락 */}
          {Object.entries(shown).map(([id, f]) => {
            const on = Number(id) === chosen;
            const dim = (phase === "bitten" && !on) || Number(id) === resting;
            return (
              <g key={id} opacity={dim ? 0.25 : 1}>
                <circle
                  cx={f.x}
                  cy={f.y}
                  r={on ? 40 : 30}
                  fill={`${f.color}${on ? "55" : "22"}`}
                  stroke={f.color}
                  strokeWidth={on ? 5 : 3}
                />
                {(on || seats || phase === "bitten" || phase === "hunting") && (
                  <text
                    x={f.x}
                    y={f.y + 1}
                    fontSize="30"
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fill="white"
                  >
                    {seats ? id : Object.keys(shown).indexOf(id) + 1}
                  </text>
                )}
              </g>
            );
          })}
        </svg>

        {phase === "bitten" && (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 text-center bg-black/70 py-2">
            <p className="text-[15px] font-black text-white">콱! 물렸어요!</p>
            <p className="text-[13px] text-white/60">
              {seats ? chosen : Object.keys(shown).indexOf(String(chosen)) + 1}
              번 · {task}
            </p>
          </div>
        )}
      </div>

      {seats && phase === "idle" && (
        <button
          disabled={n < 2}
          className="mt-3 w-full rounded-xl bg-lime-300 py-3 font-bold text-black disabled:opacity-50"
          onClick={startCount}
        >
          {n}명 추적 시작
        </button>
      )}
      {phase === "bitten" && (
        <>
          <p role="status" className="sr-only">
            {seats ? chosen : Object.keys(shown).indexOf(String(chosen)) + 1}번
            · 이번 벌칙은 {task}
          </p>
          <div className="mt-3 flex flex-wrap justify-center gap-3">
            {!redrawn &&
              chosen !== null &&
              n - (resting === null ? 0 : 1) > 1 && (
                <button
                  className="rounded-xl bg-white/10 px-4 py-3 text-sm"
                  onClick={() => {
                    if (phaseRef.current === "bitten")
                      startHunt({
                        skip: resting === null ? [chosen] : [resting, chosen],
                        redraw: true,
                      });
                  }}
                >
                  다른 자리로 다시 뽑기 · 1회
                </button>
              )}
            {chosen !== null && (
              <button
                className="rounded-xl bg-lime-300 px-4 py-3 font-bold text-black"
                onClick={() => {
                  if (phaseRef.current === "bitten")
                    startHunt({ skip: n >= 3 ? [chosen] : [], redraw: false });
                }}
              >
                같은 자리로 한 판 더
              </button>
            )}
          </div>
          <p className="mt-2 text-center text-sm">
            {n >= 3
              ? "같은 자리로 이어서 하면 직전 담당자 자리는 한 판 쉬어요."
              : "두 명이면 다음 판에도 두 자리 모두 참여해요."}
          </p>
        </>
      )}
      <div className="mt-4 flex items-center justify-center gap-2">
        <button
          onClick={() => {
            reset();
            if (phase !== "idle") showFood();
          }}
          className="rounded-2xl border border-white/15 bg-white/5 px-5 py-3 text-[14px] font-bold text-white/80 transition hover:bg-white/10"
        >
          {phase === "bitten" ? "새로 자리 잡기" : "초기화"}
        </button>
      </div>
      <p className="mt-3 text-center text-[12px] text-white/40">
        현재 {n}명 참여 · 2명부터 시작 · 인원이 많으면 더 오래 돌아다녀요
      </p>
      <div
        hidden={seats}
        className="mx-auto mt-2 max-w-[440px] rounded-xl bg-white/[0.03] px-3 py-2 text-center ring-1 ring-white/10"
      >
        <p className="text-[11px] font-bold text-white/50">
          📱 기기별 동시에 올릴 수 있는 손가락 수
        </p>
        <p className="mt-0.5 text-[11px] text-white/40">
          아이폰 <b className="text-white/70">5개</b> · 아이패드{" "}
          <b className="text-white/70">최대 11개</b> · 안드로이드 대부분{" "}
          <b className="text-white/70">10개</b> · PC 터치스크린은 기기마다
          달라요
        </p>
        <p className="mt-0.5 text-[10.5px] text-white/30">
          ※ 하드웨어 제한이라 그 수만큼만 동시에 인식돼요(사이트로는 못 늘려요)
        </p>
      </div>
    </div>
  );
}
