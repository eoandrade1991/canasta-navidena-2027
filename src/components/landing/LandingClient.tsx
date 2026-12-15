"use client";

import { useState } from "react";
import type { CatalogCombo } from "@/lib/catalog";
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
}

export default function LandingClient({
  basketCombos,
  meatCombos,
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
        <CorporateSection />
      </main>
      <PaymentAndFooter />
    </div>
  );
}
