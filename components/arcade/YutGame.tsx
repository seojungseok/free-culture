"use client";
import { useEffect, useState, useRef, type CSSProperties } from "react";
import GameScreen from "./GameScreen";
import Stage from "./Stage";
import PlayerSetup, { usePlayers } from "./PlayerSetup";
import { missions } from "./missions";
import { random } from "./catalog";
import { sfx, silence } from "@/lib/sfx";
import {
  type Yut,
  faces,
  sides,
  teamColors,
  newYut,
  point,
  zones,
  home,
  own,
  player,
  plan,
  walk,
  handoff,
  passed,
  toss,
  value,
} from "./yut";
import "./yut.css";

const saveKey = "family-yut-1";
type Session = { s: Yut; names: string[]; mission: string; helper: string };
const tone = (team: number) =>
  ({ "--team": teamColors[team] }) as CSSProperties;
const position = (i: number) => ({
  left: point(i)[0] / 3.6 + "%",
  top: point(i)[1] / 3.6 + "%",
});
function Sticks({ mask }: { mask: number }) {
  return (
    <div className="sticks" aria-label={faces[value(mask)]}>
      {[0, 1, 2, 3].map((i) => (
        <i
          key={i}
          className={mask & (1 << i) ? "flat" : "back"}
          style={
            {
              "--tilt": [-23, 8, -10, 18][i] + "deg",
              "--delay": i * 28 + "ms",
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}
function YutBoard({
  s,
  choose,
  busy,
  roll,
  motion,
}: {
  s: Yut;
  choose: (i: number) => void;
  busy: boolean;
  roll: boolean;
  motion: number[];
}) {
  const pawn = useRef<HTMLSpanElement>(null);
  const selecting = !s.bonus && !busy && !passed(s) && s.winner < 0;
  useEffect(() => {
    if (!motion.length || !pawn.current) return;
    const a = pawn.current.animate(
      motion.map((i) => position(i)),
      {
        duration: (motion.length - 1) * 127,
        easing: "ease-in-out",
        fill: "forwards",
      },
    );
    return () => a.cancel();
  }, [motion]);
  return (
    <div className="yut-board">
      <svg viewBox="0 0 360 360" aria-hidden>
        <defs>
          <radialGradient id="hanji">
            <stop stopColor="#fff6d8" />
            <stop offset=".85" stopColor="#f9dfac" />
            <stop offset="1" stopColor="#e8bd85" />
          </radialGradient>
          <linearGradient id="cedar" x2="0" y2="1">
            <stop stopColor="#ffd38c" />
            <stop offset=".18" stopColor="#a15624" />
            <stop offset=".78" stopColor="#713418" />
            <stop offset="1" stopColor="#cca363" />
          </linearGradient>
        </defs>
        <rect x="2" y="2" width="356" height="356" rx="24" fill="url(#cedar)" />
        <rect
          x="10"
          y="9"
          width="340"
          height="340"
          rx="16"
          fill="url(#hanji)"
          stroke="#69341f"
          strokeWidth="4"
        />
        {[0, 90, 180, 270].map((d) => (
          <g key={d} transform={"rotate(" + d + " 180 180)"}>
            <path
              d="M18 71V33Q18 18 33 18H71M45 32H67V25H52M32 45V67H25V52"
              fill="none"
              stroke="#b35c2e"
              strokeWidth="2"
            />
            <path d="M180 59l12 15-12 15-12-15Z" fill="#dbb574" opacity=".65" />
            <path d="M180 65l7 9-7 9-7-9Z" fill="#fdf4da" />
            <path
              d="M257 168q21 0 27-16q5 16 19 16q-19 6-19 23q-4-18-27-23Z"
              fill="#c6814730"
            />
          </g>
        ))}
        <path
          d="M35 35H325V325H35ZM35 35L325 325M325 35L35 325"
          fill="none"
          stroke="#7f502e"
          strokeWidth="3"
        />
        <path
          d="M317 302l8-10 8 10 M242 27l-10 8 10 8 M27 58l8 10 8-10 M59 317l10 8-10 8"
          stroke="#844722"
          strokeWidth="3"
          fill="none"
        />
        {zones.map((i) => {
          const [x, y] = point(i);
          const corner = i % 5 === 0 || i === 23;
          return (
            <g key={i}>
              <circle
                cx={x}
                cy={y}
                r={corner ? 18 : 9.5}
                fill={corner ? "#8f3420" : "#5b3824"}
                stroke="#e19f59"
                strokeWidth="2"
              />
              <circle cx={x} cy={y} r={corner ? 13 : 6.5} fill="#ffe8b3" />
              {corner && (
                <circle
                  cx={x}
                  cy={y}
                  r="9"
                  fill={i === 20 ? "#cd4f29" : "#1b796c"}
                />
              )}
            </g>
          );
        })}
        <text
          x="272"
          y="306"
          fill="#963f28"
          fontSize="14"
          textAnchor="middle"
          fontWeight="900"
        >
          출발 ↗
        </text>
      </svg>
      {s.pawns.map((ps, i) =>
        Array.from(new Set(ps))
          .filter((k) => k > 0 && k < 30)
          .map((k) => {
            const can = i === s.team && selecting,
              num = ps.filter((v) => v === k).length;
            const label = sides[i] + " " + k + "번 자리 " + num + "말";
            if (motion[0] === k) return null;
            return (
              <button
                key={k}
                style={{ ...tone(i), ...position(k) }}
                disabled={!can}
                aria-label={label}
                className="yut-token"
                onClick={() => choose(k)}
              >
                {num > 1 ? "×" + num : sides[i][0]}
                {can && <small>{k}번</small>}
              </button>
            );
          }),
      )}
      {!!motion.length && (
        <span
          ref={pawn}
          className="yut-token"
          style={{ ...tone(s.team), ...position(motion[0]) }}
        >
          {sides[s.team][0]}
        </span>
      )}
      {roll && (
        <div className="tossing">
          <Sticks mask={s.sticks} />
          <b>{faces[value(s.sticks)]}!</b>
        </div>
      )}
    </div>
  );
}

export default function YutGame() {
  const { names, change, remember } = usePlayers();
  const [requested, split] = useState(2),
    [size, length] = useState(4);
  const teams = Math.min(requested, names.length);
  const [game, set] = useState<Session | null>(null),
    [saved, resume] = useState<Session | null>(null);
  const [idx, pick] = useState(0),
    [started, start] = useState(false),
    [roll, rolling] = useState(false);
  const [motion, animate] = useState<number[]>([]);
  const [ask, confirm] = useState(false);
  const log = useRef<HTMLDialogElement>(null);
  const timer = useRef(0);
  useEffect(() => {
    try {
      const copy = JSON.parse(
        sessionStorage.getItem(saveKey) || "null",
      ) as Session | null;
      if (
        copy &&
        copy.s.roster.length >= 2 &&
        copy.s.roster.length <= 4 &&
        copy.s.winner === -1 &&
        copy.names.length <= 10
      )
        resume(copy);
    } catch {}
    return () => window.clearTimeout(timer.current);
  }, []);
  const s = game?.s,
    done = !!s && s.winner >= 0,
    pass = !!s && passed(s),
    busy = roll || !!motion.length;
  const phase = !s
    ? "setup"
    : done
      ? "done"
      : !started
        ? "ready"
        : pass
          ? "pass"
          : "play";
  const next = s && handoff(s);
  function store(g: Session | null) {
    set(g);
    resume(null);
    try {
      if (!g || g.s.winner >= 0) sessionStorage.removeItem(saveKey);
      else sessionStorage.setItem(saveKey, JSON.stringify(g));
    } catch {}
  }
  function begin(copy?: Session) {
    silence();
    sfx.prime();
    const session = copy ?? {
      names,
      s: newYut(names, teams, size),
      mission: missions[random(missions.length)],
      helper: "",
    };
    remember(session.names);
    length(session.s.size);
    split(session.s.roster.length);
    store(session);
    pick(0);
    start(!!copy);
    confirm(false);
  }
  function throwSticks() {
    if (busy || !game || !next || !next.bonus || done) return;
    silence();
    sfx.prime();
    sfx.roll();
    const thrown = toss(next, random(16));
    start(true);
    pick(0);
    rolling(true);
    confirm(false);
    store({ ...game, s: thrown });
    timer.current = window.setTimeout(
      () => {
        rolling(false);
        if (thrown.bonus) sfx.reveal();
        else sfx.clack();
      },
      matchMedia("(prefers-reduced-motion: reduce)").matches ? 150 : 925,
    );
  }
  function select(from: number) {
    if (!s || !game || busy || s.bonus || pass || done) return;
    const t = walk(s, from, idx);
    if (t === s) return;
    const path = plan(s, from, idx);
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    animate([from, ...path.steps.map((k) => (k === 30 ? 20 : k))]);
    sfx.tick();
    timer.current = window.setTimeout(
      () => {
        animate([]);
        pick(0);
        let helper = "";
        if (t.winner >= 0) {
          const fewest = Math.min(...t.pawns.map(home));
          const eligible = t.roster.flatMap((r, i) =>
            home(t.pawns[i]) === fewest ? r : [],
          );
          helper = eligible[random(eligible.length)];
          sfx.win();
        } else if (path.take || path.to === 30) sfx.reveal();
        else if (path.join) sfx.safe();
        else sfx.clack();
        store({ ...game, s: t, helper });
      },
      reduced ? 65 : path.steps.length * 127 + 40,
    );
  }
  function reset() {
    window.clearTimeout(timer.current);
    rolling(false);
    animate([]);
    confirm(false);
    silence();
    store(null);
    start(false);
  }
  return (
    <GameScreen id="yut">
      <div
        className={"arena yut-world" + (!s ? " preview" : "")}
        data-phase={phase}
      >
        {!s ? (
          <Stage id="yut" motion={{ phase: "setup", pulse: 0, value: 0 }} />
        ) : (
          <YutBoard
            s={s}
            choose={select}
            busy={busy}
            roll={roll}
            motion={motion}
          />
        )}
        {s && !started && (
          <div className="relay">
            <span>{sides[s.team]} · 첫 던지기</span>
            <b className={player(s).length > 6 ? "long-name" : ""}>
              {player(s)}
            </b>
            <small>시작을 누르면 바로 윷을 던져요</small>
            <button className="turn-start primary" onClick={throwSticks}>
              {player(s)} 시작
            </button>
          </div>
        )}
      </div>
      <div className="round-controls">
        {!s ? (
          <section className="setup-panel">
            <PlayerSetup names={names} change={change} />
            <div className="yut-options">
              <label>
                편 나누기
                <select value={teams} onChange={(e) => split(+e.target.value)}>
                  {[2, 3, 4]
                    .filter((i) => i <= names.length)
                    .map((i) => (
                      <option key={i} value={i}>
                        {i === names.length ? "개인전" : i + "팀"}
                      </option>
                    ))}
                </select>
              </label>
              <label>
                말 수
                <select value={size} onChange={(e) => length(+e.target.value)}>
                  <option value="4">네 말</option>
                  <option value="2">두 말</option>
                </select>
              </label>
            </div>
            <div className="yut-sides">
              {newYut(names, teams, size).roster.map((team, i) => (
                <span key={i} style={tone(i)}>
                  {sides[i]} · {team.join(", ")}
                </span>
              ))}
            </div>
            {saved && (
              <button className="load-yut" onClick={() => begin(saved)}>
                이전 윷판 이어하기 · {saved.names.length}명
              </button>
            )}
            <button className="primary" onClick={() => begin()}>
              {names.length}명 준비하기
            </button>
          </section>
        ) : (
          <section className="yut-control" style={tone(s.team)}>
            {done ? (
              <div className="yut-end" role="status">
                <h2>{sides[s.team]} 우승!</h2>
                <b>{s.roster[s.team].join(" · ")}</b>
                <p>
                  미션 담당 {game?.helper} · {game?.mission}
                </p>
                <button className="primary" onClick={() => begin()}>
                  한 판 더
                </button>
              </div>
            ) : (
              <>
                <div className="yut-status">
                  <span>
                    {sides[s.team]} · {player(s)}
                  </span>
                  {!!started && s.sticks >= 0 && !roll && (
                    <Sticks mask={s.sticks} />
                  )}
                  <button onClick={() => log.current?.showModal()}>기록</button>
                </div>
                <div role="status" className="yut-msg">
                  {roll
                    ? "윷가락이 날아올라요!"
                    : motion.length
                      ? "말 이동 중…"
                      : s.summary || "준비되면 시작하세요."}
                </div>
                {started &&
                  !busy &&
                  (pass && next ? (
                    <button
                      className="turn-start primary"
                      onClick={throwSticks}
                    >
                      {player(next)} 시작
                    </button>
                  ) : s.bonus ? (
                    <button className="primary again" onClick={throwSticks}>
                      한 번 더 던지기
                    </button>
                  ) : (
                    <>
                      <div className="yut-values">
                        {s.pending.map((v, i) => (
                          <button
                            key={i}
                            aria-pressed={i === idx}
                            onClick={() => {
                              pick(i);
                              sfx.click();
                            }}
                          >
                            {faces[v]} · {v}칸
                          </button>
                        ))}
                      </div>
                      <div className="horse-choices">
                        {own(s).map((k) => {
                          const a = plan(s, k, idx);
                          return (
                            <button key={k} onClick={() => select(k)}>
                              {k === 0 ? "새 말" : k + "번 자리"}
                              <small>
                                {a.take
                                  ? "잡기 " + a.take
                                  : a.join
                                    ? "업기"
                                    : a.to === 30
                                      ? "완주"
                                      : a.to + "번으로"}
                              </small>
                            </button>
                          );
                        })}
                      </div>
                    </>
                  ))}
              </>
            )}
            <div className="yut-sides">
              {s.pawns.map((ps, i) => (
                <span key={i} style={tone(i)}>
                  {sides[i]} {home(ps)}/{s.size}
                </span>
              ))}
            </div>
            {ask ? (
              <div className="yut-reset">
                판을 지울까요? <button onClick={reset}>지우기</button>
                <button onClick={() => confirm(false)}>계속하기</button>
              </div>
            ) : (
              <button
                className="sub"
                disabled={busy}
                onClick={() => (done ? reset() : confirm(true))}
              >
                {done ? "편 나누기 변경" : "처음으로"}
              </button>
            )}
            <dialog className="yut-log" ref={log}>
              <h2>윷판 기록</h2>
              {s.roster.map((team, i) => (
                <p key={i}>
                  {sides[i]} · {team.join(", ")} · {s.caught[i]}말 잡음
                </p>
              ))}
              <hr />
              {s.events.map((note, i) => (
                <p key={i}>{note}</p>
              ))}
              <button className="primary" onClick={() => log.current?.close()}>
                닫기
              </button>
            </dialog>
          </section>
        )}
      </div>
    </GameScreen>
  );
}
