"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Loader2,
  MailX,
  RotateCcw,
  Sparkles,
} from "lucide-react";

export default function UnsubscribeClient() {
  const searchParams = useSearchParams();
  const token = (searchParams.get("token") || "").trim();

  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [state, setState] = useState<{
    contactName: string;
    maskedEmail: string;
    subscribed: boolean;
  } | null>(null);

  useEffect(() => {
    if (!token || token === "preview") {
      setLoading(false);
      setError(
        token === "preview"
          ? "Este enlace corresponde a una vista previa de prueba."
          : "No se encontró un enlace válido de desuscripción."
      );
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        // Auto-unsubscribe on link visit for frictionless 1-click user experience
        const res = await fetch("/api/marketing/unsubscribe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token, action: "unsubscribe" }),
        });
        const data = await res.json();
        if (!cancelled) {
          if (!res.ok) {
            setError(data.error || "No se pudo procesar tu solicitud.");
          } else {
            setState({
              contactName: data.contactName,
              maskedEmail: data.maskedEmail,
              subscribed: data.subscribed,
            });
          }
        }
      } catch {
        if (!cancelled) {
          setError("Error de conexión al procesar la baja.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [token]);

  async function handleToggle(action: "unsubscribe" | "resubscribe") {
    if (!token) return;
    setUpdating(true);
    setError(null);
    try {
      const res = await fetch("/api/marketing/unsubscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, action }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "No se pudo actualizar tu preferencia.");
      } else {
        setState({
          contactName: data.contactName,
          maskedEmail: data.maskedEmail,
          subscribed: data.subscribed,
        });
      }
    } finally {
      setUpdating(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0F3D2E] via-[#0C3125] to-[#09261C] flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl bg-[#FAF8F5] border border-[#D4AF37]/50 shadow-2xl overflow-hidden">
        <div className="bg-[#0F3D2E] px-6 py-6 text-center border-b-2 border-[#D4AF37]">
          <div className="w-12 h-12 rounded-2xl bg-[#D4AF37]/20 border border-[#D4AF37]/50 text-[#D4AF37] mx-auto flex items-center justify-center mb-3">
            {state?.subscribed ? (
              <Sparkles className="w-6 h-6" />
            ) : (
              <MailX className="w-6 h-6" />
            )}
          </div>
          <p className="text-[11px] uppercase tracking-[0.2em] text-[#D4AF37] font-bold">
            INEGO INDUSTRIAS • 2027
          </p>
          <h1 className="font-serif text-xl sm:text-2xl font-bold text-white mt-1">
            Preferencias de Boletín Promocional
          </h1>
        </div>

        <div className="p-6 space-y-4 text-center text-sm">
          {loading ? (
            <div className="py-6 text-xs text-[#52606D] space-y-2">
              <Loader2 className="w-6 h-6 animate-spin mx-auto text-[#0F3D2E]" />
              <p>Actualizando tus preferencias de correo...</p>
            </div>
          ) : error ? (
            <div className="space-y-4">
              <p className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 text-xs font-semibold">
                {error}
              </p>
              <Link
                href="/"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0F3D2E] text-white text-xs font-bold"
              >
                <ArrowLeft className="w-4 h-4" />
                Volver a Canasta Navideña 2027
              </Link>
            </div>
          ) : state ? (
            <div className="space-y-4">
              {!state.subscribed ? (
                <>
                  <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-950 text-xs space-y-1.5">
                    <CheckCircle2 className="w-6 h-6 text-emerald-600 mx-auto" />
                    <p className="font-bold text-sm">
                      Te has desuscrito correctamente
                    </p>
                    <p>
                      El correo <strong>{state.maskedEmail}</strong> ya no
                      recibirá campañas ni boletines promocionales.
                    </p>
                  </div>
                  <p className="text-[11px] text-[#52606D] leading-relaxed">
                    Si tienes una canasta activa en nuestra plataforma,
                    seguirás recibiendo únicamente tus contratos, recibos de
                    pago y avisos de tu cuenta.
                  </p>
                  <button
                    type="button"
                    disabled={updating}
                    onClick={() => handleToggle("resubscribe")}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#0F3D2E]/20 hover:bg-white text-xs font-semibold text-[#0F3D2E]"
                  >
                    {updating ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <RotateCcw className="w-3.5 h-3.5" />
                    )}
                    ¿Fue un error? Volver a suscribirme
                  </button>
                </>
              ) : (
                <>
                  <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-950 text-xs space-y-1.5">
                    <CheckCircle2 className="w-6 h-6 text-emerald-600 mx-auto" />
                    <p className="font-bold text-sm">
                      Suscripción promocional reactivada
                    </p>
                    <p>
                      <strong>{state.maskedEmail}</strong> volverá a recibir
                      novedades y promociones de Canasta Navideña 2027.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={updating}
                    onClick={() => handleToggle("unsubscribe")}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#C82333]/30 text-xs font-semibold text-[#C82333]"
                  >
                    Darme de baja nuevamente
                  </button>
                </>
              )}

              <div className="pt-2">
                <Link
                  href="/"
                  className="inline-flex items-center gap-2 text-xs font-bold text-[#0F3D2E] hover:underline"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Ir a INEGO INDUSTRIAS
                </Link>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
