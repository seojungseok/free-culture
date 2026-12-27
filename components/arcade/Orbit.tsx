import { useEffect, useRef, useState } from "react";
import { sfx } from "@/lib/sfx";
import { list, seat, colors, launch, polar, shot, type Disc } from "./table";
import { Piece, type SceneProps } from "./Gardens";

export default function Orbit({ s, active, onMove }: SceneProps) {
  const [angle, aim] = useState(0),
    [power, charge] = useState(52),
    [moving, setMoving] = useState(false);
  const field = useRef<SVGSVGElement>(null),
    firing = useRef(false);
  const tween = useRef<Animation[]>([]);
  const p = seat(s),
    r = s.rink;
  const preview = polar(180, 315, (1.25 + power * 0.04) * 65, angle);
  const discs: Disc[] = s.complete
    ? r.discs
    : [...r.discs, { ...launch, seat: p }];
  useEffect(
    () => () => {
      for (const a of tween.current) a.cancel();
    },
    [],
  );
  function shoot() {
    if (!active || firing.current) return;
    firing.current = true;
    const { frames, impacts } = shot(r, p, angle, power);
    const duration = matchMedia("(prefers-reduced-motion: reduce)").matches
      ? 80
      : frames.length * 16;
    setMoving(true);
    sfx.whoosh();
    const sliders = field.current!.querySelectorAll<SVGGElement>(".slider");
    tween.current = Array.from(sliders, (el, i) =>
      el.animate(
        frames.map((f) => ({
          transform: "translate(" + f[i].x + "px," + f[i].y + "px)",
        })),
        { duration, fill: "forwards" },
      ),
    );
    const lead = tween.current[p];
    let k = 0;
    function impactsAtFrame() {
      if (lead.playState !== "running") return;
      if (
        k < impacts.length &&
        Number(lead.currentTime) >= (duration * impacts[k]) / frames.length
      ) {
        sfx.clack();
        k++;
      }
      if (k < impacts.length) requestAnimationFrame(impactsAtFrame);
    }
    if (impacts.length) requestAnimationFrame(impactsAtFrame);
    lead.finished.then(
      () => {
        for (const a of tween.current) a.cancel();
        setMoving(false);
        onMove({ type: "launch", discs: frames.at(-1)! });
      },
      () => {},
    );
  }
  function target(e: React.PointerEvent<SVGSVGElement>) {
    if (moving || !active || !e.isPrimary) return;
    const b = e.currentTarget.getBoundingClientRect();
    const dx = ((e.clientX - b.left) * 360) / b.width - 180,
      dy = 315 - ((e.clientY - b.top) * 360) / b.height;
    aim(
      Math.round(
        Math.max(
          -68,
          Math.min(68, (Math.atan2(dx, Math.max(dy, 1)) * 180) / Math.PI),
        ),
      ),
    );
    charge(
      Math.max(
        5,
        Math.min(100, Math.round((Math.hypot(dx, dy) / 65 - 1.25) * 25)),
      ),
    );
  }
  return (
    <>
      <div className="ice-space">
        <svg
          ref={field}
          viewBox="0 0 360 360"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            target(e);
          }}
          onPointerMove={(e) => {
            if (e.buttons) target(e);
          }}
          aria-label="컬링장 · 목표를 짚어서 방향과 세기를 조정하세요"
        >
          <defs>
            <radialGradient id="nebula">
              <stop stopColor="#214998" />
              <stop offset=".55" stopColor="#261f61" />
              <stop offset="1" stopColor="#070d2e" />
            </radialGradient>
            <radialGradient id="planet" cx=".28" cy=".2" r=".8">
              <stop stopColor="#fff3ae" />
              <stop offset=".54" stopColor="#e68346" />
              <stop offset="1" stopColor="#732554" />
            </radialGradient>
          </defs>
          <rect width="360" height="360" fill="url(#nebula)" />
          {list(105).map((i) => (
            <circle
              key={i}
              cx={(i * 61) % 360}
              cy={(i * i + 17 * i + 9) % 360}
              r={0.45 + (i % 3) * 0.47}
              fill="#e2dfff"
              opacity={0.16 + (i % 5) * 0.15}
            />
          ))}
          <rect
            x="7"
            y="7"
            width="346"
            height="346"
            rx="20"
            stroke="#6b73fa"
            strokeWidth="6"
            fill="none"
          />
          <rect
            x="10"
            y="10"
            width="340"
            height="340"
            rx="18"
            stroke="#baf9ff"
            strokeWidth="2"
            fill="none"
          />
          <g transform={"translate(" + r.target.x + " " + r.target.y + ")"}>
            {[77, 48, 22].map((radius, k) => (
              <g key={k}>
                <circle
                  r={radius}
                  stroke={["#a488ff", "#51d3ff", "#fff4b7"][k]}
                  strokeWidth="2"
                  fill={["#6748ff75", "#108ce493", "#ffa01c"][k]}
                />
                <text x={radius - 14} y="5" fill="white" fontSize="17">
                  {k === 2 ? "" : k === 1 ? 4 : 2}
                </text>
              </g>
            ))}
            <circle
              r="86"
              fill="none"
              stroke="#acdcff"
              strokeDasharray="3 8"
              opacity=".6"
            />
            <Piece name="star" x={0} y={0} size={42} />
          </g>
          {r.rocks.map(({ x, y }, i) => (
            <g key={i}>
              <circle cx={x} cy={y} r="18" fill="url(#planet)" />
              <ellipse
                cx={x}
                cy={y}
                rx="25"
                ry="6"
                stroke="#ffd591"
                strokeWidth="3"
                transform={"rotate(-26 " + x + " " + y + ")"}
                fill="none"
              />
            </g>
          ))}
          {!moving && !s.complete && (
            <>
              <line
                x1="180"
                y1="315"
                x2={preview.x}
                y2={preview.y}
                strokeDasharray="3 8"
                strokeLinecap="round"
                stroke="#fbfed5"
                strokeWidth="4"
              />
              <circle
                cx={preview.x}
                cy={preview.y}
                r="13"
                stroke="white"
                strokeDasharray="4 3"
                strokeWidth="2"
                fill="#fff2"
              />
              <g transform={"rotate(" + angle + " 180 315)"}>
                <Piece name="ship" x={180} y={316} size={64} />
              </g>
            </>
          )}
          {discs.map((d) => (
            <g
              key={d.seat}
              className="slider"
              transform={"translate(" + d.x + " " + d.y + ")"}
            >
              <circle cy="3" r="14" fill="#0d0d1e" />
              <circle
                r="13"
                fill={colors[d.seat]}
                stroke="white"
                strokeWidth="2"
              />
              <text y="5.5" fontSize="16" fill="#131d43">
                {d.seat + 1}
              </text>
            </g>
          ))}
        </svg>
      </div>
      {active && (
        <div className="launch-pad">
          <label>
            방향
            <input
              type="range"
              min="-68"
              max="68"
              disabled={moving}
              value={angle}
              onChange={(e) => aim(+e.target.value)}
            />
          </label>
          <label>
            세기
            <input
              type="range"
              min="5"
              max="100"
              disabled={moving}
              value={power}
              onChange={(e) => charge(+e.target.value)}
            />
          </label>
          <button className="fire" disabled={moving} onClick={shoot}>
            {moving ? "활주 중" : "발사"}
          </button>
        </div>
      )}
    </>
  );
}
