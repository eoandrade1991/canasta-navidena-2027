"use client";

import { useState, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { FileCheck2, ShieldCheck, X, Loader2 } from "lucide-react";
import {
  ContractData,
  getStructuredContractSections,
} from "@/lib/contract";
import { DEFAULT_SITE_CONFIG } from "@/lib/constants";

interface ContractModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void> | void;
  contractData: ContractData;
  loading?: boolean;
  confirmLabel?: string;
}

export default function ContractModal({
  isOpen,
  onClose,
  onConfirm,
  contractData,
  loading = false,
  confirmLabel = "Confirmar Suscripción y Aceptar Contrato",
}: ContractModalProps) {
  const [accepted, setAccepted] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setAccepted(false);
    }
  }, [isOpen]);

  const sections = getStructuredContractSections(contractData);
  const cfg = contractData.siteConfig || DEFAULT_SITE_CONFIG;

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/65 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="contract-modal-title"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.2 }}
            className="relative w-full max-w-3xl max-h-[92dvh] sm:max-h-[90vh] flex flex-col rounded-2xl bg-[#FAF8F5] border border-[#D4AF37]/50 shadow-2xl overflow-hidden"
          >
            {/* Header */}
            <div className="bg-[#0F3D2E] text-[#FAF8F5] px-4 py-3 sm:px-6 sm:py-4 flex items-center justify-between gap-2 border-b-2 border-[#D4AF37]">
              <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-[#D4AF37]/20 border border-[#D4AF37]/50 flex items-center justify-center text-[#D4AF37] shrink-0">
                  <FileCheck2 className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] sm:text-[11px] uppercase tracking-[0.14em] sm:tracking-[0.18em] text-[#D4AF37] font-semibold truncate">
                    INEGO INDUSTRIAS • Campaña 2027
                  </p>
                  <h2
                    id="contract-modal-title"
                    className="font-serif text-base sm:text-xl font-bold leading-snug"
                  >
                    Contrato Digital de Plan de Ahorro (11 Mensualidades)
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                disabled={loading}
                aria-label="Cerrar contrato"
                className="p-2 rounded-lg text-[#FAF8F5]/80 hover:text-white hover:bg-white/10 transition shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Metadata summary bar */}
            <div className="bg-[#0F3D2E]/5 border-b border-[#0F3D2E]/10 px-4 py-2.5 sm:px-6 sm:py-3 grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs text-[#0F3D2E] break-words">
              <div>
                <span className="font-semibold block text-[#0F3D2E]/70">
                  Código de Suscripción
                </span>
                <span className="font-mono font-bold">
                  {contractData.codigoSuscripcion}
                </span>
              </div>
              <div>
                <span className="font-semibold block text-[#0F3D2E]/70">
                  Plan Seleccionado
                </span>
                <span className="font-bold">{contractData.nombreCombo}</span>
              </div>
              <div>
                <span className="font-semibold block text-[#0F3D2E]/70">
                  Cuota Mensual (11 meses)
                </span>
                <span className="font-bold text-[#C82333]">
                  USD ${contractData.valorMensual} por mes
                </span>
              </div>
            </div>

            {/* Scrollable contract body */}
            <div className="flex-1 min-h-0 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5 space-y-5 text-sm text-[#1F2933] leading-relaxed">
              <div className="text-center pb-3 border-b border-[#D4AF37]/30">
                <h3 className="font-serif text-base sm:text-lg font-bold text-[#0F3D2E]">
                  CONTRATO DIGITAL DE PLAN DE AHORRO Y COMPRAVENTA PROGRAMADA
                </h3>
                <p className="text-xs text-[#52606D] mt-1">
                  CAMPAÑA CANASTA NAVIDEÑA 2027 • Fecha y Hora:{" "}
                  {contractData.fechaAceptacion}
                </p>
              </div>

              {sections.map((section) => (
                <section key={section.heading} className="space-y-2">
                  <h4 className="font-bold text-xs sm:text-sm uppercase tracking-wide text-[#0F3D2E] border-l-3 border-[#D4AF37] pl-2.5">
                    {section.heading}
                  </h4>
                  {section.paragraphs.map((paragraph, idx) => (
                    <p key={idx} className="text-[#2C3531]">
                      {paragraph}
                    </p>
                  ))}
                  {section.bullets && section.bullets.length > 0 && (
                    <ul className="list-disc pl-6 space-y-1 text-[#2C3531]">
                      {section.bullets.map((bullet, idx) => (
                        <li key={idx}>{bullet}</li>
                      ))}
                    </ul>
                  )}
                </section>
              ))}

              {/* Pie de Firma Dual: Proveedor y Cliente */}
              <div className="pt-6 mt-4 border-t-2 border-[#0F3D2E]/20">
                <p className="text-[11px] uppercase tracking-widest text-center text-[#52606D] font-bold mb-4">
                  Firmas y Constancia de Aceptación Digital
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Firma Proveedor */}
                  <div className="rounded-xl bg-white border border-[#0F3D2E]/15 p-4 text-center flex flex-col justify-between">
                    <div className="pt-2 pb-2">
                      <p className="font-serif italic text-xl text-[#0F3D2E]">
                        {cfg.responsibleName}
                      </p>
                    </div>
                    <div className="border-t border-[#0F3D2E]/40 pt-2.5 space-y-0.5">
                      <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#C82333]">
                        EL PROVEEDOR
                      </p>
                      <p className="text-sm font-bold text-[#0F3D2E]">
                        {cfg.responsibleName}
                      </p>
                      <p className="text-xs text-[#52606D]">
                        Representante — INEGO INDUSTRIAS
                      </p>
                      <p className="text-[11px] text-[#52606D] break-words">
                        Tel: {cfg.phone} • {cfg.email}
                      </p>
                    </div>
                  </div>

                  {/* Firma Cliente */}
                  <div className="rounded-xl bg-white border border-[#0F3D2E]/15 p-4 text-center flex flex-col justify-between">
                    <div className="pt-2 pb-2">
                      <p className="font-serif italic text-xl text-[#0F3D2E]">
                        {contractData.nombreCliente}
                      </p>
                    </div>
                    <div className="border-t border-[#0F3D2E]/40 pt-2.5 space-y-0.5">
                      <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#C82333]">
                        EL CLIENTE
                      </p>
                      <p className="text-sm font-bold text-[#0F3D2E]">
                        {contractData.nombreCliente}
                      </p>
                      <p className="text-xs text-[#52606D]">
                        C.I.: {contractData.cedulaCliente} • Tel:{" "}
                        {contractData.telefonoCliente}
                      </p>
                      <p className="text-[11px] text-[#52606D] truncate">
                        {contractData.emailCliente}
                      </p>
                      <p className="text-[10px] font-semibold text-[#0F3D2E] pt-0.5">
                        Aceptación digital: {contractData.fechaAceptacion}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Mandatory acceptance footer */}
            <div className="bg-white border-t border-[#0F3D2E]/15 px-4 py-3.5 sm:px-6 sm:py-4 space-y-3.5 sm:space-y-4">
              <label className="flex items-start gap-3 cursor-pointer select-none p-3 rounded-xl bg-[#FAF8F5] border border-[#0F3D2E]/15 hover:border-[#D4AF37] transition">
                <input
                  type="checkbox"
                  checked={accepted}
                  onChange={(e) => setAccepted(e.target.checked)}
                  disabled={loading}
                  className="mt-0.5 h-5 w-5 shrink-0 rounded border-[#0F3D2E]/40 text-[#0F3D2E] focus:ring-[#D4AF37] accent-[#0F3D2E] cursor-pointer"
                />
                <span className="text-xs sm:text-sm text-[#1F2933] font-medium">
                  Acepto los términos del Contrato Digital de las 11 mensualidades
                  para la Campaña Canasta Navideña 2027 de INEGO INDUSTRIAS.
                </span>
              </label>

              <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="flex items-center gap-2 text-xs text-[#52606D]">
                  <ShieldCheck className="w-4 h-4 text-[#0F3D2E] shrink-0" />
                  <span>
                    Recibirás una copia oficial en tu correo y disponible en PDF.
                  </span>
                </div>

                <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={onClose}
                    disabled={loading}
                    className="w-full sm:w-auto px-4 py-2.5 rounded-xl border border-[#0F3D2E]/20 text-[#0F3D2E] text-sm font-semibold hover:bg-[#0F3D2E]/5 transition text-center"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={onConfirm}
                    disabled={!accepted || loading}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#C82333] hover:bg-[#a91c2a] disabled:opacity-45 disabled:cursor-not-allowed text-white text-sm font-semibold shadow-md transition"
                  >
                    {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                    {confirmLabel}
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
