import { useState } from "react";
import {
  beds,
  edges,
  flowers,
  colors,
  fruitNames,
  fruitIds,
  list,
  seat,
  type Match,
  type Action,
} from "./table";

export type SceneProps = {
  s: Match;
  onMove: (a: Action) => void;
  active: boolean;
};
export function Piece({
  name,
  x,
  y,
  size,
}: {
  name: string;
  x: number;
  y: number;
  size: number;
}) {
  return (
    <image
      href={"/arcade/piece-" + name + ".webp"}
      x={x - size / 2}
      y={y - size / 2}
      width={size}
      height={size}
      className="sculpt"
    />
  );
}
export function Garden({ s, onMove, active }: SceneProps) {
  const g = s.garden;
  return (
    <div className="garden-bed">
      <svg viewBox="0 0 360 360" aria-hidden>
        <defs>
          <radialGradient id="soil">
            <stop stopColor="#a76a35" />
            <stop offset="1" stopColor="#57311d" />
          </radialGradient>
          <linearGradient id="grass" x2="0" y2="1">
            <stop stopColor="#99d84b" />
            <stop offset=".65" stopColor="#429641" />
            <stop offset="1" stopColor="#0b553e" />
          </linearGradient>
        </defs>
        {list(66).map((i) => (
          <ellipse
            key={i}
            cx={(i * 43) % 360}
            cy={(i * 71) % 360}
            rx={2 + (i % 4)}
            ry="2"
            fill="#9deb6b"
            opacity=".33"
            transform={
              "rotate(" +
              (i % 5) * 36 +
              " " +
              ((i * 43) % 360) +
              " " +
              ((i * 71) % 360) +
              ")"
            }
          />
        ))}
        {beds.map((b, i) => (
          <g key={i}>
            <polygon
              points={b.vertices.map((v) => v.x + "," + v.y).join(" ")}
              transform="translate(0 7)"
              fill="#193925"
              stroke="#072d22"
              strokeWidth="11"
              strokeLinejoin="round"
            />
            <polygon
              points={b.vertices.map((v) => v.x + "," + v.y).join(" ")}
              fill={g.owner[i] < 0 ? "url(#soil)" : "url(#grass)"}
              stroke={g.owner[i] < 0 ? "#3c7b34" : colors[g.owner[i]]}
              strokeWidth="10"
              strokeLinejoin="round"
            />
            <g key={g.owner[i]} className="bud">
              <Piece
                name={flowers[g.prizes[i] % 3]}
                x={b.x}
                y={b.y - 10}
                size={g.owner[i] < 0 ? 49 : 60}
              />
              <rect
                x={b.x - 19}
                y={b.y + 9}
                width="38"
                height="23"
                rx="11.5"
                fill={colors[g.owner[i]] || "#301917"}
              />
              <text
                x={b.x}
                y={b.y + 26}
                fontSize="16"
                fill={g.owner[i] < 0 ? "#fff6ae" : "#142235"}
              >
                {g.owner[i] < 0 ? "+" + g.prizes[i] : g.owner[i] + 1 + "번"}
              </text>
            </g>
          </g>
        ))}
        {edges.map(({ a, b }, i) => (
          <g key={i} strokeLinecap="round">
            <line
              x1={a.x}
              y1={a.y + 4}
              x2={b.x}
              y2={b.y + 4}
              stroke="#371908"
              strokeWidth="11"
            />
            <line
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              stroke={
                g.fence[i] === -1 ? "#68bb4c" : colors[g.fence[i]] || "#eaa24f"
              }
              strokeWidth="9"
            />
            <line
              x1={a.x}
              y1={a.y - 2}
              x2={b.x}
              y2={b.y - 2}
              stroke={g.fence[i] === -1 ? "#d9ff99" : "#fff6c592"}
              strokeWidth="2.8"
              strokeDasharray={g.fence[i] === -1 ? "4 6" : ""}
            />
          </g>
        ))}
        {edges.map(({ a }, i) => (
          <g key={i}>
            <circle cx={a.x} cy={a.y} r="7" fill="#643912" />
            <circle
              cx={a.x}
              cy={a.y - 3}
              r="6"
              fill="#ffce72"
              stroke="#93502a"
            />
            <circle cx={a.x} cy={a.y - 3} r="2.7" fill="#b26520" />
          </g>
        ))}
        <text x="41" y="25" fontSize="15" fill="#f2ffd4">
          정원 {g.season}
        </text>
        <text x="310" y="343" fontSize="16" fill="#f2ffd4">
          남은 수 {g.left}
        </text>
      </svg>
      {edges.map(
        ({ a, b }, i) =>
          g.fence[i] === -1 && (
            <button
              type="button"
              key={i}
              disabled={!active}
              className="rail"
              style={{
                left: (a.x + b.x) / 7.2 + "%",
                top: (a.y + b.y) / 7.2 + "%",
              }}
              aria-label={i + 1 + "번 울타리 놓기"}
              onClick={() => onMove({ type: "fence", index: i })}
            >
              +
            </button>
          ),
      )}
    </div>
  );
}
const trees = [
  [78, 184],
  [135, 77],
  [253, 116],
  [256, 242],
];
export function Orchard({ s, active, onMove }: SceneProps) {
  const o = s.orchard;
  const reveal = s.complete && seat(s) === s.n - 1;
  const [choice, select] = useState(-1);
  return (
    <div className="grove">
      <svg viewBox="0 0 360 360" aria-hidden>
        <defs>
          <linearGradient id="sky" x2="0" y2="1">
            <stop stopColor="#42baf5" />
            <stop offset=".65" stopColor="#ffeeaf" />
            <stop offset="1" stopColor="#ffce78" />
          </linearGradient>
          <radialGradient id="leaves" cx=".42" cy=".18" r=".77">
            <stop stopColor="#c0ed4c" />
            <stop offset=".6" stopColor="#51ac31" />
            <stop offset="1" stopColor="#145f38" />
          </radialGradient>
          <linearGradient id="bark">
            <stop stopColor="#582c18" />
            <stop offset=".5" stopColor="#bc7033" />
            <stop offset="1" stopColor="#693615" />
          </linearGradient>
        </defs>
        <rect width="360" height="360" fill="url(#sky)" />
        <circle cx="304" cy="48" r="33" fill="#fff3aa" />
        <circle cx="304" cy="48" r="47" fill="#fff3aa50" />
        <path
          d="M0 122Q17 76 33 82T100 130H0 M232 60Q254 35 290 49T360 52V67H232"
          fill="#fff9e3"
          opacity=".7"
        />
        <path d="M0 209Q65 166 193 222T360 180V360H0" fill="#5daa5d" />
        <path d="M0 261Q111 181 360 264V360H0" fill="#94d145" />
        <path d="M0 325Q172 238 360 317V360H0" fill="#38893e" />
        {list(44).map((i) => (
          <circle
            key={i}
            cx={(i * 71) % 360}
            cy={250 + ((i * 37) % 110)}
            r={1 + (i % 3)}
            fill={i % 2 ? "#ffcd55" : "#fffdd0"}
          />
        ))}
        <ellipse cx="166" cy="304" rx="113" ry="21" fill="#0d532862" />
        <path
          d="M121 302 Q179 265 138 143 L148 85 Q183 182 196 206 L252 139 Q238 196 199 235 Q191 272 223 304 Q174 289 121 302"
          fill="url(#bark)"
          stroke="#5a3b1a"
          strokeWidth="4"
        />
        <path
          d="M178 251Q112 235 87 186 M175 280L255 244"
          stroke="#814725"
          strokeWidth="20"
          fill="none"
        />
        {trees.map(([x, y], i) => (
          <g key={i}>
            <ellipse cx={x} cy={y + 7} rx={65} ry={53} fill="#0d452f" />
            {list(8).map((k) => (
              <circle
                key={k}
                cx={x + Math.sin(k * 0.785) * 41}
                cy={y + Math.cos(k * 0.785) * 35}
                r={27 + (k % 3) * 4}
                fill="url(#leaves)"
              />
            ))}
            <circle cx={x} cy={y - 5} r="47" fill="url(#leaves)" />
            {list(3).map((k) => (
              <Piece
                key={k}
                name={fruitIds[i]}
                x={x + (k - 1) * 30}
                y={y - (k === 1 ? 13 : 2)}
                size={k === 1 ? 70 : 41}
              />
            ))}
            <rect
              x={x - 47}
              y={y + 12}
              rx="12"
              width="94"
              height="30"
              fill={o.weather === i ? "#ffda63" : "#442112"}
              stroke="#ffdf90"
              strokeWidth="2"
            />
            <text
              x={x}
              y={y + 33}
              fontSize="17"
              fill={o.weather === i ? "#4a210c" : "#fffcdb"}
            >
              {fruitNames[i]} {o.crop[i] + (o.weather === i ? 3 : 0)}
            </text>
            {reveal &&
              o.votes.map(
                (v, j) =>
                  v === i && (
                    <g key={j} className="bud">
                      <circle
                        cx={x + ((j % 5) - 2) * 24}
                        cy={y - 35 + Math.floor(j / 5) * 26}
                        r="12"
                        fill={colors[j]}
                        stroke="#282238"
                      />
                      <text
                        x={x + ((j % 5) - 2) * 24}
                        y={y - 30 + Math.floor(j / 5) * 26}
                        fontSize="15"
                        fill="#15132a"
                      >
                        {j + 1}
                      </text>
                    </g>
                  ),
              )}
          </g>
        ))}
      </svg>
      {active &&
        trees.map(([x, y], i) => (
          <button
            key={i}
            type="button"
            className="fruit"
            aria-label={fruitNames[i] + " 고르기"}
            aria-pressed={choice === i}
            style={{ left: x / 3.6 + "%", top: y / 3.6 + "%" }}
            onClick={() => select(i)}
          />
        ))}
      {active && (
        <button
          className="basket"
          disabled={choice < 0}
          onClick={() => onMove({ type: "fruit", index: choice })}
        >
          {choice < 0 ? "과일을 골라요" : fruitNames[choice] + " 선택 확정"}
        </button>
      )}
    </div>
  );
}
