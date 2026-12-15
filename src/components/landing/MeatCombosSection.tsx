"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Award, CheckCircle2, Flame, Sparkles } from "lucide-react";
import type { CatalogCombo } from "@/lib/catalog";
import { MEAT_COMBO_INCLUDED_ITEMS } from "@/lib/constants";

interface MeatCombosSectionProps {
  combos: CatalogCombo[];
}

export default function MeatCombosSection({ combos }: MeatCombosSectionProps) {
  const [filter, setFilter] = useState<"ALL" | "CHANCHO" | "PAVO">("ALL");

  const filtered = combos.filter((c) => {
    if (filter === "ALL") return true;
    const text = `${c.name} ${c.proteinHighlight}`.toLowerCase();
    return filter === "CHANCHO" ? text.includes("chancho") : text.includes("pavo");
  });

  return (
    <section
      id="solo-carnes"
      className="py-14 sm:py-20 bg-gradient-to-b from-white to-[#FAF8F5] border-t border-[#0F3D2E]/10"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6 mb-10">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#C82333]/10 text-[#C82333] text-xs font-bold uppercase tracking-wider">
              <Flame className="w-3.5 h-3.5" />
              Combo #5 • Solo Carnes (Diferentes Pesos)
            </span>
            <h2 className="mt-3 font-serif text-3xl sm:text-4xl font-bold text-[#0F3D2E]">
              ¿Prefieres solo Chancho o Pavo?
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-[#52606D]">
              Elige el peso ideal para tu cena navideña en{" "}
              <strong className="text-[#0F3D2E]">11 cuotas desde $6.50 por mes</strong>.
              Todas las opciones del Combo #5 incluyen gratis los 3 complementos
              esenciales para hornear.
            </p>
          </div>

          {/* Filter pills */}
          <div className="w-full sm:w-auto grid grid-cols-3 sm:inline-flex p-1 rounded-xl bg-[#0F3D2E]/5 border border-[#0F3D2E]/10 self-start">
            {(
              [
                { id: "ALL", label: "Todas (5)" },
                { id: "CHANCHO", label: "Chancho" },
                { id: "PAVO", label: "Pavo" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-3 sm:px-4 py-2.5 sm:py-2 rounded-lg text-xs sm:text-sm font-semibold text-center transition ${
                  filter === tab.id
                    ? "bg-[#0F3D2E] text-white shadow-sm"
                    : "text-[#0F3D2E]/80 hover:text-[#0F3D2E]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Included extras banner */}
        <div className="mb-8 rounded-2xl bg-[#0F3D2E] text-[#FAF8F5] p-5 border border-[#D4AF37]/40 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#D4AF37]/20 flex items-center justify-center text-[#D4AF37] shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-[#D4AF37] font-bold">
                Incluido en todas las opciones del Combo #5
              </p>
              <p className="text-sm text-[#FAF8F5]/90">
                Cada carne viene lista para preparar con:
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            {MEAT_COMBO_INCLUDED_ITEMS.map((item) => (
              <span
                key={item}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 border border-[#D4AF37]/30 text-xs font-semibold text-[#FAF8F5]"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-[#D4AF37]" />
                {item}
              </span>
            ))}
          </div>
        </div>

        {/* Interactive cards grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 sm:gap-5">
          {filtered.map((combo, idx) => {
            return (
              <motion.div
                key={combo.code}
                layout
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.3, delay: idx * 0.04 }}
                className={`rounded-2xl p-5 flex flex-col justify-between border transition-all ${
                  combo.isPopular
                    ? "bg-[#FFFDF7] border-2 border-[#D4AF37] shadow-lg"
                    : "bg-white border-[#0F3D2E]/15 shadow-sm hover:shadow-md hover:border-[#D4AF37]/70"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#0F3D2E]/10 text-[#0F3D2E]">
                      11 pagos
                    </span>
                    {combo.isPopular && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#C82333]">
                        <Award className="w-3.5 h-3.5" /> Favorita
                      </span>
                    )}
                  </div>

                  <h3 className="font-serif text-lg font-bold text-[#0F3D2E] leading-snug">
                    {combo.proteinHighlight}
                  </h3>

                  <div className="mt-4 pt-4 border-t border-[#0F3D2E]/10">
                    <div className="flex items-baseline gap-1">
                      <span className="text-3xl font-extrabold text-[#C82333]">
                        ${combo.monthlyPrice.toFixed(2)}
                      </span>
                      <span className="text-xs text-[#52606D] font-medium">
                        por mes
                      </span>
                    </div>
                    <p className="text-[11px] text-[#52606D] mt-1">
                      11 cuotas de Enero a Noviembre
                    </p>
                  </div>
                </div>

                <Link
                  href={`/register?combo=${encodeURIComponent(combo.code)}`}
                  className="mt-5 w-full inline-flex items-center justify-center py-2.5 px-3 rounded-xl bg-[#0F3D2E] hover:bg-[#185A44] text-white text-xs font-semibold transition"
                >
                  Reservar esta opción
                </Link>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
