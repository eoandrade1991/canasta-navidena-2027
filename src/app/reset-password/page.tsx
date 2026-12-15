"use client";

import { useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
} from "lucide-react";

function ResetPasswordInner() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";
  const uid = searchParams.get("uid") || "";

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const missingParams = !token || !uid;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (password.length < 6) {
      setError("La nueva contraseña debe tener al menos 6 caracteres.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Las contraseñas no coinciden.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, uid, password }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(
          data.error ||
            "No se pudo restablecer la contraseña. Solicita un nuevo enlace."
        );
        setLoading(false);
        return;
      }

      setDone(true);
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
              Crear Nueva Contraseña
            </h1>
          </div>

          <div className="p-6 sm:p-7 space-y-4">
            {done ? (
              <div className="text-center space-y-4">
                <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
                <p className="font-serif text-xl font-bold text-[#0F3D2E]">
                  ¡Contraseña actualizada!
                </p>
                <p className="text-xs text-[#52606D]">
                  Ya puedes iniciar sesión en tu cuenta con tu nueva contraseña.
                </p>
                <Link
                  href="/login?reset=1"
                  className="w-full inline-flex items-center justify-center py-3 rounded-xl bg-[#C82333] hover:bg-[#a91c2a] text-white font-semibold text-sm shadow-md transition"
                >
                  Ir a Iniciar Sesión
                </Link>
              </div>
            ) : missingParams ? (
              <div className="space-y-4">
                <div className="p-3.5 rounded-xl bg-[#C82333]/10 border border-[#C82333]/30 text-[#C82333] text-xs font-semibold flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    El enlace de restablecimiento es inválido o está incompleto.
                  </span>
                </div>
                <Link
                  href="/forgot-password"
                  className="w-full inline-flex items-center justify-center py-3 rounded-xl bg-[#0F3D2E] hover:bg-[#185A44] text-white font-semibold text-sm transition"
                >
                  Solicitar un Nuevo Enlace
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {error && (
                  <div className="p-3 rounded-xl bg-[#C82333]/10 border border-[#C82333]/30 text-[#C82333] text-xs font-semibold space-y-1.5">
                    <p>{error}</p>
                    <Link
                      href="/forgot-password"
                      className="inline-block underline font-bold text-[#0F3D2E]"
                    >
                      Solicitar un nuevo enlace
                    </Link>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-[#0F3D2E] mb-1.5">
                    Nueva Contraseña (mínimo 6 caracteres)
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      minLength={6}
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

                <div>
                  <label className="block text-xs font-bold text-[#0F3D2E] mb-1.5">
                    Confirmar Nueva Contraseña
                  </label>
                  <div className="relative">
                    <input
                      type={showConfirm ? "text" : "password"}
                      required
                      minLength={6}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-[#0F3D2E]/20 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirm((prev) => !prev)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#52606D] hover:text-[#0F3D2E]"
                    >
                      {showConfirm ? (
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
                  {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                  Guardar Nueva Contraseña
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#0F3D2E]" />}>
      <ResetPasswordInner />
    </Suspense>
  );
}
