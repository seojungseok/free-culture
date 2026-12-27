"use client";
import { useEffect, useRef, useState } from "react";
import GameScreen from "./GameScreen";
import PlayerSetup, { usePlayers } from "./PlayerSetup";
import Stage from "./Stage";
import { sfx, silence } from "@/lib/sfx";
import { random, type Board } from "./catalog";
import { missions } from "./missions";
import {
  choices,
  col,
  finalPick,
  flowerNames,
  fruitNames,
  goalFor,
  light,
  lowest,
  makeTable,
  move,
  nextTable,
  remaining,
  row,
  suggest,
  tiles,
  type Table,
} from "./table";
import "./table.css";

type Phase = "setup" | "ready" | "countdown" | "play" | "pass" | "done";
const flowers = ["rose", "daisy", "violet"],
  fruits = ["apple", "grapes", "orange", "pear"];
const directions: Record<Board, string> = {
  bloom: "같은 꽃 옆의 빈 땅을 눌러요",
  orbit: "빛나는 칸을 따라 세 번 이동해요",
  orchard: "상하좌우로 이어진 과일 3개를 골라요",
  relic: "숫자 옆에서 보석을 찾아요",
  beacon: "거울 하나를 눌러 빛을 등대로 보내요",
};
function Piece({ name }: { name: string }) {
  return (
    <i
      className={"piece p-" + name}
      style={{ backgroundImage: "url(/arcade/piece-" + name + ".webp)" }}
      aria-hidden="true"
    />
  );
}
function tile(name: string, body: React.ReactNode) {
  return { name, body };
}
function cell(t: Table, i: number) {
  const n = t.cells[i],
    index = t.picked.indexOf(i);
  switch (t.id) {
    case "bloom":
      return n
        ? tile(flowerNames[n - 1], <Piece name={flowers[n - 1]} />)
        : tile("빈 땅", <i className="soil" />);
    case "orchard":
      return tile(fruitNames[n], <Piece name={fruits[n]} />);
    case "orbit": {
      const gate = t.gates.includes(i);
      const here = (t.picked.at(-1) ?? t.position) === i;
      return tile(
        (here ? "우주선" : n + "점") + (gate ? " 지름길" : ""),
        <>
          {gate && <i className="portal" />}
          {here ? (
            <Piece name="ship" />
          ) : n > 0 && index < 0 ? (
            <>
              <Piece name="star" />
              <b className="star-value">{n}</b>
            </>
          ) : (
            <i className="stardust" />
          )}
        </>,
      );
    }
    case "relic":
      return t.opened.includes(i)
        ? t.gems.includes(i)
          ? tile("보석", <Piece name="gem" />)
          : tile("주변 보석 " + n + "개", <b className="clue">{n}</b>)
        : tile("발굴하기", <i className="sand" />);
    case "beacon":
      return n
        ? tile(
            n === 1 ? "오른쪽 아래로 기운 거울" : "오른쪽 위로 기운 거울",
            <i className={"mirror " + (n > 0 ? "reverse" : "")} />,
          )
        : i === 14
          ? tile("등대", <Piece name="tower" />)
          : tile("바다", <i className="waves" />);
  }
}

function Field({
  t,
  enabled,
  hint,
  tap,
}: {
  t: Table;
  enabled: boolean;
  hint: number;
  tap: (i: number) => void;
}) {
  const options = choices(t),
    beam = t.id === "beacon" ? light(t.cells) : null;
  const path =
    t.id === "orbit"
      ? [t.position, ...t.picked]
      : t.id === "orchard"
        ? t.picked
        : [];
  const line =
    beam?.line ?? path.map((i) => [col(i) * 20 + 10, row(i) * 20 + 10]);
  return (
    <div
      className={"game-table " + t.id + (beam?.hit ? " lit" : "")}
      role="group"
      aria-label="공용 게임판"
    >
      {tiles.map((i) => {
        const { name, body } = cell(t, i),
          can = options.includes(i),
          index = t.picked.indexOf(i);
        return (
          <button
            type="button"
            key={i}
            disabled={!enabled || !can}
            className={
              "tile" +
              (can ? " available" : "") +
              (index >= 0 ? " chosen" : "") +
              (i === hint ? " hint" : "")
            }
            aria-label={
              row(i) +
              1 +
              "행 " +
              (col(i) + 1) +
              "열 " +
              name +
              (i === hint ? " 힌트" : "")
            }
            onClick={() => tap(i)}
          >
            {body}
            {index >= 0 && path.length > 0 && <small>{index + 1}</small>}
          </button>
        );
      })}
      {line.length > 1 && (
        <svg viewBox="0 0 100 100" className="beam" aria-hidden>
          <polyline
            fill="none"
            points={line.map((p) => p.join(",")).join(" ")}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        </svg>
      )}
    </div>
  );
}

