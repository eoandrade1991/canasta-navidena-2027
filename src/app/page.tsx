import { getActiveCombos } from "@/lib/catalog";
import LandingClient from "@/components/landing/LandingClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const allCombos = await getActiveCombos();
  const basketCombos = allCombos.filter((c) => c.category === "CANASTA");
  const meatCombos = allCombos.filter((c) => c.category === "CARNES");

  return (
    <LandingClient basketCombos={basketCombos} meatCombos={meatCombos} />
  );
}
