"use client";
import { useEffect, useRef, useState } from "react";
import GameScreen from "./GameScreen";
import CreaturePicker, { Creature } from "./CreaturePicker";
import Stage from "./Stage";
import { Game, mix, random, toothCount } from "./catalog";
import { Dial, PlayBoard } from "./PlayBoard";
import {
  makeLadder,
  trace,
  recallPath,
  worstScore,
  wheelAngle,
  spinTime,
  spinProgress,
  toothX,
  toothY,
  gauge,
} from "./round";
import { sfx, silence } from "@/lib/sfx";
import "./arcade.css";

export const missions = [
  "다음 모임 장소 추천하기",
  "친구 한 명의 장점 세 가지 말하기",
  "단체 사진 찍어주기",
  "동물 흉내로 퀴즈 내기",
  "모임 이름을 넣어 삼행시 짓기",
  "손으로 하트 세 가지 만들기",
];
const initial = () => ({
  phase: "setup",
  turn: 0,
  loser: -1,
  redrawn: false,
  repeats: 1,
  spinNames: [] as string[],
  target: -1,
  choice: -1,
  blocked: 0,
  baseNoise: 0,
  liveLevel: 0,
  notes: [] as string[],
  active: [] as string[],
  resting: "",
  secret: 0,
  used: [] as number[],
  seq: [] as number[],
  scores: [] as number[],
  value: 0,
  started: 0,
  until: 0,
  pulse: 0,
  info: "",
  low: 1,
  high: 99,
  open: [] as number[],
  face: 0,
  step: 0,
  point: [0.5, 0.5],
  error: "",
});
type State = ReturnType<typeof initial>;
export default function Arcade({
  id,
  children,
}: {
  id: Game;
  children?: React.ReactNode;
}) {
  const [animal, pick] = useState<Creature>("snake");
  const [classic, switchMode] = useState(false);
  const [roster, rename] = useState(["1번", "2번", "3번", "4번"]);
  const [task, setTask] = useState("");
  const [input, enter] = useState("");
  const [mission, assign] = useState("");
  const [s, render] = useState(initial);
  const state = useRef(s);
  const sound = useRef<{
    stream: MediaStream;
    ctx: AudioContext;
    analyser: AnalyserNode;
    buf: Uint8Array<ArrayBuffer>;
  } | null>(null);

  const { phase, turn, used, seq, value, open, info, step } = s;
  const done = phase === "done",
    play = phase === "play",
    setup = phase === "setup";
  const recall = ["bridge", "memory", "russian"].includes(id);
  const group = [
    "pick",
    "ladder",
    "reef",
    "bomb",
    "vault",
    "balloon",
    "mission",
    "roulette",
  ].includes(id);
  const units: Partial<Record<Game, string>> = {
    timer: "ms 차이",
    reaction: "ms",
    catch: "마리",
    tap: "회",
    slot: "장",
    bridge: "칸",
    dice: "점",
    stop: "% 오차",
    voice: "점",
    memory: "개",
    russian: "개",
  };
  const names = setup ? roster : s.active;
  const count = names.length;
  const risk =
    phase === "play"
      ? id === "reef"
        ? used.length / toothCount(count)
        : id === "balloon"
          ? value / 17
          : id === "pick"
            ? used.length / count
            : id === "vault"
              ? 1 - (s.high - s.low) / 99
              : -1
      : -1;

  useEffect(() => {
    if (risk < 0) return;
    const timer = setInterval(
      () => sfx.heartbeat(),
      Math.max(305, 1080 - 850 * risk),
    );
    return () => clearInterval(timer);
  }, [risk]);
  const unit = units[id] || "";
  const panel = useRef<HTMLDivElement>(null);
  const board = ["memory", "russian", "bridge", "slot", "pick"].includes(id);
  const wheel = id === "mission" || id === "roulette";
  const keypad = play && (id === "vault" || id === "number");
  const playingBoard =
    board &&
    !setup &&
    phase !== "ready" &&
    phase !== "between" &&
    (!done || id === "pick" || id === "slot");
  const remaining = names.map((_, i) => i).filter((i) => !used.includes(i));
  useEffect(() => {
    function hide() {
      if (!document.hidden) return;
      const a = state.current;
      if (
        ["wait", "show", "permission", "calibrate", "play"].includes(a.phase) &&
        [
          "tap",
          "catch",
          "reaction",
          "timer",
          "stop",
          "memory",
          "russian",
          "bridge",
          "bomb",
          "voice",
        ].includes(id)
      ) {
        stopMic();
        update({
          phase: "ready",
          error: "화면이 가려져 이번 차례를 멈췄어요. 다시 시작하세요.",
          info: "",
          step: 0,
          value: 0,
          used: [],
          pulse: 0,
        });
      }
    }
    document.addEventListener("visibilitychange", hide);
    return () => document.removeEventListener("visibilitychange", hide);
  }, [id]);
  useEffect(() => {
    if (setup) return;
    const container = panel.current?.closest(".party");
    if (!container) return;
    container.querySelector("details")?.removeAttribute("open");
    if (container.classList.contains("expanded")) container.scrollTop = 0;
    else if (container.getBoundingClientRect().top < 0)
      container.scrollIntoView({ block: "start" });
  }, [setup, done]);

  const label = (i: number) => names[i]?.trim() || String(i + 1) + "번";
  function update(p: Partial<State>) {
    state.current = { ...state.current, ...p };
    render(state.current);
  }
  function stopMic() {
    const a = sound.current;
    sound.current = null;
    if (a) {
      a.stream.getTracks().forEach((t) => t.stop());
      void a.ctx.close();
    }
  }
  useEffect(() => {
    try {
      const v = JSON.parse(sessionStorage.getItem("party-players") || "null");
      if (
        Array.isArray(v) &&
        v.length >= 2 &&
        v.length <= 10 &&
        v.every((t) => typeof t === "string")
      )
        rename(v);
    } catch {}
    return () => {
      state.current = initial();
      stopMic();
    };
  }, []);
  function finish(loser: number, info: string) {
    assign(task || missions[random(missions.length)]);
    stopMic();
    update({ loser, info, phase: "done", pulse: performance.now() });
    if (id === "reef") sfx.snap();
    else if (id === "bridge") sfx.reveal();
    else if (id === "balloon") sfx.splash();
    else if (id === "bomb") sfx.boom();
    else sfx.reveal();
  }
  function redraw() {
    const a = state.current;
    if (a.phase !== "done" || a.redrawn) return;
    const pool = a.active.map((_, i) => i).filter((i) => i !== a.loser);
    update({
      redrawn: true,
      loser: pool[random(pool.length)],
      info: "다시 뽑기 완료 · " + label(a.loser) + " 제외",
    });
    sfx.pop();
  }
  function score(n: number, reason = "") {
    const a = state.current,
      scores = [...a.scores, n];
    stopMic();
    update({
      scores,
      notes: [...a.notes, reason],
      value: id === "stop" || id === "timer" ? a.value : n,
    });
    if (scores.length < count) {
      update({ blocked: performance.now() + 440 });
      update({
        phase: "between",
        info:
          label(a.turn) +
          " · " +
          (id === "number" ? "선택 완료" : n + unit) +
          (reason ? " · " + reason : ""),
      });
      if (reason) sfx.miss();
      else sfx.safe();
      return;
    }
    const { worst, loser, ties } = worstScore(id, scores);
    finish(
      loser,
      (id === "number" ? "비밀 숫자 " + a.secret + " · " : "") +
        (ties > 1 ? "동점 " + ties + "명 중 무작위 추첨" : worst + unit),
    );
  }
  async function start(players = state.current.active.length) {
    if (state.current.phase !== "ready") return;
    sfx.prime();
    const now = performance.now();
    if (id === "voice") {
      silence();
      update({ phase: "permission", error: "" });
      const current = state.current;
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
        });
        if (state.current !== current) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        try {
          const ctx = new AudioContext(),
            analyser = ctx.createAnalyser();
          ctx.createMediaStreamSource(stream).connect(analyser);
          sound.current = {
            stream,
            ctx,
            analyser,
            buf: new Uint8Array(analyser.fftSize),
          };
          await ctx.resume();
        } catch (e) {
          stream.getTracks().forEach((t) => t.stop());
          throw e;
        }
        if (state.current !== current) return;
      } catch {
        if (state.current === current) {
          stopMic();
          update({
            phase: "ready",
            error:
              "마이크를 사용할 수 없어요. 브라우저의 마이크 권한을 확인해 주세요.",
          });
        }
        return;
      }
    }
    const started = id === "voice" ? performance.now() : now;
    const seq = recall
      ? recallPath(id === "bridge", state.current.repeats, state.current.seq)
      : id === "ladder"
        ? makeLadder(players)
        : id === "slot"
          ? mix([0, 0, 1, 1, 2, 2, 3, 3])
          : [];
    const duration =
      id === "bomb"
        ? 4500 + random(6800)
        : id === "reaction"
          ? 1300 + random(3200)
          : id === "voice"
            ? 3000
            : 5000;
    update({
      phase:
        id === "voice"
          ? "calibrate"
          : recall
            ? "show"
            : id === "reaction"
              ? "wait"
              : "play",
      started,
      until: started + duration,
      baseNoise: 0,
      liveLevel: 0,
      error: "",
      pulse: 0,
      blocked: 0,
      used: [],
      seq: id === "number" ? state.current.seq : seq,
      step: 0,
      value: recall ? -1 : 0,
      open: [],
      face: 0,
      info: "",
      point: [0.5, 0.5],
    });
    if (id === "reef") sfx.ocean();
    else if (id === "catch") sfx.crawl(animal);
    else if (id !== "voice" && id !== "reaction") sfx.go();
  }
  function begin() {
    silence();
    sfx.prime();
    enter("");
    const team = roster.map((n, i) => n.trim() || String(i + 1) + "번");
    const resting = done && team.length >= 3 ? label(s.loser) : "";
    const active = mix(team.filter((n) => n !== resting));
    const count = active.length;
    if (new Set(team).size < team.length) {
      update({ error: "같은 이름이 있어요. 별명이나 번호로 구분해 주세요." });
      return;
    }
    try {
      sessionStorage.setItem("party-players", JSON.stringify(team));
    } catch {}
    rename(team);
    const secret =
      id === "vault"
        ? random(99) + 1
        : id === "number"
          ? random(100) + 1
          : id === "reef"
            ? random(toothCount(count))
            : id === "balloon"
              ? 5 + random(13)
              : random(count);
    update({
      ...initial(),
      repeats: 1 + random(2),
      secret,
      active,
      resting,
      turn: group ? random(count) : 0,
      phase: "ready",
    });
    if (group && id !== "bomb") void start(count);
  }
  // Each timed phase has a single clock. Read live state to avoid scoring a previous turn.
  useEffect(() => {
    if (
      ![
        "trace",
        "wait",
        "show",
        "spin",
        "pause",
        "play",
        "calibrate",
        "flip",
      ].includes(phase)
    )
      return;
    if (
      phase === "play" &&
      !["catch", "bomb", "voice", "timer", "tap", "stop", "reaction"].includes(
        id,
      )
    )
      return;
    let nextTick = -1;
    let frame = 0,
      last = 0;
    function tick(now: number) {
      const a = state.current;
      if (a.phase !== phase) return;
      frame = requestAnimationFrame(tick);
      if (now - last < 16) return;
      last = now;
      const elapsed = Math.max(0, now - a.started),
        v = elapsed / 1000;
      if (phase === "calibrate" && sound.current) {
        const { analyser, buf } = sound.current;
        analyser.getByteTimeDomainData(buf);
        let sum = 0;
        for (const x of buf) sum += (x - 128) ** 2;
        const baseNoise = a.baseNoise * 0.9 + 0.1 * Math.sqrt(sum / buf.length);
        if (elapsed >= 950)
          update({
            phase: "play",
            started: now,
            until: now + 3000,
            baseNoise,
            step: 30,
          });
        else update({ baseNoise });
        return;
      }
      if (phase === "flip") {
        if (now < a.until) return;
        if (a.choice === a.secret)
          finish(a.turn, a.choice + 1 + "번 카드에 폭탄이 있었어요!");
        else {
          sfx.safe();
          update({
            phase: "play",
            turn: (a.turn + 1) % count,
            info: label(a.turn) + " 통과!",
          });
        }
        return;
      }
      if (phase === "trace") {
        const duration = 1350 + 65 * a.seq.length;
        if (elapsed < duration) {
          const row = Math.floor((elapsed / duration) * (a.seq.length + 1));
          if (row !== nextTick) {
            sfx.roll();
            nextTick = row;
          }
          update({ value: elapsed / duration });
          return;
        }
        const exit = trace(a.seq, a.used.at(-1)!).col;
        if (exit === a.secret) finish(a.turn, exit + 1 + "번 칸에 도착!");
        else {
          sfx.safe();
          update({
            turn: (a.turn + 1) % count,
            phase: "play",
            info: label(a.turn) + " 통과!",
          });
        }
        return;
      }
      if (phase === "wait") {
        if (now >= a.until) {
          update({ phase: "play", started: performance.now() });
          sfx.go();
        }
        return;
      }
      if (phase === "show") {
        const cue = Math.max(0, elapsed - 440);
        if (elapsed < 440) return;
        const i = Math.floor(cue / 730);
        if (i >= a.seq.length) {
          update({ phase: "play", value: -1, step: 0 });
          sfx.go();
        } else {
          const value = cue % 730 < 555 ? a.seq[i] : -1;
          if (value !== a.value || a.step !== i) {
            if (value !== -1) sfx.pad(value);
            update({ value, step: i });
          }
        }
        return;
      }
      if (phase === "pause") {
        if (now < a.until) return;
        const [x, y] = a.open;
        const used = a.seq[x] === a.seq[y] ? [...a.used, x, y] : a.used;
        if (a.seq[x] === a.seq[y]) sfx.safe();
        else sfx.card();
        update({ used, open: [] });
        if (used.length === 8) score(a.value);
        else update({ phase: "play" });
        return;
      }
      if (phase === "spin") {
        const p = spinProgress(elapsed / (a.until - a.started));
        const marker =
          id === "dice"
            ? Math.floor(p * 10)
            : Math.floor(
                (p *
                  wheelAngle(a.target, a.spinNames.length) *
                  a.spinNames.length) /
                  360 +
                  0.5,
              );
        if (marker !== nextTick && now < a.until) {
          if (id === "dice") sfx.bounce();
          else sfx.roll();
          nextTick = marker;
        }
        if (now < a.until + 160) return;
        if (id === "dice") {
          score(a.face);
          return;
        }
        if (id === "mission")
          finish(a.choice, "화살표가 " + label(a.choice) + "에 멈췄어요.");
        if (id === "roulette") {
          const left = names
            .map((_, i) => i)
            .filter((i) => !a.used.includes(i));
          const safe = left.splice(a.target, 1)[0];
          update({ used: [...a.used, safe] });
          if (left.length === 1) finish(left[0], label(safe) + " 탈출!");
          else {
            sfx.pop();
            update({ phase: "play", info: label(safe) + " 탈출!" });
          }
        }
        return;
      }
      if (id === "timer" || id === "stop") {
        if (id === "timer" && v >= 1.5 && a.value >= 1.5) return;
        update({ value: id === "timer" ? v : gauge(v) });
        return;
      }
      if (id === "reaction") {
        if (elapsed >= 5000) score(5000, "시간 초과");
        return;
      }
      if (now >= a.until) {
        if (id === "bomb") finish(a.turn, "시간 초과!");
        else score(a.value);
        return;
      }
      const step = Math.ceil((a.until - now) / 100);
      if (id === "bomb") {
        if (
          step % (step > 40 ? 7 : step > 20 ? 4 : 2) === 0 &&
          step !== a.step
        ) {
          sfx.heartbeat();
          sfx.tick();
        }
        if (a.step !== step) update({ step });
        return;
      }
      if (id === "catch") {
        if (step !== a.step && step % 9 === 0) sfx.crawl(animal);
        const t = v;
        update({
          step,
          point: [
            0.5 + 0.345 * Math.sin(t * 2.75),
            0.45 + 0.285 * Math.sin(t * 3.43 + 0.3),
          ],
        });
      } else if (id === "voice" && sound.current) {
        const { analyser, buf } = sound.current;
        analyser.getByteTimeDomainData(buf);
        let sum = 0;
        for (const x of buf) sum += (x - 128) ** 2;
        const liveLevel = Math.round(
          Math.min(
            100,
            Math.max(0, Math.sqrt(sum / buf.length) - a.baseNoise) * 2,
          ),
        );
        if (step !== a.step || liveLevel !== a.liveLevel)
          update({ step, value: Math.max(a.value, liveLevel), liveLevel });
      } else if (a.step !== step) {
        if (step <= 20 && step % 5 === 0) sfx.tick();
        update({ step });
      }
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
    // This clock reads mutable round data via state.current. Replacing it per frame interrupts timed rounds.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, id, count]);

  function act(k = 0, stamp = performance.now()) {
    const a = state.current,
      now = performance.now();
    if (a.phase === "wait") {
      score(5000, "출발 전 터치");
      return;
    }
    if (a.phase !== "play" || now < a.blocked) return;
    if (
      ["reef", "pick", "ladder", "slot"].includes(id) &&
      (a.used.includes(k) || a.open.includes(k))
    )
      return;
    if (id === "tap" && a.pulse && stamp - a.pulse < 35) return;
    if (id === "catch" && a.pulse && stamp - a.pulse < 165) return;
    if (id === "balloon" || id === "reef") update({ blocked: now + 330 });
    if (id === "bomb" && a.pulse && now - a.pulse < 370) return;
    if (["tap", "catch", "bomb"].includes(id) && now >= a.until) return;

    update({ pulse: id === "tap" ? stamp : now, error: "" });
    if (id === "pick" || id === "slot") sfx.card();
    else if (id === "reef") sfx.tooth();
    else if (recall) {
      if (a.seq[a.used.length] !== k) {
        if (id === "bridge") sfx.crack();
        else sfx.miss();
      }
    } else if (id === "balloon") sfx.pump();
    else if (
      [
        "vault",
        "ladder",
        "dice",
        "slot",
        "pick",
        "roulette",
        "mission",
      ].includes(id)
    )
      sfx.clack();
    else sfx.click();
    const next = (a.turn + 1) % count;
    switch (id) {
      case "roulette":
      case "dice":
      case "mission":
        sfx.whoosh();
        if (id === "dice")
          update({
            phase: "spin",
            started: now,
            until: now + 1470,
            face: 1 + random(6),
          });
        else {
          const target = random(remaining.length);
          update({
            phase: "spin",
            started: now,
            until: now + spinTime,
            target,
            choice: remaining[target],
            spinNames: remaining.map(label),
          });
        }
        break;
      case "reef":
      case "pick":
      case "ladder": {
        if (a.used.includes(k)) return;
        const used = [...a.used, k];
        update({ used });
        if (id === "pick") {
          update({ phase: "flip", choice: k, until: now + 520 });
          return;
        }
        if (id === "ladder") {
          update({ phase: "trace", started: now, value: 0 });
          return;
        }
        if (k === a.secret) finish(a.turn, k + 1 + "번 선택!");
        else
          update({
            turn: next,
            info: label(a.turn) + " · " + (k + 1) + "번 통과!",
          });
        break;
      }
      case "vault":
      case "number": {
        const n = Number(input),
          max = id === "vault" ? a.high : 100;
        if (!Number.isInteger(n) || n < a.low || n > max) {
          update({ error: a.low + "~" + max + " 사이 정수를 입력하세요." });
          return;
        }
        enter("");
        if (id === "number") {
          update({ seq: [...a.seq, n] });
          score(Math.abs(n - a.secret));
        } else if (n === a.secret) finish(a.turn, "금고가 열렸어요 · " + n);
        else
          update({
            low: n < a.secret ? n + 1 : a.low,
            high: n > a.secret ? n - 1 : a.high,
            value: n,
            turn: next,
            info: n + (n < a.secret ? "보다 커요 ↑" : "보다 작아요 ↓"),
          });
        break;
      }
      case "bomb":
        update({ turn: next, info: "" });
        sfx.tick();
        break;
      case "balloon":
        update({ value: a.value + 1 });
        if (a.value + 1 === a.secret)
          finish(a.turn, a.value + 1 + "번째에 펑!");
        else update({ turn: next });
        break;
      case "timer":
        {
          const actual = Math.max(0, Math.round(stamp - a.started));
          update({ value: actual / 1000 });
          score(Math.abs(actual - 5000));
        }
        break;
      case "stop":
        score(Math.round(Math.abs(a.value) * 100));
        break;
      case "reaction":
        score(Math.min(5000, Math.max(0, Math.round(stamp - a.started))));
        break;
      case "tap":
      case "catch":
        update({ value: a.value + 1 });
        sfx.pop();
        break;
      case "slot": {
        if (a.used.includes(k) || a.open.includes(k)) return;
        const open = [...a.open, k];
        update({
          open,
          value: a.value + 1,
          phase: open.length === 2 ? "pause" : "play",
          until: now + 680,
        });
        break;
      }
      default:
        if (a.seq[a.used.length] !== k)
          score(
            a.used.length,
            a.used.length + 1 + "번째는 " + labels[a.seq[a.used.length]],
          );
        else {
          const used = [...a.used, a.used.length * 2 + k];
          update({ used, value: k });
          sfx.pad(k);
          if (used.length === a.seq.length) score(used.length);
        }
    }
  }
  const reset = () => {
    stopMic();
    silence();
    enter("");
    update(initial());
  };
  if (classic)
    return (
      <>
        <button
          className="block w-full bg-indigo-900 p-3 font-bold text-white"
          onClick={() => switchMode(false)}
        >
          3D 모임 대결로 돌아가기
        </button>
        {children}
      </>
    );
  const labels =
    id === "bridge"
      ? ["왼쪽", "오른쪽"]
      : id === "russian"
        ? ["장갑", "모자", "물병", "카메라"]
        : ["①", "②", "③", "④"];
  const button: Partial<Record<Game, string>> = {
    bomb: "다음 사람에게 넘기기",
    balloon: "바람 한 번 넣기",
    reaction: "지금!",
    tap: "연타!",
    dice: "주사위 던지기",
    roulette: "돌려서 탈출",
    mission: "미션 뽑기",
    timer: "멈추기",
    stop: "멈추기",
  };

  const grid = id === "reef" ? toothCount(count) : count;
  return (
    <GameScreen id={id}>
      {s.resting && <p className="resting">{s.resting} · 이번 판은 쉬어요</p>}
      <div
        ref={panel}
        data-phase={phase}
        className={
          "arena board-" +
          id +
          " " +
          (setup ? "preview " : "") +
          (playingBoard || keypad || s.redrawn ? "in-board " : "") +
          (done ? "final" : "") +
          (play && id === "catch" ? " hunt" : "")
        }
        onPointerDown={(e) => {
          if (!e.isPrimary || e.button !== 0) return;
          if (
            (id === "reaction" ||
              id === "tap" ||
              id === "stop" ||
              id === "timer") &&
            (play || phase === "wait")
          ) {
            act(0, e.timeStamp);
            return;
          }
          if (!play) return;
          if (id === "reef") {
            const r = e.currentTarget.getBoundingClientRect();
            const x = ((e.clientX - r.left - r.width / 2) * 6) / r.height,
              y = (0.5 - (e.clientY - r.top) / r.height) * 6;
            const tooth = Math.round((x * grid) / 3.0456 + (grid - 1) / 2);
            const u = toothX(tooth, grid);
            if (
              tooth >= 0 &&
              tooth < grid &&
              Math.abs(y - toothY(u) + 0.14) < 0.58 &&
              !used.includes(tooth)
            )
              act(tooth);
            return;
          }
          if (id !== "catch") return;
          const r = e.currentTarget.getBoundingClientRect();
          if (
            Math.hypot(
              e.clientX - r.left - r.width * s.point[0],
              e.clientY - r.top - r.height * s.point[1],
            ) < Math.max(32, r.height * 0.116)
          )
            act();
        }}
      >
        {s.redrawn ? (
          <div className="redo-face">
            <span>다시 뽑기</span>
            <b>{label(s.loser)}</b>
          </div>
        ) : wheel && !setup ? (
          <Dial
            key={s.started}
            names={s.spinNames.length ? s.spinNames : remaining.map(label)}
            round={s.started}
            selected={s.target}
            spinning={phase === "spin"}
          />
        ) : (
          <Stage
            id={id}
            bug={animal === "snake" ? undefined : animal}
            motion={{
              phase,
              started: s.started,
              until: s.until,
              count,
              path: seq,
              exit: s.secret,
              value,
              pulse: s.pulse,
              face: s.face,
              used,
              points: id === "catch" && play ? [s.point] : undefined,
            }}
          />
        )}
        {playingBoard && !s.redrawn && (
          <PlayBoard
            {...{
              id,
              phase,
              used,
              seq,
              step,
              value,
              open,
              count,
              secret: s.secret,
              act,
            }}
          />
        )}
        {keypad && (
          <div className="keypad">
            {[
              "1",
              "2",
              "3",
              "4",
              "5",
              "6",
              "7",
              "8",
              "9",
              "한 칸 삭제",
              "0",
              "모두 지움",
            ].map((key, i) => (
              <button
                key={key}
                type="button"
                disabled={i === 11 && !input}
                onClick={() => {
                  if (i === 11) {
                    enter("");
                    sfx.click();
                    update({ error: "" });
                    return;
                  }
                  sfx.clack();
                  if (s.error) update({ error: "" });
                  enter(
                    i === 9 ? input.slice(0, -1) : (input + key).slice(0, 3),
                  );
                }}
              >
                {key}
              </button>
            ))}
          </div>
        )}
        {play && id === "catch" && (
          <i
            className="aim"
            style={{
              left: s.point[0] * 100 + "%",
              top: s.point[1] * 100 + "%",
            }}
          />
        )}
        {id === "voice" && play && (
          <div className="vu">
            <i style={{ height: s.liveLevel + "%" }} />
          </div>
        )}
        {id === "reaction" && (phase === "wait" || play) && (
          <strong>{play ? "지금 누르세요!" : "기다려요"}</strong>
        )}
        {id === "bomb" && play && (
          <strong>
            {label(turn)} · 다음은 {label((turn + 1) % count)}
          </strong>
        )}
        {id === "reef" && play && (
          <div className="tooth-guide">
            {Array.from({ length: grid }, (_, i) => {
              const u = toothX(i, grid);
              return (
                !used.includes(i) && (
                  <span
                    key={i}
                    style={{
                      left: "calc(50% + " + 27 * u + "cqh)",
                      top: 50 - (toothY(u) * 100) / 6 + 9 + "%",
                    }}
                  >
                    {i + 1}
                  </span>
                )
              );
            })}
          </div>
        )}
        {!s.redrawn && id === "ladder" && !setup && (
          <div className="lane-tags">
            {names.map((_, i) => (
              <span
                key={i}
                style={{
                  left:
                    "calc(50% + " +
                    (i - (count - 1) / 2) +
                    " * min(24.1667cqh, " +
                    83.333 / (count - 1) +
                    "cqw))",
                }}
              >
                {i + 1}
              </span>
            ))}
          </div>
        )}
        {!s.redrawn && !setup && id === "stop" && phase !== "ready" && (
          <div className="track">
            <i style={{ left: 50 + value * 48 + "%" }} />
          </div>
        )}
        {!s.redrawn && !setup && id === "timer" && phase !== "ready" && (
          <strong>
            {!play || value < 1.5 ? value.toFixed(play ? 2 : 3) : "?.??"} 초
          </strong>
        )}
        {play && ["catch", "tap", "voice"].includes(id) && (
          <strong>
            {(step / 10).toFixed(1)}초 · {value}
            {unit}
          </strong>
        )}
        {!s.redrawn && phase !== "spin" && s.face > 0 && (
          <strong>{s.face}점</strong>
        )}
        {play && id === "balloon" && <strong>{value}번</strong>}
        {done && !s.redrawn && ["bomb", "balloon"].includes(id) && (
          <div className="burst-title">펑!</div>
        )}
        {play && id === "tap" && value > 0 && (
          <i key={value} className="tap-pulse">
            +1
          </i>
        )}
        {phase === "calibrate" && <strong>잠깐, 주변 소리 측정 중</strong>}
        {!s.redrawn && id === "slot" && playingBoard && (
          <strong>
            {used.length / 2} / 4쌍 · {value}장
          </strong>
        )}
      </div>
      {setup ? (
        <section>
          {id === "catch" && <CreaturePicker animal={animal} pick={pick} />}
          <header>
            <b>참가자 {count}명</b>
            <button
              aria-label="인원 줄이기"
              disabled={count <= 2}
              onClick={() => rename(names.slice(0, -1))}
            >
              −
            </button>
            <button
              aria-label="인원 늘리기"
              disabled={count >= 10}
              onClick={() => rename([...names, count + 1 + "번"])}
            >
              ＋
            </button>
          </header>
          <div className="roster">
            {names.map((n, i) => (
              <input
                key={i}
                aria-label={i + 1 + "번째 참가자"}
                value={n}
                maxLength={10}
                onFocus={(e) => e.target.select()}
                onChange={(e) =>
                  rename(names.map((v, j) => (j === i ? e.target.value : v)))
                }
              />
            ))}
          </div>
          {id !== "mission" && (
            <label className="task">
              이번 벌칙
              <select value={task} onChange={(e) => setTask(e.target.value)}>
                <option value="">가벼운 미션 무작위 선택</option>
                {missions.map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </label>
          )}
          <button className="primary" onClick={begin}>
            {count}명 시작하기
          </button>
          <p>
            {group
              ? "순서는 매 판 섞어요."
              : "순서는 매 판 섞어요. 동점이면 해당자끼리 추첨해요."}
          </p>
          <p>같은 멤버로 이어서 할 때 3명부터 직전 담당자는 한 판 쉬어요.</p>
          {children && (
            <button className="sub" onClick={() => switchMode(true)}>
              기존 방식으로 플레이
            </button>
          )}
        </section>
      ) : done ? (
        <section role="status" className="outcome" key={s.loser}>
          <p>이번 판 벌칙 담당</p>
          <h2>{label(s.loser)}</h2>
          <b>{mission}</b>
          <p>{info}</p>
          {!s.redrawn &&
            s.scores.map((n, i) => (
              <div key={i} className={i === s.loser ? "bad" : ""}>
                {label(i)} ·{" "}
                {id === "number" ? s.seq[i] + " 선택 · 차이 " + n : n + unit}{" "}
                {s.notes[i]}
              </div>
            ))}
          <button className="primary" onClick={begin}>
            같은 멤버로 한 판 더
          </button>
          {!s.redrawn && (
            <button className="redraw" onClick={redraw}>
              다른 사람으로 다시 뽑기 · 1회
            </button>
          )}
          <p>
            {roster.length >= 3
              ? label(s.loser) + "님은 다음 판에 쉬어요."
              : "두 명일 때는 다음 판에도 둘 다 참여해요."}
          </p>
        </section>
      ) : (
        <section className="play-panel">
          <h2 aria-live="polite">
            {phase === "between"
              ? info
              : wheel
                ? phase === "spin"
                  ? "돌아가는 중…"
                  : info || "누가 걸릴까요?"
                : label(turn) + " 차례"}
          </h2>
          {!wheel && phase !== "between" && (
            <p className="next-player">
              {info ||
                (group
                  ? "다음 · " + label((turn + 1) % count)
                  : turn + 1 + " / " + count + "명")}
            </p>
          )}
          {id === "voice" && s.error && (
            <a href="/game/tap" className="sub">
              마이크 없이 연타 대결로 이동
            </a>
          )}
          {phase === "ready" && (
            <button className="primary" onClick={() => void start()}>
              {label(turn)} 도전 시작
            </button>
          )}
          {phase === "permission" && (
            <p>마이크 사용을 허용해 주세요. 음성은 저장하지 않아요.</p>
          )}
          {phase === "between" && (
            <button
              className="primary"
              onClick={() =>
                performance.now() >= state.current.blocked &&
                update({
                  phase: "ready",
                  turn: turn + 1,
                  info: "",
                  value: 0,
                  face: 0,
                  used: [],
                })
              }
            >
              {label(turn + 1)}에게 넘기기
            </button>
          )}
          {(phase === "wait" || play) && button[id] && (
            <button
              className={
                "primary " +
                (phase === "wait" ? "wait" : id === "reaction" ? "go" : "")
              }
              onPointerDown={(e) => {
                if (
                  e.button === 0 &&
                  e.isPrimary &&
                  ["reaction", "tap", "timer", "stop"].includes(id)
                )
                  act(0, e.timeStamp);
              }}
              onClick={(e) => {
                if (
                  !e.detail ||
                  !["reaction", "tap", "timer", "stop"].includes(id)
                )
                  act();
              }}
            >
              {phase === "wait" ? "빨간불 · 기다려요" : button[id]}
            </button>
          )}
          {play && id === "reef" && <p>윗니 또는 아래 번호를 눌러요.</p>}
          {play && id === "pick" && <p>위에서 카드를 한 장 고르세요.</p>}
          {play && id === "ladder" && <p>출발할 번호를 고르세요.</p>}
          {play && ["reef", "ladder"].includes(id) && (
            <div
              className="choices"
              style={{
                gridTemplateColumns:
                  "repeat(" + (grid > 5 ? Math.ceil(grid / 2) : grid) + ",1fr)",
              }}
            >
              {Array.from({ length: grid }, (_, i) => (
                <button
                  disabled={used.includes(i)}
                  key={i}
                  onClick={() => act(i)}
                >
                  {used.includes(i) ? "✓" : i + 1}
                </button>
              ))}
            </div>
          )}
          {play && ["vault", "number"].includes(id) && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                act();
              }}
            >
              <label>
                {s.low} ~ {id === "number" ? 100 : s.high}
                <input
                  aria-label="숫자 입력"
                  inputMode="none"
                  placeholder="번호"
                  autoComplete="off"
                  value={input}
                  maxLength={3}
                  onChange={(e) => enter(e.target.value.replace(/\D/g, ""))}
                />
              </label>
              <button disabled={!input}>결정</button>
            </form>
          )}
          {recall && (play || phase === "show") && (
            <>
              <p>
                {play
                  ? "순서대로 누르세요 · " + used.length
                  : "기억하세요 · " + (step + 1)}{" "}
                / {seq.length}
              </p>
            </>
          )}
          {id === "roulette" && (
            <p>
              남은 사람 · {names.filter((_, i) => !used.includes(i)).join(", ")}
            </p>
          )}
        </section>
      )}
      {s.error && <p role="alert">{s.error}</p>}
      {!setup && (
        <button className="sub" onClick={reset}>
          처음으로
        </button>
      )}
    </GameScreen>
  );
}
