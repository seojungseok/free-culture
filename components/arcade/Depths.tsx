import { useState } from "react";
import { Piece, type SceneProps } from "./Gardens";
import { list, seat, track, polar, slots, reach } from "./table";

export function Mine({ s, onMove, active }: SceneProps) {
  const m = s.mine;
  const path = [
    180,
    ...list(5).map((i) =>
      m.route[i] === undefined ? 180 : m.route[i] === 1 ? 258 : 102,
    ),
  ];
  const pos = path[m.depth],
    level = 42 + 43 * m.depth;
  return (
    <div className="mine">
      <svg viewBox="0 0 360 360" aria-hidden>
        <defs>
          <radialGradient id="pit">
            <stop stopColor="#471e2c" />
            <stop offset="1" stopColor="#150f24" />
          </radialGradient>
          <radialGradient id="lantern">
            <stop stopColor="#ffc85e" stopOpacity=".68" />
            <stop offset="1" stopColor="#ffad2e" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="steel" x2="0" y2="1">
            <stop stopColor="#cbd9ec" />
            <stop offset=".25" stopColor="#8187a0" />
            <stop offset="1" stopColor="#39405c" />
          </linearGradient>
        </defs>
        <rect width="360" height="360" fill="url(#pit)" />
        {list(7).map((i) => (
          <g key={i} transform={"translate(0 " + (i * 53 - 18) + ")"}>
            <path
              d="M0 0h60L43 20 68 55H0 M360 0h-65l26 27-34 30h73"
              fill={i % 2 ? "#543038" : "#673d3b"}
              stroke="#2e1926"
              strokeWidth="3"
            />
            <path d="M5 3h51L39 16H13 M354 6h-50l17 16h31" fill="#96503d" />
            <Piece
              name="gem"
              x={i % 2 ? 24 : 339}
              y={33}
              size={21 + (i % 3) * 7}
            />
          </g>
        ))}
        <path
          d="M52 271L101 193 70 146 116 103 83 75 180 23 279 75 243 104 296 148 260 193 310 271"
          stroke="#291720"
          strokeWidth="34"
          fill="none"
        />
        {list(5).map((i) => {
          const y = 42 + i * 43,
            x = path[i];
          return (
            <g key={i} opacity={i > m.depth ? 0.32 : 1}>
              {[102, 258].map((end, j) => {
                const used = i < m.depth && m.route[i] === j;
                if (i < m.depth && !used) return null;
                return (
                  <g key={j}>
                    <path
                      d={"M" + x + " " + y + "L" + end + " " + (y + 43)}
                      stroke="#653425"
                      strokeWidth="22"
                      strokeDasharray="6 5"
                    />
                    <path
                      d={"M" + x + " " + y + "L" + end + " " + (y + 43)}
                      stroke={used ? "#ffc45a" : "#a79592"}
                      strokeWidth="13"
                    />
                    <path
                      d={"M" + x + " " + y + "L" + end + " " + (y + 43)}
                      stroke="#311f2b"
                      strokeWidth="7"
                    />
                    <circle
                      cx={end}
                      cy={y + 43}
                      r="8"
                      fill="#ffc468"
                      stroke="#5d3c31"
                      strokeWidth="4"
                    />
                    {i === m.depth && (
                      <Piece
                        name="gem"
                        x={end}
                        y={y + 42}
                        size={m.vein === j ? 40 : 29}
                      />
                    )}
                  </g>
                );
              })}
              <text x="180" y={y + 49} fill="#ffca80" fontSize="15">
                {i + 1}층
              </text>
            </g>
          );
        })}
        <g
          style={{ transform: "translate(" + pos + "px," + level + "px)" }}
          className="cart"
        >
          <circle r="73" fill="url(#lantern)" />
          {list(Math.min(m.depth + 1, 4)).map((i) => (
            <Piece
              key={i}
              name="gem"
              x={(i - Math.min(m.depth, 3) / 2) * 12}
              y={-18 - (i % 2) * 6}
              size={25}
            />
          ))}
          <path
            d="M-29 -17H29L21 8H-21Z"
            fill="url(#steel)"
            stroke="#141329"
            strokeWidth="3"
          />
          <path
            d="M-31 -17H31"
            stroke="#ffdb79"
            strokeWidth="6"
            strokeLinecap="round"
          />
          {[-15, 15].map((x) => (
            <circle
              key={x}
              cx={x}
              cy="10"
              r="6"
              fill="#291f32"
              stroke="#c2c9e5"
              strokeWidth="3"
            />
          ))}
          <text y="2" fill="white" fontSize="16">
            {m.bag}
          </text>
        </g>
        <text x="66" y="24" fill="#ffe6a2" fontSize="16">
          광차 {m.bag}개
        </text>
        <text
          x="297"
          y="24"
          fill={m.rope ? "#91ffce" : "#ffcbad"}
          fontSize="15"
        >
          {m.rope ? "안전줄 보유" : "안전줄 없음"}
        </text>
      </svg>
      {active &&
        [0, 1].map((i) => {
          const t = track(m, i);
          return (
            <button
              className={"fork fork-" + i}
              key={i}
              onClick={() => onMove({ type: "tunnel", index: i })}
            >
              {i ? "급경사" : "완만한 길"} +{t.yield}
              <small>낙석 {t.risk}%</small>
            </button>
          );
        })}
      {active && m.bag > 0 && (
        <button
          className="return-shaft"
          onClick={() => onMove({ type: "surface" })}
        >
          귀환
          <br />
          {m.bag}점
        </button>
      )}
    </div>
  );
}
export const wheelNames = ["안쪽", "가운데", "바깥"];
export function Beacon({ s, active, onMove }: SceneProps) {
  const l = s.lens;
  const [direction, setDir] = useState(1);
  const angle = l.target * 30,
    boat = polar(180, 180, 151, angle);
  const lit = reach(l.rot, l.target);
  const radii = [59, 94, 129];
  return (
    <div className="lens">
      <svg viewBox="0 0 360 360" aria-hidden>
        <defs>
          <radialGradient id="lagoon">
            <stop stopColor="#56e2d7" />
            <stop offset=".48" stopColor="#156789" />
            <stop offset="1" stopColor="#071d47" />
          </radialGradient>
          <linearGradient id="ray" x2="0" y2="1">
            <stop stopColor="#fff8a9" stopOpacity=".5" />
            <stop offset="1" stopColor="#fffcde" />
          </linearGradient>
        </defs>
        <circle
          cx="180"
          cy="180"
          r="170"
          fill="url(#lagoon)"
          stroke="#447899"
          strokeWidth="3"
        />
        {list(84).map((i) => (
          <path
            key={i}
            d={
              "M" + ((i * 73) % 350) + " " + ((i * 23) % 350) + "q4 -4 8 0t8 0"
            }
            stroke="#8fdff638"
            strokeWidth="1.6"
            fill="none"
          />
        ))}
        {list(12).map((i) => (
          <g key={i} transform={"rotate(" + i * 30 + " 180 180)"}>
            <line
              x1="180"
              y1="14"
              x2="180"
              y2="146"
              stroke="#94eaff83"
              strokeDasharray="3 5"
              strokeWidth="1.5"
            />
            <path d="M175 13H185L180 20Z" fill="#86cde1" />
          </g>
        ))}
        <g transform={"rotate(" + angle + " 180 180)"}>
          <path
            d="M180 30L180 180"
            stroke="#ff9a4b"
            strokeWidth="4"
            strokeDasharray="5 5"
          />
          <path
            d={
              "M174 180L159 " +
              (lit === 3 ? 26 : 180 - radii[lit]) +
              "H201L186 180Z"
            }
            fill="url(#ray)"
          />
        </g>
        {radii.map((r, i) => {
          const lock = slots(l.rot[i]).includes(l.target);
          return (
            <g
              key={i}
              className="wheel"
              style={{ transform: "rotate(" + l.rot[i] * 30 + "deg)" }}
            >
              {list(12)
                .filter((j) => ![0, 3, 8].includes(j))
                .map((j) => {
                  const len = 2 * Math.PI * r;
                  return (
                    <g
                      key={j}
                      transform={"rotate(" + (j * 30 - 104) + " 180 180)"}
                    >
                      <circle
                        cx="180"
                        cy="180"
                        r={r}
                        stroke="#0c1d3d"
                        strokeWidth="24"
                        strokeDasharray={(len * 28) / 360 + " " + len}
                        fill="none"
                      />
                      <circle
                        cx="180"
                        cy="180"
                        r={r}
                        stroke={
                          lock
                            ? "#259e91"
                            : ["#bd6d3f", "#475cbb", "#2e76a8"][i]
                        }
                        strokeWidth="18"
                        strokeDasharray={(len * 28) / 360 + " " + len}
                        fill="none"
                      />
                      <circle
                        cx="180"
                        cy="180"
                        r={r + 6}
                        stroke={lock ? "#a9ffbc" : "#ffdc93"}
                        strokeWidth="3"
                        strokeDasharray={(len * 27) / 360 + " " + len}
                        fill="none"
                      />
                    </g>
                  );
                })}
              {[0, 3, 8].map((j) => (
                <g key={j} transform={"rotate(" + j * 30 + " 180 180)"}>
                  <path
                    d={"M172 " + (179 - r) + "h16"}
                    stroke="#baffed"
                    strokeWidth="6"
                    strokeLinecap="round"
                  />
                </g>
              ))}
            </g>
          );
        })}
        <circle
          cx="180"
          cy="180"
          r="37"
          fill="#13405a"
          stroke="#f3ce75"
          strokeWidth="4"
        />
        <Piece name="tower" x={180} y={178} size={72} />
        <circle
          cx={boat.x}
          cy={boat.y}
          r="23"
          stroke="#ffdf6a"
          strokeWidth="3"
          fill="#18477b"
        />
        <Piece name="sailboat" {...boat} size={49} />
        <text x="40" y="24" fill="#c6fffd" fontSize="15">
          {l.rescued}척 구조
        </text>
        <text x="313" y="24" fill="#ffecad" fontSize="15">
          남은 수 {l.left}
        </text>
      </svg>
      {active && (
        <div className="rudder">
          <button
            onClick={() => setDir(-direction)}
            aria-label="회전 방향 바꾸기"
          >
            {direction > 0 ? "↻ 시계" : "↺ 반대"}
          </button>
          {wheelNames.map((n, i) => (
            <button
              className="turn-wheel"
              key={i}
              disabled={slots(l.rot[i]).includes(l.target)}
              onClick={() => onMove({ type: "wheel", index: i, direction })}
            >
              {slots(l.rot[i]).includes(l.target)
                ? "✓ "
                : direction > 0
                  ? "↻ "
                  : "↺ "}
              {n}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
