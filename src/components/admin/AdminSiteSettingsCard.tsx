"use client";

import { useEffect, useState } from "react";
import { Globe, Loader2, Plus, Save, Trash2 } from "lucide-react";
import {
  normalizeWhatsappUrl,
  type BankAccountInfo,
  type SiteConfigData,
} from "@/lib/constants";

interface AdminSiteSettingsCardProps {
  siteConfig: SiteConfigData;
  onSaved: (updated: SiteConfigData) => void;
  showToast: (type: "success" | "error", text: string) => void;
}

export default function AdminSiteSettingsCard({
  siteConfig,
  onSaved,
  showToast,
}: AdminSiteSettingsCardProps) {
  const [phone, setPhone] = useState(siteConfig.phone);
  const [email, setEmail] = useState(siteConfig.email);
  const [responsibleName, setResponsibleName] = useState(
    siteConfig.responsibleName
  );
  const [bankAccounts, setBankAccounts] = useState<BankAccountInfo[]>(
    siteConfig.bankAccounts
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setPhone(siteConfig.phone);
    setEmail(siteConfig.email);
    setResponsibleName(siteConfig.responsibleName);
    setBankAccounts(siteConfig.bankAccounts);
  }, [siteConfig]);

  function handleBankChange(
    idx: number,
    field: keyof BankAccountInfo,
    value: string
  ) {
    setBankAccounts((prev) =>
      prev.map((acc, i) => (i === idx ? { ...acc, [field]: value } : acc))
    );
  }

  function handleAddBank() {
    setBankAccounts((prev) => [
      ...prev,
      {
        bank: "",
        accountType: "Cuenta de Ahorros",
        accountNumber: "",
        holder: responsibleName || siteConfig.responsibleName,
      },
    ]);
  }

  function handleRemoveBank(idx: number) {
    if (bankAccounts.length <= 1) {
      showToast("error", "Debe permanecer al menos una cuenta bancaria.");
      return;
    }
    setBankAccounts((prev) => prev.filter((_, i) => i !== idx));
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/site-config", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone,
          email,
          responsibleName,
          bankAccounts,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast("error", data.error || "No se pudieron guardar los datos.");
      } else {
        onSaved(data.siteConfig);
        showToast(
          "success",
          "Datos de la página actualizados y reflejados en toda la web."
        );
      }
    } catch {
      showToast("error", "Error de conexión al guardar datos de la página.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="rounded-2xl bg-white border border-[#D4AF37]/50 p-4 sm:p-6 shadow-sm space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#C82333]">
            <Globe className="w-3.5 h-3.5" />
            Administrar Página
          </span>
          <h2 className="font-serif text-xl font-bold text-[#0F3D2E] mt-1">
            Teléfono WhatsApp, Contacto y Cuentas Bancarias
          </h2>
          <p className="text-xs text-[#52606D] mt-1">
            Todo cambio guardado aquí se refleja automáticamente en la Landing
            Page, botones de WhatsApp, Portal del Cliente, correos y contratos PDF.
          </p>
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold text-[#0F3D2E] mb-1">
              Celular / WhatsApp Empresa *
            </label>
            <input
              type="text"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Ej. 0997829472"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#0F3D2E]/20 text-sm focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
            />
            <p className="text-[10px] text-[#52606D] mt-1 font-mono break-all">
              Enlace: {normalizeWhatsappUrl(phone)}
            </p>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#0F3D2E] mb-1">
              Correo de Contacto / Admin *
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#0F3D2E]/20 text-sm focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#0F3D2E] mb-1">
              Responsable Legal *
            </label>
            <input
              type="text"
              required
              value={responsibleName}
              onChange={(e) => setResponsibleName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#0F3D2E]/20 text-sm focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
            />
          </div>
        </div>

        <div className="space-y-3 pt-2 border-t border-[#0F3D2E]/10">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#0F3D2E]">
              Cuentas Bancarias Oficiales ({bankAccounts.length})
            </h3>
            <button
              type="button"
              onClick={handleAddBank}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0F3D2E]/10 hover:bg-[#0F3D2E]/20 text-[#0F3D2E] text-xs font-bold transition"
            >
              <Plus className="w-3.5 h-3.5" />
              Agregar Cuenta
            </button>
          </div>

          <div className="space-y-2.5">
            {bankAccounts.map((acc, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 p-3 rounded-xl bg-[#FAF8F5] border border-[#0F3D2E]/15 items-end"
              >
                <div className="sm:col-span-3">
                  <label className="block text-[10px] font-bold text-[#52606D] mb-1">
                    Banco
                  </label>
                  <input
                    type="text"
                    required
                    value={acc.bank}
                    onChange={(e) =>
                      handleBankChange(idx, "bank", e.target.value)
                    }
                    className="w-full px-2.5 py-2 rounded-lg border border-[#0F3D2E]/20 bg-white text-xs"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="block text-[10px] font-bold text-[#52606D] mb-1">
                    Tipo de Cuenta
                  </label>
                  <input
                    type="text"
                    required
                    value={acc.accountType}
                    onChange={(e) =>
                      handleBankChange(idx, "accountType", e.target.value)
                    }
                    className="w-full px-2.5 py-2 rounded-lg border border-[#0F3D2E]/20 bg-white text-xs"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[10px] font-bold text-[#52606D] mb-1">
                    Número
                  </label>
                  <input
                    type="text"
                    required
                    value={acc.accountNumber}
                    onChange={(e) =>
                      handleBankChange(idx, "accountNumber", e.target.value)
                    }
                    className="w-full px-2.5 py-2 rounded-lg border border-[#0F3D2E]/20 bg-white font-mono text-xs"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="block text-[10px] font-bold text-[#52606D] mb-1">
                    Titular
                  </label>
                  <input
                    type="text"
                    required
                    value={acc.holder}
                    onChange={(e) =>
                      handleBankChange(idx, "holder", e.target.value)
                    }
                    className="w-full px-2.5 py-2 rounded-lg border border-[#0F3D2E]/20 bg-white text-xs"
                  />
                </div>
                <div className="sm:col-span-1 flex justify-end">
                  <button
                    type="button"
                    onClick={() => handleRemoveBank(idx)}
                    aria-label="Eliminar cuenta"
                    className="p-2 rounded-lg text-[#C82333] hover:bg-red-100 transition"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#0F3D2E] hover:bg-[#185A44] disabled:opacity-60 text-white text-xs sm:text-sm font-semibold transition shadow-sm"
        >
          {saving ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Save className="w-4 h-4 text-[#D4AF37]" />
          )}
          Guardar Datos de la Página
        </button>
      </form>
    </div>
  );
}
