import { trips } from "./packing";
import { Game } from "./catalog";
import { spinTime, wheelAngle } from "./round";

const palette = [
  "#ff818e",
  "#69e8db",
  "#ffd064",
  "#93afff",
  "#eb9aff",
  "#82e2a2",
  "#ff9c6d",
  "#8ee6ff",
  "#e1ea8c",
  "#cfafff",
];
const places = ["126509", "987810", "2611140", "264512"];
export function Dial({
  names,
  selected,
  spinning,
  round,
}: {
  names: string[];
  selected: number;
  spinning: boolean;
  round: number;
}) {
  const n = names.length,
    arc = 360 / n;
  const angle = selected < 0 ? 0 : wheelAngle(selected, n);
  return (
    <div className="disc-shell" key={round}>
      <div className="disc-arrow" />
      <div
        className={"disc" + (spinning ? " rolling" : "")}
        style={
          {
            "--end": angle + "deg",
            "--time": spinTime + "ms",
            background:
              "conic-gradient(from " +
              -arc / 2 +
              "deg," +
              names
                .map(
                  (_, i) =>
                    palette[i] + " " + arc * i + "deg " + arc * (i + 1) + "deg",
                )
                .join(",") +
              ")",
          } as React.CSSProperties
        }
      >
        {names.map((name, i) => (
          <div
            key={i}
            className="spoke"
            style={{ transform: "rotate(" + arc * i + "deg)" }}
          >
            <b
              style={
                {
                  fontSize:
                    "" +
                    Math.min(
                      7,
                      (n > 6 ? 15 : 21) / Math.max(2, Math.min(4, name.length)),
                    ) +
                    "cqmin",
                  "--turn": -arc * i + "deg",
                } as React.CSSProperties
              }
            >
              {name.length > 4 ? (
                <>
                  {name.slice(0, 4)}
                  <br />
                  {name.slice(4, 8)}
                  {name.length > 8 ? "…" : ""}
                </>
              ) : (
                name
              )}
            </b>
          </div>
        ))}
        <div className="disc-pin" />
      </div>
    </div>
  );
}
type BoardProps = {
  id: Game;
  phase: string;
  used: number[];
  seq: number[];
  step: number;
  value: number;
  open: number[];
  count: number;
  secret: number;
  trip: number;
  act: (i: number) => void;
};
export function PlayBoard({
  id,
  phase,
  used,
  seq,
  step,
  value,
  open,
  count,
  secret,
  trip,
  act,
}: BoardProps) {
  const play = phase === "play",
    show = phase === "show",
    done = phase === "done";
  if (id === "russian" && trip >= 0) {
    const { title, items } = trips[trip];
    const list = show ? seq : items.map((_, i) => i);
    return (
      <div className="pack-board">
        <b>
          {title} ·{" "}
          {show ? "챙길 짐 6개" : done ? "마지막 짐 목록" : "짐을 담으세요"}
        </b>
        <div className={"pack-grid" + (show ? " preview-kit" : "")}>
          {list.map((i) => {
            const [icon, name] = items[i].split(" ");
            const chosen = used.includes(i);
            return (
              <button
                key={i}
                disabled={!play || (!chosen && used.length === 6)}
                aria-pressed={chosen}
                onClick={() => act(i)}
              >
                <span aria-hidden>{icon}</span>
                {name}
              </button>
            );
          })}
        </div>
      </div>
    );
  }
  if (id === "pick" || id === "slot") {
    const photo = id === "slot";
    const size = photo ? 8 : count;
    return (
      <div
        className={"choices deck " + (photo ? "photos" : "tickets")}
        style={{
          gridTemplateColumns:
            "repeat(" +
            (photo ? 4 : size <= 3 ? size : Math.ceil(size / 2)) +
            ",minmax(0,1fr))",
        }}
      >
        {Array.from({ length: size }, (_, i) => {
          const shown = used.includes(i) || open.includes(i),
            bad = !photo && shown && secret === i;
          return (
            <button
              key={i}
              aria-label={
                i +
                1 +
                (photo ? "번 사진" : "번 카드") +
                (shown
                  ? photo
                    ? " · 사진 " + (seq[i] + 1)
                    : bad
                      ? " · 폭탄"
                      : " · 통과"
                  : "")
              }
              disabled={!play || shown}
              className={
                (shown ? "turned " : "") +
                (bad ? "danger " : "") +
                (photo && used.includes(i) ? "paired" : "")
              }
              onClick={() => act(i)}
            >
              <span>{i + 1}</span>
              <span
                style={
                  shown && photo
                    ? {
                        backgroundImage:
                          "url(/winter-photos/" +
                          places[seq[i]] +
                          "-20261106.webp)",
                      }
                    : {}
                }
              >
                {photo || !shown ? null : bad ? "펑!" : "통과"}
              </span>
            </button>
          );
        })}
      </div>
    );
  }
  if (id === "bridge")
    return (
      <div className="ice-scene">
        <div className="ice-route">
          {seq.map((k, i) => (
            <div key={i}>
              {[0, 1].map((j) => {
                const landed = i < used.length && k === j,
                  lit = show && step === i && j === value;
                return (
                  <i
                    key={j}
                    className={
                      landed
                        ? "landed"
                        : lit
                          ? "lit"
                          : play && i === used.length
                            ? "ahead"
                            : ""
                    }
                  >
                    {lit || landed ? i + 1 : ""}
                  </i>
                );
              })}
            </div>
          ))}
        </div>
        <div className="choices ice-keys">
          {["왼쪽", "오른쪽"].map((l, i) => (
            <button
              key={l}
              disabled={!play}
              className={show && value === i ? "lit" : ""}
              onClick={() => act(i)}
            >
              {l}
            </button>
          ))}
        </div>
      </div>
    );
  return (
    <div className={"choices pads " + (done ? "finished" : "")}>
      {palette.slice(0, 4).map((color, i) => (
        <button
          key={i}
          disabled={!play}
          className={show && value === i ? "lit" : ""}
          style={{ "--pad": color } as React.CSSProperties}
          onClick={() => act(i)}
        >
          {i + 1}
        </button>
      ))}
    </div>
  );
}
