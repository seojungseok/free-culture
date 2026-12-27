import VoyageGame from "@/components/arcade/VoyageGame";
import { games } from "@/components/arcade/catalog";
const id = "voyage";
export const metadata = {
  title: games[id][0] + " · 가족 보드게임",
  description: games[id][1],
  alternates: { canonical: "/game/" + id },
};
export default function Page() {
  return <VoyageGame />;
}
