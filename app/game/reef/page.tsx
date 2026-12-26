import Arcade from "@/components/arcade/Arcade";
import { games } from "@/components/arcade/catalog";
export const metadata = {
  title: games.reef[0] + " | 3D 미니게임",
  description: games.reef[1],
  alternates: { canonical: "/game/reef" },
};
export default function Page() {
  return <Arcade id="reef" />;
}
