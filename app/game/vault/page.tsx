import Arcade from "@/components/arcade/Arcade";
import { games } from "@/components/arcade/catalog";
export const metadata = {
  title: games.vault[0] + " | 3D 미니게임",
  description: games.vault[1],
  alternates: { canonical: "/game/vault" },
};
export default function Page() {
  return <Arcade id="vault" />;
}
