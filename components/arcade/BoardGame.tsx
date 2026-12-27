"use client";
import { useEffect, useRef, useState } from "react";
import GameScreen from "./GameScreen";
import PlayerSetup, { usePlayers } from "./PlayerSetup";
import Stage from "./Stage";
import { sfx, silence } from "@/lib/sfx";
import { random, type Board } from "./catalog";
import { missions } from "./missions";
import { Garden, Orchard } from "./Gardens";
import { Mine, Beacon } from "./Depths";
import Orbit from "./Orbit";
import {
  create,
  advance,
  move,
  ranking,
  last,
  lap,
  seat,
  fruitNames,
  colors,
  type Match,
  type Action,
} from "./table";
import "./table.css";

const games = {
  bloom: Garden,
  orchard: Orchard,
  relic: Mine,
  orbit: Orbit,
  beacon: Beacon,
};
const guides = {
  bloom: "울타리 두 개로 꽃밭의 마지막 틈을 막아요.",
  orbit: "목표를 짚고 발사! 다른 말도 밀어낼 수 있어요.",
  orchard: "다른 분은 잠시 눈을 감아 주세요.",
  relic: "길을 골라 보석을 싣고 무사히 귀환하세요.",
  beacon: "세 렌즈의 틈을 배 쪽으로 맞춰요.",
};
function promptFor(s: Match) {
  const p = seat(s);
  switch (s.id) {
    case "bloom":
      return "빈 곳의 + 를 눌러요 · 마지막 울타리를 놓으면 꽃밭 획득";
    case "orbit":
      return "과녁을 짚거나 끌어 조준 · 안쪽부터 7 / 4 / 2점";
    case "orchard": {
      const missing = fruitNames.filter(
        (f, i) => !(s.orchard.baskets[p] & (1 << i)),
      );
      return missing.length === 4
        ? "같은 과일은 나눠요 · 네 종류를 모으면 8점 추가"
        : "세트 완성까지 " + missing.join(" · ") + " 필요";
    }
    case "relic":
      return "낙석이 오면 보관한 보석만 남아요 · 5층 완주 +5점";
    case "beacon":
      return "왼쪽에서 방향을 바꾸고 돌릴 렌즈를 눌러요.";
  }
}
type Session = {
  board: Match;
  team: string[];
  mission: string;
  result?: { note: string; gain: number[]; fruits?: number[] };
};
// Advance on the finishing action. Retain only public results, never a
// previous player's unfinished choice in the next player's controls.
function nextSeat(session: Session): Session {
  const { board } = session;
  if (!board.complete || last(board)) return session;
  const simultaneous = board.id === "orchard" || board.id === "orbit";
  const disclose = !simultaneous || seat(board) === board.n - 1;
  return {
    ...session,
    board: advance(board),
    result: disclose
      ? {
          note: simultaneous
            ? board.note
            : session.team[seat(board)] + " · " + board.note,
          gain: board.gain,
          fruits: board.id === "orchard" ? board.orchard.votes : undefined,
        }
      : session.result,
  };
}
export default function BoardGame({ id }: { id: Board }) {
  const { names, change, remember } = usePlayers();
  const [laps, length] = useState(6);
  const [game, update] = useState<Session | null>(null);
  const [saved, resume] = useState<Session | null>(null);
  const [started, play] = useState(false);
  const [confirmReset, ask] = useState(false);
  const history = useRef<HTMLDialogElement>(null);
  const key = "family-board-2-" + id;
  const Field = games[id];
  const s = game?.board;
  const p = s ? seat(s) : 0;
  const done = !!(s?.complete && last(s));
  const active = started && !s?.complete;
  const phase = !s ? "setup" : done ? "done" : started ? "play" : "ready";
  const order = s ? ranking(s) : [];

  const team = game?.team || names;
  const result = game?.result;
  const harvest = done ? s?.orchard.votes : result?.fruits;
  useEffect(() => {
    try {
      const copy = JSON.parse(
        sessionStorage.getItem(key) || "null",
      ) as Session | null;
      if (
        copy &&
        copy.board.id === id &&
        copy.team.length === copy.board.n &&
        copy.team.length >= 2 &&
        copy.team.length <= 10 &&
        copy.board.scores.length === copy.team.length
      )
        resume(copy);
    } catch {}
  }, [key, id]);
  function save(g: Session | null) {
    update(g);
    resume(null);
    try {
      if (!g || (g.board.complete && last(g.board)))
        sessionStorage.removeItem(key);
      else sessionStorage.setItem(key, JSON.stringify(g));
    } catch {}
  }
  function begin(from?: Session) {
    silence();
    sfx.prime();
    const session = from ?? {
      board: create(id, names.length, laps),
      team: names,
      mission: missions[random(missions.length)],
    };
    remember(session.team);
    length(session.board.laps);
    save(nextSeat(session));
    play(!!from);
    ask(false);
  }
  function ready() {
    if (!game || done || active) return;
    silence();
    sfx.prime();
    sfx.go();

    play(true);
    ask(false);
  }
  function onMove(action: Action) {
    if (!game || !active || !s) return;
    const board = move(s, action);
    if (board === s) return;
    save(nextSeat({ ...game, board }));
    ask(false);
    if (board.complete && last(board)) sfx.win();
    else if (board.note.includes("낙석")) sfx.crack();
    else if (
      board.note.includes("완성") ||
      board.note.includes("구조") ||
      board.note.includes("돌파")
    )
      sfx.reveal();
    else if (id === "bloom" || id === "beacon") sfx.clack();
    else if (id === "relic") sfx.roll();
    else if (id === "orbit") sfx.bounce();
    else sfx.pop();
  }
  function reset() {
    silence();
    ask(false);
    save(null);
    play(false);
  }
  return (
    <GameScreen id={id}>
      <div
        data-phase={phase}
        data-turn={s?.turn}
        className={"arena family-field " + (!s ? "preview" : "world-" + id)}
      >
        {!s ? (
          <Stage id={id} motion={{ phase: "setup", pulse: 0, value: 0 }} />
        ) : (
          <Field key={s.turn} s={s} active={active} onMove={onMove} />
        )}
        {s && phase === "ready" && (
          <div className="relay">
            <span>
              {lap(s)} / {s.laps}라운드
            </span>
            <b className={team[p].length > 6 ? "long-name" : ""}>{team[p]}</b>
            <small>{guides[id]}</small>
            <button className="primary turn-start" onClick={ready}>
              {team[p]} 시작
            </button>
          </div>
        )}
      </div>
      <div className="round-controls">
        {!s ? (
          <section className="setup-panel">
            <PlayerSetup names={names} change={change} />
            <label className="task">
              게임 길이
              <select value={laps} onChange={(e) => length(+e.target.value)}>
                {[4, 6, 10].map((i) => (
                  <option key={i} value={i}>
                    {i}라운드 · 한 명당 {i}차례
                  </option>
                ))}
              </select>
            </label>
            {saved && (
              <button className="resume-match" onClick={() => begin(saved)}>
                이전 판 이어하기 · {saved.team.length}명 {lap(saved.board)}
                라운드
              </button>
            )}
            <button className="primary" onClick={() => begin()}>
              {names.length}명 준비하기
            </button>
            <p>
              {saved
                ? "새로 준비하면 이전 판은 사라져요."
                : "한 기기로 돌아가며 즐겨요. 마지막 한 명은 가족 미션!"}
            </p>
          </section>
        ) : (
          <section className="crew">
            {done ? (
              <div className="board-end" role="status">
                <h2>
                  우승 · {team[order[0]]} {s.scores[order[0]]}점
                </h2>
                <div>
                  미션 담당 · {team[order.at(-1)!]} <b>{game?.mission}</b>
                </div>
                {new Set(s.scores).size < s.n && (
                  <small>동점 순위는 시작할 때 뽑은 순서로 정했어요.</small>
                )}
              </div>
            ) : (
              <div className="crew-title">
                <b>
                  {lap(s)} / {s.laps}라운드
                </b>
                <span role="status" className="whose-turn">
                  {team[p]} 차례
                </span>
                <button onClick={() => history.current?.showModal()}>
                  기록
                </button>
              </div>
            )}
            <div className="crew-note" role="status">
              {s.note || promptFor(s)}
            </div>
            {active && !s.note && result && (
              <div className="crew-recap">
                {id === "orbit" || id === "orchard" ? "지난 라운드 · " : ""}
                {result.note}
              </div>
            )}
            {active && id === "relic" && (
              <button
                className="lock-box"
                disabled={!s.special[p] || !s.mine.bag}
                onClick={() => onMove({ type: "brace" })}
              >
                {!s.special[p]
                  ? "보관함 사용 완료"
                  : "한 판에 한 번 · 보석 " + s.mine.bag + "개 보호"}
              </button>
            )}
            <div className="crew-list" aria-label="참가자 점수">
              {(done ? order : team.map((_, i) => i)).map((i) => (
                <span
                  key={i}
                  aria-current={!done && p === i ? "step" : undefined}
                >
                  <i style={{ backgroundColor: colors[i] }}>{i + 1}</i>
                  <b>{team[i] !== i + 1 + "번" && team[i]}</b>
                  {harvest && id === "orchard" && (
                    <em aria-label={(done ? "이번" : "지난") + " 수확"}>
                      {fruitNames[harvest[i]]}
                    </em>
                  )}
                  {s.scores[i]}점
                  {s.gain[i] > 0 ? (
                    <small>+{s.gain[i]}</small>
                  ) : (
                    !done &&
                    !s.note &&
                    !!result?.gain[i] && <small>+{result.gain[i]}</small>
                  )}
                </span>
              ))}
            </div>
            {done ? (
              <>
                <button className="primary" onClick={() => begin()}>
                  같은 멤버로 새 판
                </button>
                <button className="sub" onClick={reset}>
                  인원과 게임 길이 변경
                </button>
              </>
            ) : confirmReset ? (
              <div className="restart-check">
                판을 지울까요? <button onClick={reset}>지우기</button>
                <button onClick={() => ask(false)}>계속하기</button>
              </div>
            ) : (
              <button className="sub" onClick={() => ask(true)}>
                처음으로
              </button>
            )}
            <dialog ref={history} className="game-journal">
              <h2>최근 차례</h2>
              {s.history.length ? (
                s.history.map((h, i) => <p key={i}>{h}</p>)
              ) : (
                <p>첫 차례를 기다려요.</p>
              )}
              <button
                className="primary"
                onClick={() => history.current?.close()}
              >
                판으로 돌아가기
              </button>
            </dialog>
          </section>
        )}
      </div>
    </GameScreen>
  );
}
