"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  FileText,
  Landmark,
  LogOut,
  MessageCircle,
  PlusCircle,
  Shield,
  ShoppingBasket,
  Sparkles,
  X,
} from "lucide-react";
import type { CatalogCombo } from "@/lib/catalog";
import {
  BANK_ACCOUNTS,
  COMPANY_INFO,
  buildWhatsappUrl,
} from "@/lib/constants";
import { formatDateTimeEcuador } from "@/lib/contract";
import ContractModal from "@/components/ContractModal";

export interface DashboardInstallment {
  id: string;
  monthNumber: number;
  monthName: string;
  dueDate: string;
  amount: number;
  status: "PENDIENTE" | "PAGADO" | "ATRASADO";
  paidAt: string | null;
  paymentMethod: string | null;
  referenceNumber: string | null;
  receiptCode: string | null;
}

export interface DashboardSubscription {
  id: string;
  contractCode: string;
  year: number;
  status: "ACTIVA" | "COMPLETADA" | "CANCELADA";
  contractAcceptedAt: string;
  combo: {
    id: string;
    code: string;
    name: string;
    proteinHighlight: string;
    monthlyPrice: number;
    totalMonths: number;
    category: "CANASTA" | "CARNES";
  };
  installments: DashboardInstallment[];
}

export interface DashboardUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  cedula: string;
  address: string;
  role: "CLIENTE" | "ADMIN";
}

interface DashboardClientProps {
  user: DashboardUser;
  initialSubscriptions: DashboardSubscription[];
  combos: CatalogCombo[];
  dueDayOfMonth: number;
}

