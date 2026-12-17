"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ChefHat,
  Loader2,
  Mail,
  Monitor,
  Send,
  Smartphone,
  Sparkles,
  Users,
  X,
} from "lucide-react";

interface RecipeDraft {
  title: string;
  intro: string;
  ingredientsText: string;
  stepsText: string;
  chefTip: string;
}

interface RecipeHistoryItem {
  id: string;
  title: string;
  recipientsCount: number;
  sentAt: string;
  source: string;
}

interface AdminRecipeBroadcastPanelProps {
  adminEmail: string;
  showToast: (type: "success" | "error", text: string) => void;
}

const INITIAL_DRAFT: RecipeDraft = {
  title: "Pavo al horno con adobo navideño",
  intro:
    "Una receta sencilla y jugosa para que tu cena de Navidad luzca espectacular con los productos de tu canasta.",
  ingredientsText: [
    "1 pavo entero (7 a 8 kl.)",
    "4 cucharadas de adobo completo",
    "1 taza de vino tinto",
    "1 taza de jugo de naranja",
    "4 dientes de ajo machacados",
  ].join("\n"),
  stepsText: [
    "Mezcla el adobo con el vino, el jugo de naranja y el ajo.",
    "Baña el pavo y déjalo marinar al menos 12 horas en la bandeja.",
    "Hornea tapado a 180°C y destapa los últimos 30 minutos para dorar.",
  ].join("\n"),
  chefTip:
    "Deja reposar el pavo 20 minutos antes de cortarlo para conservar todos sus jugos.",
};

function toLines(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((l) => l.replace(/^\s*(\d+[.)]|[-•*])\s*/, "").trim())
    .filter(Boolean);
}

function toRecipePayload(d: RecipeDraft) {
  return {
    title: d.title.trim(),
    intro: d.intro.trim(),
    ingredients: toLines(d.ingredientsText),
    steps: toLines(d.stepsText),
    chefTip: d.chefTip.trim(),
  };
}

