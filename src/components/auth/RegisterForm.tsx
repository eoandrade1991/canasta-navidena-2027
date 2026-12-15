"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  FileSignature,
  Sparkles,
} from "lucide-react";
import type { CatalogCombo } from "@/lib/catalog";
import { formatDateTimeEcuador } from "@/lib/contract";
import ContractModal from "@/components/ContractModal";

interface RegisterFormProps {
  combos: CatalogCombo[];
  initialComboCode?: string;
  dueDayOfMonth: number;
}

export default function RegisterForm({
  combos,
  initialComboCode,
  dueDayOfMonth,
}: RegisterFormProps) {
  const router = useRouter();

  const defaultCombo =
    combos.find((c) => c.code === initialComboCode)?.code ||
    combos.find((c) => c.isPopular)?.code ||
    combos[0]?.code ||
    "";

  const [name, setName] = useState("");
  const [cedula, setCedula] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [password, setPassword] = useState("");
  const [selectedComboCode, setSelectedComboCode] = useState(defaultCombo);

  const [modalOpen, setModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedCombo = useMemo(
    () => combos.find((c) => c.code === selectedComboCode) || combos[0],
    [combos, selectedComboCode]
  );

  function handleOpenContract(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < 6) {
      setError("La contraseña debe tener al menos 6 caracteres.");
      return;
    }
    if (!selectedCombo) {
      setError("Selecciona un combo para continuar.");
      return;
    }
    setModalOpen(true);
  }

  async function handleConfirmRegistration() {
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          cedula,
          phone,
          email,
          address,
          password,
          comboCode: selectedCombo.code,
          contractAccepted: true,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setModalOpen(false);
        setError(data.error || "No se pudo completar el registro.");
        setLoading(false);
        return;
      }

      router.push("/dashboard");
      router.refresh();
    } catch {
      setModalOpen(false);
      setError("Error de conexión con el servidor.");
      setLoading(false);
    }
  }

  const monthlyStr = selectedCombo ? selectedCombo.monthlyPrice.toFixed(2) : "0.00";
  const totalStr = selectedCombo
    ? (selectedCombo.monthlyPrice * selectedCombo.totalMonths).toFixed(2)
    : "0.00";

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0F3D2E] via-[#0C3125] to-[#09261C] py-10 px-4">
      <div className="max-w-4xl mx-auto">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs font-semibold text-[#F3E5AB] hover:text-white mb-5 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Volver al Catálogo 2027
        </Link>

        <div className="rounded-2xl bg-[#FAF8F5] border border-[#D4AF37]/50 shadow-2xl overflow-hidden">
          <div className="bg-[#0F3D2E] px-6 py-6 border-b-2 border-[#D4AF37] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-[#D4AF37]/20 border border-[#D4AF37]/50 text-[#D4AF37] flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-[0.2em] text-[#D4AF37] font-bold">
                  INEGO INDUSTRIAS • Campaña 2027
                </p>
                <h1 className="font-serif text-2xl font-bold text-white">
                  Crea tu Cuenta y Reserva tu Canasta
                </h1>
              </div>
            </div>
            <Link
              href="/login"
              className="text-xs font-semibold text-[#F3E5AB] hover:text-white underline underline-offset-4"
            >
              ¿Ya tienes cuenta? Inicia sesión
            </Link>
          </div>

          <form
            onSubmit={handleOpenContract}
            className="p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8"
          >
            {/* Left: User data */}
            <div className="lg:col-span-7 space-y-4">
              <h2 className="font-serif text-lg font-bold text-[#0F3D2E] border-b border-[#0F3D2E]/10 pb-2">
                1. Tus Datos Personales (para el Contrato y Recibos)
              </h2>

              {error && (
                <div className="p-3 rounded-xl bg-[#C82333]/10 border border-[#C82333]/30 text-[#C82333] text-xs font-semibold">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-[#0F3D2E] mb-1">
                  Nombre Completo *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ej. Carlos Andrés Mendoza"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#0F3D2E]/20 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#0F3D2E] mb-1">
                    Cédula de Ciudadanía *
                  </label>
                  <input
                    type="text"
                    required
                    value={cedula}
                    onChange={(e) => setCedula(e.target.value)}
                    placeholder="0912345678"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#0F3D2E]/20 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#0F3D2E] mb-1">
                    Teléfono / WhatsApp *
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0991234567"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#0F3D2E]/20 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0F3D2E] mb-1">
                  Dirección de Domicilio *
                </label>
                <input
                  type="text"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Ciudad, sector, calle principal y referencia"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#0F3D2E]/20 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#0F3D2E] mb-1">
                    Correo Electrónico *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="correo@ejemplo.com"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#0F3D2E]/20 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#0F3D2E] mb-1">
                    Contraseña (mín. 6 caracteres) *
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#0F3D2E]/20 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
                  />
                </div>
              </div>
            </div>

            {/* Right: Combo Selection */}
            <div className="lg:col-span-5 flex flex-col justify-between space-y-5">
              <div className="space-y-4">
                <h2 className="font-serif text-lg font-bold text-[#0F3D2E] border-b border-[#0F3D2E]/10 pb-2">
                  2. Elige tu Primer Combo 2027
                </h2>

                <div>
                  <label className="block text-xs font-bold text-[#0F3D2E] mb-1.5">
                    Plan / Combo Navideño
                  </label>
                  <select
                    value={selectedComboCode}
                    onChange={(e) => setSelectedComboCode(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#0F3D2E]/20 bg-white text-sm font-semibold text-[#0F3D2E] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
                  >
                    <optgroup label="Canastas Completas (24 productos base + proteína)">
                      {combos
                        .filter((c) => c.category === "CANASTA")
                        .map((c) => (
                          <option key={c.code} value={c.code}>
                            {c.name} — ${c.monthlyPrice.toFixed(2)} por mes
                          </option>
                        ))}
                    </optgroup>
                    <optgroup label="Combo #5 — Solo Carnes (incluye Adobo, Vino y Bandeja)">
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
                  <div className="rounded-2xl bg-white border border-[#D4AF37]/50 p-5 space-y-3 shadow-sm">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[11px] uppercase tracking-wider font-bold text-[#C82333]">
                          {selectedCombo.items.length} productos incluidos
                        </span>
                        <h3 className="font-serif text-lg font-bold text-[#0F3D2E]">
                          {selectedCombo.name}
                        </h3>
                      </div>
                    </div>

                    <p className="text-xs text-[#52606D]">
                      <strong className="text-[#0F3D2E]">Proteína:</strong>{" "}
                      {selectedCombo.proteinHighlight}
                    </p>

                    <div className="pt-3 border-t border-[#0F3D2E]/10">
                      <span className="text-xs text-[#52606D] block">
                        11 Mensualidades (Enero a Noviembre)
                      </span>
                      <span className="text-2xl font-extrabold text-[#C82333]">
                        USD ${monthlyStr}{" "}
                        <span className="text-xs font-medium text-[#52606D]">
                          por mes
                        </span>
                      </span>
                    </div>

                    <p className="text-[11px] text-[#52606D] flex items-center gap-1.5 pt-1">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#0F3D2E] shrink-0" />
                      Podrás agregar más canastas desde tu panel en cualquier momento.
                    </p>
                  </div>
                )}
              </div>

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl bg-[#C82333] hover:bg-[#a91c2a] text-white font-semibold text-sm shadow-lg transition"
              >
                <FileSignature className="w-4 h-4" />
                Revisar y Aceptar Contrato Digital
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Mandatory Digital Contract Modal */}
      <ContractModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onConfirm={handleConfirmRegistration}
        loading={loading}
        confirmLabel="Aceptar Contrato y Crear Mi Cuenta"
        contractData={{
          codigoSuscripcion: "ASIGNADO AL CONFIRMAR (INEGO-2027)",
          fechaAceptacion: formatDateTimeEcuador(new Date()),
          nombreCliente: name || "Cliente",
          cedulaCliente: cedula || "—",
          direccionCliente: address || "—",
          emailCliente: email || "—",
          telefonoCliente: phone || "—",
          nombreCombo: selectedCombo?.name || "",
          valorMensual: monthlyStr,
          valorTotal: totalStr,
          diaLimite: dueDayOfMonth,
        }}
      />
    </div>
  );
}
