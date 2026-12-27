import Arcade from '@/components/arcade/Arcade'
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "뱀 잡기 — 도망치는 뱀 잡기 벌칙 게임 (무료)",
  description:
    "입력한 순서대로 한 사람씩 준비한 뒤 10초 동안 움직이는 뱀의 머리를 잡으세요. 가장 적게 잡은 한 명이 미션을 맡는 무료 3D 모임 게임입니다.",
  keywords: ["뱀 잡기", "순발력 게임", "반응 게임", "조준 게임", "벌칙 게임", "복불복", "모임 게임", "회식 벌칙"],
  alternates: { canonical: "/game/catch" },
};

const jsonLd = {
  "@context": "https://schema.org", "@type": "WebApplication", name: "뱀 잡기",
  applicationCategory: "GameApplication", operatingSystem: "Web",
  offers: { "@type": "Offer", price: "0", priceCurrency: "KRW" },
};

export default function GamePage() {
  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    <Arcade id="catch" />
  </>;
}
