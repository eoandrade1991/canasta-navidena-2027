"use client";

import { useState } from "react";
import type { CatalogCombo } from "@/lib/catalog";
import type { SiteConfigData } from "@/lib/constants";
import SnowfallEffect from "@/components/landing/SnowfallEffect";
import Navbar from "@/components/landing/Navbar";
import HeroSection from "@/components/landing/HeroSection";
import CombosCatalog from "@/components/landing/CombosCatalog";
import MeatCombosSection from "@/components/landing/MeatCombosSection";
import CorporateSection from "@/components/landing/CorporateSection";
import PaymentAndFooter from "@/components/landing/PaymentAndFooter";

interface LandingClientProps {
  basketCombos: CatalogCombo[];
  meatCombos: CatalogCombo[];
  siteConfig?: SiteConfigData;
}

export default function LandingClient({
  basketCombos,
  meatCombos,
  siteConfig,
}: LandingClientProps) {
  const [snowEnabled, setSnowEnabled] = useState(true);

  return (
    <div className="min-h-screen flex flex-col">
      <SnowfallEffect enabled={snowEnabled} />
      <Navbar
        snowEnabled={snowEnabled}
        onToggleSnow={() => setSnowEnabled((prev) => !prev)}
      />
      <main className="flex-1">
        <HeroSection />
        <CombosCatalog combos={basketCombos} />
        <MeatCombosSection combos={meatCombos} />
        <CorporateSection siteConfig={siteConfig} />
      </main>
      <PaymentAndFooter siteConfig={siteConfig} />
    </div>
  );
}
