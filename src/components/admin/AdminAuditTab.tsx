"use client";

import { useCallback, useEffect, useState } from "react";
import { History, Loader2, RefreshCw, Search } from "lucide-react";
import type { AuditLogItem } from "@/lib/audit";

const ACTION_OPTIONS = [
  { value: "ALL", label: "Todos los movimientos" },
  { value: "PAYMENTS", label: "Pagos y abonos" },
  { value: "EDITS_UNDOS", label: "Ediciones y anulaciones" },
  { value: "CANCELLATIONS", label: "Cancelaciones" },
  { value: "CLIENTS", label: "Registros, altas/bajas y referidos" },
  { value: "CORPORATE", label: "Pedidos empresariales" },
  { value: "SITE", label: "Cambios de página" },
];

export default function AdminAuditTab() {
  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [actionFilter, setActionFilter] = useState("ALL");

  const fetchLogs = useCallback(async (search: string, action: string) => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/admin/audit?q=${encodeURIComponent(search.trim())}&action=${encodeURIComponent(
          action
        )}&limit=200`
      );
      if (res.ok) {
        const data = await res.json();
        setLogs(data.logs || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchLogs(q, actionFilter);
    }, 250);
    return () => clearTimeout(timer);
  }, [q, actionFilter, fetchLogs]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 bg-white p-4 rounded-2xl border border-[#0F3D2E]/15 shadow-sm">
        <div className="flex flex-col sm:flex-row gap-2.5 flex-1">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#52606D] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar por usuario, correo o descripción..."
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-[#FAF8F5] border border-[#0F3D2E]/20 text-sm focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
            />
          </div>

          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="px-3.5 py-2 rounded-xl bg-[#FAF8F5] border border-[#0F3D2E]/20 text-sm font-semibold text-[#0F3D2E]"
          >
            {ACTION_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-3">
          <span className="text-xs font-bold text-[#0F3D2E]">
            {logs.length} registro(s)
          </span>
          <button
            type="button"
            onClick={() => fetchLogs(q, actionFilter)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#0F3D2E] hover:bg-[#185A44] text-white text-xs font-semibold transition"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Actualizar
          </button>
        </div>
      </div>

      <div className="rounded-2xl bg-white border border-[#0F3D2E]/15 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-xs text-[#52606D]">
            <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-[#0F3D2E]" />
            Cargando historial de auditoría...
          </div>
        ) : logs.length === 0 ? (
          <div className="p-10 text-center text-xs text-[#52606D] space-y-2">
            <History className="w-8 h-8 text-[#D4AF37] mx-auto" />
            <p>No hay movimientos registrados con ese filtro todavía.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="bg-[#0F3D2E] text-white text-xs">
                  <th className="px-4 py-3 font-bold uppercase tracking-wider">
                    Fecha y Hora
                  </th>
                  <th className="px-4 py-3 font-bold uppercase tracking-wider">
                    Ejecutado por
                  </th>
                  <th className="px-4 py-3 font-bold uppercase tracking-wider">
                    Usuario Afectado
                  </th>
                  <th className="px-4 py-3 font-bold uppercase tracking-wider">
                    Acción
                  </th>
                  <th className="px-4 py-3 font-bold uppercase tracking-wider">
                    Detalle de la Transacción
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#0F3D2E]/10 text-xs">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-[#FAF8F5]/70">
                    <td className="px-4 py-3 whitespace-nowrap text-[#52606D]">
                      {new Intl.DateTimeFormat("es-EC", {
                        dateStyle: "short",
                        timeStyle: "medium",
                        timeZone: "America/Guayaquil",
                      }).format(new Date(log.createdAt))}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-bold text-[#0F3D2E]">{log.actorName}</p>
                      <p className="text-[11px] text-[#52606D]">
                        {log.actorEmail} ({log.actorRole})
                      </p>
                    </td>
                    <td className="px-4 py-3 text-[#0F3D2E] font-semibold">
                      {log.targetUserName || "—"}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          log.action.includes("UNDO") ||
                          log.action.includes("DISABLE") ||
                          log.action.includes("APPROVE")
                            ? "bg-red-100 text-[#C82333]"
                            : log.action.includes("EDIT") ||
                              log.action.includes("PARTIAL") ||
                              log.action.includes("CANCEL_REQUEST")
                            ? "bg-amber-100 text-amber-900"
                            : "bg-emerald-100 text-emerald-800"
                        }`}
                      >
                        {log.action}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[#2C3531] leading-relaxed min-w-[260px]">
                      {log.summary}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