export default function AdminRecipeBroadcastPanel({
  adminEmail,
  showToast,
}: AdminRecipeBroadcastPanelProps) {
  const [draft, setDraft] = useState<RecipeDraft>(INITIAL_DRAFT);
  const [recipientCount, setRecipientCount] = useState(0);
  const [history, setHistory] = useState<RecipeHistoryItem[]>([]);
  const [previewHtml, setPreviewHtml] = useState("");
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [suggesting, setSuggesting] = useState(false);
  const [aiBadge, setAiBadge] = useState<string | null>(null);
  const [testEmail, setTestEmail] = useState(adminEmail);
  const [sendingTest, setSendingTest] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [sending, setSending] = useState(false);

  const loadInfo = useCallback(async () => {
    const res = await fetch("/api/admin/marketing/recipes");
    if (res.ok) {
      const data = await res.json();
      setRecipientCount(data.recipientCount || 0);
      setHistory(data.campaigns || []);
    }
  }, []);

  useEffect(() => {
    loadInfo();
  }, [loadInfo]);

  // Live preview (debounced)
  useEffect(() => {
    const t = setTimeout(async () => {
      try {
        const res = await fetch("/api/admin/marketing/recipes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "preview",
            recipe: toRecipePayload(draft),
          }),
        });
        const data = await res.json();
        if (res.ok) {
          setPreviewHtml(data.html);
          setPreviewError(null);
        } else {
          setPreviewError(data.error || "Completa los campos para ver el simulador.");
        }
      } catch {
        setPreviewError("No se pudo generar la vista previa.");
      }
    }, 450);
    return () => clearTimeout(t);
  }, [draft]);

  async function handleSuggest() {
    setSuggesting(true);
    setAiBadge(null);
    try {
      const res = await fetch("/api/admin/marketing/recipes?suggest=1");
      const data = await res.json();
      if (!res.ok) {
        showToast("error", data.error || "No se pudo generar la receta.");
        return;
      }
      setDraft({
        title: data.recipe.title,
        intro: data.recipe.intro,
        ingredientsText: data.recipe.ingredients.join("\n"),
        stepsText: data.recipe.steps.join("\n"),
        chefTip: data.recipe.chefTip,
      });
      setAiBadge(
        data.source === "GEMINI"
          ? "Receta generada con Gemini AI (editable)"
          : data.fallbackReason || "Receta de respaldo precargada (editable)"
      );
    } catch {
      showToast("error", "Error de conexión generando la receta.");
    } finally {
      setSuggesting(false);
    }
  }

  async function send(isTest: boolean) {
    const setBusy = isTest ? setSendingTest : setSending;
    setBusy(true);
    try {
      const res = await fetch("/api/admin/marketing/recipes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "send",
          recipe: toRecipePayload(draft),
          ...(isTest ? { testEmail: testEmail.trim() } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast("error", data.error || "No se pudo enviar la receta.");
      } else {
        showToast("success", data.message);
        if (!isTest) {
          setConfirmOpen(false);
          await loadInfo();
        }
      }
    } catch {
      showToast("error", "Error de conexión al enviar la receta.");
    } finally {
      setBusy(false);
    }
  }

  const field =
    "w-full px-3 py-2 rounded-xl border border-[#0F3D2E]/20 text-xs bg-white";

  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-gradient-to-br from-[#0F3D2E] to-[#144D3A] text-white p-4 sm:p-5 border border-[#D4AF37]/50 shadow-sm flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div>
          <p className="text-[11px] uppercase tracking-widest text-[#D4AF37] font-bold flex items-center gap-1.5">
            <ChefHat className="w-3.5 h-3.5" />
            Tipo 2 • Receta Navideña
          </p>
          <h2 className="font-serif text-lg sm:text-xl font-bold mt-0.5">
            Receta exclusiva para clientes con canasta contratada
          </h2>
          <p className="text-xs text-white/75 mt-1">
            Se envía solo a clientes con canastas activas o completadas (no a la
            lista promocional ni a cuentas inhabilitadas).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 text-xs font-bold">
            <Users className="w-4 h-4 text-[#D4AF37]" />
            {recipientCount} cliente(s) destinatario(s)
          </span>
          <button
            type="button"
            disabled={suggesting}
            onClick={handleSuggest}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#D4AF37] hover:bg-[#e5c14f] disabled:opacity-60 text-[#0F3D2E] text-xs font-bold transition"
          >
            {suggesting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            Sugerir Receta con IA
          </button>
        </div>
      </div>
      {aiBadge && (
        <p className="text-[11px] font-semibold text-[#0F3D2E]">✨ {aiBadge}</p>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Editor */}
        <div className="xl:col-span-6 rounded-2xl bg-white border border-[#0F3D2E]/15 p-4 sm:p-5 shadow-sm space-y-3 text-xs">
          <h3 className="font-serif text-lg font-bold text-[#0F3D2E] border-b border-[#0F3D2E]/10 pb-2">
            Editor de la Receta
          </h3>
          <div>
            <label className="block font-bold text-[#0F3D2E] mb-1">Título *</label>
            <input
              className={`${field} text-sm font-bold`}
              value={draft.title}
              onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))}
            />
          </div>
          <div>
            <label className="block font-bold text-[#0F3D2E] mb-1">
              Introducción *
            </label>
            <textarea
              rows={2}
              className={field}
              value={draft.intro}
              onChange={(e) => setDraft((d) => ({ ...d, intro: e.target.value }))}
            />
          </div>
          <div>
            <label className="block font-bold text-[#0F3D2E] mb-1">
              Ingredientes (uno por línea) *
            </label>
            <textarea
              rows={5}
              className={field}
              value={draft.ingredientsText}
              onChange={(e) =>
                setDraft((d) => ({ ...d, ingredientsText: e.target.value }))
              }
            />
          </div>
          <div>
            <label className="block font-bold text-[#0F3D2E] mb-1">
              Pasos de preparación (uno por línea) *
            </label>
            <textarea
              rows={5}
              className={field}
              value={draft.stepsText}
              onChange={(e) =>
                setDraft((d) => ({ ...d, stepsText: e.target.value }))
              }
            />
          </div>
          <div>
            <label className="block font-bold text-[#0F3D2E] mb-1">
              Consejo del chef *
            </label>
            <input
              className={field}
              value={draft.chefTip}
              onChange={(e) => setDraft((d) => ({ ...d, chefTip: e.target.value }))}
            />
          </div>
          <p className="text-[11px] text-[#52606D]">
            Sin marcas comerciales: usa nombres genéricos de los productos.
          </p>

          <div className="pt-3 border-t border-[#0F3D2E]/15 space-y-3">
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="email"
                value={testEmail}
                onChange={(e) => setTestEmail(e.target.value)}
                placeholder="Correo para enviar prueba..."
                className={`${field} flex-1`}
              />
              <button
                type="button"
                disabled={sendingTest || !testEmail.trim()}
                onClick={() => send(true)}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl border border-[#0F3D2E]/25 bg-[#FAF8F5] hover:bg-[#0F3D2E]/5 text-[#0F3D2E] font-bold shrink-0"
              >
                {sendingTest ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Mail className="w-3.5 h-3.5" />
                )}
                Enviar Prueba
              </button>
            </div>
            <button
              type="button"
              disabled={recipientCount === 0 || Boolean(previewError)}
              onClick={() => setConfirmOpen(true)}
              className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#C82333] hover:bg-[#a91c2a] disabled:opacity-50 text-white text-sm font-bold shadow-md transition"
            >
              <Send className="w-4 h-4" />
              Enviar Receta a {recipientCount} Cliente(s)
            </button>
          </div>
        </div>

        {/* Simulator */}
        <div className="xl:col-span-6 rounded-2xl bg-white border border-[#0F3D2E]/15 p-4 sm:p-5 shadow-sm space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#0F3D2E]/10 pb-3">
            <div>
              <h3 className="font-serif text-lg font-bold text-[#0F3D2E]">
                Simulador en Vivo
              </h3>
              <p className="text-[11px] text-[#52606D]">
                Así recibirá la receta cada cliente.
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              {(
                [
                  { id: "desktop", label: "PC", icon: Monitor },
                  { id: "mobile", label: "Móvil", icon: Smartphone },
                ] as const
              ).map((d) => {
                const Icon = d.icon;
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setDevice(d.id)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold ${
                      device === d.id
                        ? "bg-[#0F3D2E] text-white"
                        : "bg-[#FAF8F5] text-[#0F3D2E] border border-[#0F3D2E]/15"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {d.label}
                  </button>
                );
              })}
            </div>
          </div>

          {previewError ? (
            <p className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 text-xs font-semibold">
              {previewError}
            </p>
          ) : null}

          <div className="bg-slate-200/70 rounded-xl p-3 flex justify-center overflow-x-auto">
            <iframe
              title="Simulador de receta"
              srcDoc={previewHtml}
              sandbox="allow-same-origin"
              className={`bg-white rounded-xl shadow-lg border border-slate-300 ${
                device === "mobile"
                  ? "w-[360px] h-[720px]"
                  : "w-full min-w-[520px] max-w-[660px] h-[720px]"
              }`}
            />
          </div>
        </div>
      </div>

      {history.length > 0 && (
        <div className="rounded-2xl bg-white border border-[#0F3D2E]/15 shadow-sm overflow-hidden">
          <div className="px-5 py-3 border-b border-[#0F3D2E]/10">
            <h3 className="font-serif text-base font-bold text-[#0F3D2E]">
              Recetas enviadas recientemente
            </h3>
          </div>
          <div className="divide-y divide-[#0F3D2E]/10 text-xs">
            {history.map((h) => (
              <div
                key={h.id}
                className="px-5 py-2.5 flex flex-wrap items-center justify-between gap-2"
              >
                <span className="font-bold text-[#0F3D2E]">{h.title}</span>
                <span className="text-[#52606D]">
                  {h.recipientsCount} cliente(s) •{" "}
                  {new Date(h.sentAt).toLocaleString("es-EC")}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {confirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-[#FAF8F5] border border-[#C82333]/40 shadow-2xl overflow-hidden">
            <div className="bg-[#0F3D2E] text-white px-5 py-4 flex items-center justify-between border-b-2 border-[#D4AF37]">
              <h3 className="font-serif text-lg font-bold">Confirmar envío de receta</h3>
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-4 text-xs">
              <p className="text-[#2C3531] leading-relaxed">
                Se enviará <strong>&ldquo;{draft.title}&rdquo;</strong> a{" "}
                <strong className="text-[#0F3D2E]">
                  {recipientCount} cliente(s)
                </strong>{" "}
                con canastas contratadas.
              </p>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#0F3D2E]/20 font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={sending}
                  onClick={() => send(false)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#C82333] hover:bg-[#a91c2b] text-white font-semibold"
                >
                  {sending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Confirmar y Enviar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
