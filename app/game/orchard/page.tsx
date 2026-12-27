import BoardGame from "@/components/arcade/BoardGame";
import { games } from "@/components/arcade/catalog";
const id = "orchard";
export const metadata = {
  title: games[id][0] + " · 가족 보드게임",
  description: games[id][1],
  alternates: { canonical: "/game/" + id },
};
export default function Page() {
  return <BoardGame id={id} />;
}
