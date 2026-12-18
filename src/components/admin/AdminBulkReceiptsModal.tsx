"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Calendar,
  Download,
  FileText,
  Loader2,
  Printer,
  Search,
  User,
  X,
} from "lucide-react";
import { INSTALLMENT_MONTHS } from "@/lib/constants";

export interface BulkReceiptClientOption {
  id: string;
  name: string;
  cedula: string;
  subscriptionsCount: number;
}

interface AdminBulkReceiptsModalProps {
  isOpen: boolean;
  onClose: () => void;
  clients: BulkReceiptClientOption[];
  initialMode?: "month" | "client";
  initialUserId?: string;
  showToast: (type: "success" | "error", text: string) => void;
}

export default function AdminBulkReceiptsModal({
  isOpen,
  onClose,
  clients,
  initialMode = "month",
  initialUserId = "",
  showToast,
}: AdminBulkReceiptsModalProps) {
  const defaultMonth = Math.min(11, Math.max(1, new Date().getMonth() + 1));

  const [mode, setMode] = useState<"month" | "client">(initialMode);
  const [month, setMonth] = useState<number>(defaultMonth);
  const [userId, setUserId] = useState<string>(initialUserId);
  const [clientFilter, setClientFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "ALL_ACTIVE" | "PENDING_ONLY"
  >("ALL_ACTIVE");
  const [includeCorporate, setIncludeCorporate] = useState(false);
  const [colorMode, setColorMode] = useState<"color" | "bw">("color");

  const [previewCount, setPreviewCount] = useState<number | null>(null);
  const [previewPages, setPreviewPages] = useState<number>(0);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const sortedClients = useMemo(
    () =>
      [...clients].sort((a, b) =>
        a.name.localeCompare(b.name, "es", { sensitivity: "base" })
      ),
    [clients]
  );

  const filteredClients = useMemo(() => {
    const q = clientFilter.trim().toLowerCase();
    if (!q) return sortedClients;
    return sortedClients.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.cedula.toLowerCase().includes(q)
    );
  }, [sortedClients, clientFilter]);

  useEffect(() => {
    if (!isOpen) return;
    setMode(initialMode);
    if (initialUserId) {
      setUserId(initialUserId);
    } else if (!userId && sortedClients.length > 0) {
      setUserId(sortedClients[0].id);
    }
    setClientFilter("");
  }, [isOpen, initialMode, initialUserId, sortedClients, userId]);

  useEffect(() => {
    if (!isOpen) return;
    if (mode === "client" && !userId) {
      setPreviewCount(0);
      setPreviewPages(0);
      return;
    }

    let cancelled = false;
    setLoadingPreview(true);

    const qs = new URLSearchParams({
      mode,
      month: String(month),
      statusFilter,
      includeCorporate: includeCorporate ? "1" : "0",
      colorMode,
      preview: "1",
    });
    if (mode === "client") {
      qs.set("userId", userId);
    }

    fetch(`/api/admin/receipts/bulk-control-pdf?${qs.toString()}`)
      .then((res) => res.json())
      .then((data) => {
        if (cancelled) return;
        if (typeof data.count === "number") {
          setPreviewCount(data.count);
          setPreviewPages(data.pages || 0);
        } else {
          setPreviewCount(0);
          setPreviewPages(0);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setPreviewCount(null);
          setPreviewPages(0);
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingPreview(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, mode, month, userId, statusFilter, includeCorporate, colorMode]);

  if (!isOpen) return null;

  const handleDownload = async () => {
    if (mode === "client" && !userId) {
      showToast("error", "Selecciona un cliente primero.");
      return;
    }
    setDownloading(true);
    try {
      const qs = new URLSearchParams({
        mode,
        month: String(month),
        statusFilter,
        includeCorporate: includeCorporate ? "1" : "0",
        colorMode,
      });
      if (mode === "client") {
        qs.set("userId", userId);
      }

      const res = await fetch(
        `/api/admin/receipts/bulk-control-pdf?${qs.toString()}`
      );
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(
          err.error || "No se pudo generar el PDF de comprobantes."
        );
      }

      const blob = await res.blob();
      const cd = res.headers.get("Content-Disposition") || "";
      const match = cd.match(/filename="([^"]+)"/);
      const filename =
        match?.[1] ||
        (mode === "client"
          ? "Talonario-Control-4xA4.pdf"
          : `Comprobantes-Control-${INSTALLMENT_MONTHS[month - 1]?.monthName || `Mes-${month}`}-4xA4.pdf`);

      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);

      showToast(
        "success",
        `PDF descargado listo para imprimir en A4 vertical (${previewPages} hoja(s), 4 comprobantes por hoja).`
      );
      onClose();
    } catch (err) {
      showToast(
        "error",
        err instanceof Error ? err.message : "Error descargando el PDF."
      );
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm">
      <div className="w-full max-w-xl max-h-[92dvh] overflow-y-auto rounded-2xl bg-[#FAF8F5] border border-[#D4AF37]/60 shadow-2xl">
        {/* Header */}
        <div className="bg-[#0F3D2E] text-white px-5 py-4 flex items-center justify-between border-b-2 border-[#D4AF37]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#D4AF37]/20 border border-[#D4AF37]/50 flex items-center justify-center shrink-0">
              <Printer className="w-4 h-4 text-[#D4AF37]" />
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-widest text-[#D4AF37] font-bold">
                Formato A4 Vertical • 4 por Hoja (10.5 × 14.8 cm)
              </p>
              <h3 className="font-serif text-lg font-bold leading-tight">
                Imprimir Comprobantes de Control
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Mode selector */}
          <div className="grid grid-cols-2 gap-2 bg-white p-1 rounded-xl border border-[#0F3D2E]/15">
            <button
              type="button"
              onClick={() => setMode("month")}
              className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold transition ${
                mode === "month"
                  ? "bg-[#0F3D2E] text-white shadow-sm"
                  : "text-[#0F3D2E] hover:bg-[#0F3D2E]/5"
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              Por Mes (Todos A–Z)
            </button>
            <button
              type="button"
              onClick={() => setMode("client")}
              className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold transition ${
                mode === "client"
                  ? "bg-[#0F3D2E] text-white shadow-sm"
                  : "text-[#0F3D2E] hover:bg-[#0F3D2E]/5"
              }`}
            >
              <User className="w-3.5 h-3.5" />
              Talonario 11 Meses (1 Cliente)
            </button>
          </div>

          {/* Month or Client selector */}
          {mode === "month" ? (
            <div>
              <label className="block text-xs font-bold text-[#0F3D2E] mb-1.5">
                Selecciona el mes a imprimir (ordenado alfabéticamente A–Z)
              </label>
              <select
                value={month}
                onChange={(e) => setMonth(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#0F3D2E]/20 bg-white text-sm font-semibold text-[#0F3D2E]"
              >
                {INSTALLMENT_MONTHS.map((m) => (
                  <option key={m.monthNumber} value={m.monthNumber}>
                    Mes {m.monthNumber} — {m.monthName} 2027
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="space-y-2">
              <label className="block text-xs font-bold text-[#0F3D2E]">
                Selecciona el cliente para imprimir sus cuotas del año
              </label>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#52606D] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={clientFilter}
                  onChange={(e) => setClientFilter(e.target.value)}
                  placeholder="Filtrar cliente por nombre o cédula..."
                  className="w-full pl-8 pr-3 py-2 rounded-xl border border-[#0F3D2E]/20 bg-white text-xs text-[#0F3D2E]"
                />
              </div>
              <select
                value={userId}
                onChange={(e) => setUserId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#0F3D2E]/20 bg-white text-sm font-semibold text-[#0F3D2E]"
              >
                {filteredClients.length === 0 ? (
                  <option value="">Sin clientes que coincidan</option>
                ) : (
                  filteredClients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} — C.I. {c.cedula} ({c.subscriptionsCount}{" "}
                      canasta{c.subscriptionsCount === 1 ? "" : "s"})
                    </option>
                  ))
                )}
              </select>
            </div>
          )}

          {/* Status & Corporate filters */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#0F3D2E] mb-1">
                Qué cuotas incluir
              </label>
              <select
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(
                    e.target.value as "ALL_ACTIVE" | "PENDING_ONLY"
                  )
                }
                className="w-full px-3 py-2 rounded-xl border border-[#0F3D2E]/20 bg-white text-xs font-semibold text-[#0F3D2E]"
              >
                <option value="ALL_ACTIVE">Todas las canastas activas</option>
                <option value="PENDING_ONLY">
                  Solo pendientes y atrasadas
                </option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#0F3D2E] mb-1">
                Estilo de impresión
              </label>
              <select
                value={colorMode}
                onChange={(e) => setColorMode(e.target.value as "color" | "bw")}
                className="w-full px-3 py-2 rounded-xl border border-[#0F3D2E]/20 bg-white text-xs font-semibold text-[#0F3D2E]"
              >
                <option value="color">A color (Verde pino y dorado)</option>
                <option value="bw">Ahorro de tinta (Blanco y negro)</option>
              </select>
            </div>
          </div>

          <label className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-white border border-[#0F3D2E]/15 cursor-pointer text-xs font-semibold text-[#0F3D2E]">
            <input
              type="checkbox"
              checked={includeCorporate}
              onChange={(e) => setIncludeCorporate(e.target.checked)}
              className="rounded border-[#0F3D2E]/30 text-[#0F3D2E]"
            />
            Incluir pedidos Empresariales (Corporativos activos)
          </label>

          {/* Preview Banner */}
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <FileText className="w-5 h-5 text-emerald-700 shrink-0" />
              <div>
                <p className="text-xs font-bold text-emerald-950">
                  {loadingPreview
                    ? "Calculando comprobantes..."
                    : previewCount === null
                      ? "Listo para generar PDF"
                      : `${previewCount} comprobante${previewCount === 1 ? "" : "s"} • ${previewPages} hoja${previewPages === 1 ? "" : "s"} A4 vertical`}
                </p>
                <p className="text-[11px] text-emerald-800">
                  4 comprobantes A6 (10.5 × 14.8 cm) por hoja con líneas
                  punteadas de corte.
                </p>
              </div>
            </div>
            {loadingPreview && (
              <Loader2 className="w-4 h-4 animate-spin text-emerald-700 shrink-0" />
            )}
          </div>

          {/* Control disclaimer */}
          <div className="rounded-xl bg-white border border-[#D4AF37]/40 p-3 text-[11px] text-[#52606D] leading-relaxed">
            <strong className="text-[#0F3D2E]">Control físico sin pago:</strong>{" "}
            cada comprobante sale prellenado con Cliente, Cédula, Teléfono,
            Correo, Contrato, Plan/Combo, Mes y Valor de cuota,{" "}
            <strong>sin código de recibo ni sello PAGADO</strong>, con líneas
            para llenar a mano y espacios de firma para el cliente e{" "}
            <strong>Inez Espin Ayala</strong>. Excluye automáticamente clientes
            inhabilitados y canastas canceladas.
          </div>

          {/* Actions */}
          <div className="flex flex-col-reverse sm:flex-row justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-[#0F3D2E]/20 text-xs font-bold text-[#0F3D2E]"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={downloading || previewCount === 0}
              onClick={handleDownload}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#0F3D2E] hover:bg-[#09261C] disabled:opacity-50 text-white text-xs font-bold shadow-md transition"
            >
              {downloading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4 text-[#D4AF37]" />
              )}
              Descargar PDF (4 por A4)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
