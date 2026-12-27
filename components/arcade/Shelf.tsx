"use client";
import Image from "next/image";
import { useState } from "react";
import Link from "next/link";
import { games, Game, iconUrl, boards, isBoard } from "./catalog";
const groups: Record<string, Game[]> = {
  전체: Object.keys(games) as Game[],
  보드게임: [...boards],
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
      <div className="shelf">
        {groups[tab].map((id, i) => {
          const [name, rule, color] = games[id];
          return (
            <Link
              key={id}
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
                {isBoard(id)
                  ? "보드게임"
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
