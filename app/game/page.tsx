import { games } from "@/components/arcade/catalog";
import Shelf from "@/components/arcade/Shelf";
import CategoryHeader from "@/components/CategoryHeader";
import type { Metadata } from "next";

import GameShare from "@/components/GameShare";

const total = Object.keys(games).length;
export const metadata: Metadata = {
  title: "가족 보드게임과 모임 미니게임 " + total + "종",
  description:
    "한 기기로 항구를 키우는 가족 보드게임 별바다 항해단과 짧게 즐기는 퍼즐 5종, 3D 미니게임. 설치 없이 다 같이 가벼운 미션을 정해요.",
  keywords: [
    "가족 보드게임",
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
    title: "가족 보드게임과 모임 미니게임",
    description: "친구, 가족과 함께하는 보드게임과 미니게임",
    type: "website",
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "가족 보드게임과 모임 미니게임",
  applicationCategory: "GameApplication",
  operatingSystem: "Web",
  offers: { "@type": "Offer", price: "0", priceCurrency: "KRW" },
  description:
    "한 기기에서 가족과 함께 보드게임과 미니게임을 즐기고 가벼운 미션을 맡을 한 명을 정해요.",
};

import "@/components/arcade/arcade.css";
export default function GameHub() {
  return (
    <>
      <CategoryHeader
        category="game"
        description="한 기기로 함께 즐겨요. 길게 즐길 땐 별바다 항해단, 짧은 한 판은 모임 게임에서 골라 보세요."
      />
      <div className="lobby">
        <div>
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
          />
          <header>
            <h2>
              모임 게임 <span>{total}</span>
            </h2>
            <GameShare
              label="공유하기"
              text={"다 같이 즐기는 가족 보드게임과 미니게임 " + total + "종"}
            />
          </header>
          <Shelf />
        </div>
      </div>
    </>
  );
}
