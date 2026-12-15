"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  KeyRound,
  Loader2,
  Send,
} from "lucide-react";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentMessage, setSentMessage] = useState<string | null>(null);
  const [devResetUrl, setDevResetUrl] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSentMessage(null);
    setDevResetUrl(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "No se pudo procesar tu solicitud.");
        setLoading(false);
        return;
      }

      setSentMessage(
        data.message ||
          "Si el correo está registrado, enviamos un enlace para restablecer tu contraseña."
      );
      if (data.devResetUrl) {
        setDevResetUrl(data.devResetUrl);
      }
      setLoading(false);
    } catch {
      setError("Error de conexión con el servidor.");
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0F3D2E] via-[#0C3125] to-[#09261C] flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <Link
          href="/login"
          className="inline-flex items-center gap-2 text-xs font-semibold text-[#F3E5AB] hover:text-white mb-5 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Volver a Iniciar Sesión
        </Link>

        <div className="rounded-2xl bg-[#FAF8F5] border border-[#D4AF37]/50 shadow-2xl overflow-hidden">
          <div className="bg-[#0F3D2E] px-6 py-6 text-center border-b-2 border-[#D4AF37]">
            <div className="w-12 h-12 rounded-2xl bg-[#D4AF37]/20 border border-[#D4AF37]/50 text-[#D4AF37] mx-auto flex items-center justify-center mb-3">
              <KeyRound className="w-6 h-6" />
            </div>
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#D4AF37] font-bold">
              INEGO INDUSTRIAS • 2027
            </p>
            <h1 className="font-serif text-2xl font-bold text-white mt-1">
              Restablecer Contraseña
            </h1>
          </div>

          <div className="p-6 sm:p-7 space-y-4">
            {sentMessage ? (
              <div className="space-y-4 text-center">
                <CheckCircle2 className="w-11 h-11 text-emerald-600 mx-auto" />
                <p className="text-sm text-[#1A2421] leading-relaxed">
                  {sentMessage}
                </p>
                <p className="text-xs text-[#52606D]">
                  Revisa también tu carpeta de Spam si no lo ves en unos minutos.
                </p>

                {devResetUrl && (
                  <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs space-y-1.5">
                    <p className="font-bold">
                      Vista previa en desarrollo (SMTP_PASS vacío):
                    </p>
                    <a
                      href={devResetUrl}
                      className="inline-block font-bold text-[#C82333] underline break-all"
                    >
                      Abrir enlace para restablecer contraseña
                    </a>
                  </div>
                )}

                <Link
                  href="/login"
                  className="w-full inline-flex items-center justify-center py-3 rounded-xl bg-[#0F3D2E] hover:bg-[#185A44] text-white font-semibold text-sm transition"
                >
                  Volver a Iniciar Sesión
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <p className="text-xs text-[#52606D] leading-relaxed">
                  Ingresa el correo electrónico con el que te registraste y te
                  enviaremos un enlace seguro para crear una nueva contraseña.
                </p>

                {error && (
                  <div className="p-3 rounded-xl bg-[#C82333]/10 border border-[#C82333]/30 text-[#C82333] text-xs font-semibold">
                    {error}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-[#0F3D2E] mb-1.5">
                    Correo Electrónico
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="tucorreo@ejemplo.com"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#0F3D2E]/20 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-[#C82333] hover:bg-[#a91c2a] disabled:opacity-60 text-white font-semibold text-sm shadow-md transition"
                >
                  {loading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                  Enviar Enlace de Recuperación
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
