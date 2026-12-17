"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Building2,
  CheckCircle2,
  Edit3,
  Loader2,
  Package,
  Plus,
  RotateCcw,
  Save,
  X,
} from "lucide-react";
import type {
  CorporateInstallmentItem,
  CorporateOrderItem,
  CorporatePaymentItem,
} from "@/lib/corporate-orders";

export interface CorporateQuoteRow {
  id: string;
  companyName: string;
  contactName: string;
  email: string;
  phone: string;
  quantity: number;
  notes: string | null;
  status: "PENDIENTE" | "CONTACTADO" | "COTIZADO" | "CERRADO";
  createdAt: string;
}

interface AdminCorporateTabProps {
  quotes: CorporateQuoteRow[];
  loadingQuotes: boolean;
  onQuoteStatusChange: (
    quoteId: string,
    status: CorporateQuoteRow["status"]
  ) => Promise<void>;
  onRefreshAll: () => Promise<void>;
  showToast: (type: "success" | "error", text: string) => void;
  paymentMethods: readonly string[];
}

export default function AdminCorporateTab({
  quotes,
  loadingQuotes,
  onQuoteStatusChange,
  onRefreshAll,
  showToast,
  paymentMethods,
}: AdminCorporateTabProps) {
  const [orders, setOrders] = useState<CorporateOrderItem[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(true);

  // Create modal
  const [createOpen, setCreateOpen] = useState(false);
  const [quoteId, setQuoteId] = useState<string | null>(null);
  const [companyName, setCompanyName] = useState("");
  const [ruc, setRuc] = useState("");
  const [contactName, setContactName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [basketQuantity, setBasketQuantity] = useState("20");
  const [totalInstallments, setTotalInstallments] = useState("11");
  const [installmentAmount, setInstallmentAmount] = useState("150.00");
  const [customizationTitle, setCustomizationTitle] = useState(
    "Canasta Empresarial Personalizada"
  );
  const [customizationDetails, setCustomizationDetails] = useState("");
  const [createPortalAccess, setCreatePortalAccess] = useState(true);
  const [portalPassword, setPortalPassword] = useState("");
  const [savingCreate, setSavingCreate] = useState(false);

  // Edit customization modal
  const [editOrder, setEditOrder] = useState<CorporateOrderItem | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDetails, setEditDetails] = useState("");
  const [editQty, setEditQty] = useState("20");
  const [editStatus, setEditStatus] = useState<"ACTIVA" | "COMPLETADA" | "CANCELADA">("ACTIVA");
  const [savingEditOrder, setSavingEditOrder] = useState(false);

  // Installment payment modal
  const [payTarget, setPayTarget] = useState<{
    order: CorporateOrderItem;
    installment: CorporateInstallmentItem;
  } | null>(null);
  const [payAmount, setPayAmount] = useState("");
  const [payMethod, setPayMethod] = useState<string>(paymentMethods[0]);
  const [payRef, setPayRef] = useState("");
  const [payNotes, setPayNotes] = useState("");
  const [editingPayment, setEditingPayment] =
    useState<CorporatePaymentItem | null>(null);
  const [editPayAmount, setEditPayAmount] = useState("");
  const [editPayMethod, setEditPayMethod] = useState<string>(paymentMethods[0]);
  const [editPayRef, setEditPayRef] = useState("");
  const [undoTarget, setUndoTarget] = useState<CorporatePaymentItem | null>(null);
  const [undoReason, setUndoReason] = useState("");
  const [submittingPay, setSubmittingPay] = useState(false);

  const fetchOrders = useCallback(async () => {
    setLoadingOrders(true);
    try {
      const res = await fetch("/api/admin/corporate-orders");
      if (res.ok) {
        const data = await res.json();
        setOrders(data.orders || []);
      }
    } finally {
      setLoadingOrders(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  function openCreateFromQuote(q?: CorporateQuoteRow) {
    setQuoteId(q?.id || null);
    setCompanyName(q?.companyName || "");
    setRuc("");
    setContactName(q?.contactName || "");
    setEmail(q?.email || "");
    setPhone(q?.phone || "");
    setBasketQuantity(String(q?.quantity || 20));
    setTotalInstallments("11");
    setInstallmentAmount("150.00");
    setCustomizationTitle(
      q ? `Canasta Personalizada — ${q.companyName}` : "Canasta Empresarial Personalizada"
    );
    setCustomizationDetails(q?.notes || "");
    setCreatePortalAccess(true);
    setPortalPassword("");
    setCreateOpen(true);
  }

  async function handleCreateOrder(e: React.FormEvent) {
    e.preventDefault();
    setSavingCreate(true);
    try {
      const res = await fetch("/api/admin/corporate-orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          quoteId,
          companyName,
          ruc: ruc || null,
          contactName,
          email,
          phone,
          basketQuantity: Number(basketQuantity),
          totalInstallments: Number(totalInstallments),
          installmentAmount: Number(installmentAmount),
          customizationTitle,
          customizationDetails,
          createPortalAccess,
          portalPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast("error", data.error || "No se pudo crear el pedido.");
      } else {
        showToast("success", data.message || "Pedido empresarial creado.");
        setCreateOpen(false);
        await Promise.all([fetchOrders(), onRefreshAll()]);
      }
    } catch {
      showToast("error", "Error de conexión al crear pedido empresarial.");
    } finally {
      setSavingCreate(false);
    }
  }

  async function handleSaveOrderEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editOrder) return;
    setSavingEditOrder(true);
    try {
      const res = await fetch(`/api/admin/corporate-orders/${editOrder.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customizationTitle: editTitle,
          customizationDetails: editDetails,
          basketQuantity: Number(editQty),
          status: editStatus,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast("error", data.error || "No se pudo actualizar el pedido.");
      } else {
        showToast("success", "Personalización y detalles actualizados.");
        setEditOrder(null);
        await fetchOrders();
      }
    } finally {
      setSavingEditOrder(false);
    }
  }

  function openInstallmentModal(
    order: CorporateOrderItem,
    installment: CorporateInstallmentItem
  ) {
    setPayTarget({ order, installment });
    setPayAmount(installment.remainingAmount.toFixed(2));
    setPayMethod(paymentMethods[0]);
    setPayRef("");
    setPayNotes("");
    setEditingPayment(null);
    setUndoTarget(null);
    setUndoReason("");
  }

  async function refreshOpenTarget(orderId: string, instId: string) {
    const res = await fetch("/api/admin/corporate-orders");
    if (res.ok) {
      const data = await res.json();
      const updatedOrders: CorporateOrderItem[] = data.orders || [];
      setOrders(updatedOrders);
      const foundOrder = updatedOrders.find((o) => o.id === orderId);
      const foundInst = foundOrder?.installments.find((i) => i.id === instId);
      if (foundOrder && foundInst) {
        setPayTarget({ order: foundOrder, installment: foundInst });
        setPayAmount(foundInst.remainingAmount.toFixed(2));
      } else {
        setPayTarget(null);
      }
    }
    await onRefreshAll();
  }

  async function handleRecordCorporatePay(e: React.FormEvent) {
    e.preventDefault();
    if (!payTarget) return;
    setSubmittingPay(true);
    try {
      const res = await fetch(
        `/api/admin/corporate-orders/${payTarget.order.id}/installments/${payTarget.installment.id}/pay`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            amount: Number(payAmount),
            paymentMethod: payMethod,
            referenceNumber: payRef,
            notes: payNotes || undefined,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        showToast("error", data.error || "No se pudo registrar el pago.");
      } else {
        showToast("success", data.message);
        setPayRef("");
        setPayNotes("");
        await refreshOpenTarget(payTarget.order.id, payTarget.installment.id);
      }
    } finally {
      setSubmittingPay(false);
    }
  }

  async function handleEditCorporatePay(e: React.FormEvent) {
    e.preventDefault();
    if (!payTarget || !editingPayment) return;
    setSubmittingPay(true);
    try {
      const res = await fetch(
        `/api/admin/corporate-orders/${payTarget.order.id}/installments/${payTarget.installment.id}/pay`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            paymentId: editingPayment.id,
            amount: Number(editPayAmount),
            paymentMethod: editPayMethod,
            referenceNumber: editPayRef,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        showToast("error", data.error || "No se pudo editar el pago.");
      } else {
        showToast("success", data.message);
        setEditingPayment(null);
        await refreshOpenTarget(payTarget.order.id, payTarget.installment.id);
      }
    } finally {
      setSubmittingPay(false);
    }
  }

  async function handleUndoCorporatePay() {
    if (!payTarget || !undoTarget) return;
    setSubmittingPay(true);
    try {
      const res = await fetch(
        `/api/admin/corporate-orders/${payTarget.order.id}/installments/${payTarget.installment.id}/pay`,
        {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            paymentId: undoTarget.id,
            reason: undoReason.trim() || undefined,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        showToast("error", data.error || "No se pudo revertir el pago.");
      } else {
        showToast("success", data.message);
        setUndoTarget(null);
        setUndoReason("");
        await refreshOpenTarget(payTarget.order.id, payTarget.installment.id);
      }
    } finally {
      setSubmittingPay(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Section 1: Corporate Orders Management */}
      <div className="rounded-2xl bg-white border border-[#0F3D2E]/15 shadow-sm overflow-hidden">
        <div className="px-4 py-4 sm:px-6 border-b border-[#0F3D2E]/10 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-xl font-bold text-[#0F3D2E]">
              Gestión de Canastas Empresariales (Cuotas y Personalización)
            </h2>
            <p className="text-xs text-[#52606D] mt-0.5">
              Administra pedidos empresariales por valor de cuotas, abonos parciales y detalle exacto de personalización.
            </p>
          </div>
          <button
            type="button"
            onClick={() => openCreateFromQuote()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F3D2E] hover:bg-[#185A44] text-white text-xs font-bold transition shadow-sm"
          >
            <Plus className="w-4 h-4 text-[#D4AF37]" />
            Nuevo Pedido Empresarial
          </button>
        </div>

        {loadingOrders ? (
          <div className="p-8 text-center text-xs text-[#52606D]">
            <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-[#0F3D2E]" />
            Cargando pedidos empresariales...
          </div>
        ) : orders.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#52606D] space-y-2">
            <Building2 className="w-8 h-8 text-[#D4AF37] mx-auto" />
            <p>
              Aún no hay pedidos empresariales activos. Puedes crear uno arriba o convertir una cotización entrante.
            </p>
          </div>
        ) : (
          <div className="p-4 sm:p-6 space-y-5">
            {orders.map((order) => {
              const paidCount = order.installments.filter(
                (i) => i.status === "PAGADO"
              ).length;
              return (
                <div
                  key={order.id}
                  className="rounded-2xl border border-[#0F3D2E]/15 bg-[#FAF8F5]/60 overflow-hidden"
                >
                  <div className="bg-[#0F3D2E] text-white px-4 py-3.5 sm:px-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-[11px]">
                        <span className="font-mono font-bold px-2 py-0.5 rounded-full bg-[#D4AF37]/20 text-[#F3E5AB]">
                          {order.orderCode}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-white/15 font-bold">
                          {order.status}
                        </span>
                        {order.hasPortalAccess && (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-500/25 text-emerald-100 font-bold">
                            Acceso Portal Habilitado
                          </span>
                        )}
                      </div>
                      <h3 className="font-serif text-lg font-bold mt-1">
                        {order.companyName} — {order.basketQuantity} canastas
                      </h3>
                      <p className="text-xs text-[#FAF8F5]/80">
                        Contacto: {order.contactName} • {order.phone} •{" "}
                        {order.email} | {paidCount}/{order.totalInstallments}{" "}
                        cuotas pagadas (USD ${order.installmentAmount.toFixed(2)} c/u)
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setEditOrder(order);
                        setEditTitle(order.customizationTitle);
                        setEditDetails(order.customizationDetails);
                        setEditQty(String(order.basketQuantity));
                        setEditStatus(
                          order.status as "ACTIVA" | "COMPLETADA" | "CANCELADA"
                        );
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-[#D4AF37]/40 text-xs font-semibold text-white self-start lg:self-auto"
                    >
                      <Package className="w-3.5 h-3.5 text-[#D4AF37]" />
                      Editar Personalización
                    </button>
                  </div>

                  <div className="p-4 space-y-4">
                    <div className="rounded-xl bg-white border border-[#D4AF37]/40 p-3.5 space-y-1">
                      <p className="text-xs font-bold text-[#0F3D2E] uppercase tracking-wider">
                        Apartado de Personalización: {order.customizationTitle}
                      </p>
                      <p className="text-xs text-[#2C3531] whitespace-pre-line leading-relaxed">
                        {order.customizationDetails}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2">
                      {order.installments.map((inst) => {
                        const isPaid = inst.status === "PAGADO";
                        const isPartial = !isPaid && inst.paidAmount > 0;
                        return (
                          <button
                            key={inst.id}
                            type="button"
                            onClick={() => openInstallmentModal(order, inst)}
                            className={`rounded-xl p-2.5 border text-left transition cursor-pointer ${
                              isPaid
                                ? "bg-emerald-50 border-emerald-400 text-emerald-950 hover:bg-emerald-100"
                                : isPartial
                                ? "bg-amber-50 border-amber-400 text-amber-950 hover:bg-amber-100"
                                : "bg-white border-slate-200 text-[#0F3D2E] hover:border-[#D4AF37]"
                            }`}
                          >
                            <p className="text-[11px] font-bold truncate">
                              {inst.label}
                            </p>
                            <p className="text-xs font-extrabold mt-0.5">
                              ${inst.amount.toFixed(2)}
                            </p>
                            {isPartial && (
                              <p className="text-[10px] font-semibold">
                                Abonado: ${inst.paidAmount.toFixed(2)}
                              </p>
                            )}
                            <span className="inline-block mt-1 text-[9px] font-bold uppercase">
                              {isPaid
                                ? "Pagado"
                                : isPartial
                                ? `Falta $${inst.remainingAmount.toFixed(2)}`
                                : "Registrar pago"}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Section 2: Incoming Corporate Quotes */}
      <div className="rounded-2xl bg-white border border-[#0F3D2E]/15 shadow-sm overflow-hidden">
        <div className="px-4 py-4 sm:px-6 border-b border-[#0F3D2E]/10 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-serif text-xl font-bold text-[#0F3D2E]">
            Solicitudes Corporativas Entrantes (10+ canastas)
          </h2>
          <span className="text-xs font-semibold text-[#52606D]">
            {quotes.length} registro(s)
          </span>
        </div>

        {loadingQuotes ? (
          <div className="p-10 text-center text-xs text-[#52606D]">
            Cargando cotizaciones...
          </div>
        ) : quotes.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#52606D]">
            Todavía no hay solicitudes corporativas registradas.
          </div>
        ) : (
          <div className="divide-y divide-[#0F3D2E]/10">
            {quotes.map((q) => (
              <div
                key={q.id}
                className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-serif font-bold text-base text-[#0F3D2E]">
                      {q.companyName}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-[#D4AF37]/20 text-[#0F3D2E] text-xs font-bold">
                      {q.quantity} canastas
                    </span>
                  </div>
                  <p className="text-xs text-[#52606D]">
                    Contacto: <strong>{q.contactName}</strong> • {q.phone} •{" "}
                    {q.email}
                  </p>
                  {q.notes && (
                    <p className="text-xs text-[#2C3531] italic bg-[#FAF8F5] px-3 py-1.5 rounded-lg border border-[#0F3D2E]/10">
                      &ldquo;{q.notes}&rdquo;
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openCreateFromQuote(q)}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[#0F3D2E] hover:bg-[#185A44] text-white text-xs font-semibold transition"
                  >
                    <Plus className="w-3.5 h-3.5 text-[#D4AF37]" />
                    Convertir a Pedido
                  </button>
                  <select
                    value={q.status}
                    onChange={(e) =>
                      onQuoteStatusChange(
                        q.id,
                        e.target.value as CorporateQuoteRow["status"]
                      )
                    }
                    className="px-3 py-2 rounded-xl border border-[#0F3D2E]/20 bg-white text-xs font-bold text-[#0F3D2E]"
                  >
                    <option value="PENDIENTE">PENDIENTE</option>
                    <option value="CONTACTADO">CONTACTADO</option>
                    <option value="COTIZADO">COTIZADO</option>
                    <option value="CERRADO">CERRADO</option>
                  </select>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create Corporate Order Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-2xl max-h-[92dvh] overflow-y-auto rounded-2xl bg-[#FAF8F5] border border-[#D4AF37]/50 shadow-2xl">
            <div className="bg-[#0F3D2E] text-white px-5 py-4 flex items-center justify-between border-b-2 border-[#D4AF37]">
              <h3 className="font-serif text-lg font-bold">
                Crear Pedido Empresarial
              </h3>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateOrder} className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#0F3D2E] mb-1">
                    Empresa *
                  </label>
                  <input
                    type="text"
                    required
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#0F3D2E]/20 bg-white text-sm"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#0F3D2E] mb-1">
                    RUC / Identificación (opcional)
                  </label>
                  <input
                    type="text"
                    value={ruc}
                    onChange={(e) => setRuc(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#0F3D2E]/20 bg-white text-sm"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#0F3D2E] mb-1">
                    Nombre de Contacto *
                  </label>
                  <input
                    type="text"
                    required
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#0F3D2E]/20 bg-white text-sm"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#0F3D2E] mb-1">
                    Teléfono *
                  </label>
                  <input
                    type="text"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#0F3D2E]/20 bg-white text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-bold text-[#0F3D2E] mb-1">
                    Correo Empresarial *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#0F3D2E]/20 bg-white text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-[#0F3D2E] mb-1">
                    Cant. Canastas *
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={basketQuantity}
                    onChange={(e) => setBasketQuantity(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#0F3D2E]/20 bg-white text-sm"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#0F3D2E] mb-1">
                    N.° de Cuotas *
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={24}
                    required
                    value={totalInstallments}
                    onChange={(e) => setTotalInstallments(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#0F3D2E]/20 bg-white text-sm"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#0F3D2E] mb-1">
                    Valor x Cuota ($) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={installmentAmount}
                    onChange={(e) => setInstallmentAmount(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#0F3D2E]/20 bg-white text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-[#0F3D2E] mb-1">
                  Título de la Canasta Personalizada *
                </label>
                <input
                  type="text"
                  required
                  value={customizationTitle}
                  onChange={(e) => setCustomizationTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#0F3D2E]/20 bg-white text-sm"
                />
              </div>

              <div>
                <label className="block font-bold text-[#0F3D2E] mb-1">
                  Detalle de Personalización (productos, empaque, logo, proteína) *
                </label>
                <textarea
                  rows={4}
                  required
                  value={customizationDetails}
                  onChange={(e) => setCustomizationDetails(e.target.value)}
                  placeholder="Ej. 20 canastas con pavo 7kg, vino tinto, tarjeta con logo de la empresa..."
                  className="w-full px-3 py-2 rounded-xl border border-[#0F3D2E]/20 bg-white text-sm"
                />
              </div>

              <div className="rounded-xl bg-white border border-[#0F3D2E]/15 p-3.5 space-y-2.5">
                <label className="flex items-center gap-2 font-bold text-[#0F3D2E] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={createPortalAccess}
                    onChange={(e) => setCreatePortalAccess(e.target.checked)}
                    className="w-4 h-4 accent-[#0F3D2E]"
                  />
                  Habilitar acceso al Portal para que la empresa vea sus cuotas y personalización
                </label>
                {createPortalAccess && (
                  <div>
                    <label className="block text-[11px] font-bold text-[#52606D] mb-1">
                      Contraseña inicial (si el correo aún no tiene cuenta; mín. 6 caracteres)
                    </label>
                    <input
                      type="text"
                      value={portalPassword}
                      onChange={(e) => setPortalPassword(e.target.value)}
                      placeholder="Ej. Empresa2027!"
                      className="w-full px-3 py-2 rounded-xl border border-[#0F3D2E]/20 bg-[#FAF8F5] text-sm"
                    />
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#0F3D2E]/20 font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingCreate}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#0F3D2E] hover:bg-[#185A44] text-white font-semibold"
                >
                  {savingCreate && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Crear Pedido Empresarial
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Customization Modal */}
      {editOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-lg max-h-[92dvh] overflow-y-auto rounded-2xl bg-[#FAF8F5] border border-[#D4AF37]/50 shadow-2xl">
            <div className="bg-[#0F3D2E] text-white px-5 py-4 flex items-center justify-between border-b-2 border-[#D4AF37]">
              <h3 className="font-serif text-lg font-bold">
                Personalización — {editOrder.orderCode}
              </h3>
              <button
                type="button"
                onClick={() => setEditOrder(null)}
                className="p-1.5 rounded-lg hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveOrderEdit} className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#0F3D2E] mb-1">
                    Cantidad de Canastas
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={editQty}
                    onChange={(e) => setEditQty(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#0F3D2E]/20 bg-white text-sm"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#0F3D2E] mb-1">
                    Estado
                  </label>
                  <select
                    value={editStatus}
                    onChange={(e) =>
                      setEditStatus(
                        e.target.value as "ACTIVA" | "COMPLETADA" | "CANCELADA"
                      )
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#0F3D2E]/20 bg-white text-sm"
                  >
                    <option value="ACTIVA">ACTIVA</option>
                    <option value="COMPLETADA">COMPLETADA</option>
                    <option value="CANCELADA">CANCELADA</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-bold text-[#0F3D2E] mb-1">
                  Título Personalización
                </label>
                <input
                  type="text"
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#0F3D2E]/20 bg-white text-sm"
                />
              </div>
              <div>
                <label className="block font-bold text-[#0F3D2E] mb-1">
                  Detalle de Productos y Personalización
                </label>
                <textarea
                  rows={5}
                  required
                  value={editDetails}
                  onChange={(e) => setEditDetails(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#0F3D2E]/20 bg-white text-sm"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditOrder(null)}
                  className="px-4 py-2 rounded-xl border border-[#0F3D2E]/20 font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingEditOrder}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F3D2E] text-white font-semibold"
                >
                  {savingEditOrder ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Save className="w-3.5 h-3.5 text-[#D4AF37]" />
                  )}
                  Guardar Cambios
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Corporate Installment Payment / Edit / Undo Modal */}
      {payTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-lg max-h-[92dvh] overflow-y-auto rounded-2xl bg-[#FAF8F5] border border-[#D4AF37]/50 shadow-2xl">
            <div className="bg-[#0F3D2E] text-white px-5 py-4 flex items-center justify-between border-b-2 border-[#D4AF37]">
              <div>
                <p className="text-[11px] uppercase tracking-widest text-[#D4AF37] font-bold">
                  {payTarget.order.orderCode} • {payTarget.order.companyName}
                </p>
                <h3 className="font-serif text-lg font-bold">
                  {payTarget.installment.label} — USD $
                  {payTarget.installment.amount.toFixed(2)}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPayTarget(null)}
                className="p-1.5 rounded-lg hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-3 gap-2 rounded-xl bg-white border border-[#0F3D2E]/15 p-3 text-center">
                <div>
                  <span className="text-[10px] text-[#52606D] block">Cuota</span>
                  <strong className="text-sm text-[#0F3D2E]">
                    ${payTarget.installment.amount.toFixed(2)}
                  </strong>
                </div>
                <div>
                  <span className="text-[10px] text-[#52606D] block">Abonado</span>
                  <strong className="text-sm text-emerald-700">
                    ${payTarget.installment.paidAmount.toFixed(2)}
                  </strong>
                </div>
                <div>
                  <span className="text-[10px] text-[#52606D] block">Pendiente</span>
                  <strong className="text-sm text-[#C82333]">
                    ${payTarget.installment.remainingAmount.toFixed(2)}
                  </strong>
                </div>
              </div>

              {payTarget.installment.payments.length > 0 && (
                <div className="space-y-2">
                  <p className="font-bold text-[#0F3D2E] uppercase tracking-wider text-[11px]">
                    Pagos / Abonos Registrados
                  </p>
                  {payTarget.installment.payments.map((p) => (
                    <div
                      key={p.id}
                      className="rounded-xl bg-white border border-[#0F3D2E]/15 p-3 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="font-bold text-[#0F3D2E]">
                            USD ${p.amount.toFixed(2)} • {p.paymentMethod}
                          </p>
                          <p className="text-[11px] text-[#52606D]">
                            Ref: {p.referenceNumber} • {p.receiptCode}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingPayment(p);
                              setEditPayAmount(p.amount.toFixed(2));
                              setEditPayMethod(p.paymentMethod);
                              setEditPayRef(p.referenceNumber);
                              setUndoTarget(null);
                            }}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold"
                          >
                            <Edit3 className="w-3 h-3" />
                            Editar
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setUndoTarget(p);
                              setUndoReason("");
                              setEditingPayment(null);
                            }}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-red-100 hover:bg-red-200 text-[#C82333] font-bold"
                          >
                            <RotateCcw className="w-3 h-3" />
                            Deshacer
                          </button>
                        </div>
                      </div>

                      {editingPayment?.id === p.id && (
                        <form
                          onSubmit={handleEditCorporatePay}
                          className="pt-2 border-t border-[#0F3D2E]/10 space-y-2"
                        >
                          <div className="grid grid-cols-3 gap-2">
                            <input
                              type="number"
                              step="0.01"
                              min="0.01"
                              required
                              value={editPayAmount}
                              onChange={(e) => setEditPayAmount(e.target.value)}
                              className="px-2 py-1.5 rounded-lg border border-[#0F3D2E]/20"
                            />
                            <select
                              value={editPayMethod}
                              onChange={(e) => setEditPayMethod(e.target.value)}
                              className="px-2 py-1.5 rounded-lg border border-[#0F3D2E]/20"
                            >
                              {paymentMethods.map((m) => (
                                <option key={m} value={m}>
                                  {m}
                                </option>
                              ))}
                            </select>
                            <input
                              type="text"
                              required
                              value={editPayRef}
                              onChange={(e) => setEditPayRef(e.target.value)}
                              className="px-2 py-1.5 rounded-lg border border-[#0F3D2E]/20"
                            />
                          </div>
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setEditingPayment(null)}
                              className="px-2.5 py-1 rounded-lg border"
                            >
                              Cancelar
                            </button>
                            <button
                              type="submit"
                              disabled={submittingPay}
                              className="px-3 py-1 rounded-lg bg-[#0F3D2E] text-white font-semibold"
                            >
                              Guardar
                            </button>
                          </div>
                        </form>
                      )}

                      {undoTarget?.id === p.id && (
                        <div className="pt-2 border-t border-red-200 space-y-2">
                          <input
                            type="text"
                            value={undoReason}
                            onChange={(e) => setUndoReason(e.target.value)}
                            placeholder="Motivo de anulación (opcional)"
                            className="w-full px-2.5 py-1.5 rounded-lg border border-red-300"
                          />
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setUndoTarget(null)}
                              className="px-2.5 py-1 rounded-lg border"
                            >
                              Cancelar
                            </button>
                            <button
                              type="button"
                              disabled={submittingPay}
                              onClick={handleUndoCorporatePay}
                              className="px-3 py-1 rounded-lg bg-[#C82333] text-white font-semibold"
                            >
                              Confirmar Anulación
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {payTarget.installment.remainingAmount > 0 ? (
                <form
                  onSubmit={handleRecordCorporatePay}
                  className="rounded-xl bg-white border border-[#0F3D2E]/15 p-4 space-y-3"
                >
                  <p className="font-bold text-[#0F3D2E]">
                    Registrar Pago o Abono Parcial
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-[#0F3D2E] mb-1">
                        Monto a Abonar (USD) *
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="0.01"
                        max={payTarget.installment.remainingAmount}
                        required
                        value={payAmount}
                        onChange={(e) => setPayAmount(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-[#0F3D2E]/20"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-[#0F3D2E] mb-1">
                        Método / Banco *
                      </label>
                      <select
                        value={payMethod}
                        onChange={(e) => setPayMethod(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-[#0F3D2E]/20"
                      >
                        {paymentMethods.map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block font-bold text-[#0F3D2E] mb-1">
                      Número de Comprobante *
                    </label>
                    <input
                      type="text"
                      required
                      value={payRef}
                      onChange={(e) => setPayRef(e.target.value)}
                      placeholder="Ej. TRF-99201"
                      className="w-full px-3 py-2 rounded-xl border border-[#0F3D2E]/20"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-[#0F3D2E] mb-1">
                      Nota (opcional)
                    </label>
                    <input
                      type="text"
                      value={payNotes}
                      onChange={(e) => setPayNotes(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-[#0F3D2E]/20"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={submittingPay}
                    className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold"
                  >
                    {submittingPay ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4" />
                    )}
                    Confirmar Pago Empresarial
                  </button>
                </form>
              ) : (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 font-semibold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4" />
                  Cuota empresarial cubierta al 100%. Puedes editar o deshacer cualquier pago arriba si es necesario.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
