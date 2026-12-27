"use client";
import Image from "next/image";
import { useState } from "react";
import Link from "next/link";
import { games, Game, iconUrl, boards, isBoard } from "./catalog";
const groups: Record<string, Game[]> = {
  전체: Object.keys(games) as Game[],
  보드게임: ["voyage", ...boards],
  함께: ["finger", "roulette", "mission", "ladder", "pick", "dice"],
  스릴: ["reef", "bomb", "vault", "number"],
  순발력: ["catch", "reaction", "timer", "stop", "tap", "voice"],
  기억력: ["bridge", "memory", "slot", "russian"],
};
export default function Shelf() {
  const [tab, choose] = useState("전체");
  return (
    <>
      <div className="shelf-tabs" role="group" aria-label="게임 유형">
        {Object.keys(groups).map((key) => (
          <button
            key={key}
            onClick={() => choose(key)}
            aria-pressed={key === tab}
          >
            {key}
          </button>
        ))}
      </div>
      {tab === "보드게임" && (
        <p className="board-guide">
          별바다 항해단에서 섬을 개척하거나, 아래 다섯 퍼즐에서 한 수씩 번갈아
          두세요.
        </p>
      )}
      <div className="shelf">
        {groups[tab].map((id, i) => {
          const [name, rule, color] = games[id];
          return (
            <Link
              key={id}
              className={id === "voyage" ? "long-board" : undefined}
              prefetch={false}
              href={"/game/" + id}
              style={{ "--accent": color } as React.CSSProperties}
            >
              <Image
                unoptimized
                width={600}
                height={400}
                src={iconUrl(id)}
                loading={i < 9 ? "eager" : "lazy"}
                alt=""
              />
              <em>
                {id === "voyage"
                  ? "가족 전략 · 2~10명"
                  : isBoard(id)
                    ? "한 수 퍼즐"
                    : id === "finger" || id === "catch"
                      ? "추격자 4종"
                      : ["reef", "vault", "bridge"].includes(id)
                        ? "NEW"
                        : "3D"}
              </em>
              <h3>
                {name}
                <span>↗</span>
              </h3>
              <p>
                {id === "finger"
                  ? "뱀, 바퀴벌레, 개미, 돈벌레 중 하나를 골라 손가락을 올리세요."
                  : rule}
              </p>
            </Link>
          );
        })}
      </div>
    </>
  );
}
