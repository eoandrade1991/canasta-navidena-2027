"use client";

import { useEffect, useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  MailCheck,
  Send,
  Sparkles,
} from "lucide-react";

function VerifyEmailInner() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";

  const [status, setStatus] = useState<"loading" | "success" | "error">(
    token ? "loading" : "error"
  );
  const [message, setMessage] = useState(
    token
      ? "Confirmando tu correo electrónico..."
      : "No se encontró el token de confirmación en el enlace."
  );
  const [verifiedEmail, setVerifiedEmail] = useState<string | null>(null);

  const [resendEmail, setResendEmail] = useState("");
  const [resending, setResending] = useState(false);
  const [resendFeedback, setResendFeedback] = useState<string | null>(null);
  const [devVerificationUrl, setDevVerificationUrl] = useState<string | null>(
    null
  );

  useEffect(() => {
    if (!token) return;
    let active = true;

    (async () => {
      try {
        const res = await fetch("/api/auth/verify-email", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token }),
        });
        const data = await res.json();
        if (!active) return;

        if (res.ok && data.verified) {
          setStatus("success");
          setVerifiedEmail(data.email || null);
          setMessage("¡Tu cuenta ha sido confirmada con éxito!");
        } else {
          setStatus("error");
          setMessage(
            data.error ||
              "El enlace de confirmación es inválido o ha expirado."
          );
        }
      } catch {
        if (!active) return;
        setStatus("error");
        setMessage("Error de conexión al confirmar tu cuenta.");
      }
    })();

    return () => {
      active = false;
    };
  }, [token]);

  async function handleResend(e: React.FormEvent) {
    e.preventDefault();
    setResending(true);
    setResendFeedback(null);
    setDevVerificationUrl(null);
    try {
      const res = await fetch("/api/auth/resend-verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: resendEmail }),
      });
      const data = await res.json();
      if (res.ok) {
        setResendFeedback(
          data.message ||
            "Si tu cuenta está pendiente, te enviamos un nuevo enlace."
        );
        if (data.devVerificationUrl) {
          setDevVerificationUrl(data.devVerificationUrl);
        }
      } else {
        setResendFeedback(data.error || "No se pudo reenviar el enlace.");
      }
    } catch {
      setResendFeedback("Error de conexión con el servidor.");
    } finally {
      setResending(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0F3D2E] via-[#0C3125] to-[#09261C] flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs font-semibold text-[#F3E5AB] hover:text-white mb-5 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Volver al Catálogo 2027
        </Link>

        <div className="rounded-2xl bg-[#FAF8F5] border border-[#D4AF37]/50 shadow-2xl overflow-hidden">
          <div className="bg-[#0F3D2E] px-6 py-6 text-center border-b-2 border-[#D4AF37]">
            <div className="w-12 h-12 rounded-2xl bg-[#D4AF37]/20 border border-[#D4AF37]/50 text-[#D4AF37] mx-auto flex items-center justify-center mb-3">
              {status === "success" ? (
                <MailCheck className="w-6 h-6" />
              ) : (
                <Sparkles className="w-6 h-6" />
              )}
            </div>
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#D4AF37] font-bold">
              INEGO INDUSTRIAS • 2027
            </p>
            <h1 className="font-serif text-2xl font-bold text-white mt-1">
              Confirmación de Cuenta
            </h1>
          </div>

          <div className="p-6 sm:p-7 text-center space-y-5">
            {status === "loading" && (
              <div className="py-6 space-y-3">
                <Loader2 className="w-10 h-10 text-[#0F3D2E] animate-spin mx-auto" />
                <p className="text-sm font-semibold text-[#0F3D2E]">
                  {message}
                </p>
              </div>
            )}

            {status === "success" && (
              <div className="space-y-4">
                <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
                <p className="font-serif text-xl font-bold text-[#0F3D2E]">
                  {message}
                </p>
                {verifiedEmail && (
                  <p className="text-xs text-[#52606D]">
                    Correo verificado:{" "}
                    <strong className="text-[#0F3D2E]">{verifiedEmail}</strong>
                  </p>
                )}
                <Link
                  href="/login?verified=1"
                  className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-[#C82333] hover:bg-[#a91c2a] text-white font-semibold text-sm shadow-md transition"
                >
                  Iniciar Sesión Ahora
                </Link>
              </div>
            )}

            {status === "error" && (
              <div className="space-y-4 text-left">
                <div className="p-3.5 rounded-xl bg-[#C82333]/10 border border-[#C82333]/30 text-[#C82333] text-xs font-semibold flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{message}</span>
                </div>

                <form onSubmit={handleResend} className="space-y-3 pt-1">
                  <label className="block text-xs font-bold text-[#0F3D2E]">
                    ¿Necesitas un nuevo enlace? Ingresa tu correo:
                  </label>
                  <input
                    type="email"
                    required
                    value={resendEmail}
                    onChange={(e) => setResendEmail(e.target.value)}
                    placeholder="tucorreo@ejemplo.com"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#0F3D2E]/20 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
                  />
                  <button
                    type="submit"
                    disabled={resending}
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#0F3D2E] hover:bg-[#185A44] disabled:opacity-60 text-white text-xs font-bold transition"
                  >
                    {resending ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Send className="w-4 h-4" />
                    )}
                    Reenviar enlace de confirmación
                  </button>
                </form>

                {resendFeedback && (
                  <p className="text-xs font-semibold text-[#0F3D2E] bg-emerald-50 border border-emerald-200 p-3 rounded-xl">
                    {resendFeedback}
                  </p>
                )}

                {devVerificationUrl && (
                  <p className="text-xs text-[#0F3D2E] break-all">
                    Enlace de prueba local:{" "}
                    <a
                      href={devVerificationUrl}
                      className="underline font-bold text-[#C82333]"
                    >
                      Confirmar cuenta ahora
                    </a>
                  </p>
                )}

                <p className="text-center text-xs text-[#52606D] pt-1">
                  <Link
                    href="/login"
                    className="font-bold text-[#0F3D2E] hover:text-[#C82333] underline underline-offset-4"
                  >
                    Volver a Iniciar Sesión
                  </Link>
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#0F3D2E]" />}>
      <VerifyEmailInner />
    </Suspense>
  );
}
