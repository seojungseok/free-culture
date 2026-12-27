"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import GameScreen from "./GameScreen";
import PlayerSetup, { usePlayers } from "./PlayerSetup";
import Stage from "./Stage";
import { missions } from "./missions";
import { silence, sfx } from "@/lib/sfx";
import {
  arrival,
  colors,
  depart,
  face,
  lap,
  laws,
  order,
  place,
  portNames,
  ports,
  proposals,
  regions,
  sail,
  settle,
  voyage,
  vote,
  where,
  who,
  wrap,
  type Match,
} from "./voyage";
import "./voyage.css";

const saveKey = "weekend-voyage-1";
const hues = ["#9ce865", "#ff96ac", "#a3e6ff", "#cfabff"];
const icon = (name: string) => ({
  backgroundImage: "url(/arcade/piece-" + name + ".webp)",
});
const title = (s: Match, at: number) => portNames[s.islands[at].key] + "섬";
const color = (i: number) => ({ "--captain": colors[i] }) as CSSProperties;
const point = (i: number) => {
  const [x, y] = place(i);
  return { left: x * 20 + 10 + "%", top: y * 20 + 10 + "%" };
};
const faces = [
  [5],
  [1, 9],
  [1, 5, 9],
  [1, 3, 7, 9],
  [1, 3, 5, 7, 9],
  [1, 3, 4, 6, 7, 9],
];
function Die({ n }: { n: number }) {
  return (
    <div className="sea-dice" role="img" aria-label={"주사위 " + n}>
      <div
        className="sea-cube"
        style={
          {
            "--angle": [
              "rotateY(0deg)",
              "rotateY(-90deg)",
              "rotateX(90deg)",
              "rotateX(-90deg)",
              "rotateY(90deg)",
              "rotateY(180deg)",
            ][n - 1],
          } as CSSProperties
        }
      >
        {faces.map((dots, i) => (
          <span key={i}>
            {dots.map((k) => (
              <i
                key={k}
                style={{
                  gridColumn: ((k - 1) % 3) + 1,
                  gridRow: Math.ceil(k / 3),
                }}
              />
            ))}
          </span>
        ))}
      </div>
    </div>
  );
}
function MapRing({
  s,
  boost,
  boat,
  onRoute,
}: {
  s: Match;
  boost: boolean;
  boat: number;
  onRoute: (dir: number) => void;
}) {
  const me = who(s);
  return (
    <>
      <div className="sea-route" />
      {s.islands.map((t, i) => {
        const port = title(s, i),
          sun = s.sunny[lap(s) - 1] === t.kind;
        const choice =
          s.phase === "play"
            ? i === where(s, 1, boost)
              ? 1
              : i === where(s, -1, boost)
                ? -1
                : 0
            : 0;
        const here = s.players.flatMap((p, j) =>
          p.at === i && j !== me ? [j] : [],
        );
        return (
          <button
            type="button"
            disabled={!choice}
            key={i}
            className={
              "sea-isle" +
              (choice ? " pickable" : "") +
              (boat === i ? " here" : "") +
              (sun ? " sunny" : "")
            }
            onClick={() => onRoute(choice)}
            aria-label={
              port +
              " · " +
              regions[t.kind] +
              (sun ? " · 별 2개 추가" : "") +
              (t.owner >= 0
                ? " · " +
                  s.players[t.owner].name +
                  "의 " +
                  (t.level === 2 ? "등대" : "항구")
                : "")
            }
            style={
              {
                ...point(i),
                ...color(t.owner),
                "--isle": hues[t.kind],
              } as CSSProperties
            }
          >
            <i
              key={t.level}
              className={t.level ? "sea-building" : undefined}
              style={icon("isle" + (t.kind + 4 * t.level))}
            />
            {t.owner >= 0 && <b>{t.owner + 1}</b>}
            <span>{port}</span>
            {sun && <em>★</em>}
            {here.length > 0 && (
              <small>
                {here.slice(0, 3).map((j) => (
                  <u key={j} style={color(j)}>
                    {j + 1}
                  </u>
                ))}
                {here.length > 3 && "+"}
              </small>
            )}
          </button>
        );
      })}
      <div
        className="sea-boat"
        aria-hidden
        style={{ ...point(boat), ...color(me) }}
      >
        <i style={icon("sailboat")} />
        <b>{me + 1}</b>
      </div>
    </>
  );
}
function restore(): Match | null {
  try {
    const s = JSON.parse(sessionStorage.getItem(saveKey) || "null") as Match;
    if (
      !s ||
      !Array.isArray(s.players) ||
      s.players.length < 2 ||
      s.players.length > 10 ||
      s.islands?.length !== 16 ||
      !["ready", "play", "vote", "land", "offer"].includes(s.phase) ||
      !Number.isInteger(s.turn) ||
      !s.dice?.[s.turn] ||
      !s.players.every(
        (p) =>
          typeof p.name === "string" &&
          Array.isArray(p.stamps) &&
          s.islands[p.at],
      )
    )
      return null;
    return s;
  } catch {
    return null;
  }
}
export default function VoyageGame() {
  const { names, change, remember } = usePlayers();
  const [rounds, setRounds] = useState(10);
  const [game, update] = useState<Match | null>(null);
  const [saved, resume] = useState<Match | null>(null);
  const [boost, boosting] = useState(false);
  const [step, move] = useState(0);
  const [confirm, ask] = useState(false);
  const [mission, assign] = useState("");
  const book = useRef<HTMLDialogElement>(null);
  const phase = game?.phase ?? "setup";
  const me = game ? who(game) : 0;
  const player = game?.players[me];
  const rank = game ? order(game) : [];
  const dist =
    game && (phase === "land" || phase === "offer")
      ? face(game) + Number(game.boost)
      : 0;
  const moving = step < dist;
  useEffect(() => {
    resume(restore());
  }, []);
  useEffect(() => {
    if (!game) return;
    try {
      if (game.phase === "done") sessionStorage.removeItem(saveKey);
      else sessionStorage.setItem(saveKey, JSON.stringify(game));
    } catch {}
  }, [game]);
  useEffect(() => {
    if (!moving) return;
    const handle = setTimeout(() => {
      move(step + 1);
      if (step + 1 === dist) sfx.bounce();
      else sfx.roll();
    }, 120);
    return () => clearTimeout(handle);
  }, [step, dist, moving]);
  function openMatch(s: Match) {
    silence();
    sfx.prime();
    remember(s.players.map((p) => p.name));
    update(s.turn > 0 ? depart(s) : s);
    resume(null);
    setRounds(s.rounds);
    boosting(false);
    ask(false);
    move(
      s.phase === "land" || s.phase === "offer" ? face(s) + Number(s.boost) : 0,
    );
    const choices = missions.filter((m) => m !== mission);
    assign(choices[Math.floor(Math.random() * choices.length)]);
  }
  function leave() {
    silence();
    update(null);
    ask(false);
    resume(null);
    boosting(false);
    move(0);
    try {
      sessionStorage.removeItem(saveKey);
    } catch {}
  }
  function roll() {
    if (!game || phase !== "ready") return;
    sfx.prime();
    sfx.bounce();
    boosting(false);
    move(0);
    update(depart(game));
  }
  function route(dir: number) {
    if (!game || phase !== "play") return;
    sfx.whoosh();
    move(0);
    update(sail(game, dir, boost));
  }
  function choose(index: number) {
    if (!game || moving) return;
    const next = settle(game, index);
    if (next === game) return;
    if (next.phase === "offer") {
      sfx.card();
      update(next);
      return;
    }
    if (next.phase === "done") sfx.win();
    else if (next.phase === "vote") sfx.reveal();
    else if (index === 0) sfx.safe();
    else sfx.clack();
    move(0);
    boosting(false);
    update(depart(next));
  }
  function elect(i: number) {
    if (!game) return;
    const next = vote(game, i);
    update(depart(next));
    if (next.phase === "ready") sfx.reveal();
    else sfx.click();
  }
  const s = game;
  const island = s && (phase === "land" || phase === "offer") ? where(s) : -1;
  const land = s && island >= 0 ? arrival(s, island) : null;
  const policy = s?.policies.map((k) => laws[k][0]).join(" + ");
  const active = s && player;
  const podium = s && (
    <ol className="sea-ranking">
      {rank.map((i, n) => (
        <li key={i} style={color(i)}>
          <b>{n + 1}위</b>
          <span>
            <em>{i + 1}</em>
            {s.players[i].name}
          </span>
          <small>
            항구 {ports(s, i)} · 도장책 {s.players[i].sets}
          </small>
          <strong>★ {s.players[i].stars}</strong>
        </li>
      ))}
    </ol>
  );
  return (
    <GameScreen id="voyage">
      <div
        className={"arena sea-stage" + (s ? "" : " preview")}
        data-phase={phase}
        data-turn={s?.turn}
      >
        {!s || !active ? (
          <>
            <Stage
              id="voyage"
              motion={{ phase: "setup", pulse: 0, value: 0 }}
            />
            <div className="sea-preview">
              16개 섬 · 항구 건설 · 다 같이 축제 투표
            </div>
          </>
        ) : (
          <div className="sea-map">
            <MapRing
              s={s}
              boost={boost}
              boat={wrap(active.at + step * s.dir)}
              onRoute={route}
            />
            <div className="sea-center" style={color(me)}>
              {phase === "ready" && (
                <>
                  <small>
                    {lap(s)} / {s.rounds} 라운드
                  </small>
                  <i className="sea-sail" style={icon("sailboat")} />
                  <button className="sea-go turn-start" onClick={roll}>
                    {active.name} 시작
                  </button>
                  <small>누르면 주사위가 굴러요</small>
                </>
              )}
              {phase === "play" && (
                <>
                  <small role="status">{active.name} · 항로 선택</small>
                  <Die n={face(s)} />
                  <b>{face(s) + Number(boost)}칸 이동</b>
                  <small>빛나는 섬을 고르세요</small>
                </>
              )}
              {phase === "land" && land && (
                <>
                  <small>
                    {moving
                      ? "항해 중"
                      : regions[s.islands[island].kind] + " 바다"}
                  </small>
                  <b>{title(s, island)}</b>
                  <i
                    className="sea-sail"
                    style={icon(
                      moving
                        ? "sailboat"
                        : "isle" +
                            (s.islands[island].kind +
                              4 * s.islands[island].level),
                    )}
                  />
                  <small>
                    {moving
                      ? step + " / " + dist + "칸"
                      : land.set
                        ? "도장책 완성!"
                        : land.stamp
                          ? "새 도장 획득"
                          : "다시 찾은 섬"}
                  </small>
                  {!moving && land.bonus > 0 && (
                    <strong>보너스 +{land.bonus} 포함</strong>
                  )}
                </>
              )}
              {phase === "offer" && (
                <>
                  <small>{title(s, island)} 항구 주인</small>
                  <b>{s.players[s.islands[island].owner].name}</b>
                  <small>
                    {active.name}의 목재로
                    <br />
                    등대를 지을까요?
                  </small>
                </>
              )}
              {phase === "vote" && (
                <>
                  <small>모두 참여 · {lap(s)}라운드</small>
                  <b>축제 투표</b>
                  <strong>{s.players[s.ballots.length].name} 차례</strong>
                  <small>
                    {s.ballots.length} / {s.players.length}표
                  </small>
                </>
              )}
              {phase === "done" && (
                <>
                  <small>최고의 선장</small>
                  <b>{s.players[rank[0]].name}</b>
                  <strong>★ {s.players[rank[0]].stars}</strong>
                  <small>미션 · {s.players[rank[rank.length - 1]].name}</small>
                  <small>{mission}</small>
                </>
              )}
            </div>
          </div>
        )}
      </div>
      <div className="round-controls">
        {!s || !active ? (
          <section className="setup-panel">
            {saved ? (
              <>
                <h2>항해가 남아 있어요</h2>
                <p>
                  {saved.players.length}명 · {lap(saved)} / {saved.rounds}{" "}
                  라운드
                </p>
                <button className="primary" onClick={() => openMatch(saved)}>
                  이어서 항해하기
                </button>
                <button className="sub" onClick={() => resume(null)}>
                  새 게임 설정
                </button>
              </>
            ) : (
              <>
                <PlayerSetup names={names} change={change} />
                <label className="task">
                  게임 길이
                  <select
                    value={rounds}
                    onChange={(e) => setRounds(+e.target.value)}
                  >
                    <option value={6}>짧게 · 6라운드</option>
                    <option value={10}>기본 · 10라운드</option>
                    <option value={14}>길게 · 14라운드</option>
                  </select>
                </label>
                <button
                  className="primary"
                  onClick={() => openMatch(voyage(names, rounds))}
                >
                  {names.length}명 항해 준비
                </button>
                <p>
                  한 명씩 항로를 고르고 별을 모아요. 총 {names.length * rounds}
                  차례
                </p>
              </>
            )}
          </section>
        ) : (
          <section className="sea-panel" style={color(me)}>
            {phase === "done" ? (
              <>
                <h2>최종 순위</h2>
                {podium}
                <button
                  className="primary"
                  onClick={() => openMatch(voyage(names, rounds))}
                >
                  새 지도로 한 판 더
                </button>
                <button className="sub" onClick={leave}>
                  인원과 길이 변경
                </button>
              </>
            ) : (
              <>
                <div className="sea-summary">
                  <b>
                    {lap(s)}/{s.rounds} · {active.name}
                  </b>
                  <span>
                    ★ {active.stars}　목재 {active.wood}
                  </span>
                  <button onClick={() => book.current?.showModal()}>
                    순위·기록
                  </button>
                </div>
                {phase !== "vote" && phase !== "offer" && (
                  <div className="sea-weather">
                    <span>
                      {regions[s.sunny[lap(s) - 1]]} 바다 +2
                      {policy ? " · " + policy : ""}
                    </span>
                    <small>
                      도장 {active.stamps.length}/4{" "}
                      {hues.map((h, i) => (
                        <i
                          key={i}
                          style={{
                            borderColor: h,
                            background: active.stamps.includes(i)
                              ? h
                              : "transparent",
                          }}
                        />
                      ))}
                    </small>
                  </div>
                )}
                {phase === "ready" && (
                  <>
                    <p className="sea-news" role="status">
                      {s.history[0] ?? "어느 섬부터 개척할까요?"}
                    </p>
                    <p>항구를 지으면 다른 사람이 방문할 때마다 별을 받아요.</p>
                  </>
                )}
                {phase === "play" && (
                  <>
                    <div className="sea-options">
                      {[1, -1].map((dir) => {
                        const at = where(s, dir, boost),
                          tile = s.islands[at];
                        const info = arrival(s, at);
                        return (
                          <button
                            className="sea-way"
                            key={dir}
                            onClick={() => route(dir)}
                          >
                            <b>
                              {dir === 1 ? "↻" : "↺"} {title(s, at)}
                            </b>
                            <small>
                              {regions[tile.kind]} ·{" "}
                              {tile.owner < 0
                                ? "빈 땅"
                                : tile.owner === me
                                  ? "내 항구"
                                  : s.players[tile.owner].name + " 소유"}
                            </small>
                            <span>
                              최대 ★
                              {Math.max(
                                ...info.options
                                  .filter((o) => o.enabled)
                                  .map((o) => o.points),
                              )}
                              {info.stamp ? " · 도장" : ""}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    <button
                      className="sea-boost"
                      disabled={!active.sail}
                      aria-pressed={boost}
                      onClick={() => {
                        boosting(!boost);
                        sfx.click();
                      }}
                    >
                      {!active.sail
                        ? "돛 사용 완료 · 투표 때 충전"
                        : boost
                          ? "돛 접기 · 원래 거리로"
                          : "돛 펴기 · 한 칸 더 가기"}
                    </button>
                    {s.history[0] && <p className="sea-news">{s.history[0]}</p>}
                  </>
                )}
                {phase === "land" && land && (
                  <div
                    className={
                      "sea-options" +
                      (land.options.length === 3 ? " joint" : "")
                    }
                  >
                    {land.options.map((o, i) => (
                      <button
                        className="sea-act"
                        key={i}
                        disabled={moving || !o.enabled}
                        onClick={() => choose(i)}
                      >
                        <b>{o.name}</b>
                        <span>
                          ★ +{o.points}{" "}
                          {o.wood !== 0 &&
                            " · 목재 " + (o.wood > 0 ? "+" : "") + o.wood}
                        </span>
                        <small>{o.enabled ? o.desc : "목재가 부족해요"}</small>
                      </button>
                    ))}
                  </div>
                )}
                {phase === "offer" && land && (
                  <>
                    <p>
                      항구 주인이 고르세요. 수락하면 앞으로 손님이 올 때 별을
                      하나 더 받아요.
                    </p>
                    <div className="sea-options">
                      {[2, 0].map((k) => (
                        <button
                          key={k}
                          className="sea-answer"
                          onClick={() => choose(k)}
                        >
                          <b>{k === 2 ? "함께 짓기" : "일반 방문"}</b>
                          <span>주인 +{land.options[k].gift}</span>
                          <small>
                            방문자 +{land.options[k].points}{" "}
                            {k === 2 ? " · 목재 -2" : ""}
                          </small>
                        </button>
                      ))}
                    </div>
                  </>
                )}
                {phase === "vote" && (
                  <>
                    <div className="sea-options">
                      {proposals(s).map((k, i) => (
                        <button
                          className="sea-vote"
                          key={k}
                          onClick={() => elect(i)}
                        >
                          <b>{laws[k][0]}</b>
                          <small>{laws[k][1]}</small>
                        </button>
                      ))}
                    </div>
                    <p>한 명씩 한 표 · 동수면 두 축제를 함께 열어요.</p>
                  </>
                )}
                <div
                  className={
                    s.players.length > 5
                      ? "sea-standings fleet"
                      : "sea-standings"
                  }
                >
                  {s.players.map((p, i) => (
                    <span
                      style={color(i)}
                      key={i}
                      aria-current={me === i ? "step" : undefined}
                    >
                      <b>{i + 1}</b> {p.stars}
                      {s.players.length <= 5 ? "점" : ""}
                    </span>
                  ))}
                </div>
              </>
            )}
          </section>
        )}
        {s && phase !== "done" && (
          <button
            className="sub"
            onClick={() => {
              ask(true);
              book.current?.showModal();
            }}
          >
            처음으로
          </button>
        )}
        {s && (
          <dialog className="ship-log" ref={book} onClose={() => ask(false)}>
            {confirm ? (
              <>
                <h2>진행 중인 항해를 끝낼까요?</h2>
                <p>현재 지도와 점수가 사라져요.</p>
                <button className="primary" onClick={leave}>
                  끝내고 처음으로
                </button>
              </>
            ) : (
              <>
                <h2>선장 순위</h2>
                {podium}
                <p>
                  별이 같으면 항구 수, 완성한 도장책 수를 비교해요. 모두 같으면
                  출항 때 정한 무작위 순서로 결정해요.
                </p>
                {s.policies.map((k) => (
                  <p key={k}>{laws[k].join(" · ")}</p>
                ))}
                <h2>항해 일지</h2>
                {s.history.map((line, i) => (
                  <p key={i}>{line}</p>
                ))}
              </>
            )}
            <button className="sub" onClick={() => book.current?.close()}>
              게임으로 돌아가기
            </button>
          </dialog>
        )}
      </div>
    </GameScreen>
  );
}
