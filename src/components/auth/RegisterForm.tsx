"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  FileSignature,
  Gift,
  Loader2,
  MailCheck,
  Send,
  Sparkles,
} from "lucide-react";
import type { CatalogCombo } from "@/lib/catalog";
import type { SiteConfigData } from "@/lib/constants";
import { formatDateTimeEcuador } from "@/lib/contract";
import ContractModal from "@/components/ContractModal";

interface RegisterFormProps {
  combos: CatalogCombo[];
  initialComboCode?: string;
  initialReferralCode?: string;
  dueDayOfMonth: number;
  siteConfig?: SiteConfigData;
}

export default function RegisterForm({
  combos,
  initialComboCode,
  initialReferralCode,
  dueDayOfMonth,
  siteConfig,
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
  const [referralCode, setReferralCode] = useState(
    (initialReferralCode || "").trim().toUpperCase()
  );
  const [checkingReferral, setCheckingReferral] = useState(false);
  const [referralCheck, setReferralCheck] = useState<{
    valid: boolean;
    referrerName?: string;
    error?: string;
  } | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [verificationPending, setVerificationPending] = useState<{
    email: string;
    devVerificationUrl?: string;
  } | null>(null);
  const [resending, setResending] = useState(false);
  const [resendFeedback, setResendFeedback] = useState<string | null>(null);

  const selectedCombo = useMemo(
    () => combos.find((c) => c.code === selectedComboCode) || combos[0],
    [combos, selectedComboCode]
  );

  useEffect(() => {
    const clean = referralCode.trim().toUpperCase();
    if (!clean) {
      setReferralCheck(null);
      setCheckingReferral(false);
      return;
    }

    let cancelled = false;
    setCheckingReferral(true);
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/referrals/validate?code=${encodeURIComponent(clean)}`
        );
        const data = await res.json();
        if (!cancelled) {
          setReferralCheck(
            data.valid
              ? { valid: true, referrerName: data.referrerName }
              : { valid: false, error: data.error || "Código inválido." }
          );
        }
      } catch {
        if (!cancelled) {
          setReferralCheck({
            valid: false,
            error: "No se pudo validar el código.",
          });
        }
      } finally {
        if (!cancelled) setCheckingReferral(false);
      }
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [referralCode]);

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
    if (referralCode.trim()) {
      if (checkingReferral) {
        setError("Espera un momento mientras validamos el código de referido.");
        return;
      }
      if (referralCheck && !referralCheck.valid) {
        setError(referralCheck.error || "El código de referido ingresado no es válido.");
        return;
      }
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
          ...(referralCode.trim()
            ? { referralCode: referralCode.trim().toUpperCase() }
            : {}),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setModalOpen(false);
        setError(data.error || "No se pudo completar el registro.");
        setLoading(false);
        return;
      }

      if (data.requiresVerification) {
        setModalOpen(false);
        setLoading(false);
        setVerificationPending({
          email: data.user?.email || email,
          devVerificationUrl: data.devVerificationUrl,
        });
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

  async function handleResendEmail() {
    if (!verificationPending) return;
    setResending(true);
    setResendFeedback(null);
    try {
      const res = await fetch("/api/auth/resend-verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: verificationPending.email }),
      });
      const data = await res.json();
      if (res.ok) {
        setResendFeedback(
          data.message ||
            "Hemos reenviado el enlace de confirmación a tu correo."
        );
        if (data.devVerificationUrl) {
          setVerificationPending((prev) =>
            prev ? { ...prev, devVerificationUrl: data.devVerificationUrl } : prev
          );
        }
      } else {
        setResendFeedback(data.error || "No se pudo reenviar el correo.");
      }
    } catch {
      setResendFeedback("Error de conexión al reenviar.");
    } finally {
      setResending(false);
    }
  }

  const monthlyStr = selectedCombo ? selectedCombo.monthlyPrice.toFixed(2) : "0.00";
  const totalStr = selectedCombo
    ? (selectedCombo.monthlyPrice * selectedCombo.totalMonths).toFixed(2)
    : "0.00";

  if (verificationPending) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#0F3D2E] via-[#0C3125] to-[#09261C] flex items-center justify-center p-3 sm:p-4">
        <div className="w-full max-w-lg rounded-2xl bg-[#FAF8F5] border border-[#D4AF37]/50 shadow-2xl overflow-hidden">
          <div className="bg-[#0F3D2E] p-5 sm:px-6 sm:py-6 text-center border-b-2 border-[#D4AF37]">
            <div className="w-14 h-14 rounded-2xl bg-[#D4AF37]/20 border border-[#D4AF37]/50 text-[#D4AF37] mx-auto flex items-center justify-center mb-3">
              <MailCheck className="w-7 h-7" />
            </div>
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#D4AF37] font-bold">
              INEGO INDUSTRIAS • Campaña 2027
            </p>
            <h1 className="font-serif text-2xl font-bold text-white mt-1">
              Revisa tu correo para confirmar tu cuenta
            </h1>
          </div>

          <div className="p-5 sm:p-8 space-y-5 text-center">
            <p className="text-sm text-[#2C3531] leading-relaxed">
              Hemos enviado un enlace de confirmación a{" "}
              <strong className="text-[#0F3D2E]">
                {verificationPending.email}
              </strong>
              . Haz clic en el botón del correo para activar tu cuenta y acceder a
              tu panel de 11 mensualidades.
            </p>

            <div className="rounded-xl bg-white border border-[#0F3D2E]/15 p-3.5 text-xs text-[#52606D]">
              Si no ves el correo en tu bandeja principal, revisa la carpeta de{" "}
              <strong className="text-[#0F3D2E]">Spam o Promociones</strong>.
            </div>

            {resendFeedback && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
                {resendFeedback}
              </div>
            )}

            {verificationPending.devVerificationUrl && (
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs space-y-1.5">
                <p className="font-bold">
                  Vista previa en desarrollo (SMTP_PASS vacío):
                </p>
                <a
                  href={verificationPending.devVerificationUrl}
                  className="inline-block font-bold text-[#C82333] underline break-all"
                >
                  Confirmar cuenta ahora
                </a>
              </div>
            )}

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={handleResendEmail}
                disabled={resending}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border border-[#0F3D2E]/25 bg-white hover:bg-[#0F3D2E]/5 disabled:opacity-60 text-[#0F3D2E] text-xs font-bold transition"
              >
                {resending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
                Reenviar correo de confirmación
              </button>

              <Link
                href="/login"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#C82333] hover:bg-[#a91c2a] text-white text-xs font-bold shadow-md transition"
              >
                Ir a Iniciar Sesión
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0F3D2E] via-[#0C3125] to-[#09261C] py-6 px-3 sm:py-10 sm:px-4">
      <div className="max-w-4xl mx-auto">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs font-semibold text-[#F3E5AB] hover:text-white mb-4 sm:mb-5 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Volver al Catálogo 2027
        </Link>

        <div className="rounded-2xl bg-[#FAF8F5] border border-[#D4AF37]/50 shadow-2xl overflow-hidden">
          <div className="bg-[#0F3D2E] p-5 sm:px-6 sm:py-6 border-b-2 border-[#D4AF37] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-[#D4AF37]/20 border border-[#D4AF37]/50 text-[#D4AF37] flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-[0.16em] sm:tracking-[0.2em] text-[#D4AF37] font-bold">
                  INEGO INDUSTRIAS • Campaña 2027
                </p>
                <h1 className="font-serif text-xl sm:text-2xl font-bold text-white">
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
            className="p-5 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8"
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

              <div className="rounded-xl bg-white border border-[#D4AF37]/40 p-3.5 space-y-2">
                <label className="flex items-center gap-1.5 text-xs font-bold text-[#0F3D2E]">
                  <Gift className="w-3.5 h-3.5 text-[#C82333]" />
                  Código de Referido (opcional — solo en tu primera inscripción)
                </label>
                <div className="relative">
                  <input
                    type="text"
                    maxLength={32}
                    value={referralCode}
                    onChange={(e) =>
                      setReferralCode(e.target.value.toUpperCase())
                    }
                    placeholder="Ej. REF-A1B2C3"
                    className="w-full px-3.5 py-2 rounded-xl border border-[#0F3D2E]/20 bg-[#FAF8F5] font-mono text-sm uppercase focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
                  />
                  {checkingReferral && (
                    <Loader2 className="w-4 h-4 animate-spin text-[#0F3D2E] absolute right-3 top-1/2 -translate-y-1/2" />
                  )}
                </div>
                {referralCheck?.valid && (
                  <p className="text-[11px] font-bold text-emerald-700 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    Código válido — Referido por {referralCheck.referrerName}. ¡Cuando completes 6 cuotas pagadas, ganará 1 pollo en la entrega!
                  </p>
                )}
                {referralCheck && !referralCheck.valid && (
                  <p className="text-[11px] font-bold text-[#C82333]">
                    {referralCheck.error}
                  </p>
                )}
                {!referralCheck && (
                  <p className="text-[11px] text-[#52606D]">
                    Si un cliente de INEGO te invitó, escribe su código aquí. Aplica únicamente al registrar tu primera canasta.
                  </p>
                )}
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
          siteConfig,
        }}
      />
    </div>
  );
}
