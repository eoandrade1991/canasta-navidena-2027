"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  Check,
  ChevronDown,
  ChevronUp,
  Crown,
  ListChecks,
  Package,
  Sparkles,
  X,
} from "lucide-react";
import type { CatalogCombo } from "@/lib/catalog";

interface CombosCatalogProps {
  combos: CatalogCombo[];
}

export default function CombosCatalog({ combos }: CombosCatalogProps) {
  const [expandedCode, setExpandedCode] = useState<string | null>(null);
  const [modalCombo, setModalCombo] = useState<CatalogCombo | null>(null);

  return (
    <section id="combos" className="py-14 sm:py-20 bg-[#FAF8F5]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-10 sm:mb-14">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#0F3D2E]/10 text-[#0F3D2E] text-xs font-bold uppercase tracking-wider">
            <Package className="w-3.5 h-3.5 text-[#C82333]" />
            Catálogo Oficial 2027 • 11 Mensualidades (Enero a Noviembre)
          </span>
          <h2 className="mt-3 font-serif text-3xl sm:text-4xl font-bold text-[#0F3D2E]">
            Elige tu Canasta Navideña Completa
          </h2>
          <p className="mt-3 text-sm sm:text-base text-[#52606D]">
            Todos los combos incluyen nuestra{" "}
            <strong className="text-[#0F3D2E]">lista base de 24 productos</strong>{" "}
            de marcas reconocidas, más la proteína navideña de tu elección.
          </p>
        </div>

        {/* Hosting-plan-inspired comparative cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7 items-start">
          {combos.map((combo, index) => {
            const isExpanded = expandedCode === combo.code;
            const previewItems = combo.items.slice(0, 5);

            return (
              <motion.article
                key={combo.code}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.35, delay: index * 0.05 }}
                className={`relative rounded-2xl flex flex-col overflow-hidden transition-all duration-200 ${
                  combo.isPopular
                    ? "bg-[#0F3D2E] text-[#FAF8F5] border-2 border-[#D4AF37] shadow-2xl shadow-[#0F3D2E]/20 lg:-translate-y-2"
                    : "bg-white text-[#1A2421] border border-[#0F3D2E]/15 shadow-md hover:shadow-xl hover:border-[#D4AF37]/70"
                }`}
              >
                {combo.isPopular && (
                  <div className="bg-gradient-to-r from-[#D4AF37] via-[#F3E5AB] to-[#D4AF37] text-[#0F3D2E] text-center py-1.5 text-xs font-extrabold uppercase tracking-[0.16em] flex items-center justify-center gap-1.5">
                    <Crown className="w-3.5 h-3.5" />
                    Más Popular • Mejor Relación Valor
                  </div>
                )}

                <div className="p-5 sm:p-7 flex-1 flex flex-col">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span
                        className={`text-[11px] font-bold uppercase tracking-widest ${
                          combo.isPopular ? "text-[#D4AF37]" : "text-[#C82333]"
                        }`}
                      >
                        {combo.items.length} productos en total
                      </span>
                      <h3
                        className={`mt-1 font-serif text-xl sm:text-2xl font-bold ${
                          combo.isPopular ? "text-white" : "text-[#0F3D2E]"
                        }`}
                      >
                        {combo.name}
                      </h3>
                    </div>
                  </div>

                  {/* Highlighted Protein Pill */}
                  <div
                    className={`mt-4 rounded-xl p-3.5 border ${
                      combo.isPopular
                        ? "bg-white/10 border-[#D4AF37]/40"
                        : "bg-[#FAF8F5] border-[#D4AF37]/40"
                    }`}
                  >
                    <p
                      className={`text-[11px] uppercase tracking-wider font-bold flex items-center gap-1.5 ${
                        combo.isPopular ? "text-[#D4AF37]" : "text-[#0F3D2E]/70"
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5 text-[#D4AF37]" />
                      Proteína Principal Incluida
                    </p>
                    <p
                      className={`mt-1 font-bold text-sm sm:text-base ${
                        combo.isPopular ? "text-white" : "text-[#0F3D2E]"
                      }`}
                    >
                      {combo.proteinHighlight}
                    </p>
                  </div>

                  {/* Price */}
                  <div className="mt-5 pb-5 border-b border-current/10">
                    <div className="flex items-baseline gap-1.5">
                      <span
                        className={`text-sm font-semibold ${
                          combo.isPopular ? "text-[#F3E5AB]" : "text-[#52606D]"
                        }`}
                      >
                        USD
                      </span>
                      <span
                        className={`text-4xl font-extrabold tracking-tight ${
                          combo.isPopular ? "text-[#D4AF37]" : "text-[#0F3D2E]"
                        }`}
                      >
                        ${combo.monthlyPrice.toFixed(2)}
                      </span>
                      <span
                        className={`text-sm font-medium ${
                          combo.isPopular ? "text-[#FAF8F5]/80" : "text-[#52606D]"
                        }`}
                      >
                        por mes
                      </span>
                    </div>
                    <p
                      className={`mt-1 text-xs ${
                        combo.isPopular ? "text-[#FAF8F5]/75" : "text-[#52606D]"
                      }`}
                    >
                      11 cuotas de Enero a Noviembre
                    </p>
                  </div>

                  {/* Product preview + expandable list */}
                  <div className="mt-5 flex-1">
                    <p
                      className={`text-xs font-bold uppercase tracking-wider mb-3 ${
                        combo.isPopular ? "text-[#D4AF37]" : "text-[#0F3D2E]"
                      }`}
                    >
                      Incluye 24 productos base + proteína:
                    </p>
                    <ul className="space-y-2 text-sm">
                      {(isExpanded ? combo.items : previewItems).map(
                        (item, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <Check
                              className={`w-4 h-4 mt-0.5 shrink-0 ${
                                combo.isPopular
                                  ? "text-[#D4AF37]"
                                  : "text-[#0F3D2E]"
                              }`}
                            />
                            <span
                              className={
                                combo.isPopular
                                  ? "text-[#FAF8F5]/90"
                                  : "text-[#2C3531]"
                              }
                            >
                              {item}
                            </span>
                          </li>
                        )
                      )}
                    </ul>

                    <div className="mt-4 flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedCode(isExpanded ? null : combo.code)
                        }
                        className={`inline-flex items-center gap-1 text-xs font-bold underline-offset-4 hover:underline ${
                          combo.isPopular ? "text-[#F3E5AB]" : "text-[#0F3D2E]"
                        }`}
                      >
                        {isExpanded ? (
                          <>
                            Ocultar lista <ChevronUp className="w-3.5 h-3.5" />
                          </>
                        ) : (
                          <>
                            Ver los {combo.items.length} productos{" "}
                            <ChevronDown className="w-3.5 h-3.5" />
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => setModalCombo(combo)}
                        className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg border transition ${
                          combo.isPopular
                            ? "border-[#D4AF37]/40 text-[#FAF8F5] hover:bg-white/10"
                            : "border-[#0F3D2E]/20 text-[#0F3D2E] hover:bg-[#0F3D2E]/5"
                        }`}
                      >
                        <ListChecks className="w-3.5 h-3.5" />
                        Ver detalle completo
                      </button>
                    </div>
                  </div>

                  {/* CTA */}
                  <div className="mt-6 pt-4">
                    <Link
                      href={`/register?combo=${encodeURIComponent(combo.code)}`}
                      className={`w-full inline-flex items-center justify-center py-3 px-4 rounded-xl font-semibold text-sm transition shadow-md ${
                        combo.isPopular
                          ? "bg-[#C82333] hover:bg-[#a91c2a] text-white"
                          : "bg-[#0F3D2E] hover:bg-[#185A44] text-[#FAF8F5]"
                      }`}
                    >
                      Elegir {combo.name.split("—")[0].trim()}
                    </Link>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>

      {/* Full Product List Modal */}
      <AnimatePresence>
        {modalCombo && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-black/65 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="w-full max-w-2xl max-h-[92dvh] sm:max-h-[85vh] flex flex-col rounded-2xl bg-[#FAF8F5] border border-[#D4AF37]/50 shadow-2xl overflow-hidden"
            >
              <div className="bg-[#0F3D2E] text-white px-4 py-3.5 sm:px-6 sm:py-4 flex items-center justify-between gap-2 border-b-2 border-[#D4AF37]">
                <div className="min-w-0">
                  <p className="text-[11px] sm:text-xs uppercase tracking-widest text-[#D4AF37] font-bold">
                    Lista Completa ({modalCombo.items.length} productos)
                  </p>
                  <h3 className="font-serif text-lg sm:text-xl font-bold truncate">
                    {modalCombo.name}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setModalCombo(null)}
                  className="p-2 rounded-lg text-white/80 hover:text-white hover:bg-white/10 shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-4 sm:p-6 min-h-0 overflow-y-auto">
                <div className="mb-4 p-3.5 rounded-xl bg-[#0F3D2E]/5 border border-[#D4AF37]/40 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <div>
                    <span className="text-xs text-[#52606D] block">
                      Proteína Destacada
                    </span>
                    <strong className="text-sm text-[#0F3D2E]">
                      {modalCombo.proteinHighlight}
                    </strong>
                  </div>
                  <div className="sm:text-right">
                    <span className="text-xs text-[#52606D] block">
                      Plan 11 Mensualidades
                    </span>
                    <strong className="text-base text-[#C82333]">
                      USD ${modalCombo.monthlyPrice.toFixed(2)} por mes
                    </strong>
                  </div>
                </div>

                <ol className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm text-[#1A2421]">
                  {modalCombo.items.map((item, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2.5 p-2.5 rounded-xl bg-white border border-[#0F3D2E]/10"
                    >
                      <span className="w-6 h-6 shrink-0 rounded-full bg-[#0F3D2E] text-[#D4AF37] text-xs font-bold flex items-center justify-center">
                        {idx + 1}
                      </span>
                      <span className="leading-snug">{item}</span>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="bg-white border-t border-[#0F3D2E]/10 px-4 py-3.5 sm:px-6 sm:py-4 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 sm:gap-3">
                <button
                  type="button"
                  onClick={() => setModalCombo(null)}
                  className="w-full sm:w-auto px-4 py-2.5 sm:py-2 rounded-xl border border-[#0F3D2E]/20 text-sm font-semibold text-[#0F3D2E] hover:bg-[#0F3D2E]/5 text-center"
                >
                  Cerrar
                </button>
                <Link
                  href={`/register?combo=${encodeURIComponent(modalCombo.code)}`}
                  className="w-full sm:w-auto px-5 py-2.5 sm:py-2 rounded-xl bg-[#C82333] hover:bg-[#a91c2a] text-white text-sm font-semibold shadow-md text-center"
                >
                  Suscribirme a este Combo
                </Link>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
}
