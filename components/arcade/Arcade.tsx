"use client";
import { useEffect, useRef, useState } from "react";
import GameScreen from "./GameScreen";
import CreaturePicker, { Creature } from "./CreaturePicker";
import Stage from "./Stage";
import { Game, games, mix, random, toothCount } from "./catalog";
import { packRound, checkPack } from "./packing";
import { STRIKE_SECONDS } from "./chase";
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
  trip: -1,
  route: 0,
  repeats: 1,
  spinNames: [] as string[],
  target: -1,
  choice: -1,
  blocked: 0,
  baseNoise: 0,
  liveLevel: 0,
  notes: [] as string[],
  active: [] as string[],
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
  const hitPoint = useRef([0.5, 0.5]);
  const aim = useRef<HTMLElement>(null);
  function sampleCatch(now: number) {
    const round = state.current;
    if (round.phase !== "play" || !aim.current) return;
    const seconds = Math.max(0, now - round.started) / 1000;
    // Each player faces the same speed profile on a mirrored course.
    const t = seconds + 0.09 * Math.sin(seconds * 2.1);
    const route = (round.route + round.turn) % 4;
    const pt = hitPoint.current;
    pt[0] =
      0.5 +
      (route % 2 ? -1 : 1) *
        (0.325 * Math.sin(t * 2.12) + 0.06 * Math.sin(t * 4.19));
    pt[1] =
      0.45 +
      (route < 2 ? -1 : 1) *
        (0.292 * Math.sin(t * 2.94) + 0.047 * Math.sin(t * 4.27));
    aim.current.style.left = pt[0] * 100 + "%";
    aim.current.style.top = pt[1] * 100 + "%";
  }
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
  const recall = id === "bridge" || id === "memory";
  const handoff =
    phase === "between" ||
    phase === "ready" ||
    phase === "pass" ||
    phase === "countdown";
  const upcoming = phase === "between" ? turn + 1 : turn;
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
          ? value / (count + Math.ceil(9 / count) * count)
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
    board && !setup && !handoff && (!done || id === "pick" || id === "slot");
  const remaining = names.map((_, i) => i).filter((i) => !used.includes(i));
  useEffect(() => {
    function hide() {
      if (!document.hidden) return;
      const a = state.current;
      if (a.phase === "countdown") {
        update({ phase: "ready", step: 0, error: "준비되면 다시 시작하세요." });
        return;
      }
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
    panel.current
      ?.closest(".party")
      ?.querySelector("details")
      ?.removeAttribute("open");
  }, [setup, handoff]);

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
    if (id === "catch" && animal === "snake") sfx.snap(STRIKE_SECONDS - 0.015);
    else if (id === "reef") sfx.snap();
    else if (id === "bridge") sfx.reveal();
    else if (id === "balloon") sfx.splash();
    else if (id === "bomb") sfx.boom();
    else sfx.reveal();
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
      update({
        phase: "between",
        info:
          label(a.turn) +
          " · " +
          (id === "number" ? "선택 완료" : n + unit) +
          (reason ? " · " + reason : ""),
      });
      if (reason && !(id === "russian" && n === 6)) sfx.miss();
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
  function ready() {
    const a = state.current;
    if (a.phase === "pass") {
      sfx.click();
      update({ phase: "play", blocked: 0, info: id === "vault" ? a.info : "" });
      return;
    }
    if (a.phase !== "ready" && a.phase !== "between") return;
    silence();
    sfx.prime();
    sfx.count();
    update({
      phase: "countdown",
      turn: a.turn + (a.phase === "between" ? 1 : 0),
      step: 3,
      started: performance.now(),
      info: "",
      error: "",
      pulse: 0,
      value: 0,
      blocked: 0,
      used: [],
      open: [],
      face: 0,
    });
  }
  async function start(players = state.current.active.length) {
    if (!["ready", "countdown"].includes(state.current.phase)) return;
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
    const pack = id === "russian" ? packRound(state.current.trip) : null;
    const seq = pack
      ? pack.seq
      : recall
        ? recallPath(id === "bridge", state.current.repeats, state.current.seq)
        : id === "ladder"
          ? makeLadder(players)
          : id === "slot"
            ? mix([0, 0, 1, 1, 2, 2, 3, 3])
            : [];
    const duration =
      id === "catch"
        ? 10000
        : id === "bomb"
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
          : recall || pack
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
      trip: pack?.trip ?? -1,
      seq: id === "number" ? state.current.seq : seq,
      step: 0,
      value: recall ? -1 : 0,
      open: [],
      face: 0,
      info: "",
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
    const active = team;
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
              ? count + 1 + random(Math.ceil(9 / count) * count)
              : random(count);
    update({
      ...initial(),
      repeats: 1 + random(2),
      secret,
      active,
      route: random(4),
      turn: 0,
      phase: "ready",
    });
    if (group && id !== "bomb") void start(count);
  }
  // Each timed phase has a single clock. Read live state to avoid scoring a previous turn.
  useEffect(() => {
    if (
      ![
        "countdown",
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
      if (phase === "countdown") {
        const left = 3 - Math.floor(elapsed / 1000);
        if (left <= 0) void start();
        else if (a.step !== left) {
          sfx.count();
          update({ step: left });
        }
        return;
      }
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
            phase: "pass",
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
            phase: "pass",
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
      if (phase === "show" && id === "russian") {
        const left = Math.ceil((a.until - now) / 1000);
        if (left <= 0) {
          sfx.card();
          update({ phase: "play", step: 0 });
        } else if (left !== a.step) {
          sfx.tick();
          update({ step: left });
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
            update({
              phase: "pass",
              turn: left.find((i) => i > a.turn) ?? left[0],
              info: label(safe) + " 탈출!",
            });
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
        if (step !== a.step && step <= 25 && step % 5 === 0) sfx.heartbeat();
        if (step !== a.step) update({ step });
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
    if (id === "russian") {
      if (k === -1) {
        if (a.used.length !== 6) return;
        const result = checkPack(a.trip, a.seq, a.used);
        score(result.hits, result.note);
      } else if (a.used.includes(k)) {
        sfx.click();
        update({ used: a.used.filter((v) => v !== k) });
      } else if (a.used.length < 6) {
        sfx.card();
        update({ used: [...a.used, k] });
      }
      return;
    }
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
            phase: "pass",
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
            phase: "pass",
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
        else
          update({ phase: "pass", turn: next, info: label(a.turn) + " 통과!" });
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
  const labels = id === "bridge" ? ["왼쪽", "오른쪽"] : ["①", "②", "③", "④"];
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
      <div
        ref={panel}
        data-phase={phase}
        className={
          "arena board-" +
          id +
          " " +
          (setup ? "preview " : "") +
          (playingBoard || keypad ? "in-board " : "") +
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
              e.clientX - r.left - r.width * hitPoint.current[0],
              e.clientY - r.top - r.height * hitPoint.current[1],
            ) < Math.max(28, Math.min(54, r.height * 0.083))
          )
            act();
        }}
      >
        {wheel && !setup ? (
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
            sample={id === "catch" && play ? sampleCatch : undefined}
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
              points:
                id === "catch" && (play || done)
                  ? [hitPoint.current]
                  : undefined,
              bite: id === "catch" && done,
              mild:
                done &&
                typeof window !== "undefined" &&
                matchMedia("(prefers-reduced-motion: reduce)").matches,
            }}
          />
        )}
        {handoff && (
          <div className="relay" role="status" aria-live="polite">
            <span>
              {phase === "countdown"
                ? label(upcoming) + " 차례"
                : phase === "ready"
                  ? "이번 차례"
                  : "다음 사람"}
            </span>
            <b key={phase === "countdown" ? step : "name"}>
              {phase === "countdown" ? step : label(upcoming)}
            </b>
            {phase === "countdown" ? (
              <small>
                {id === "russian"
                  ? "5초 동안 짐 6개를 기억하세요"
                  : id === "reaction"
                    ? "초록불이 켜질 때까지 기다리세요"
                    : "잠시 후 시작해요"}
              </small>
            ) : (
              <>
                <small>
                  {phase === "ready"
                    ? "준비되면 눌러 주세요"
                    : "기기를 넘겨받은 뒤 눌러 주세요"}
                </small>
                <button className="primary turn-start" onClick={ready}>
                  게임 시작
                </button>
                {info && <small className="last-turn">{info}</small>}
              </>
            )}
          </div>
        )}
        {playingBoard && (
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
              trip: s.trip,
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
          <i ref={aim} className="aim" style={{ left: "50%", top: "50%" }} />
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
        {id === "ladder" && !setup && (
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
        {!setup && id === "stop" && phase !== "ready" && (
          <div className="track">
            <i style={{ left: 50 + value * 48 + "%" }} />
          </div>
        )}
        {!setup && id === "timer" && phase !== "ready" && (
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
        {phase !== "spin" && s.face > 0 && <strong>{s.face}점</strong>}
        {play && id === "balloon" && <strong>{value}번</strong>}
        {done && ["bomb", "balloon"].includes(id) && (
          <div className="burst-title">펑!</div>
        )}
        {play && id === "tap" && value > 0 && (
          <i key={value} className="tap-pulse">
            +1
          </i>
        )}
        {done && id === "catch" && (
          <strong className="caught">{label(s.loser)} 잡혔어요!</strong>
        )}
        {phase === "calibrate" && <strong>잠깐, 주변 소리 측정 중</strong>}
        {id === "slot" && playingBoard && (
          <strong>
            {used.length / 2} / 4쌍 · {value}장
          </strong>
        )}
      </div>
      <div className="round-controls">
        {setup ? (
          <section className="setup-panel">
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
              {count}명 {group && id !== "bomb" ? "시작하기" : "준비하기"}
            </button>
            <p>
              {wheel
                ? "결과가 정해지면 새 판을 시작할 수 있어요."
                : group
                  ? "입력한 순서대로 돌아가며 진행해요."
                  : "입력한 순서대로 도전해요. 동점이면 해당자끼리 추첨해요."}
            </p>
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
            {s.scores.map((n, i) => (
              <div key={i} className={i === s.loser ? "bad" : ""}>
                {label(i)} ·{" "}
                {id === "number" ? s.seq[i] + " 선택 · 차이 " + n : n + unit}{" "}
                {s.notes[i]}
              </div>
            ))}
            <button className="primary" onClick={reset}>
              처음부터 새 게임
            </button>
          </section>
        ) : handoff ? (
          <section className="turn-guide">
            <p>{games[id][1]}</p>
            <div aria-label="참가 순서">
              {names.map((name, i) => (
                <span key={i} aria-current={i === upcoming ? "step" : undefined}>
                  {name}
                </span>
              ))}
            </div>
          </section>
        ) : (
          <section className="play-panel">
            <h2 aria-live="polite">
              {wheel
                ? phase === "spin"
                  ? "돌아가는 중…"
                  : info || "누가 걸릴까요?"
                : label(turn) + " 차례"}
            </h2>
            {!wheel && (
              <p className="next-player">
                {info ||
                  (group
                    ? "다음 · " + label((turn + 1) % count)
                    : turn + 1 + " / " + count + "명")}
              </p>
            )}
            {id === "russian" && phase === "show" && (
              <p>남은 시간 {step || 5}초 · 순서는 상관없어요</p>
            )}
            {id === "russian" && play && (
              <button
                className="primary"
                disabled={used.length !== 6}
                onClick={() => act(-1)}
              >
                짐 싸기 완료 · {used.length}/6
              </button>
            )}
            {phase === "permission" && (
              <p>마이크 사용을 허용해 주세요. 음성은 저장하지 않아요.</p>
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
        {!setup && !done && (
          <button className="sub" onClick={reset}>
            처음으로
          </button>
        )}
      </div>
    </GameScreen>
  );
}
