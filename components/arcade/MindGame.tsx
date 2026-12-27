"use client";
import { useState, useEffect, useRef } from "react";
import { sfx, silence } from "@/lib/sfx";
import {
  actor,
  advanceMind,
  control,
  coord,
  fresh,
  influence,
  lanes,
  near,
  over,
  seat,
  sites,
  suspects,
  trace,
  type Position,
  type Mind,
  type Match,
  type Move,
} from "./mind";
import { missions } from "./missions";
import { random } from "./catalog";
import GameScreen from "./GameScreen";
import Stage from "./Stage";
import PlayerSetup, { usePlayers } from "./PlayerSetup";
import "./mind.css";

const teams = ["해", "달"];
const skyName = (v: number) => (v > 0 ? "해" : v < 0 ? "달" : "중립");
function Table({ pos, at }: { pos: Position; at: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const scene = useRef<ReturnType<
    typeof import("./mindScene").createTable
  > | null>(null);
  const [loaded, set] = useState(false);
  const [lost, fail] = useState(false);
  useEffect(() => {
    const el = ref.current!;
    let closed = false;
    const fallback = () => {
      fail(true);
      scene.current?.dispose();
      scene.current = null;
    };
    el.addEventListener("webglcontextlost", fallback);
    import("./mindScene")
      .then(({ createTable }) => {
        if (closed) return;
        scene.current = createTable(el);
        set(true);
      })
      .catch(() => {
        if (!closed) fallback();
      });
    return () => {
      closed = true;
      el.removeEventListener("webglcontextlost", fallback);
      scene.current?.dispose();
      scene.current = null;
    };
  }, []);
  useEffect(() => {
    scene.current?.paint(
      pos,
      at,
      matchMedia("(prefers-reduced-motion: reduce)").matches,
    );
  }, [pos, at, loaded]);
  return (
    <canvas
      ref={ref}
      className="mind-canvas"
      hidden={lost || !loaded}
      aria-hidden
    />
  );
}
type Play = Match & {
  helper: number;
  hint: boolean;
  draft?: number[];
  undone?: boolean;
};
function check(s: Play, id: Mind) {
  if (
    !s ||
    s.pos.id !== id ||
    !Array.isArray(s.team) ||
    s.team.length < 2 ||
    s.team.length > 10 ||
    s.scores.length !== (id === "spires" ? 2 : s.team.length) ||
    !Number.isInteger(s.turn) ||
    s.turn < 0 ||
    s.log.length !== s.turn ||
    over(s)
  )
    return false;
  if (s.pos.id === "spires")
    return s.pos.layers.length === 25 && s.pos.layers.flat().length === s.turn;
  if (s.pos.id === "sleuth") return suspects(s.pos).length === 1;
  return (
    s.pos.mail.length === 36 &&
    lanes(s.pos, s.pos.start).length > 0 &&
    (!s.draft || !!trace(s.pos, s.draft))
  );
}
export default function MindGame({ id }: { id: Mind }) {
  const { names, change, remember } = usePlayers();
  const tower = id === "spires",
    ice = id === "floe",
    n = ice ? 6 : 5;
  const key = "mind-1-" + id;
  const [rounds, length] = useState(tower ? 12 : 4);
  const [game, update] = useState<Play | null>(null),
    [saved, resume] = useState<Play | null>(null);
  const [playing, start] = useState(false),
    [pick, choose] = useState<number[]>([]);
  const [ask, confirm] = useState(false);
  const log = useRef<HTMLDialogElement>(null);
  const s = game,
    p = s?.pos;
  const done = !!s && over(s),
    active = !!s && playing && !done;
  const t = s ? seat(s) : 0,
    count = s?.scores.length || 2;
  const route = p?.id === "floe" ? trace(p, pick) : null;
  const paths =
    p?.id === "floe" && active && pick.length < 3 ? lanes(p, route!.at) : [];
  const selected = pick.at(-1) ?? -1;
  const candidates =
    s?.hint && p?.id === "sleuth" ? suspects(p, p.clues.slice(0, 2)) : null;
  const scoreNames = tower ? teams : s?.team || [];
  const scoreStrip = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const strip = scoreStrip.current,
      current = strip?.children[t] as HTMLElement | undefined;
    if (strip && current && active) {
      const dx =
        current.getBoundingClientRect().left -
        strip.getBoundingClientRect().left;
      if (dx < 0 || dx + current.offsetWidth > strip.clientWidth)
        strip.scrollLeft += dx - (strip.clientWidth - current.offsetWidth) / 2;
    }
  }, [t, active]);
  const points = p?.id === "spires" ? control(p) : [];
  const min = s ? Math.min(...s.scores) : 0,
    max = s ? Math.max(...s.scores) : 0;
  const winners = scoreNames.filter((_, i) => s?.scores[i] === max);
  const last =
    s?.team.filter((_, i) => s.scores[tower ? i % 2 : i] === min) ?? [];
  useEffect(() => {
    try {
      const state = JSON.parse(sessionStorage.getItem(key) || "null");
      if (check(state, id)) resume(state);
    } catch {}
  }, [id, key]);
  function save(g: Play | null) {
    update(g);
    resume(null);
    try {
      if (g && !over(g)) sessionStorage.setItem(key, JSON.stringify(g));
      else sessionStorage.removeItem(key);
    } catch {}
  }
  function begin(from?: Play, first = 0) {
    silence();
    sfx.prime();
    const g = from ?? {
      pos: fresh(id),
      turn: 0,
      team: names,
      rounds,
      scores: Array(tower ? 2 : names.length).fill(0),
      log: [],
      mission: missions[random(missions.length)],
      first,
      hint: false,
      helper: Math.random(),
    };
    save(g);
    remember(g.team);
    length(g.rounds);
    choose(from?.draft ?? []);
    start(!!from);
    confirm(false);
  }
  function play() {
    if (!s || !active) return;
    let move: Move;
    if (p?.id === "floe") move = { id: "floe", ends: pick };
    else if (p?.id === "sleuth")
      move = { id: "sleuth", at: selected, hint: s.hint };
    else move = { id: "spires", at: selected };
    const next = advanceMind(s, move);
    if (next === s) return;
    if (over(next)) sfx.win();
    else if (id === "sleuth" && next.scores[t] === s.scores[t]) sfx.miss();
    else if ((tower && next.turn % 8 === 0) || route?.delivered) sfx.reveal();
    else if (tower) sfx.clack();
    else sfx.safe();
    save({
      ...next,
      helper: s.helper,
      hint: false,
      draft: undefined,
      undone: false,
    });
    if (!over(next) || !ice) choose([]);
    confirm(false);
  }
  function select(k: number) {
    if (!active) return;
    if (ice) {
      if (!s) return;
      choose([...pick, k]);
      save({ ...s, draft: [...pick, k] });
      sfx.whoosh();
    } else {
      choose(k === selected ? [] : [k]);
      sfx.click();
    }
    confirm(false);
  }
  const allowed = ice ? pick.length === 3 : pick.length === 1;
  const status = s
    ? (tower ? teams[t] + " 팀 · " : "") + actor(s) + " 차례"
    : "";
  function cell(k: number) {
    if (!p || !s) return null;
    let label = "",
      alt = "",
      available = true,
      fallback = "",
      kind = "",
      decor = "";
    const ref = coord(k, n);
    if (p.id === "spires") {
      const stack = p.layers[k].map((v) => teams[v]).join("");
      if (k % 2) {
        const diff = influence(p, k),
          star = p.gold.includes(k);
        alt = skyName(diff) + " 마을 " + (star ? 2 : 1) + "점";
        label = (star ? "★ " : "") + (diff === 0 ? "–" : skyName(diff));
        kind = "village " + (diff > 0 ? "sun" : diff < 0 ? "moon" : "");
        available = false;
      } else {
        alt = (stack || "빈") + " 터 " + p.layers[k].length + "층";
        label = stack || "＋";
        kind = "plot " + (stack ? "built" : "");
        available = stack.length < 3;
      }
      if (selected >= 0 && near(selected).includes(k)) decor = "nearby";
    } else if (p.id === "sleuth") {
      const mark = p.marks.indexOf(k);
      label = sites[mark] || ref;
      alt = sites[mark] || "발굴";
      available = mark < 0 && (!candidates || candidates.includes(k));
      kind = mark >= 0 ? "landmark" : available ? "meadow" : "eliminated";
      if (done && suspects(p)[0] === k) decor = "answer";
    } else {
      const end = paths.find((path) => path.at(-1) === k);
      const dock = k === p.port;
      const visited = route!.trail.includes(k);
      available = !!end;
      const letter = p.mail[k];
      alt =
        k === route!.at
          ? "배"
          : dock
            ? "황금 항구"
            : p.rocks.includes(k)
              ? "빙산"
              : !visited && letter
                ? letter + "점 편지"
                : "바다";
      fallback =
        k === route!.at
          ? "배"
          : dock
            ? "⚑"
            : p.rocks.includes(k)
              ? "▲"
              : letter
                ? "+" + letter
                : "";
      if (k === route!.at) kind = "boat";
      else if (visited) kind = "sailed";
      if (end) {
        decor = "lane";
        label =
          k % 6 === route!.at % 6
            ? k < route!.at
              ? "↑"
              : "↓"
            : k < route!.at
              ? "←"
              : "→";
      }
      if (dock) {
        kind += " port";
        if (!label && k !== route!.at) label = "항구";
      }
    }
    return (
      <button
        key={k}
        type="button"
        data-k={k}
        className={"mind-cell " + kind + " " + decor}
        disabled={!available || !active}
        aria-label={ref + " " + alt}
        aria-pressed={!ice && k === selected}
        onClick={() => select(k)}
      >
        {fallback && <i>{fallback}</i>}
        {label && <span>{label}</span>}
      </button>
    );
  }
  return (
    <GameScreen id={id}>
      <div
        className={"arena mind " + (s ? "map-" + id : "preview")}
        data-phase={!s ? "setup" : done ? "done" : playing ? "play" : "ready"}
        data-turn={s?.turn}
      >
        {!s || !p ? (
          <Stage id={id} motion={{ phase: "setup", pulse: 0, value: 0 }} />
        ) : (
          <>
            <div className="mind-stage">
              <Table pos={p} at={route?.at ?? -1} />
              <div
                className="mind-grid"
                style={{ gridTemplateColumns: "repeat(" + n + ",1fr)" }}
              >
                {Array.from({ length: n * n }, (_, i) => cell(i))}
              </div>
            </div>
            {!playing && (
              <div className="relay">
                <span>
                  {tower
                    ? "탑을 쌓고 이웃 마을을 차지하세요"
                    : ice
                      ? "세 번 움직여 깃발에 멈추세요"
                      : "세 단서가 가리키는 곳을 찾으세요"}
                </span>
                <button
                  className="primary turn-start"
                  onClick={() => {
                    sfx.prime();
                    sfx.go();
                    start(true);
                  }}
                >
                  {actor(s)} 시작
                </button>
              </div>
            )}
          </>
        )}
      </div>
      <div className="round-controls">
        {!s || !p ? (
          <section className="setup-panel">
            <PlayerSetup names={names} change={change} />
            <label className="task">
              {tower ? "팀마다 쌓을 층" : "한 사람당 도전"}
              <select value={rounds} onChange={(e) => length(+e.target.value)}>
                {(tower ? [8, 12, 16] : [2, 4, 6, 8]).map((v) => (
                  <option key={v} value={v}>
                    {v}
                    {tower
                      ? "층 · " + v / 4 + "회 정산"
                      : ice
                        ? "개 항로"
                        : "개 사건"}
                  </option>
                ))}
              </select>
            </label>
            {saved && (
              <button className="mind-resume" onClick={() => begin(saved)}>
                이어서 하기 · {actor(saved)} 차례
              </button>
            )}
            <button className="primary" onClick={() => begin()}>
              {names.length}명 {tower ? "두 팀으로 나누기" : "함께하기"}
            </button>
            <p>
              {tower
                ? "홀수는 해 팀, 짝수는 달 팀이에요."
                : "내 차례에는 새 문제가 나와요. 시간 제한은 없어요."}
            </p>
          </section>
        ) : (
          <section className="mind-panel">
            {done ? (
              <div className="mind-result">
                <h2>
                  {min === max
                    ? "모두 공동 우승"
                    : winners.join(" · ") + (tower ? " 팀" : "") + " 우승!"}
                </h2>
                <p>
                  미션 담당{" "}
                  {min === max
                    ? "다 함께"
                    : last[Math.floor(s.helper * last.length)]}{" "}
                  · {s.mission}
                </p>
              </div>
            ) : (
              <div className="mind-status">
                <b role="status">{status}</b>
                <span>
                  {Math.floor(s.turn / count) + 1} / {s.rounds}
                  {tower ? "수" : "판"}
                </span>
              </div>
            )}
            {active && p.id === "sleuth" && (
              <ol className="mind-clues">
                {p.clues.map((c, i) => (
                  <li key={i} className={s.hint && i < 2 ? "applied" : ""}>
                    {c.text}
                  </li>
                ))}
              </ol>
            )}
            {active && p.id === "spires" && (
              <div className="mind-guide">
                <div>
                  마을 점수{" "}
                  <b>
                    해 {points[0]} · 달 {points[1]}
                  </b>{" "}
                  · {8 - (s.turn % 8)}수 뒤{" "}
                  {s.turn >= s.rounds * 2 - 8 ? "두 배 " : ""}정산
                </div>
                <div>
                  {selected >= 0
                    ? coord(selected) +
                      "에 " +
                      (p.layers[selected].length + 1) +
                      (p.layers[selected].length === 2
                        ? "층 완성 +2점"
                        : "층 · 테두리 안 마을에 영향")
                    : "빈 터나 탑을 고르세요 · 3층 완성 +2점 · ★마을 2점"}
                </div>
              </div>
            )}
            {active && p.id === "floe" && (
              <div className="mind-guide">
                <div>
                  {[0, 1, 2].map((i) => (
                    <b className="mind-stop" key={i}>
                      {pick[i] === undefined ? i + 1 + "수" : coord(pick[i], 6)}
                    </b>
                  ))}{" "}
                  · 우편 {route?.letters}점{" "}
                  {route?.delivered ? " + 항구 4점" : ""}
                </div>
                <div>
                  {allowed
                    ? route?.delivered
                      ? "배달 성공! 항로를 확정하세요"
                      : s.undone
                        ? "도착지와 우편 점수를 확인하세요"
                        : "항구를 놓쳤어요. 한 수 전으로 돌아갈 수 있어요"
                    : "화살표를 골라 세 번 이동 · 흰 편지 1점, 금색 2점"}
                </div>
              </div>
            )}
            {active && (
              <div className="mind-act">
                {ice && (
                  <button
                    disabled={!pick.length || s.undone}
                    onClick={() => {
                      choose(pick.slice(0, -1));
                      save({ ...s, draft: pick.slice(0, -1), undone: true });
                      sfx.tick();
                    }}
                  >
                    {s.undone ? "취소 사용함" : "한 수 취소 · 1회"}
                  </button>
                )}
                {id === "sleuth" && (
                  <button
                    disabled={s.hint}
                    onClick={() => {
                      sfx.tick();
                      save({ ...s, hint: true });
                      choose([]);
                    }}
                  >
                    {s.hint ? "힌트 적용" : "힌트 보기 · −2"}
                  </button>
                )}
                <button className="primary" disabled={!allowed} onClick={play}>
                  {ice
                    ? "배달 확정"
                    : tower
                      ? selected < 0
                        ? "쌓을 곳 선택"
                        : coord(selected) + "에 쌓기"
                      : selected < 0
                        ? "땅을 고르세요"
                        : coord(selected) +
                          " 발굴 · " +
                          (s.hint ? 2 : 4) +
                          "점"}
                </button>
              </div>
            )}
            {!playing && (
              <div className="mind-guide">
                {tower
                  ? "해 팀과 달 팀이 한 층씩 번갈아 쌓아요."
                  : "첫 사람만 시작을 누르면 다음 차례는 자동으로 넘어가요."}
              </div>
            )}
            {s.log.length > 0 && (
              <div className="mind-recap" key={s.turn}>
                {s.log[0]}
              </div>
            )}
            <div className="mind-footer">
              <button onClick={() => log.current?.showModal()}>
                순위·기록
              </button>
              <div ref={scoreStrip}>
                {scoreNames.map((v, i) => (
                  <span
                    key={i}
                    aria-current={active && t === i ? "step" : undefined}
                  >
                    {v} {s.scores[i]}
                  </span>
                ))}
              </div>
              <button onClick={() => confirm(!ask)}>
                {ask ? "취소" : "처음으로"}
              </button>
            </div>
            {ask && (
              <button
                className="mind-resume"
                onClick={() => {
                  save(null);
                  confirm(false);
                  start(false);
                  silence();
                }}
              >
                진행 기록 지우고 돌아가기
              </button>
            )}
            {done && (
              <button
                className="primary"
                onClick={() => begin(undefined, (s.first + 1) % count)}
              >
                순서 바꿔 다시 하기
              </button>
            )}
            <dialog ref={log} className="mind-log">
              <h2>순위와 기록</h2>
              {scoreNames
                .map((v, i) => ({ v, i, score: s.scores[i] }))
                .sort((a, b) => b.score - a.score)
                .map(({ v, i, score }) => (
                  <p key={i}>
                    {v}
                    {tower
                      ? " 팀 · " +
                        s.team.filter((_, j) => j % 2 === i).join(", ")
                      : ""}{" "}
                    · {score}점
                  </p>
                ))}
              <hr />
              {s.log.map((note, i) => (
                <p key={i}>
                  {s.turn - i}. {note}
                </p>
              ))}
              <button className="primary" onClick={() => log.current?.close()}>
                게임으로 돌아가기
              </button>
            </dialog>
          </section>
        )}
      </div>
    </GameScreen>
  );
}
