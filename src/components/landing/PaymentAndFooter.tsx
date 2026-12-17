"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Check,
  Copy,
  Landmark,
  Mail,
  MessageCircle,
  Phone,
  Sparkles,
  UserCheck,
} from "lucide-react";
import {
  COMPANY_INFO,
  DEFAULT_SITE_CONFIG,
  type SiteConfigData,
  buildWhatsappUrl,
} from "@/lib/constants";

export default function PaymentAndFooter({
  siteConfig,
}: {
  siteConfig?: SiteConfigData;
}) {
  const cfg = siteConfig || DEFAULT_SITE_CONFIG;
  const [copiedAccount, setCopiedAccount] = useState<string | null>(null);

  function handleCopy(accountNumber: string) {
    navigator.clipboard.writeText(accountNumber);
    setCopiedAccount(accountNumber);
    setTimeout(() => setCopiedAccount(null), 2200);
  }

  const generalWhatsapp = buildWhatsappUrl(
    "Hola INEGO INDUSTRIAS, quisiera más información sobre la Campaña Canasta Navideña 2027.",
    cfg.whatsappUrl
  );

  return (
    <>
      {/* Payment & Contact Section */}
      <section id="pagos" className="py-14 sm:py-20 bg-[#FAF8F5]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#0F3D2E]/10 text-[#0F3D2E] text-xs font-bold uppercase tracking-wider">
              <Landmark className="w-3.5 h-3.5 text-[#D4AF37]" />
              Cuentas Oficiales Autorizadas
            </span>
            <h2 className="mt-3 font-serif text-3xl sm:text-4xl font-bold text-[#0F3D2E]">
              Datos Bancarios y Contacto Directo
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-[#52606D]">
              Realiza tus mensualidades por depósito o transferencia a nombre de{" "}
              <strong className="text-[#0F3D2E]">
                {cfg.responsibleName}
              </strong>{" "}
              y envía tu comprobante por WhatsApp para recibir tu recibo digital.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {cfg.bankAccounts.map((acc) => {
              const isCopied = copiedAccount === acc.accountNumber;
              return (
                <div
                  key={acc.bank}
                  className="rounded-2xl bg-white border border-[#0F3D2E]/15 p-6 shadow-sm hover:shadow-md hover:border-[#D4AF37]/70 transition"
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#C82333]">
                      {acc.accountType}
                    </span>
                    <Landmark className="w-5 h-5 text-[#D4AF37]" />
                  </div>
                  <h3 className="font-serif text-xl font-bold text-[#0F3D2E]">
                    {acc.bank}
                  </h3>
                  <p className="text-xs text-[#52606D] mt-1">
                    Titular: <strong>{acc.holder}</strong>
                  </p>

                  <div className="mt-4 flex items-center justify-between gap-2 p-3 rounded-xl bg-[#FAF8F5] border border-[#0F3D2E]/10">
                    <span className="font-mono text-base font-bold text-[#0F3D2E]">
                      #{acc.accountNumber}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy(acc.accountNumber)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0F3D2E] text-white text-xs font-semibold hover:bg-[#185A44] transition"
                    >
                      {isCopied ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#D4AF37]" />
                          Copiado
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          Copiar
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Direct Contact Card */}
          <div className="mt-10 rounded-2xl bg-white border border-[#D4AF37]/40 p-6 sm:p-8 flex flex-col md:flex-row md:items-center md:justify-between gap-6 shadow-sm">
            <div className="space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-widest text-[#C82333]">
                Atención al Cliente • {COMPANY_INFO.brandName}
              </p>
              <h3 className="font-serif text-2xl font-bold text-[#0F3D2E]">
                Responsable: {cfg.responsibleName}
              </h3>
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-1 text-sm text-[#52606D]">
                <span className="inline-flex items-center gap-2">
                  <Phone className="w-4 h-4 text-[#0F3D2E]" />
                  {cfg.phone}
                </span>
                <a
                  href={`mailto:${cfg.email}`}
                  className="inline-flex items-center gap-2 hover:text-[#0F3D2E] underline-offset-4 hover:underline break-all"
                >
                  <Mail className="w-4 h-4 text-[#0F3D2E] shrink-0" />
                  {cfg.email}
                </a>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row flex-wrap gap-3 w-full md:w-auto">
              <a
                href={generalWhatsapp}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-[#082414] font-bold text-sm shadow-sm transition"
              >
                <MessageCircle className="w-4 h-4" />
                Escribir por WhatsApp
              </a>
              <Link
                href="/login"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#0F3D2E] hover:bg-[#185A44] text-white font-semibold text-sm transition"
              >
                <UserCheck className="w-4 h-4 text-[#D4AF37]" />
                Ir a Mi Cuenta
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#09261C] text-[#FAF8F5]/80 border-t border-[#D4AF37]/30 pt-10 pb-24 sm:py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-center sm:text-left">
          <div className="flex flex-wrap items-center justify-center gap-2">
            <Sparkles className="w-4 h-4 text-[#D4AF37]" />
            <span className="font-serif text-sm font-bold text-white">
              {COMPANY_INFO.brandName}
            </span>
            <span>• Campaña {COMPANY_INFO.campaignName}</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
            <a href="#combos" className="hover:text-[#D4AF37] transition">
              Combos
            </a>
            <a href="#solo-carnes" className="hover:text-[#D4AF37] transition">
              Solo Carnes
            </a>
            <a href="#empresas" className="hover:text-[#D4AF37] transition">
              Empresas
            </a>
            <Link href="/login" className="hover:text-[#D4AF37] transition">
              Portal Cliente
            </Link>
          </div>
          <p className="text-[#FAF8F5]/60">
            © {COMPANY_INFO.campaignYear} INEGO INDUSTRIAS. Todos los derechos
            reservados.
          </p>
        </div>
      </footer>

      {/* Floating WhatsApp Button */}
      <a
        href={generalWhatsapp}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Contactar por WhatsApp"
        className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2.5 px-4 py-3 rounded-full bg-[#25D366] hover:bg-[#1ebe5d] text-[#082414] font-bold text-sm shadow-xl hover:scale-105 transition"
      >
        <MessageCircle className="w-5 h-5" />
        <span className="hidden sm:inline">WhatsApp {cfg.phone}</span>
      </a>
    </>
  );
}
