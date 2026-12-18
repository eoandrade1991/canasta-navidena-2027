"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, Snowflake, Sparkles, User, X } from "lucide-react";

interface NavbarProps {
  snowEnabled: boolean;
  onToggleSnow: () => void;
}

const NAV_LINKS = [
  { href: "#combos", label: "Combos 2027" },
  { href: "#solo-carnes", label: "Solo Carnes" },
  { href: "#entregas", label: "Entregas" },
  { href: "#empresas", label: "Empresas (+10)" },
  { href: "#pagos", label: "Cuentas y Pagos" },
];

export default function Navbar({ snowEnabled, onToggleSnow }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 bg-[#0F3D2E]/95 backdrop-blur-md border-b border-[#D4AF37]/30 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between gap-2 sm:gap-4">
        {/* Brand */}
        <Link href="/" className="flex items-center gap-2.5 sm:gap-3 group min-w-0">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-[#D4AF37] to-[#b08d22] flex items-center justify-center text-[#0F3D2E] shadow-md group-hover:scale-105 transition shrink-0">
            <Sparkles className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <div className="min-w-0">
            <span className="block font-serif text-sm sm:text-lg font-bold text-[#FAF8F5] leading-tight truncate">
              INEGO INDUSTRIAS
            </span>
            <span className="block text-[10px] sm:text-[11px] uppercase tracking-[0.12em] sm:tracking-[0.2em] text-[#D4AF37] font-semibold truncate">
              Canasta Navideña 2027
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-7">
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-sm font-medium text-[#FAF8F5]/85 hover:text-[#D4AF37] transition"
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Actions */}
        <div className="hidden md:flex items-center gap-3">
          <button
            type="button"
            onClick={onToggleSnow}
            title={snowEnabled ? "Desactivar efecto nieve" : "Activar efecto nieve"}
            className={`p-2 rounded-xl border transition ${
              snowEnabled
                ? "border-[#D4AF37]/60 bg-[#D4AF37]/15 text-[#D4AF37]"
                : "border-white/15 text-white/60 hover:text-white"
            }`}
          >
            <Snowflake className="w-4 h-4" />
          </button>

          <Link
            href="/login"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#D4AF37]/50 text-[#FAF8F5] hover:bg-white/10 text-sm font-semibold transition"
          >
            <User className="w-4 h-4 text-[#D4AF37]" />
            Mi Cuenta
          </Link>

          <Link
            href="/register"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#C82333] hover:bg-[#a91c2a] text-white text-sm font-semibold shadow-md transition"
          >
            Comenzar Plan
          </Link>
        </div>

        {/* Mobile menu button */}
        <div className="flex md:hidden items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onToggleSnow}
            aria-label="Alternar nieve"
            className={`min-h-[44px] min-w-[44px] inline-flex items-center justify-center p-2 rounded-lg border ${
              snowEnabled
                ? "border-[#D4AF37]/60 text-[#D4AF37]"
                : "border-white/20 text-white/70"
            }`}
          >
            <Snowflake className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Abrir menú"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center p-2 rounded-lg text-[#FAF8F5] hover:bg-white/10"
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden bg-[#09261C] border-t border-[#D4AF37]/20 px-4 py-4 space-y-2">
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className="flex items-center min-h-[44px] py-2 text-sm font-medium text-[#FAF8F5]/90 hover:text-[#D4AF37]"
            >
              {item.label}
            </a>
          ))}
          <div className="pt-3 border-t border-white/10 flex flex-col gap-2.5">
            <Link
              href="/login"
              onClick={() => setMobileOpen(false)}
              className="w-full min-h-[44px] inline-flex items-center justify-center py-2.5 rounded-xl border border-[#D4AF37]/50 text-[#FAF8F5] text-sm font-semibold"
            >
              Mi Cuenta
            </Link>
            <Link
              href="/register"
              onClick={() => setMobileOpen(false)}
              className="w-full min-h-[44px] inline-flex items-center justify-center py-2.5 rounded-xl bg-[#C82333] text-white text-sm font-semibold"
            >
              Comenzar Plan 2027
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