export default function BoardGame({ id }: { id: Board }) {
  const { names, change, remember } = usePlayers();
  const [laps, setLaps] = useState(3),
    [phase, setPhase] = useState<Phase>("setup");
  const [clock, tick] = useState(3),
    [turn, setTurn] = useState(0),
    [scores, setScores] = useState<number[]>([]);
  const [board, draw] = useState<Table | null>(null),
    upcoming = useRef<Table | null>(null);
  const [duel, setDuel] = useState<number[]>([]),
    [errors, setErrors] = useState<number[]>([]);
  const [hint, mark] = useState(-1),
    [helped, help] = useState<number[]>([]);
  const [mission, assign] = useState(""),
    [loser, pick] = useState(-1),
    [notice, say] = useState("");
  const [eligible, setEligible] = useState<number[]>([]);
  const [record, saveRecord] = useState(0);
  const start = useRef(0),
    last = useRef(0);
  const count = names.length,
    player = duel.length ? duel[turn] : turn % count;
  const total = scores.reduce((n, v) => n + v, 0),
    goal = goalFor(id, count, laps);
  const setup = phase === "setup",
    playing = phase === "play",
    done = phase === "done";
  const recordKey = "party-best-" + id + "-" + count + "-" + laps;
  const canHelp =
    !duel.length &&
    turn >= count &&
    eligible.includes(player) &&
    !helped.includes(player);
  const round = duel.length
    ? "결승"
    : 1 + Math.floor(turn / count) + " / " + laps + "바퀴";

  useEffect(() => {
    try {
      saveRecord(Number(localStorage.getItem(recordKey)) || 0);
    } catch {}
  }, [recordKey]);
  useEffect(() => {
    if (phase !== "countdown") return;
    sfx.count();
    const timer = setTimeout(() => {
      if (clock > 1) tick(clock - 1);
      else {
        start.current = performance.now();
        setPhase("play");
        sfx.go();
      }
    }, 1000);
    return () => clearTimeout(timer);
  }, [phase, clock]);
  useEffect(() => {
    if (phase !== "countdown" && !(playing && duel.length)) return;
    const pause = () => {
      if (document.hidden) {
        silence();
        setPhase("ready");
      }
    };
    document.addEventListener("visibilitychange", pause);
    return () => document.removeEventListener("visibilitychange", pause);
  }, [phase, playing, duel.length]);
  function begin() {
    silence();
    sfx.prime();
    remember(names);
    draw(makeTable(id));
    upcoming.current = null;
    help([]);
    setEligible([]);
    mark(-1);
    say("");
    setTurn(0);
    setDuel([]);
    setErrors([]);
    setScores(names.map(() => 0));
    pick(-1);
    const choices = missions.filter((m) => m !== mission);
    assign(choices[random(choices.length)]);
    setPhase("ready");
  }
  function ready() {
    if (upcoming.current) draw(upcoming.current);
    upcoming.current = null;
    say("");
    mark(-1);
    tick(3);
    sfx.prime();
    setPhase("countdown");
  }
  function finish(index: number, note: string, sum: number) {
    pick(index);
    say(note);
    setPhase("done");
    sfx.reveal();
    if (sum > record) {
      saveRecord(sum);
      try {
        localStorage.setItem(recordKey, String(sum));
      } catch {}
    }
  }
  function stop() {
    if (!playing || !duel.length || document.hidden) return;
    const elapsed = Math.round(performance.now() - start.current);
    const e = errors.slice();
    e[player] = Math.abs(elapsed - 3000);
    setErrors(e);
    const text = names[player] + " · " + (elapsed / 1000).toFixed(3) + "초";
    if (turn + 1 === duel.length) {
      const final = finalPick(e, duel);
      finish(
        final.index,
        final.tied
          ? "결승 오차도 같아 동점자 중 한 명을 뽑았어요."
          : "결승에서 3초와 가장 멀었어요.",
        total,
      );
    } else {
      setTurn(turn + 1);
      say(text);
      sfx.clack();
      setPhase("pass");
    }
  }
  function tap(i: number) {
    const now = performance.now();
    if (!playing || !board || duel.length || now - last.current < 90) return;
    const result = move(board, i);
    if (!result) return;
    last.current = now;
    mark(-1);
    draw(result.board);
    if (!result.note) {
      sfx.clack();
      return;
    }
    const next = scores.slice();
    next[player] += result.points;
    setScores(next);
    const text =
      names[player] + " · " + result.note + " +" + result.points + "점";
    if (turn + 1 === count * laps) {
      const finalists = lowest(next);
      if (finalists.length === 1) {
        finish(finalists[0], text, total + result.points);
        return;
      }
      setDuel(finalists);
      setErrors(names.map(() => 0));
      setTurn(0);
      say(
        "최저점 동점! " + finalists.map((i) => names[i]).join(", ") + " 결승",
      );
    } else {
      setTurn(turn + 1);
      say(
        total < goal && total + result.points >= goal
          ? "가족 목표 달성! · " + text
          : text,
      );
      // Compare only completed laps so players late in the order are not favored.
      const newLap = (turn + 1) % count === 0;
      if (newLap)
        setEligible(Math.min(...next) < Math.max(...next) ? lowest(next) : []);
      upcoming.current = nextTable(result, newLap);
    }
    if (total < goal && total + result.points >= goal) sfx.reveal();
    else if (result.points >= goalFor(id, 1, 1)) sfx.safe();
    else if (id === "beacon") sfx.clack();
    else if (id === "relic") sfx.crack();
    else sfx.pop();
    setPhase("pass");
  }
  function reset() {
    silence();
    setPhase("setup");
    draw(null);
    upcoming.current = null;
    setDuel([]);
    say("");
    setScores([]);
  }
  return (
    <GameScreen id={id}>
      <div
        data-phase={phase}
        className={"arena table-arena" + (setup ? " preview" : "")}
      >
        {setup ? (
          <Stage id={id} motion={{ phase: "setup", pulse: 0, value: 0 }} />
        ) : (
          board && (
            <Field
              t={board}
              enabled={playing && !duel.length}
              tap={tap}
              hint={hint}
            />
          )
        )}
        {(phase === "ready" || phase === "countdown") && (
          <div className="relay" role="status">
            <span>
              {round} ·{" "}
              {phase === "countdown" ? names[player] + " 차례" : "준비하세요"}
            </span>
            <b key={clock}>{phase === "ready" ? names[player] : clock}</b>
            <small>
              {duel.length ? "시작 후 3초에 맞춰 멈추세요" : directions[id]}
            </small>
            {phase === "ready" && (
              <button className="primary turn-start" onClick={ready}>
                게임 시작
              </button>
            )}
          </div>
        )}
        {playing && duel.length > 0 && (
          <div className="relay">
            <span>{names[player]} · 결승</span>
            <b>3초 도전</b>
            <button className="primary turn-start" onClick={stop}>
              멈추기
            </button>
          </div>
        )}
        {phase === "pass" && (
          <div className="turn-result" key={turn} role="status">
            {notice}
          </div>
        )}
        {done && (
          <div className="table-finish" role="status">
            <small>
              {total >= goal
                ? "가족 목표 달성! 미션을 함께 도와주세요"
                : "이번 판 미션 담당"}
            </small>
            <b>{names[loser]}</b>
            <span>{mission}</span>
            <small>{notice}</small>
          </div>
        )}
      </div>
      <div className="round-controls">
        {setup ? (
          <section className="setup-panel">
            <PlayerSetup names={names} change={change} />
            <label className="task">
              게임 길이
              <select value={laps} onChange={(e) => setLaps(+e.target.value)}>
                {[3, 5, 7].map((n) => (
                  <option key={n} value={n}>
                    {n}바퀴 · 1인 {n}번
                  </option>
                ))}
              </select>
            </label>
            <button className="primary" onClick={begin}>
              {count}명 준비하기
            </button>
            <p>
              가족 목표 {goal}점 · 최저점 한 명이 미션을 맡아요.
              {record > 0 ? " · 최고 " + record + "점" : ""}
            </p>
          </section>
        ) : done ? (
          <section className="outcome board-end" role="status">
            <h2 className="sr-only">{names[loser]}</h2>
            <p>
              가족 합계 {total} / {goal}점 · 최고 {record}점
            </p>
            <button className="primary" onClick={begin}>
              새 판으로 다시 도전
            </button>
            <button className="sub" onClick={reset}>
              인원과 게임 길이 변경
            </button>
            <div className="table-scores">
              {names.map((name, i) => (
                <span key={i}>
                  {name} {scores[i]}점
                  {duel.includes(i) ? " · 결승 오차 " + errors[i] + "ms" : ""}
                </span>
              ))}
            </div>
          </section>
        ) : (
          <>
            <section className="board-info">
              <div className="table-head">
                <b>
                  {round} · {names[player]}
                </b>
                <span>
                  {total >= goal ? "달성!" : "가족"} {total} / {goal}점
                </span>
              </div>
              <progress
                aria-label="가족 합산 점수"
                max={goal}
                value={Math.min(total, goal)}
              />
              {phase === "pass" ? (
                <button className="primary turn-start" onClick={ready}>
                  {names[player]}에게 넘긴 뒤 게임 시작
                </button>
              ) : duel.length ? (
                <p>3초에서 가장 멀면 미션 담당이에요.</p>
              ) : (
                board && (
                  <>
                    <div className="objective">
                      {id === "bloom" ? (
                        <>
                          <Piece name={flowers[board.order[0] - 1]} />
                          {flowerNames[board.order[0] - 1]} 심기 · 같은 꽃 옆에
                          보너스
                        </>
                      ) : id === "orchard" ? (
                        <>
                          주문{" "}
                          {remaining(board).map((n, i) => (
                            <span key={i} aria-label={fruitNames[n]}>
                              <Piece name={fruits[n]} />
                            </span>
                          ))}{" "}
                          · {board.picked.length}/3 선택
                        </>
                      ) : id === "orbit" ? (
                        "별 " +
                        board.picked.reduce((s, i) => s + board.cells[i], 0) +
                        "개 · 이동 " +
                        board.picked.length +
                        "/3 · 고리에서 점프 가능"
                      ) : id === "relic" ? (
                        "숫자는 주변 8칸의 보석 수 · 보석 4점"
                      ) : (
                        "거울을 돌려 등대를 켜면 6점!"
                      )}
                    </div>
                    {playing && (
                      <div className="board-tools">
                        {canHelp && (
                          <button
                            onClick={() => {
                              mark(suggest(board));
                              help([...helped, player]);
                              sfx.click();
                            }}
                          >
                            도움 한 번
                          </button>
                        )}
                        {board.picked.length > 0 && (
                          <button
                            onClick={() => {
                              mark(-1);
                              draw({
                                ...board,
                                picked: board.picked.slice(0, -1),
                              });
                              sfx.tick();
                            }}
                          >
                            한 칸 취소
                          </button>
                        )}
                      </div>
                    )}
                  </>
                )
              )}
              <div className="table-scores">
                {names.map((name, i) => (
                  <span
                    key={i}
                    aria-current={player === i ? "step" : undefined}
                  >
                    {name} {scores[i]}
                  </span>
                ))}
              </div>
            </section>
            <button className="sub" onClick={reset}>
              처음으로
            </button>
          </>
        )}
      </div>
    </GameScreen>
  );
}
