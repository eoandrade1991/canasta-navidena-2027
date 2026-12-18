"use client";

import { useState } from "react";
import type { CatalogCombo } from "@/lib/catalog";
import type { SiteConfigData } from "@/lib/constants";
import type { PublicTestimonialsResponse } from "@/lib/testimonials";
import SnowfallEffect from "@/components/landing/SnowfallEffect";
import Navbar from "@/components/landing/Navbar";
import HeroSection from "@/components/landing/HeroSection";
import CombosCatalog from "@/components/landing/CombosCatalog";
import MeatCombosSection from "@/components/landing/MeatCombosSection";
import TestimonialsSection from "@/components/landing/TestimonialsSection";
import CorporateSection from "@/components/landing/CorporateSection";
import PaymentAndFooter from "@/components/landing/PaymentAndFooter";

interface LandingClientProps {
  basketCombos: CatalogCombo[];
  meatCombos: CatalogCombo[];
  siteConfig?: SiteConfigData;
  testimonialsData: PublicTestimonialsResponse;
}

export default function LandingClient({
  basketCombos,
  meatCombos,
  siteConfig,
  testimonialsData,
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
        <TestimonialsSection data={testimonialsData} />
        <CorporateSection siteConfig={siteConfig} />
      </main>
      <PaymentAndFooter siteConfig={siteConfig} />
    </div>
  );
}
