"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  CalendarCheck2,
  Gift,
  ShieldCheck,
  ShoppingBasket,
  Sparkles,
  Truck,
  UserCheck,
} from "lucide-react";

const STEPS = [
  {
    step: "01",
    icon: ShoppingBasket,
    title: "Elige tu combo ideal",
    description:
      "Selecciona entre 5 canastas completas o nuestras 5 opciones de Solo Carnes. Puedes suscribirte a las canastas que desees.",
  },
  {
    step: "02",
    icon: CalendarCheck2,
    title: "Paga 11 cuotas cómodas",
    description:
      "Abona mes a mes de Enero a Noviembre 2027 sin intereses, con control visual en tu tablero personal y recibos digitales.",
  },
  {
    step: "03",
    icon: Gift,
    title: "Recibe tu canasta en Diciembre",
    description:
      "Al completar tus 11 mensualidades disfrutas una Navidad abundante con tu canasta completa lista para celebrar en diciembre.",
  },
];

export default function HeroSection() {
  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-[#0F3D2E] via-[#0C3125] to-[#09261C] text-[#FAF8F5]">
      {/* Top Promotional Free Transport Bar */}
      <div className="relative z-10 bg-gradient-to-r from-[#8E1622] via-[#C82333] to-[#8E1622] border-b border-[#D4AF37]/50">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-2 sm:py-2.5 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-center text-[11px] sm:text-sm leading-snug text-white">
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#0F3D2E] border border-[#D4AF37]/60 text-[#F3E5AB] text-[10px] font-extrabold uppercase tracking-[0.14em]">
            <Sparkles className="w-3 h-3 text-[#D4AF37]" />
            Promoción 2027
          </span>
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <Truck className="w-4 h-4 text-[#F3E5AB] shrink-0" />
            <span>
              ¡Transporte <strong className="text-[#F3E5AB]">100% GRATIS</strong>{" "}
              por cuenta de INEGO INDUSTRIAS! Sin fletes ni recargos ocultos en diciembre.
            </span>
          </span>
          <a
            href="#combos"
            className="inline-flex items-center gap-1 font-bold text-[#F3E5AB] hover:text-white underline underline-offset-4 transition"
          >
            Aprovechar beneficio
            <ArrowRight className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {/* Decorative subtle glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[780px] h-[360px] rounded-full bg-[#D4AF37]/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 right-0 w-[420px] h-[420px] rounded-full bg-[#C82333]/15 blur-3xl"
      />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-14 sm:pt-20 sm:pb-24">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55 }}
          className="text-center max-w-4xl mx-auto"
        >
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#D4AF37]/15 border border-[#D4AF37]/40 text-[#F3E5AB] text-[11px] sm:text-sm font-semibold mb-5 sm:mb-6">
            <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#D4AF37] shrink-0" />
            Campaña Oficial 2027 • Plan de Ahorro en 11 Mensualidades (Ene – Nov)
          </div>

          <h1 className="font-serif text-3xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.14] text-[#FAF8F5]">
            Asegura tu{" "}
            <span className="text-[#D4AF37]">Canasta Navideña 2027</span> con
            cuotas cómodas sin estrés
          </h1>

          <p className="mt-6 text-base sm:text-lg text-[#FAF8F5]/80 max-w-2xl mx-auto leading-relaxed">
            Planifica hoy la cena navideña de tu familia con{" "}
            <strong className="text-white">INEGO INDUSTRIAS</strong>. Elige tu
            combo desde <strong className="text-[#D4AF37]">USD $6.50 por mes</strong>,
            lleva el control transparente de tus 11 pagos en línea y recibe tus
            productos de marcas líderes en diciembre.
          </p>

          <div className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-4">
            <a
              href="#combos"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-[#C82333] hover:bg-[#a91c2a] text-white font-semibold text-base shadow-lg shadow-[#C82333]/30 transition"
            >
              Ver Combos 2027
              <ArrowRight className="w-4 h-4" />
            </a>

            <Link
              href="/login"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-white/10 hover:bg-white/15 border border-[#D4AF37]/50 text-[#FAF8F5] font-semibold text-base transition"
            >
              <UserCheck className="w-4 h-4 text-[#D4AF37]" />
              Ingresar a Mi Cuenta
            </Link>
          </div>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs sm:text-sm text-[#FAF8F5]/75">
            <span className="inline-flex items-center gap-1.5 text-[#F3E5AB] font-semibold">
              <Sparkles className="w-4 h-4 text-[#D4AF37]" />
              Sin Entrada Inicial — Cupos Limitados 2027
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#D4AF37]" />
              Contrato Digital y Recibos Oficiales
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#D4AF37]" />
              0% Intereses — Precio Fijo Todo el Año
            </span>
          </div>
        </motion.div>

        {/* 3-Step Flow */}
        <div className="mt-10 sm:mt-14 grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
          {STEPS.map((item, idx) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={item.step}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.15 + idx * 0.1 }}
                className="relative rounded-2xl bg-white/[0.06] border border-[#D4AF37]/25 p-5 sm:p-6 backdrop-blur-sm hover:border-[#D4AF37]/55 transition"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="w-11 h-11 rounded-xl bg-[#D4AF37]/20 border border-[#D4AF37]/40 flex items-center justify-center text-[#D4AF37]">
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="font-serif text-3xl font-bold text-[#D4AF37]/30">
                    {item.step}
                  </span>
                </div>
                <h2 className="font-serif text-xl font-bold text-white">
                  {item.title}
                </h2>
                <p className="mt-2 text-sm text-[#FAF8F5]/75 leading-relaxed">
                  {item.description}
                </p>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
