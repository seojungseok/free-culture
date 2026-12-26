import Arcade from "@/components/arcade/Arcade";
import { games } from "@/components/arcade/catalog";
export const metadata = {
  title: games.bridge[0] + " | 3D 미니게임",
  description: games.bridge[1],
  alternates: { canonical: "/game/bridge" },
};
export default function Page() {
  return <Arcade id="bridge" />;
}
