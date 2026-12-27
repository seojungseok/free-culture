"use client";
import Image from "next/image";
import { useState } from "react";
import Link from "next/link";
import { games, Game, iconUrl, boards, isBoard } from "./catalog";
const minds: Game[] = ["spires", "sleuth", "floe"];
const tags: Partial<Record<Game, string>> = {
  spires: "탑으로 땅따먹기",
  sleuth: "단서 세 개로 추리",
  floe: "세 수 앞 경로 설계",
  yut: "업기와 잡기",
  gates: "길 막기 대결",
  voyage: "섬 개척과 협상",
  bloom: "울타리 땅따먹기",
  orbit: "밀어내기 대결",
  orchard: "눈치와 작전",
  relic: "갈림길 탐험",
  beacon: "함께 빛 잇기",
};
const groups: Record<string, Game[]> = {
  전체: Object.keys(games) as Game[],
  두뇌게임: [...minds, "gates", "bloom", "beacon"],
  보드게임: [...minds, "yut", "gates", "voyage", ...boards],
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
      {(tab === "전체" || tab === "보드게임" || tab === "두뇌게임") && (
        <section className="club" aria-label="가족 보드게임">
          <h3>
            {tab === "두뇌게임" ? "두뇌게임" : "가족 보드게임"}{" "}
            <small>2~10명 · 한 기기로 함께</small>
          </h3>
          <div className="club-floor">
            {(tab === "두뇌게임" ? groups.두뇌게임 : groups.보드게임).map(
              (id) => (
                <Link
                  key={id}
                  href={"/game/" + id}
                  prefetch={false}
                  style={{ "--accent": games[id][2] } as React.CSSProperties}
                >
                  <Image
                    unoptimized
                    src={iconUrl(id)}
                    alt=""
                    width={600}
                    height={400}
                    loading="eager"
                  />
                  <b>{games[id][0]}</b>
                  <small>{tags[id]}</small>
                </Link>
              ),
            )}
          </div>
        </section>
      )}
      <div className="shelf">
        {groups[tab]
          .filter(
            (id) =>
              !minds.includes(id) &&
              id !== "gates" &&
              id !== "yut" &&
              id !== "voyage" &&
              !isBoard(id),
          )
          .map((id, i) => {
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
                  {id === "finger" || id === "catch"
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
