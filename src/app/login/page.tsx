"use client";

import { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  LogIn,
  MailCheck,
  Send,
  Sparkles,
} from "lucide-react";

function LoginFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirect = searchParams.get("redirect");
  const verifiedParam = searchParams.get("verified");
  const resetParam = searchParams.get("reset");
  const disabledParam = searchParams.get("disabled");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [unverifiedEmail, setUnverifiedEmail] = useState<string | null>(null);
  const [resending, setResending] = useState(false);
  const [resendMessage, setResendMessage] = useState<string | null>(null);
  const [devVerifyLink, setDevVerifyLink] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setUnverifiedEmail(null);
    setResendMessage(null);
    setDevVerifyLink(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        if (res.status === 403 && data.code === "EMAIL_NOT_VERIFIED") {
          setUnverifiedEmail(data.email || email);
        }
        setError(data.error || "Credenciales incorrectas.");
        setLoading(false);
        return;
      }

      if (redirect && redirect.startsWith("/")) {
        router.push(redirect);
      } else if (data.user?.role === "ADMIN") {
        router.push("/admin");
      } else {
        router.push("/dashboard");
      }
      router.refresh();
    } catch {
      setError("Error de conexión con el servidor.");
      setLoading(false);
    }
  }

  async function handleResendVerification() {
    const targetEmail = unverifiedEmail || email;
    if (!targetEmail) return;
    setResending(true);
    setResendMessage(null);
    setDevVerifyLink(null);

    try {
      const res = await fetch("/api/auth/resend-verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: targetEmail }),
      });
      const data = await res.json();
      if (res.ok) {
        setResendMessage(
          data.message ||
            "Hemos reenviado el enlace de confirmación a tu correo."
        );
        if (data.devVerificationUrl) {
          setDevVerifyLink(data.devVerificationUrl);
        }
      } else {
        setResendMessage(data.error || "No se pudo reenviar el correo.");
      }
    } catch {
      setResendMessage("Error de conexión al reenviar.");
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
              <Sparkles className="w-6 h-6" />
            </div>
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#D4AF37] font-bold">
              INEGO INDUSTRIAS • 2027
            </p>
            <h1 className="font-serif text-2xl font-bold text-white mt-1">
              Ingresar a Mi Cuenta
            </h1>
          </div>

          <form onSubmit={handleSubmit} className="p-6 sm:p-7 space-y-4">
            {verifiedParam === "1" && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                <span>
                  ¡Cuenta confirmada con éxito! Ya puedes iniciar sesión.
                </span>
              </div>
            )}

            {resetParam === "1" && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                <span>
                  Contraseña restablecida con éxito. Ingresa con tu nueva clave.
                </span>
              </div>
            )}

            {disabledParam === "1" && (
              <div className="p-3 rounded-xl bg-[#C82333]/10 border border-[#C82333]/30 text-[#C82333] text-xs font-semibold flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  Tu cuenta fue inhabilitada de la campaña. Tus datos y comprobantes siguen guardados; contacta a administración si deseas reactivarla.
                </span>
              </div>
            )}

            {error && (
              <div
                className={`p-3.5 rounded-xl border text-xs font-semibold space-y-2.5 ${
                  unverifiedEmail
                    ? "bg-amber-50 border-amber-300 text-amber-900"
                    : "bg-[#C82333]/10 border-[#C82333]/30 text-[#C82333]"
                }`}
              >
                <p>{error}</p>
                {unverifiedEmail && (
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={handleResendVerification}
                      disabled={resending}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0F3D2E] hover:bg-[#185A44] disabled:opacity-60 text-white text-xs font-semibold transition"
                    >
                      {resending ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Send className="w-3.5 h-3.5" />
                      )}
                      Reenviar correo de confirmación
                    </button>
                    {resendMessage && (
                      <p className="text-[11px] text-[#0F3D2E] flex items-center gap-1.5">
                        <MailCheck className="w-3.5 h-3.5 shrink-0" />
                        {resendMessage}
                      </p>
                    )}
                    {devVerifyLink && (
                      <p className="text-[11px] text-[#0F3D2E] break-all">
                        Enlace de prueba local:{" "}
                        <a
                          href={devVerifyLink}
                          className="underline font-bold text-[#C82333]"
                        >
                          Confirmar cuenta ahora
                        </a>
                      </p>
                    )}
                  </div>
                )}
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

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-bold text-[#0F3D2E]">
                  Contraseña
                </label>
                <Link
                  href="/forgot-password"
                  className="text-xs font-semibold text-[#0F3D2E] hover:text-[#C82333] underline underline-offset-4 transition"
                >
                  ¿Olvidaste tu contraseña?
                </Link>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-[#0F3D2E]/20 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#52606D] hover:text-[#0F3D2E]"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-[#C82333] hover:bg-[#a91c2a] disabled:opacity-60 text-white font-semibold text-sm shadow-md transition"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <LogIn className="w-4 h-4" />
              )}
              Iniciar Sesión
            </button>

            <p className="text-center text-xs text-[#52606D] pt-2">
              ¿Aún no tienes cuenta?{" "}
              <Link
                href="/register"
                className="font-bold text-[#0F3D2E] hover:text-[#C82333] underline underline-offset-4"
              >
                Regístrate y elige tu combo 2027
              </Link>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#0F3D2E]" />}>
      <LoginFormInner />
    </Suspense>
  );
}
