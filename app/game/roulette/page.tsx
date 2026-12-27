import { games } from "@/components/arcade/catalog";
import Arcade from "@/components/arcade/Arcade";

const id = "roulette";
export const metadata = {
  title: games[id][0] + " · 모임 미니게임",
  description: games[id][1] + " 휴대폰 하나로 2~10명이 즐기는 무료 가족 게임입니다.",
  alternates: { canonical: "/game/" + id },
};

export default function GamePage() {
  return <Arcade id={id} />;
}
