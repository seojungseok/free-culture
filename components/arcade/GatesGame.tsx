"use client";
import { useEffect, useState, type CSSProperties } from "react";
import PlayerSetup, { usePlayers } from "./PlayerSetup";
import GameScreen from "./GameScreen";
import Stage from "./Stage";
import {
  actor,
  block,
  blocks,
  choices,
  newGates,
  nodes,
  run,
  runs,
  sides,
  type Game,
} from "./gates";
import { sfx, silence } from "@/lib/sfx";
import { missions } from "./missions";
import "./gates.css";

const codes = ["☀", "☾"];
const key = "family-gates-1";
type Session = { names: string[]; s: Game };
export default function GatesGame() {
  const { names, change, remember } = usePlayers();
  const [s, show] = useState<Game | null>(null),
    [saved, resume] = useState<Session | null>(null);
  const [from, pick] = useState(-1),
    [playing, play] = useState(false),
    [ask, confirm] = useState(false);
  const [first, lead] = useState(0);
  useEffect(() => {
    try {
      const g = JSON.parse(
        sessionStorage.getItem(key) || "null",
      ) as Session | null;
      if (
        g?.s?.teams.length === 2 &&
        g.s.winner < 0 &&
        g.names.length >= 2 &&
        g.names.length <= 10
      )
        resume(g);
    } catch {}
  }, []);
  const done = !!s && s.winner >= 0;
  const phase = !s ? "setup" : done ? "done" : playing ? "play" : "ready";
  const side = s?.side ?? first;
  function save(state: Game | null, roster = names) {
    show(state);
    pick(-1);
    confirm(false);
    resume(null);
    try {
      if (!state || state.winner >= 0) sessionStorage.removeItem(key);
      else
        sessionStorage.setItem(
          key,
          JSON.stringify({ names: roster, s: state }),
        );
    } catch {}
  }
  function begin(state = newGates(names, first), roster = names) {
    silence();
    sfx.prime();
    remember(roster);
    lead(state.lead);
    play(state.turn > 0 || state.building);
    save(state, roster);
  }
  function ready() {
    silence();
    sfx.prime();
    sfx.go();
    play(true);
    confirm(false);
  }
  const possible = s ? (s.building ? blocks(s) : choices(s, from)) : [];
  function act(i: number) {
    if (!s || !playing || done) return;
    if (!s.building && i >= 0 && choices(s, i).length) {
      pick(i === from ? -1 : i);
      sfx.click();
      return;
    }
    const t = s.building ? block(s, i) : run(s, from, i);
    if (t === s) return;
    save(t);

    if (t.winner >= 0) sfx.win();
    else if (runs(t, side) > runs(s, side)) sfx.reveal();
    else if (t.barrier !== -1) sfx.snap();
    else sfx.clack();
  }
  const teams = s?.teams || newGates(names).teams;
  const rule = s?.building
    ? "막을 길을 짚거나 방벽을 아껴요"
    : from >= 0
      ? "빛나는 곳으로 이동 · 다른 말로 변경 가능"
      : side === 0
        ? "해오름 말을 골라 위로 전진 ↑"
        : "달빛 말을 골라 아래로 전진 ↓";
  return (
    <GameScreen id="gates">
      <div
        className={"arena fort " + (!s ? "preview" : "march")}
        data-phase={phase}
        data-turn={s?.turn}
        style={
          { "--army": side === 0 ? "#ff9862" : "#96e0ff" } as CSSProperties
        }
      >
        {!s ? (
          <Stage id="gates" motion={{ phase: "setup", pulse: 0, value: 0 }} />
        ) : (
          <div className="passes">
            <svg viewBox="0 0 360 360" aria-hidden>
              <defs>
                <linearGradient id="ridge" x2="0" y2="1">
                  <stop stopColor="#204e81" />
                  <stop offset=".52" stopColor="#1d3850" />
                  <stop offset="1" stopColor="#833a38" />
                </linearGradient>
              </defs>
              <path
                d="M5 180L104 19H256L355 180L256 341H104Z"
                fill="url(#ridge)"
                stroke="#ca9c5b"
                strokeWidth="4"
              />
              {[0, 180].map((d) => (
                <g
                  key={d}
                  transform={"rotate(" + d + " 180 180)"}
                  fill={d ? "#ff9367" : "#93d6ff"}
                >
                  {[93, 143, 193, 243].map((x) => (
                    <path
                      key={x}
                      transform={"translate(" + x + " 0)"}
                      d="M-4 26V7H2V12H7V7H13V12H18V7H24V26Z"
                    />
                  ))}
                </g>
              ))}
              {nodes.map(({ x, y }, i) => (
                <g key={i}>
                  {nodes
                    .filter((v) => v.y === y + 45 && Math.abs(v.x - x) === 25)
                    .map((v) => (
                      <line
                        key={v.x}
                        x1={x}
                        y1={y}
                        x2={v.x}
                        y2={v.y}
                        stroke="#e0c7a29c"
                        strokeWidth="3"
                      />
                    ))}
                </g>
              ))}
              {nodes.map(({ x, y }, i) => (
                <circle
                  key={i}
                  cx={x}
                  cy={y}
                  r="10"
                  fill={s.lastFrom === i ? "#ba935b" : "#102538"}
                  stroke="#a5936a"
                  strokeWidth="3"
                />
              ))}
              {s.lastFrom >= 0 && (
                <line
                  x1={nodes[s.lastFrom].x}
                  x2={nodes[s.lastTo].x}
                  y1={nodes[s.lastFrom].y}
                  y2={nodes[s.lastTo].y}
                  stroke="#ffe6a0"
                  strokeWidth="4"
                  strokeDasharray="6 5"
                />
              )}
            </svg>
            {nodes.map(({ x, y }, i) => {
              const army = s.pawns.findIndex((a) => a.includes(i)),
                can = possible.includes(i);
              const enabled = playing && (can || choices(s, i).length > 0);
              if (army < 0 && !can && s.barrier !== i) return null;
              const kind = can
                ? s.building
                  ? "block"
                  : "goal"
                : s.barrier === i
                  ? "wall"
                  : "piece-" + army;
              return (
                <button
                  key={i}
                  className={"runner " + kind + (i === from ? " marked" : "")}
                  disabled={!enabled}
                  style={{ left: x / 3.6 + "%", top: y / 3.6 + "%" }}
                  onClick={() => act(i)}
                  aria-label={
                    (can
                      ? s.building
                        ? "방벽 놓기"
                        : "이동"
                      : army < 0
                        ? "방벽"
                        : sides[army] + " 말") +
                    " " +
                    (i + 1)
                  }
                >
                  {can
                    ? s.building
                      ? "▤"
                      : Math.abs(y - nodes[from].y) > 45
                        ? "»"
                        : "●"
                    : army < 0
                      ? "▤"
                      : codes[army]}
                </button>
              );
            })}
          </div>
        )}
        {s && phase === "ready" && (
          <div className="relay">
            <span>{sides[side]} · 첫 수</span>
            <b className="long-name">{actor(s)}</b>
            <small>반대편 끝까지 두 말을 보내세요.</small>
            <button className="primary turn-start" onClick={ready}>
              {actor(s)} 시작
            </button>
          </div>
        )}
      </div>
      <div className="round-controls">
        {!s ? (
          <section className="setup-panel">
            <PlayerSetup names={names} change={change} />
            <label className="task">
              먼저 둘 편
              <select value={first} onChange={(e) => lead(+e.target.value)}>
                <option value="0">해오름 · 위로 ↑</option>
                <option value="1">달빛 · 아래로 ↓</option>
              </select>
            </label>
            <div className="army-list">
              {teams.map((t, i) => (
                <span key={i}>
                  {codes[i]} {t.join(", ")}
                </span>
              ))}
            </div>
            {saved && (
              <button
                className="gates-load"
                onClick={() => begin(saved.s, saved.names)}
              >
                이전 대결 이어하기
              </button>
            )}
            <button className="primary" onClick={() => begin()}>
              {names.length}명 준비하기
            </button>
          </section>
        ) : (
          <section className="gates-info">
            {done ? (
              <>
                <h2>{sides[s.winner]} 승리</h2>
                <div>{s.note}</div>
                <p>
                  미션 담당 {actor(s, 1 - s.winner)} ·{" "}
                  {missions[s.turn % missions.length]}
                </p>
                <button
                  className="primary"
                  onClick={() => begin(newGates(names, 1 - s.lead))}
                >
                  선공 바꿔 재대결
                </button>
              </>
            ) : (
              <>
                <b
                  key={s.turn}
                  role="status"
                  className="gate-turn"
                  style={{ color: side === 0 ? "#ffb67c" : "#a0e1ff" }}
                >
                  {s.turn + 1}수 · {sides[side]} · {actor(s)} 차례
                </b>
                <div role="status">
                  {playing
                    ? rule
                    : s.note || "한 칸 전진하거나 한 말을 뛰어넘어요."}
                </div>

                {playing && !s.building && from < 0 && s.turn > 0 && (
                  <small className="last-gate">{s.history[0]}</small>
                )}
                {s.building && (
                  <button className="primary skip" onClick={() => act(-1)}>
                    방벽 아끼기 · 차례 끝
                  </button>
                )}
              </>
            )}
            <div className="army-list">
              {teams.map((t, i) => (
                <span key={i}>
                  {codes[i]} 돌파 {runs(s, i)}/2 · 방벽 {s.walls[i]}
                </span>
              ))}
            </div>
            {ask ? (
              <div>
                판을 지울까요?{" "}
                <button className="sub" onClick={() => save(null)}>
                  지우기
                </button>
                <button className="sub" onClick={() => confirm(false)}>
                  계속하기
                </button>
              </div>
            ) : (
              <button
                className="sub"
                onClick={() => (done ? save(null) : confirm(true))}
              >
                {done ? "편 나누기 변경" : "처음으로"}
              </button>
            )}
          </section>
        )}
      </div>
    </GameScreen>
  );
}