export default function DashboardClient({
  user,
  initialSubscriptions,
  combos,
  dueDayOfMonth,
}: DashboardClientProps) {
  const router = useRouter();
  const [subscriptions, setSubscriptions] =
    useState<DashboardSubscription[]>(initialSubscriptions);

  // Modals
  const [bankModalOpen, setBankModalOpen] = useState(false);
  const [addComboModalOpen, setAddComboModalOpen] = useState(false);
  const [selectedComboCode, setSelectedComboCode] = useState(
    combos.find((c) => c.isPopular)?.code || combos[0]?.code || ""
  );
  const [contractModalOpen, setContractModalOpen] = useState(false);
  const [creatingSub, setCreatingSub] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedAccount, setCopiedAccount] = useState<string | null>(null);

  const selectedCombo =
    combos.find((c) => c.code === selectedComboCode) || combos[0];

  // Global stats across all user's subscriptions
  const totalSubscriptions = subscriptions.length;
  const allInstallments = subscriptions.flatMap((s) => s.installments);
  const paidInstallmentsCount = allInstallments.filter(
    (i) => i.status === "PAGADO"
  ).length;
  const pendingInstallmentsCount = allInstallments.filter(
    (i) => i.status === "PENDIENTE"
  ).length;
  const overdueCount = allInstallments.filter(
    (i) => i.status === "ATRASADO"
  ).length;

  async function refreshSubscriptions() {
    const res = await fetch("/api/subscriptions");
    if (res.ok) {
      const data = await res.json();
      setSubscriptions(data.subscriptions || []);
    }
  }

  async function handleConfirmNewSubscription() {
    if (!selectedCombo) return;
    setCreatingSub(true);
    setErrorMsg(null);

    try {
      const res = await fetch("/api/subscriptions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          comboCode: selectedCombo.code,
          contractAccepted: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "No se pudo agregar la canasta.");
      } else {
        setContractModalOpen(false);
        setAddComboModalOpen(false);
        await refreshSubscriptions();
      }
    } catch {
      setErrorMsg("Error de conexión al crear la suscripción.");
    } finally {
      setCreatingSub(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  function handleCopyAccount(accountNumber: string) {
    navigator.clipboard.writeText(accountNumber);
    setCopiedAccount(accountNumber);
    setTimeout(() => setCopiedAccount(null), 2000);
  }

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#1A2421]">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 bg-[#0F3D2E] text-[#FAF8F5] border-b-2 border-[#D4AF37] shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-4">
          <Link href="/" className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#D4AF37] text-[#0F3D2E] flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <span className="font-serif font-bold text-sm sm:text-base block leading-tight truncate">
                INEGO INDUSTRIAS
              </span>
              <span className="text-[10px] uppercase tracking-[0.12em] sm:tracking-[0.18em] text-[#D4AF37] font-bold block truncate">
                Portal del Cliente • 2027
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            {user.role === "ADMIN" && (
              <Link
                href="/admin"
                className="inline-flex items-center gap-1.5 px-2.5 py-2 sm:px-3 sm:py-1.5 rounded-lg bg-[#D4AF37] text-[#0F3D2E] text-xs font-bold hover:bg-[#e5c14f] transition"
              >
                <Shield className="w-3.5 h-3.5" />
                <span className="sm:hidden">Admin</span>
                <span className="hidden sm:inline">Panel Admin</span>
              </Link>
            )}

            <button
              type="button"
              onClick={() => setBankModalOpen(true)}
              aria-label="Cuentas Bancarias"
              className="inline-flex items-center gap-1.5 px-2.5 py-2 sm:px-3 sm:py-1.5 rounded-lg bg-white/10 hover:bg-white/15 border border-[#D4AF37]/40 text-xs font-semibold transition"
            >
              <Landmark className="w-3.5 h-3.5 text-[#D4AF37]" />
              <span className="hidden sm:inline">Cuentas Bancarias</span>
            </button>

            <button
              type="button"
              onClick={handleLogout}
              aria-label="Salir"
              className="inline-flex items-center gap-1.5 px-2.5 py-2 sm:px-3 sm:py-1.5 rounded-lg border border-white/20 hover:bg-white/10 text-xs font-semibold transition"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Salir</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Welcome + Quick Action */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#0F3D2E]">
              ¡Hola, {user.name}!
            </h1>
            <p className="text-sm text-[#52606D] mt-0.5">
              Aquí puedes ver tus canastas navideñas 2027, el progreso de tus 11
              mensualidades y descargar tus contratos y recibos.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setErrorMsg(null);
              setAddComboModalOpen(true);
            }}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#C82333] hover:bg-[#a91c2a] text-white font-semibold text-sm shadow-md transition self-start md:self-auto"
          >
            <PlusCircle className="w-4 h-4" />
            Agregar otra Canasta / Combo
          </button>
        </div>

        {/* Summary KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl bg-white border border-[#0F3D2E]/15 p-4 shadow-sm">
            <p className="text-xs font-semibold text-[#52606D]">
              Canastas Activas
            </p>
            <p className="text-2xl font-extrabold text-[#0F3D2E] mt-1">
              {totalSubscriptions}
            </p>
          </div>
          <div className="rounded-2xl bg-white border border-[#0F3D2E]/15 p-4 shadow-sm">
            <p className="text-xs font-semibold text-[#52606D]">
              Cuotas Pagadas
            </p>
            <p className="text-2xl font-extrabold text-emerald-700 mt-1">
              {paidInstallmentsCount}
            </p>
          </div>
          <div className="rounded-2xl bg-white border border-[#0F3D2E]/15 p-4 shadow-sm">
            <p className="text-xs font-semibold text-[#52606D]">
              Cuotas Pendientes
            </p>
            <p className="text-2xl font-extrabold text-[#0F3D2E] mt-1">
              {pendingInstallmentsCount}
            </p>
          </div>
          <div className="rounded-2xl bg-white border border-[#0F3D2E]/15 p-4 shadow-sm">
            <p className="text-xs font-semibold text-[#52606D]">
              Cuotas Atrasadas
            </p>
            <p
              className={`text-2xl font-extrabold mt-1 ${
                overdueCount > 0 ? "text-[#C82333]" : "text-emerald-700"
              }`}
            >
              {overdueCount}
            </p>
          </div>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-4 text-xs text-[#52606D] bg-white px-4 py-3 rounded-xl border border-[#0F3D2E]/10">
          <span className="font-bold text-[#0F3D2E]">Código de colores:</span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-emerald-600" />
            <strong>Pagado</strong> (con recibo PDF)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-slate-300 border border-slate-400" />
            <strong>Pendiente</strong> (en plazo o mes futuro)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-[#C82333]" />
            <strong>Atrasado</strong> (vencido después del día {dueDayOfMonth})
          </span>
        </div>

        {/* Subscriptions List */}
        {subscriptions.length === 0 ? (
          <div className="rounded-2xl bg-white border-2 border-dashed border-[#D4AF37]/60 p-10 text-center space-y-3">
            <ShoppingBasket className="w-12 h-12 text-[#D4AF37] mx-auto" />
            <h2 className="font-serif text-xl font-bold text-[#0F3D2E]">
              Aún no tienes canastas registradas para 2027
            </h2>
            <p className="text-sm text-[#52606D] max-w-md mx-auto">
              Haz clic en el botón de abajo para elegir tu primer combo navideño
              y activar tu plan de 11 mensualidades.
            </p>
            <button
              type="button"
              onClick={() => setAddComboModalOpen(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0F3D2E] hover:bg-[#185A44] text-white text-sm font-semibold transition"
            >
              <PlusCircle className="w-4 h-4 text-[#D4AF37]" />
              Elegir mi primer Combo
            </button>
          </div>
        ) : (
          <div className="space-y-7">
            {subscriptions.map((sub) => {
              const paidCount = sub.installments.filter(
                (i) => i.status === "PAGADO"
              ).length;
              const totalMonths = sub.combo.totalMonths;
              const progressPct = Math.round((paidCount / totalMonths) * 100);
              const remainingCount = Math.max(totalMonths - paidCount, 0);

              const nextUnpaid = sub.installments.find(
                (i) => i.status !== "PAGADO"
              );

              const quickReportUrl = buildWhatsappUrl(
                `Hola INEGO INDUSTRIAS, soy ${user.name} (C.I. ${
                  user.cedula
                }). Envío comprobante de pago para mi ${sub.combo.name} (${
                  sub.contractCode
                })${
                  nextUnpaid ? ` — Cuota de ${nextUnpaid.monthName} 2027` : ""
                }.`
              );

              return (
                <section
                  key={sub.id}
                  className="rounded-2xl bg-white border border-[#0F3D2E]/15 shadow-md overflow-hidden"
                >
                  {/* Card Header */}
                  <div className="bg-gradient-to-r from-[#0F3D2E] to-[#144D3A] text-[#FAF8F5] px-4 py-4 sm:px-6 sm:py-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className="px-2.5 py-0.5 rounded-full bg-[#D4AF37]/20 border border-[#D4AF37]/50 text-[#F3E5AB] text-[11px] font-bold font-mono">
                          {sub.contractCode}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-200 text-[11px] font-bold">
                          {sub.status}
                        </span>
                      </div>
                      <h2 className="font-serif text-xl sm:text-2xl font-bold text-white">
                        {sub.combo.name}
                      </h2>
                      <p className="text-xs text-[#FAF8F5]/80 mt-0.5">
                        {sub.combo.proteinHighlight} • USD $
                        {sub.combo.monthlyPrice.toFixed(2)} por mes
                      </p>
                    </div>

                    <div className="w-full sm:w-auto grid grid-cols-2 sm:flex flex-wrap items-center gap-2">
                      <a
                        href={`/api/subscriptions/${sub.id}/contract-pdf`}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 sm:px-3.5 sm:py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-[#D4AF37]/40 text-xs font-semibold text-white transition"
                      >
                        <FileText className="w-4 h-4 text-[#D4AF37] shrink-0" />
                        Contrato PDF
                      </a>

                      <a
                        href={quickReportUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 sm:px-3.5 sm:py-2 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-[#082414] text-xs font-bold transition"
                      >
                        <MessageCircle className="w-4 h-4 shrink-0" />
                        Reportar Pago
                      </a>
                    </div>
                  </div>

                  {/* Progress & Amounts */}
                  <div className="px-4 py-4 sm:px-6 bg-[#FAF8F5] border-b border-[#0F3D2E]/10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div className="flex-1 max-w-md">
                      <div className="flex items-center justify-between text-xs font-bold text-[#0F3D2E] mb-1.5">
                        <span>
                          {paidCount} de {totalMonths} cuotas pagadas
                        </span>
                        <span>{progressPct}%</span>
                      </div>
                      <div className="h-2.5 w-full rounded-full bg-[#0F3D2E]/10 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-emerald-600 to-[#D4AF37] transition-all duration-500"
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-6 text-xs">
                      <div>
                        <span className="text-[#52606D] block">Cuota mensual</span>
                        <strong className="text-sm text-emerald-700">
                          USD ${sub.combo.monthlyPrice.toFixed(2)} por mes
                        </strong>
                      </div>
                      <div>
                        <span className="text-[#52606D] block">Cuotas restantes</span>
                        <strong className="text-sm text-[#0F3D2E]">
                          {remainingCount}
                        </strong>
                      </div>
                    </div>
                  </div>

                  {/* 11-Month Visual Grid */}
                  <div className="p-4 sm:p-6">
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5 sm:gap-3">
                      {sub.installments.map((inst) => {
                        const isPaid = inst.status === "PAGADO";
                        const isOverdue = inst.status === "ATRASADO";

                        const monthWhatsappUrl = buildWhatsappUrl(
                          `Hola INEGO INDUSTRIAS, soy ${user.name} (C.I. ${user.cedula}). Adjunto mi comprobante de pago de la cuota de ${inst.monthName} ${sub.year} (USD $${inst.amount.toFixed(
                            2
                          )}) para mi ${sub.combo.name} (${sub.contractCode}).`
                        );

                        return (
                          <div
                            key={inst.id}
                            className={`rounded-xl p-3.5 border flex flex-col justify-between transition ${
                              isPaid
                                ? "bg-emerald-50 border-emerald-400 text-emerald-950"
                                : isOverdue
                                ? "bg-red-50 border-[#C82333] text-red-950"
                                : "bg-white border-slate-200 text-slate-800 hover:border-[#D4AF37]"
                            }`}
                          >
                            <div>
                              <div className="flex items-center justify-between gap-1">
                                <span className="text-[10px] font-bold uppercase tracking-wider opacity-70">
                                  Mes {inst.monthNumber}
                                </span>
                                {isPaid ? (
                                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                                ) : isOverdue ? (
                                  <AlertTriangle className="w-4 h-4 text-[#C82333] shrink-0" />
                                ) : (
                                  <Clock className="w-4 h-4 text-slate-400 shrink-0" />
                                )}
                              </div>

                              <p className="font-serif font-bold text-base mt-1">
                                {inst.monthName}
                              </p>

                              <p className="text-xs font-extrabold mt-0.5">
                                USD ${inst.amount.toFixed(2)}
                              </p>

                              <span
                                className={`inline-block mt-1.5 text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                  isPaid
                                    ? "bg-emerald-600 text-white"
                                    : isOverdue
                                    ? "bg-[#C82333] text-white"
                                    : "bg-slate-100 text-slate-600"
                                }`}
                              >
                                {inst.status}
                              </span>
                            </div>

                            <div className="mt-3 pt-2 border-t border-current/10">
                              {isPaid ? (
                                <a
                                  href={`/api/installments/${inst.id}/receipt-pdf`}
                                  className="w-full inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-semibold transition"
                                >
                                  <Download className="w-3 h-3" />
                                  Recibo PDF
                                </a>
                              ) : (
                                <a
                                  href={monthWhatsappUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className={`w-full inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg text-[11px] font-semibold transition ${
                                    isOverdue
                                      ? "bg-[#C82333] hover:bg-[#a91c2a] text-white"
                                      : "bg-[#0F3D2E]/10 hover:bg-[#0F3D2E] hover:text-white text-[#0F3D2E]"
                                  }`}
                                >
                                  <MessageCircle className="w-3 h-3" />
                                  {isOverdue ? "Pagar ahora" : "Reportar"}
                                </a>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </main>

      {/* Bank Accounts Modal */}
      <AnimatePresence>
        {bankModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="w-full max-w-lg max-h-[92dvh] overflow-y-auto rounded-2xl bg-[#FAF8F5] border border-[#D4AF37]/50 shadow-2xl"
            >
              <div className="bg-[#0F3D2E] text-white px-4 py-3.5 sm:px-6 sm:py-4 flex items-center justify-between border-b-2 border-[#D4AF37]">
                <div>
                  <p className="text-[11px] uppercase tracking-widest text-[#D4AF37] font-bold">
                    Titular: {COMPANY_INFO.responsibleName}
                  </p>
                  <h3 className="font-serif text-lg font-bold">
                    Cuentas Bancarias Oficiales
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setBankModalOpen(false)}
                  className="p-1.5 rounded-lg hover:bg-white/10 shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-4 sm:p-6 space-y-3">
                {BANK_ACCOUNTS.map((acc) => {
                  const isCopied = copiedAccount === acc.accountNumber;
                  return (
                    <div
                      key={acc.bank}
                      className="rounded-xl bg-white border border-[#0F3D2E]/15 p-4 flex items-center justify-between gap-3"
                    >
                      <div>
                        <p className="text-xs font-bold text-[#C82333]">
                          {acc.accountType}
                        </p>
                        <p className="font-serif font-bold text-[#0F3D2E]">
                          {acc.bank}
                        </p>
                        <p className="font-mono text-sm font-bold text-[#1A2421]">
                          #{acc.accountNumber}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopyAccount(acc.accountNumber)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0F3D2E] text-white text-xs font-semibold hover:bg-[#185A44]"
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
                  );
                })}
                <p className="text-xs text-[#52606D] pt-2">
                  Luego de realizar tu transferencia o depósito, envía tu
                  comprobante al WhatsApp{" "}
                  <strong>{COMPANY_INFO.phone}</strong> para confirmar tu cuota.
                </p>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Add Another Combo Modal */}
      <AnimatePresence>
        {addComboModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="w-full max-w-lg max-h-[92dvh] overflow-y-auto rounded-2xl bg-[#FAF8F5] border border-[#D4AF37]/50 shadow-2xl"
            >
              <div className="bg-[#0F3D2E] text-white px-4 py-3.5 sm:px-6 sm:py-4 flex items-center justify-between border-b-2 border-[#D4AF37]">
                <h3 className="font-serif text-lg font-bold">
                  Agregar Nueva Canasta 2027
                </h3>
                <button
                  type="button"
                  onClick={() => setAddComboModalOpen(false)}
                  className="p-1.5 rounded-lg hover:bg-white/10 shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-4 sm:p-6 space-y-4">
                {errorMsg && (
                  <div className="p-3 rounded-xl bg-[#C82333]/10 border border-[#C82333]/30 text-[#C82333] text-xs font-semibold">
                    {errorMsg}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-[#0F3D2E] mb-1.5">
                    Selecciona el Combo que deseas agregar:
                  </label>
                  <select
                    value={selectedComboCode}
                    onChange={(e) => setSelectedComboCode(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#0F3D2E]/20 bg-white text-sm font-semibold text-[#0F3D2E]"
                  >
                    <optgroup label="Canastas Completas">
                      {combos
                        .filter((c) => c.category === "CANASTA")
                        .map((c) => (
                          <option key={c.code} value={c.code}>
                            {c.name} — ${c.monthlyPrice.toFixed(2)} por mes
                          </option>
                        ))}
                    </optgroup>
                    <optgroup label="Combo #5 — Solo Carnes">
                      {combos
                        .filter((c) => c.category === "CARNES")
                        .map((c) => (
                          <option key={c.code} value={c.code}>
                            {c.name} — ${c.monthlyPrice.toFixed(2)} por mes
                          </option>
                        ))}
                    </optgroup>
                  </select>
                </div>

                {selectedCombo && (
                  <div className="rounded-xl bg-white border border-[#D4AF37]/40 p-4 text-sm space-y-1">
                    <p className="font-serif font-bold text-[#0F3D2E]">
                      {selectedCombo.name}
                    </p>
                    <p className="text-xs text-[#52606D]">
                      {selectedCombo.proteinHighlight} ({selectedCombo.items.length}{" "}
                      productos)
                    </p>
                    <p className="text-base font-extrabold text-[#C82333] pt-1">
                      USD ${selectedCombo.monthlyPrice.toFixed(2)} por mes • 11
                      cuotas (Enero a Noviembre)
                    </p>
                  </div>
                )}

                <div className="flex flex-col-reverse sm:flex-row justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setAddComboModalOpen(false)}
                    className="w-full sm:w-auto px-4 py-2.5 sm:py-2 rounded-xl border border-[#0F3D2E]/20 text-xs font-semibold text-[#0F3D2E] text-center"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={() => setContractModalOpen(true)}
                    className="w-full sm:w-auto px-5 py-2.5 sm:py-2 rounded-xl bg-[#C82333] hover:bg-[#a91c2a] text-white text-xs font-semibold shadow-md text-center"
                  >
                    Revisar y Aceptar Contrato
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Contract Modal for Adding a New Combo */}
      {selectedCombo && (
        <ContractModal
          isOpen={contractModalOpen}
          onClose={() => setContractModalOpen(false)}
          onConfirm={handleConfirmNewSubscription}
          loading={creatingSub}
          confirmLabel="Aceptar Contrato y Agregar Canasta"
          contractData={{
            codigoSuscripcion: "ASIGNADO AL CONFIRMAR (INEGO-2027)",
            fechaAceptacion: formatDateTimeEcuador(new Date()),
            nombreCliente: user.name,
            cedulaCliente: user.cedula,
            direccionCliente: user.address,
            emailCliente: user.email,
            telefonoCliente: user.phone,
            nombreCombo: selectedCombo.name,
            valorMensual: selectedCombo.monthlyPrice.toFixed(2),
            valorTotal: (
              selectedCombo.monthlyPrice * selectedCombo.totalMonths
            ).toFixed(2),
            diaLimite: dueDayOfMonth,
          }}
        />
      )}
    </div>
  );
}
