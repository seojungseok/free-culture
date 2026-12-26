import GameScreen from "@/components/arcade/GameScreen";
import GameFoodBreak from "@/components/GameFoodBreak";
import type { Metadata } from "next";
import FingerRoulette from "@/components/FingerRoulette";

export const metadata: Metadata = {
  title: "손가락 추격전 — 뱀과 벌레를 피해 벌칙 정하기 (무료 벌칙 게임)",
  description:
    "다 같이 화면에 손가락을 올리면 선택한 동물이 손가락 사이를 돌아다니다 한 명을 콱! 물어요. 물린 사람이 독박! 기기가 지원하는 손가락 수만큼(아이패드 최대 11명) 함께 즐기는 긴장감 넘치는 무료 손가락 추격전.",
  keywords: [
    "손가락 추격전",
    "뱀 룰렛",
    "터치 룰렛",
    "손가락 게임",
    "벌칙 게임",
    "복불복",
    "모임 게임",
    "긴장감 게임",
  ],
  alternates: { canonical: "/game/finger" },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "손가락 추격전",
  applicationCategory: "GameApplication",
  operatingSystem: "Web",
  offers: { "@type": "Offer", price: "0", priceCurrency: "KRW" },
};

export default function FingerPage() {
  return (
    <GameScreen id="finger">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <GameFoodBreak>
        <FingerRoulette />
      </GameFoodBreak>
    </GameScreen>
  );
}
