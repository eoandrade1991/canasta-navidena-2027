import { getActiveCombos } from "@/lib/catalog";
import { getSiteConfig } from "@/lib/site-config";
import { getPublicTestimonials } from "@/lib/testimonials";
import LandingClient from "@/components/landing/LandingClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [allCombos, siteConfig, testimonialsData] = await Promise.all([
    getActiveCombos(),
    getSiteConfig(),
    getPublicTestimonials(),
  ]);
  const basketCombos = allCombos.filter((c) => c.category === "CANASTA");
  const meatCombos = allCombos.filter((c) => c.category === "CARNES");

  return (
    <LandingClient
      basketCombos={basketCombos}
      meatCombos={meatCombos}
      siteConfig={siteConfig}
      testimonialsData={testimonialsData}
    />
  );
}
