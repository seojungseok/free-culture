import Image from "next/image";
import CategoryHeader from "@/components/CategoryHeader";
import type { Metadata } from "next";
import Link from "next/link";
import GameShare from "@/components/GameShare";

export const metadata: Metadata = {
  title:
    "모임 벌칙 게임 — 돌림판·사다리·상어의 이빨·비밀 번호 찾기·빙하 건너기 등 21종 (무료)",
  description:
    "친구·가족 모임에서 벌칙 정할 때! 한 기기에서 즐기는 무료 3D 모임 벌칙 게임 21종 — 돌림판·사다리·주사위·폭탄·미션돌림판·손가락·반응속도·짝 맞추기·풍선·타이머·바스톱·배낭 기억하기·연타·데시벨·숫자폭탄·기억력순서·뱀잡기. 설치 없이 바로.",
  keywords: [
    "모임 벌칙 게임",
    "벌칙게임",
    "돌림판 돌리기",
    "사다리타기",
    "배낭 기억하기",
    "연타 게임",
    "데시벨 게임",
    "목소리 크기 게임",
    "주사위 게임",
    "폭탄 돌리기",
    "사진 짝 맞추기",
    "타이밍 게임",
    "타이머 게임",
    "멈추기 게임",
    "모임 게임",
    "회식 벌칙",
  ],
  alternates: { canonical: "/game" },
  openGraph: {
    title: "모임 벌칙 게임 — 돌림판·사다리로 벌칙 정하기",
    description: "이름만 입력하면 끝! 무료 벌칙 뽑기 게임",
    type: "website",
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "모임 벌칙 게임 (돌림판·사다리타기)",
  applicationCategory: "GameApplication",
  operatingSystem: "Web",
  offers: { "@type": "Offer", price: "0", priceCurrency: "KRW" },
  description:
    "이름을 입력하고 돌림판이나 사다리로 벌칙 당첨자를 뽑는 무료 온라인 게임.",
};

import { games, Game } from "@/components/arcade/catalog";
import "@/components/arcade/arcade.css";
export default function GameHub() {
  return (
    <>
      <CategoryHeader
        category="game"
        description="한 기기로 함께하는 3D 미니게임. 친구들과 한 판 하고 가벼운 벌칙을 맡을 한 명을 정하세요."
      />
      <div className="lobby">
        <div>
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
          />
          <header>
            <h2>
              모임 게임 <span>21</span>
            </h2>
            <GameShare
              label="공유하기"
              text="오늘 누가 걸릴까? 3D 모임 게임 21종"
            />
          </header>
          <div className="shelf">
            {(Object.keys(games) as Game[]).map((id, i) => {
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
                    src={"/arcade/" + id + ".webp"}
                    loading={i < 4 ? "eager" : "lazy"}
                    alt=""
                  />
                  <em>
                    {i === 0 || id === "catch"
                      ? "추격자 4종"
                      : i < 4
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
        </div>
      </div>
    </>
  );
}
