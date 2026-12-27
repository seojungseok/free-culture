import YutGame from "@/components/arcade/YutGame";
import { games } from "@/components/arcade/catalog";
const id = "yut";
export const metadata = {
  title: games[id][0] + " · 가족 보드게임",
  description: games[id][1],
  alternates: { canonical: "/game/" + id },
};
export default function Page() {
  return <YutGame />;
}
