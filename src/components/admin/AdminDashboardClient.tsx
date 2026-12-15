"use client";

import { Fragment, useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  ChefHat,
  DollarSign,
  Download,
  FileText,
  Gift,
  Loader2,
  LogOut,
  Mail,
  MessageCircle,
  Search,
  Send,
  Settings,
  ShoppingBasket,
  Sparkles,
  UserCheck,
  Users,
  UserX,
  X,
} from "lucide-react";
import { buildWhatsappUrl, INSTALLMENT_MONTHS } from "@/lib/constants";
import type {
  DashboardInstallment,
  DashboardSubscription,
} from "@/components/dashboard/DashboardClient";
import type { AdminReferralItem, AdminReferralsData } from "@/lib/referrals";

interface AdminKpis {
  totalClients: number;
  disabledClients: number;
  activeSubscriptions: number;
  monthlyRevenue: number;
  monthlyPaymentsCount: number;
  totalRevenue: number;
  overdueInstallments: number;
  pendingQuotes: number;
  totalReferrals: number;
  earnedReferralsPending: number;
}

interface AdminClientItem {
  id: string;
  name: string;
  email: string;
  phone: string;
  cedula: string;
  address: string;
  createdAt: string;
  disabledAt?: string | null;
  disabledReason?: string | null;
  subscriptions: DashboardSubscription[];
}

interface CorporateQuoteItem {
  id: string;
  companyName: string;
  contactName: string;
  email: string;
  phone: string;
  quantity: number;
  notes: string | null;
  status: "PENDIENTE" | "CONTACTADO" | "COTIZADO" | "CERRADO";
  createdAt: string;
}

interface RecipeCampaignItem {
  id: string;
  title: string;
  contentHtml: string;
  source?: string;
  sentAt: string;
  recipientsCount: number;
}

interface AiRecipePreview {
  recipe: {
    title: string;
    intro: string;
    ingredients: string[];
    steps: string[];
    chefTip: string;
  };
  source: "GEMINI" | "FALLBACK";
  fallbackReason?: string;
}

interface SmtpConfigSummary {
  configured: boolean;
  host: string;
  port: number;
  secure: boolean;
  protocol: "SSL/TLS" | "STARTTLS";
  user: string;
  from: string;
  hasPassword: boolean;
}

interface SmtpTestResult {
  ok: boolean;
  stage: "config" | "verify" | "send" | "done";
  message: string;
  error?: string;
  config: SmtpConfigSummary;
}

interface SelectedPayTarget {
  clientName: string;
  comboName: string;
  contractCode: string;
  installment: DashboardInstallment;
}

const PAYMENT_METHODS = [
  "Banco Bolivariano (#1831022299)",
  "Banco Pichincha (#5563449000)",
  "Banco Guayaquil (#3670843)",
  "Efectivo / Pago Directo",
  "Transferencia Interbancaria",
];

const SAMPLE_RECIPE_HTML = `<p>¡Hola familia INEGO INDUSTRIAS! 🎄</p>
<p>Compartimos esta receta especial para que aproveches al máximo tu <strong>Pavo o Pierna de Chancho Navideña</strong>:</p>
<ul>
  <li><strong>Adobo navideño:</strong> Mezcla el Adobo completo con 1 taza de Vino tinto, jugo de naranja y ajo machacado.</li>
  <li><strong>Marinado:</strong> Baña la carne 12 horas antes en la bandeja de aluminio para hornear.</li>
  <li><strong>Horneado:</strong> Cubre con papel aluminio a 180°C y destapa los últimos 30 minutos para lograr un dorado perfecto.</li>
</ul>
<p>¡Gracias por confiar en la Campaña Canasta Navideña 2027!</p>`;

export default function AdminDashboardClient({
  adminName,
}: {
  adminName: string;
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<
    "clients" | "disabled" | "referrals" | "quotes" | "recipes" | "settings"
  >("clients");

  // Overview & Settings
  const [kpis, setKpis] = useState<AdminKpis>({
    totalClients: 0,
    disabledClients: 0,
    activeSubscriptions: 0,
    monthlyRevenue: 0,
    monthlyPaymentsCount: 0,
    totalRevenue: 0,
    overdueInstallments: 0,
    pendingQuotes: 0,
    totalReferrals: 0,
    earnedReferralsPending: 0,
  });
  const [dueDayOfMonth, setDueDayOfMonth] = useState(10);
  const [savingSettings, setSavingSettings] = useState(false);
  const [runningCron, setRunningCron] = useState(false);
  const [smtpConfig, setSmtpConfig] = useState<SmtpConfigSummary | null>(null);
  const [smtpTestTo, setSmtpTestTo] = useState("inegoindustrias91@gmail.com");
  const [testingSmtp, setTestingSmtp] = useState(false);
  const [smtpResult, setSmtpResult] = useState<SmtpTestResult | null>(null);

  // Clients
  const [searchQuery, setSearchQuery] = useState("");
  const [clients, setClients] = useState<AdminClientItem[]>([]);
  const [loadingClients, setLoadingClients] = useState(true);

  // Disabled clients
  const [disabledSearchQuery, setDisabledSearchQuery] = useState("");
  const [disabledClients, setDisabledClients] = useState<AdminClientItem[]>([]);
  const [loadingDisabledClients, setLoadingDisabledClients] = useState(false);
  const [disableTarget, setDisableTarget] = useState<AdminClientItem | null>(null);
  const [disableReason, setDisableReason] = useState("");
  const [updatingUserStatus, setUpdatingUserStatus] = useState(false);

  // Referrals
  const [referralsSearchQuery, setReferralsSearchQuery] = useState("");
  const [referralsData, setReferralsData] = useState<AdminReferralsData>({
    summary: {
      totalReferrals: 0,
      inProgressCount: 0,
      earnedPendingDelivery: 0,
      deliveredCount: 0,
    },
    referrals: [],
  });
  const [loadingReferrals, setLoadingReferrals] = useState(false);
  const [updatingReferralId, setUpdatingReferralId] = useState<string | null>(
    null
  );

  // Payment modal
  const [payTarget, setPayTarget] = useState<SelectedPayTarget | null>(null);
  const [paymentMethod, setPaymentMethod] = useState(PAYMENT_METHODS[0]);
  const [referenceNumber, setReferenceNumber] = useState("");
  const [submittingPay, setSubmittingPay] = useState(false);

  // Corporate quotes
  const [quotes, setQuotes] = useState<CorporateQuoteItem[]>([]);
  const [loadingQuotes, setLoadingQuotes] = useState(false);

  // Recipes
  const [campaigns, setCampaigns] = useState<RecipeCampaignItem[]>([]);
  const [recipeTitle, setRecipeTitle] = useState("");
  const [recipeContent, setRecipeContent] = useState("");
  const [sendingRecipe, setSendingRecipe] = useState(false);
  const [aiPreview, setAiPreview] = useState<AiRecipePreview | null>(null);
  const [generatingAi, setGeneratingAi] = useState(false);
  const [sendingAiNow, setSendingAiNow] = useState(false);

  // Toast feedback
  const [toast, setToast] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  function showToast(type: "success" | "error", text: string) {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4500);
  }

  const fetchOverview = useCallback(async () => {
    const res = await fetch("/api/admin/overview");
    if (res.ok) {
      const data = await res.json();
      setKpis(data.kpis);
      if (data.settings?.dueDayOfMonth) {
        setDueDayOfMonth(data.settings.dueDayOfMonth);
      }
    }
  }, []);

  const fetchClients = useCallback(async (q: string) => {
    setLoadingClients(true);
    try {
      const res = await fetch(
        `/api/admin/clients?status=active&q=${encodeURIComponent(q.trim())}`
      );
      if (res.ok) {
        const data = await res.json();
        const list: AdminClientItem[] = data.clients || [];
        setClients(list);
      }
    } finally {
      setLoadingClients(false);
    }
  }, []);

  const fetchDisabledClients = useCallback(async (q: string) => {
    setLoadingDisabledClients(true);
    try {
      const res = await fetch(
        `/api/admin/clients?status=disabled&q=${encodeURIComponent(q.trim())}`
      );
      if (res.ok) {
        const data = await res.json();
        const list: AdminClientItem[] = data.clients || [];
        setDisabledClients(list);
      }
    } finally {
      setLoadingDisabledClients(false);
    }
  }, []);

  const fetchQuotes = useCallback(async () => {
    setLoadingQuotes(true);
    try {
      const res = await fetch("/api/admin/corporate-quotes");
      if (res.ok) {
        const data = await res.json();
        setQuotes(data.quotes || []);
      }
    } finally {
      setLoadingQuotes(false);
    }
  }, []);

  const fetchRecipes = useCallback(async () => {
    const res = await fetch("/api/admin/recipes");
    if (res.ok) {
      const data = await res.json();
      setCampaigns(data.campaigns || []);
    }
  }, []);

  const fetchSmtpConfig = useCallback(async () => {
    const res = await fetch("/api/admin/smtp-test");
    if (res.ok) {
      const data = await res.json();
      setSmtpConfig(data.config || null);
    }
  }, []);

  const fetchReferrals = useCallback(async (q: string) => {
    setLoadingReferrals(true);
    try {
      const res = await fetch(
        `/api/admin/referrals?q=${encodeURIComponent(q.trim())}`
      );
      if (res.ok) {
        const data: AdminReferralsData = await res.json();
        setReferralsData(data);
      }
    } finally {
      setLoadingReferrals(false);
    }
  }, []);

  useEffect(() => {
    fetchOverview();
    fetchClients("");
    fetchSmtpConfig();
  }, [fetchOverview, fetchClients, fetchSmtpConfig]);

  useEffect(() => {
    if (activeTab === "disabled") fetchDisabledClients(disabledSearchQuery);
    if (activeTab === "referrals") fetchReferrals(referralsSearchQuery);
    if (activeTab === "quotes") fetchQuotes();
    if (activeTab === "recipes") fetchRecipes();
    if (activeTab === "settings") fetchSmtpConfig();
  }, [
    activeTab,
    disabledSearchQuery,
    referralsSearchQuery,
    fetchDisabledClients,
    fetchReferrals,
    fetchQuotes,
    fetchRecipes,
    fetchSmtpConfig,
  ]);

  // Debounced client search
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchClients(searchQuery);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery, fetchClients]);

  async function handleDisableClient(e: React.FormEvent) {
    e.preventDefault();
    if (!disableTarget) return;
    setUpdatingUserStatus(true);
    try {
      const res = await fetch(`/api/admin/clients/${disableTarget.id}/status`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "disable",
          reason: disableReason.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast("error", data.error || "No se pudo inhabilitar el cliente.");
      } else {
        showToast(
          "success",
          `${disableTarget.name} fue movido a Inhabilitados. Su historial se mantiene guardado.`
        );
        setDisableTarget(null);
        setDisableReason("");
        await Promise.all([
          fetchOverview(),
          fetchClients(searchQuery),
          fetchDisabledClients(disabledSearchQuery),
          fetchReferrals(referralsSearchQuery),
        ]);
      }
    } catch {
      showToast("error", "Error de conexión al inhabilitar cliente.");
    } finally {
      setUpdatingUserStatus(false);
    }
  }

  async function handleReactivateClient(client: AdminClientItem) {
    setUpdatingUserStatus(true);
    try {
      const res = await fetch(`/api/admin/clients/${client.id}/status`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "enable" }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast("error", data.error || "No se pudo reactivar el cliente.");
      } else {
        showToast(
          "success",
          `${client.name} fue reactivado y regresó a Clientes y Pagos.`
        );
        await Promise.all([
          fetchOverview(),
          fetchClients(searchQuery),
          fetchDisabledClients(disabledSearchQuery),
          fetchReferrals(referralsSearchQuery),
        ]);
      }
    } catch {
      showToast("error", "Error de conexión al reactivar cliente.");
    } finally {
      setUpdatingUserStatus(false);
    }
  }

  async function handleToggleReferralDelivery(
    referral: AdminReferralItem,
    delivered: boolean
  ) {
    setUpdatingReferralId(referral.id);
    try {
      const res = await fetch(`/api/admin/referrals/${referral.id}/deliver`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ delivered }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast("error", data.error || "No se pudo actualizar la entrega.");
      } else {
        showToast(
          "success",
          delivered
            ? `Entrega de 1 pollo confirmada para ${referral.referrer.name}.`
            : `Entrega revertida para ${referral.referrer.name}.`
        );
        await Promise.all([
          fetchReferrals(referralsSearchQuery),
          fetchOverview(),
        ]);
      }
    } catch {
      showToast("error", "Error de conexión al actualizar el referido.");
    } finally {
      setUpdatingReferralId(null);
    }
  }

  async function handleRecordPayment(e: React.FormEvent) {
    e.preventDefault();
    if (!payTarget) return;
    setSubmittingPay(true);

    try {
      const res = await fetch(
        `/api/admin/installments/${payTarget.installment.id}/pay`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ paymentMethod, referenceNumber }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        showToast("error", data.error || "No se pudo registrar el pago.");
      } else {
        showToast(
          "success",
          `Pago confirmado (${payTarget.installment.monthName}). Recibo: ${data.installment.receiptCode}`
        );
        setPayTarget(null);
        setReferenceNumber("");
        await Promise.all([
          fetchClients(searchQuery),
          fetchDisabledClients(disabledSearchQuery),
          fetchReferrals(referralsSearchQuery),
          fetchOverview(),
        ]);
      }
    } catch {
      showToast("error", "Error de conexión al registrar el pago.");
    } finally {
      setSubmittingPay(false);
    }
  }

  async function handleQuoteStatusChange(
    quoteId: string,
    status: CorporateQuoteItem["status"]
  ) {
    const res = await fetch(`/api/admin/corporate-quotes/${quoteId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      setQuotes((prev) =>
        prev.map((q) => (q.id === quoteId ? { ...q, status } : q))
      );
      fetchOverview();
      showToast("success", "Estado de cotización actualizado.");
    } else {
      showToast("error", "No se pudo actualizar el estado.");
    }
  }

  async function handleSendRecipe(e: React.FormEvent) {
    e.preventDefault();
    setSendingRecipe(true);
    try {
      const res = await fetch("/api/admin/recipes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: recipeTitle,
          contentHtml: recipeContent,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast("error", data.error || "Error enviando difusión.");
      } else {
        showToast("success", data.message);
        setRecipeTitle("");
        setRecipeContent("");
        fetchRecipes();
      }
    } finally {
      setSendingRecipe(false);
    }
  }

  async function handleGenerateAiPreview() {
    setGeneratingAi(true);
    try {
      const res = await fetch("/api/admin/recipes/preview-ai", {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        showToast("error", data.error || "No se pudo generar la receta con IA.");
      } else {
        setAiPreview({
          recipe: data.recipe,
          source: data.source,
          fallbackReason: data.fallbackReason,
        });
        showToast(
          "success",
          data.source === "GEMINI"
            ? "Vista previa generada con Gemini 2.5 Flash."
            : "Vista previa cargada desde recetas de respaldo en BD."
        );
      }
    } catch {
      showToast("error", "Error de conexión generando vista previa.");
    } finally {
      setGeneratingAi(false);
    }
  }

  async function handleSendAiRecipeNow() {
    setSendingAiNow(true);
    try {
      const res = await fetch("/api/cron/monthly-recipe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          aiPreview
            ? { recipe: aiPreview.recipe, source: aiPreview.source }
            : {}
        ),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast("error", data.error || "No se pudo enviar la receta.");
      } else {
        showToast("success", data.message);
        setAiPreview(null);
        await fetchRecipes();
      }
    } catch {
      showToast("error", "Error de conexión enviando receta.");
    } finally {
      setSendingAiNow(false);
    }
  }

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dueDayOfMonth: Number(dueDayOfMonth),
          updatePendingInstallments: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast("error", data.error || "No se pudo guardar.");
      } else {
        showToast(
          "success",
          `${data.message} (${data.updatedPendingInstallments} cuotas pendientes actualizadas).`
        );
      }
    } finally {
      setSavingSettings(false);
    }
  }

  async function handleRunOverdueCheck() {
    setRunningCron(true);
    try {
      const res = await fetch("/api/cron/check-overdue", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        showToast("error", data.error || "No se pudo ejecutar la revisión.");
      } else {
        showToast(
          "success",
          `Revisión completada: ${data.markedOverdue} cuota(s) marcada(s) como atrasada(s), ${data.emailsSent} correo(s) enviado(s).`
        );
        await Promise.all([fetchOverview(), fetchClients(searchQuery)]);
      }
    } finally {
      setRunningCron(false);
    }
  }

  async function handleTestSmtp(e: React.FormEvent) {
    e.preventDefault();
    setTestingSmtp(true);
    setSmtpResult(null);
    try {
      const res = await fetch("/api/admin/smtp-test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ to: smtpTestTo }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast("error", data.error || "No se pudo probar SMTP.");
      } else {
        setSmtpResult(data);
        if (data.config) setSmtpConfig(data.config);
        showToast(data.ok ? "success" : "error", data.message);
      }
    } finally {
      setTestingSmtp(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  function renderClientsMatrix(
    list: AdminClientItem[],
    isLoading: boolean,
    mode: "active" | "disabled"
  ) {
    return (
      <div className="rounded-2xl bg-white border border-[#0F3D2E]/15 shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-10 text-center text-xs text-[#52606D]">
            <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-[#0F3D2E]" />
            {mode === "disabled"
              ? "Cargando clientes inhabilitados..."
              : "Cargando clientes y cuotas..."}
          </div>
        ) : list.length === 0 ? (
          <div className="p-10 text-center text-xs text-[#52606D]">
            {mode === "disabled"
              ? "No hay clientes inhabilitados registrados."
              : "No se encontraron clientes con ese criterio."}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="bg-[#0F3D2E] text-white text-xs">
                  <th className="sm:sticky sm:left-0 z-20 bg-[#0F3D2E] min-w-[220px] px-4 py-3 font-bold uppercase tracking-wider border-r border-[#D4AF37]/30">
                    Cliente
                  </th>
                  <th className="min-w-[210px] px-4 py-3 font-bold uppercase tracking-wider border-r border-white/15">
                    Combo
                  </th>
                  {INSTALLMENT_MONTHS.map((m) => (
                    <th
                      key={m.monthNumber}
                      className="min-w-[92px] px-2 py-3 text-center font-bold uppercase tracking-wider border-r border-white/10 last:border-r-0"
                    >
                      {m.monthName}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {list.map((client) => {
                  const overdueCount = client.subscriptions
                    .flatMap((s) => s.installments)
                    .filter((i) => i.status === "ATRASADO").length;

                  const whatsappHref = buildWhatsappUrl(
                    `Hola ${client.name}, te escribimos de INEGO INDUSTRIAS respecto a tu Canasta Navideña 2027.`
                  );

                  const disabledDateLabel = client.disabledAt
                    ? new Date(client.disabledAt).toLocaleDateString("es-EC", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })
                    : null;

                  const clientCell = (rowSpan?: number) => (
                    <td
                      rowSpan={rowSpan}
                      className="align-middle sm:sticky sm:left-0 z-10 bg-white px-4 py-3 border-r border-[#0F3D2E]/15"
                    >
                      <p className="font-bold text-sm text-[#0F3D2E] leading-snug">
                        {client.name}
                      </p>
                      <p className="text-[11px] text-[#52606D] mt-0.5">
                        C.I. {client.cedula} • {client.phone}
                      </p>
                      {mode === "disabled" && (
                        <div className="mt-1.5 space-y-0.5 text-[10px]">
                          <span className="inline-block px-2 py-0.5 rounded-full bg-slate-200 text-slate-700 font-bold">
                            Inhabilitado
                            {disabledDateLabel ? `: ${disabledDateLabel}` : ""}
                          </span>
                          {client.disabledReason && (
                            <p className="text-[#52606D] italic leading-snug max-w-[210px]">
                              Motivo: {client.disabledReason}
                            </p>
                          )}
                        </div>
                      )}
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        <a
                          href={whatsappHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#25D366]/15 hover:bg-[#25D366]/30 text-[#0F3D2E] text-[10px] font-bold transition"
                        >
                          <MessageCircle className="w-3 h-3 text-[#128C7E]" />
                          WhatsApp
                        </a>
                        {mode === "active" && overdueCount > 0 && (
                          <span className="px-2 py-0.5 rounded-full bg-[#C82333] text-white text-[10px] font-bold">
                            {overdueCount} atrasada(s)
                          </span>
                        )}
                        {mode === "active" ? (
                          <button
                            type="button"
                            onClick={() => {
                              setDisableTarget(client);
                              setDisableReason("");
                            }}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#C82333]/10 hover:bg-[#C82333]/20 text-[#C82333] text-[10px] font-bold transition"
                          >
                            <UserX className="w-3 h-3" />
                            Inhabilitar
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={updatingUserStatus}
                            onClick={() => handleReactivateClient(client)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-100 hover:bg-emerald-200 disabled:opacity-60 text-emerald-800 text-[10px] font-bold transition"
                          >
                            <UserCheck className="w-3 h-3" />
                            Reactivar
                          </button>
                        )}
                      </div>
                    </td>
                  );

                  if (client.subscriptions.length === 0) {
                    return (
                      <tr
                        key={client.id}
                        className="border-t-2 border-[#0F3D2E]/20"
                      >
                        {clientCell()}
                        <td
                          colSpan={12}
                          className="px-4 py-4 text-xs text-[#52606D] italic bg-[#FAF8F5]/50"
                        >
                          Sin canastas registradas aún
                        </td>
                      </tr>
                    );
                  }

                  return (
                    <Fragment key={client.id}>
                      {client.subscriptions.map((sub, subIdx) => {
                        const paidCount = sub.installments.filter(
                          (i) => i.status === "PAGADO"
                        ).length;

                        return (
                          <tr
                            key={sub.id}
                            className={
                              subIdx === 0
                                ? "border-t-2 border-[#0F3D2E]/20"
                                : "border-t border-[#0F3D2E]/10"
                            }
                          >
                            {subIdx === 0 &&
                              clientCell(client.subscriptions.length)}

                            <td className="px-3.5 py-2.5 border-r border-[#0F3D2E]/10 align-middle bg-[#FAF8F5]/60">
                              <p className="font-semibold text-xs text-[#0F3D2E] leading-snug">
                                {sub.combo.name}
                              </p>
                              <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px]">
                                <span className="font-mono font-bold text-[#52606D]">
                                  {sub.contractCode}
                                </span>
                                <span className="px-1.5 py-0.5 rounded bg-[#0F3D2E]/10 text-[#0F3D2E] font-bold">
                                  {paidCount}/{sub.combo.totalMonths}
                                </span>
                                <a
                                  href={`/api/subscriptions/${sub.id}/contract-pdf`}
                                  className="inline-flex items-center gap-1 text-[#0F3D2E] hover:text-[#C82333] font-bold underline underline-offset-2"
                                >
                                  <FileText className="w-3 h-3" />
                                  Contrato PDF
                                </a>
                              </div>
                            </td>

                            {INSTALLMENT_MONTHS.map((month) => {
                              const inst = sub.installments.find(
                                (i) => i.monthNumber === month.monthNumber
                              );

                              if (!inst) {
                                return (
                                  <td
                                    key={month.monthNumber}
                                    className="p-1.5 text-center text-[10px] text-slate-400 border-r border-[#0F3D2E]/10 last:border-r-0"
                                  >
                                    —
                                  </td>
                                );
                              }

                              const isPaid = inst.status === "PAGADO";
                              const isOverdue = inst.status === "ATRASADO";

                              return (
                                <td
                                  key={inst.id}
                                  className="p-1.5 border-r border-[#0F3D2E]/10 last:border-r-0 align-middle"
                                >
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setPayTarget({
                                        clientName: client.name,
                                        comboName: sub.combo.name,
                                        contractCode: sub.contractCode,
                                        installment: inst,
                                      });
                                      setReferenceNumber(
                                        inst.referenceNumber || ""
                                      );
                                    }}
                                    className={`w-full rounded-lg px-2 py-1.5 border text-center transition cursor-pointer ${
                                      isPaid
                                        ? "bg-emerald-100 border-emerald-400 text-emerald-900 hover:bg-emerald-200"
                                        : isOverdue
                                        ? "bg-red-100 border-[#C82333] text-[#C82333] hover:bg-red-200"
                                        : "bg-[#FAF8F5] border-slate-200 text-[#0F3D2E] hover:border-[#D4AF37] hover:bg-amber-50/40"
                                    }`}
                                  >
                                    <span className="flex items-center justify-center gap-1 text-[11px] font-extrabold leading-tight">
                                      {isPaid && (
                                        <CheckCircle2 className="w-3 h-3 shrink-0" />
                                      )}
                                      {isOverdue && (
                                        <AlertTriangle className="w-3 h-3 shrink-0" />
                                      )}
                                      ${inst.amount.toFixed(2)}
                                    </span>
                                    <span className="block text-[9px] font-bold uppercase tracking-wide mt-0.5 opacity-90">
                                      {isPaid
                                        ? "Pagado"
                                        : isOverdue
                                        ? "Atrasado"
                                        : "Pagar"}
                                    </span>
                                  </button>
                                </td>
                              );
                            })}
                          </tr>
                        );
                      })}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#1A2421]">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-[#0F3D2E] text-[#FAF8F5] border-b-2 border-[#D4AF37] shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#D4AF37] text-[#0F3D2E] flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <span className="font-serif font-bold text-sm sm:text-base block leading-tight truncate">
                INEGO INDUSTRIAS — ADMIN
              </span>
              <span className="text-[10px] uppercase tracking-[0.12em] sm:tracking-[0.18em] text-[#D4AF37] font-bold block truncate">
                Canasta Navideña 2027
                <span className="hidden sm:inline"> • {adminName}</span>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <Link
              href="/"
              className="px-2.5 py-2 sm:px-3 sm:py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold transition"
            >
              <span className="sm:hidden">Web</span>
              <span className="hidden sm:inline">Ver Landing</span>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Salir"
              className="inline-flex items-center gap-1.5 px-2.5 py-2 sm:px-3 sm:py-1.5 rounded-lg border border-white/20 hover:bg-white/10 text-xs font-semibold transition"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Salir</span>
            </button>
          </div>
        </div>
      </header>

      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className={`fixed top-20 left-4 right-4 sm:left-auto sm:right-5 sm:max-w-md z-50 px-4 py-3 rounded-xl shadow-xl border text-xs font-bold ${
              toast.type === "success"
                ? "bg-emerald-700 text-white border-emerald-500"
                : "bg-[#C82333] text-white border-red-400"
            }`}
          >
            {toast.text}
          </motion.div>
        )}
      </AnimatePresence>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 space-y-6">
        {/* KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="rounded-2xl bg-white border border-[#0F3D2E]/15 p-3.5 sm:p-5 shadow-sm">
            <div className="flex items-center justify-between text-[#0F3D2E]/70 gap-1">
              <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wider">
                Total Clientes
              </span>
              <Users className="w-4 h-4 text-[#D4AF37] shrink-0" />
            </div>
            <p className="text-2xl sm:text-3xl font-extrabold text-[#0F3D2E] mt-2 break-words">
              {kpis.totalClients}
            </p>
            <p className="text-[11px] text-[#52606D] mt-1">
              {kpis.disabledClients > 0
                ? `Activos • ${kpis.disabledClients} inhabilitado(s)`
                : "Registrados en campaña 2027"}
            </p>
          </div>

          <div className="rounded-2xl bg-white border border-[#0F3D2E]/15 p-3.5 sm:p-5 shadow-sm">
            <div className="flex items-center justify-between text-[#0F3D2E]/70 gap-1">
              <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wider">
                Canastas Activas
              </span>
              <ShoppingBasket className="w-4 h-4 text-[#D4AF37] shrink-0" />
            </div>
            <p className="text-2xl sm:text-3xl font-extrabold text-[#0F3D2E] mt-2 break-words">
              {kpis.activeSubscriptions}
            </p>
            <p className="text-[11px] text-[#52606D] mt-1">
              Suscripciones en curso
            </p>
          </div>

          <div className="rounded-2xl bg-white border border-[#0F3D2E]/15 p-3.5 sm:p-5 shadow-sm">
            <div className="flex items-center justify-between text-[#0F3D2E]/70 gap-1">
              <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wider">
                Recaudación del Mes
              </span>
              <DollarSign className="w-4 h-4 text-emerald-600 shrink-0" />
            </div>
            <p className="text-2xl sm:text-3xl font-extrabold text-emerald-700 mt-2 break-words">
              ${kpis.monthlyRevenue.toFixed(2)}
            </p>
            <p className="text-[11px] text-[#52606D] mt-1 break-words">
              Acumulado total: USD ${kpis.totalRevenue.toFixed(2)}
            </p>
          </div>

          <div className="rounded-2xl bg-white border border-[#0F3D2E]/15 p-3.5 sm:p-5 shadow-sm">
            <div className="flex items-center justify-between text-[#0F3D2E]/70 gap-1">
              <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wider">
                Cuotas Atrasadas
              </span>
              <AlertTriangle className="w-4 h-4 text-[#C82333] shrink-0" />
            </div>
            <p
              className={`text-2xl sm:text-3xl font-extrabold mt-2 break-words ${
                kpis.overdueInstallments > 0
                  ? "text-[#C82333]"
                  : "text-emerald-700"
              }`}
            >
              {kpis.overdueInstallments}
            </p>
            <p className="text-[11px] text-[#52606D] mt-1">
              Cotizaciones pendientes: {kpis.pendingQuotes}
            </p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2 border-b border-[#0F3D2E]/15 pb-3">
          {(
            [
              { id: "clients", label: "Clientes y Pagos", icon: Users },
              {
                id: "disabled",
                label: `Inhabilitados (${kpis.disabledClients})`,
                icon: UserX,
              },
              {
                id: "referrals",
                label: `Referidos (${kpis.earnedReferralsPending})`,
                icon: Gift,
              },
              {
                id: "quotes",
                label: `Corporativas (${kpis.pendingQuotes})`,
                icon: Building2,
              },
              { id: "recipes", label: "Recetas y Difusión", icon: ChefHat },
              { id: "settings", label: "Configuración", icon: Settings },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center justify-center sm:justify-start gap-2 px-3 sm:px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition ${
                  active
                    ? "bg-[#0F3D2E] text-white shadow-sm"
                    : "bg-white text-[#0F3D2E] border border-[#0F3D2E]/15 hover:border-[#D4AF37]"
                }`}
              >
                <Icon
                  className={`w-4 h-4 ${active ? "text-[#D4AF37]" : "text-[#0F3D2E]/70"}`}
                />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* TAB 1: CLIENTS & PAYMENTS (EXCEL-STYLE MATRIX TABLE) */}
        {activeTab === "clients" && (
          <div className="space-y-4">
            {/* Search & Legend Toolbar */}
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 bg-white p-3.5 sm:p-4 rounded-2xl border border-[#0F3D2E]/15 shadow-sm">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-[#52606D] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar por nombre, cédula, correo o teléfono..."
                  className="w-full pl-10 pr-4 py-2 rounded-xl bg-[#FAF8F5] border border-[#0F3D2E]/20 text-sm focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#52606D]">
                <span className="font-bold text-[#0F3D2E]">
                  {clients.length} cliente(s) •{" "}
                  {clients.reduce((sum, c) => sum + c.subscriptions.length, 0)}{" "}
                  canasta(s)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" />
                  Pagado
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-slate-300 border border-slate-400" />
                  Pendiente
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#C82333]" />
                  Atrasado
                </span>
                <span className="hidden sm:inline text-[11px] italic">
                  Clic en cualquier mes para registrar pago o ver recibo
                </span>
              </div>
            </div>

            <p className="lg:hidden text-[11px] font-semibold text-[#52606D] px-1">
              Desliza horizontalmente para ver todos los meses →
            </p>

            {/* Matrix Table */}
            {renderClientsMatrix(clients, loadingClients, "active")}
          </div>
        )}

        {/* TAB 2: DISABLED CLIENTS (PRESERVED HISTORY) */}
        {activeTab === "disabled" && (
          <div className="space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 bg-white p-3.5 sm:p-4 rounded-2xl border border-[#0F3D2E]/15 shadow-sm">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-[#52606D] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={disabledSearchQuery}
                  onChange={(e) => setDisabledSearchQuery(e.target.value)}
                  placeholder="Buscar inhabilitado por nombre, cédula o correo..."
                  className="w-full pl-10 pr-4 py-2 rounded-xl bg-[#FAF8F5] border border-[#0F3D2E]/20 text-sm focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#52606D]">
                <span className="font-bold text-[#0F3D2E]">
                  {disabledClients.length} inhabilitado(s)
                </span>
                <span className="text-[11px] italic">
                  Sus datos, contratos y comprobantes permanecen guardados. Puedes reactivarlos cuando deseen volver.
                </span>
              </div>
            </div>

            <p className="lg:hidden text-[11px] font-semibold text-[#52606D] px-1">
              Desliza horizontalmente para ver todos los meses →
            </p>

            {renderClientsMatrix(
              disabledClients,
              loadingDisabledClients,
              "disabled"
            )}
          </div>
        )}

        {/* TAB 3: REFERRALS */}
        {activeTab === "referrals" && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              <div className="rounded-2xl bg-white border border-[#0F3D2E]/15 p-3.5 sm:p-4 shadow-sm">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#52606D]">
                  Total Referidos
                </p>
                <p className="text-2xl font-extrabold text-[#0F3D2E] mt-1">
                  {referralsData.summary.totalReferrals}
                </p>
              </div>
              <div className="rounded-2xl bg-white border border-[#0F3D2E]/15 p-3.5 sm:p-4 shadow-sm">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#52606D]">
                  En Progreso (&lt;6 cuotas)
                </p>
                <p className="text-2xl font-extrabold text-amber-600 mt-1">
                  {referralsData.summary.inProgressCount}
                </p>
              </div>
              <div className="rounded-2xl bg-white border border-[#0F3D2E]/15 p-3.5 sm:p-4 shadow-sm">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#52606D]">
                  Pollos Ganados (Por Entregar)
                </p>
                <p className="text-2xl font-extrabold text-[#C82333] mt-1">
                  {referralsData.summary.earnedPendingDelivery}
                </p>
              </div>
              <div className="rounded-2xl bg-white border border-[#0F3D2E]/15 p-3.5 sm:p-4 shadow-sm">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#52606D]">
                  Pollos Entregados
                </p>
                <p className="text-2xl font-extrabold text-emerald-700 mt-1">
                  {referralsData.summary.deliveredCount}
                </p>
              </div>
            </div>

            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 bg-white p-3.5 sm:p-4 rounded-2xl border border-[#0F3D2E]/15 shadow-sm">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-[#52606D] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={referralsSearchQuery}
                  onChange={(e) => setReferralsSearchQuery(e.target.value)}
                  placeholder="Buscar por referente, referido, cédula o código..."
                  className="w-full pl-10 pr-4 py-2 rounded-xl bg-[#FAF8F5] border border-[#0F3D2E]/20 text-sm focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
                />
              </div>
              <p className="text-xs text-[#52606D]">
                Requisito: <strong className="text-[#0F3D2E]">6 cuotas pagadas</strong> en la primera canasta del referido y referente activo.
              </p>
            </div>

            <div className="rounded-2xl bg-white border border-[#0F3D2E]/15 shadow-sm overflow-hidden">
              {loadingReferrals ? (
                <div className="p-10 text-center text-xs text-[#52606D]">
                  <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-[#0F3D2E]" />
                  Cargando programa de referidos...
                </div>
              ) : referralsData.referrals.length === 0 ? (
                <div className="p-10 text-center text-xs text-[#52606D]">
                  Todavía no hay clientes registrados con código de referido.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left">
                    <thead>
                      <tr className="bg-[#0F3D2E] text-white text-xs">
                        <th className="px-4 py-3 font-bold uppercase tracking-wider">
                          Referente (Quien invitó)
                        </th>
                        <th className="px-4 py-3 font-bold uppercase tracking-wider">
                          Referido (1ra Canasta)
                        </th>
                        <th className="px-4 py-3 font-bold uppercase tracking-wider">
                          Progreso (6 cuotas)
                        </th>
                        <th className="px-4 py-3 font-bold uppercase tracking-wider">
                          Estado del Premio
                        </th>
                        <th className="px-4 py-3 font-bold uppercase tracking-wider text-right">
                          Acción
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#0F3D2E]/10 text-xs">
                      {referralsData.referrals.map((ref) => {
                        const pct = Math.min(
                          100,
                          Math.round(
                            (ref.paidInstallments / ref.requiredInstallments) *
                              100
                          )
                        );
                        return (
                          <tr key={ref.id} className="hover:bg-[#FAF8F5]/70">
                            <td className="px-4 py-3 align-middle">
                              <p className="font-bold text-sm text-[#0F3D2E]">
                                {ref.referrer.name}
                              </p>
                              <p className="text-[11px] text-[#52606D]">
                                C.I. {ref.referrer.cedula} • Código{" "}
                                <span className="font-mono font-bold text-[#0F3D2E]">
                                  {ref.codeUsed}
                                </span>
                              </p>
                              {ref.referrer.disabled && (
                                <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-slate-200 text-slate-700 text-[10px] font-bold">
                                  Referente inhabilitado
                                </span>
                              )}
                            </td>

                            <td className="px-4 py-3 align-middle">
                              <p className="font-bold text-sm text-[#0F3D2E]">
                                {ref.referred.name}
                              </p>
                              <p className="text-[11px] text-[#52606D]">
                                C.I. {ref.referred.cedula} •{" "}
                                {ref.firstSubscription
                                  ? `${ref.firstSubscription.comboName} (${ref.firstSubscription.contractCode})`
                                  : "Sin suscripción"}
                              </p>
                            </td>

                            <td className="px-4 py-3 align-middle min-w-[160px]">
                              <div className="flex items-center justify-between text-[11px] font-bold mb-1">
                                <span className="text-[#0F3D2E]">
                                  {Math.min(
                                    ref.paidInstallments,
                                    ref.requiredInstallments
                                  )}
                                  /{ref.requiredInstallments} cuotas
                                </span>
                                <span className="text-[#52606D]">{pct}%</span>
                              </div>
                              <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                                <div
                                  className={`h-full rounded-full ${
                                    ref.paidInstallments >=
                                    ref.requiredInstallments
                                      ? "bg-emerald-600"
                                      : "bg-[#D4AF37]"
                                  }`}
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            </td>

                            <td className="px-4 py-3 align-middle">
                              {ref.status === "ENTREGADO" ? (
                                <div className="space-y-0.5">
                                  <span className="inline-block px-2.5 py-1 rounded-full bg-emerald-700 text-white text-[10px] font-bold">
                                    Entregado ({ref.rewardItem})
                                  </span>
                                  {ref.rewardDeliveredAt && (
                                    <p className="text-[10px] text-[#52606D]">
                                      {new Date(
                                        ref.rewardDeliveredAt
                                      ).toLocaleDateString("es-EC", {
                                        day: "2-digit",
                                        month: "short",
                                        year: "numeric",
                                      })}
                                    </p>
                                  )}
                                </div>
                              ) : ref.status === "GANADO" ? (
                                <span className="inline-block px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 text-[10px] font-bold">
                                  ¡Pollo ganado! Listo para entregar
                                </span>
                              ) : ref.status === "REFERENTE_INHABILITADO" ? (
                                <span className="inline-block px-2.5 py-1 rounded-full bg-slate-200 text-slate-700 text-[10px] font-bold">
                                  Referente inhabilitado
                                </span>
                              ) : ref.status === "REFERIDO_INHABILITADO" ? (
                                <span className="inline-block px-2.5 py-1 rounded-full bg-slate-200 text-slate-700 text-[10px] font-bold">
                                  Referido inhabilitado
                                </span>
                              ) : (
                                <span className="inline-block px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 text-[10px] font-bold">
                                  En progreso
                                </span>
                              )}
                            </td>

                            <td className="px-4 py-3 align-middle text-right">
                              {ref.status === "GANADO" ? (
                                <button
                                  type="button"
                                  disabled={updatingReferralId === ref.id}
                                  onClick={() =>
                                    handleToggleReferralDelivery(ref, true)
                                  }
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-[11px] font-semibold transition"
                                >
                                  {updatingReferralId === ref.id ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  ) : (
                                    <Gift className="w-3.5 h-3.5" />
                                  )}
                                  Marcar Pollo Entregado
                                </button>
                              ) : ref.status === "ENTREGADO" ? (
                                <button
                                  type="button"
                                  disabled={updatingReferralId === ref.id}
                                  onClick={() =>
                                    handleToggleReferralDelivery(ref, false)
                                  }
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#0F3D2E]/20 hover:bg-slate-100 disabled:opacity-60 text-[#52606D] text-[11px] font-semibold transition"
                                >
                                  Revertir
                                </button>
                              ) : (
                                <span className="text-[11px] text-[#52606D] italic">
                                  Pendiente
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 4: CORPORATE QUOTES */}
        {activeTab === "quotes" && (
          <div className="rounded-2xl bg-white border border-[#0F3D2E]/15 shadow-sm overflow-hidden">
            <div className="px-4 py-4 sm:px-6 border-b border-[#0F3D2E]/10 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-serif text-xl font-bold text-[#0F3D2E]">
                Solicitudes Corporativas (10+ canastas)
              </h2>
              <span className="text-xs font-semibold text-[#52606D]">
                {quotes.length} registro(s)
              </span>
            </div>

            {loadingQuotes ? (
              <div className="p-10 text-center text-xs text-[#52606D]">
                Cargando cotizaciones...
              </div>
            ) : quotes.length === 0 ? (
              <div className="p-10 text-center text-sm text-[#52606D]">
                Todavía no hay solicitudes corporativas registradas.
              </div>
            ) : (
              <div className="divide-y divide-[#0F3D2E]/10">
                {quotes.map((q) => (
                  <div
                    key={q.id}
                    className="p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-serif text-lg font-bold text-[#0F3D2E]">
                          {q.companyName}
                        </h3>
                        <span className="px-2.5 py-0.5 rounded-full bg-[#D4AF37]/25 text-[#0F3D2E] text-xs font-extrabold">
                          {q.quantity} canastas
                        </span>
                      </div>
                      <p className="text-xs text-[#52606D]">
                        Contacto: <strong>{q.contactName}</strong> • {q.email} •{" "}
                        {q.phone}
                      </p>
                      {q.notes && (
                        <p className="text-xs text-[#2C3531] bg-[#FAF8F5] p-2.5 rounded-lg border border-[#0F3D2E]/10 mt-1">
                          {q.notes}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      <select
                        value={q.status}
                        onChange={(e) =>
                          handleQuoteStatusChange(
                            q.id,
                            e.target.value as CorporateQuoteItem["status"]
                          )
                        }
                        className="px-3 py-2 rounded-xl border border-[#0F3D2E]/20 bg-[#FAF8F5] text-xs font-bold text-[#0F3D2E]"
                      >
                        <option value="PENDIENTE">PENDIENTE</option>
                        <option value="CONTACTADO">CONTACTADO</option>
                        <option value="COTIZADO">COTIZADO</option>
                        <option value="CERRADO">CERRADO</option>
                      </select>

                      <a
                        href={buildWhatsappUrl(
                          `Hola ${q.contactName} de ${q.companyName}, te contactamos de INEGO INDUSTRIAS respecto a tu cotización de ${q.quantity} canastas navideñas 2027.`
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#25D366] text-[#082414] text-xs font-bold"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        WhatsApp
                      </a>

                      <a
                        href={`mailto:${q.email}?subject=Cotización Canastas Navideñas 2027 - INEGO INDUSTRIAS`}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#0F3D2E] text-white text-xs font-semibold"
                      >
                        <Mail className="w-3.5 h-3.5 text-[#D4AF37]" />
                        Correo
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: RECIPES & BROADCAST */}
        {activeTab === "recipes" && (
          <div className="space-y-6">
            {/* Gemini AI Monthly Recipe Automation Card */}
            <div className="rounded-2xl bg-gradient-to-br from-[#0F3D2E] to-[#144D3A] text-[#FAF8F5] p-4 sm:p-6 shadow-md border border-[#D4AF37]/50 space-y-5">
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#D4AF37]/20 border border-[#D4AF37]/50 text-[#F3E5AB] text-[11px] font-bold uppercase tracking-wider">
                    <Sparkles className="w-3.5 h-3.5 text-[#D4AF37]" />
                    Gemini 2.5 Flash • Envío Automático Día 15 de cada mes
                  </span>
                  <h2 className="font-serif text-xl sm:text-2xl font-bold text-white mt-2">
                    Receta Navideña Mensual con Inteligencia Artificial
                  </h2>
                  <p className="text-xs text-[#FAF8F5]/80 mt-1 max-w-2xl">
                    Genera automáticamente recetas ecuatorianas únicas usando los
                    ingredientes de la Canasta Navideña 2027 sin repetir títulos
                    anteriores (con respaldo automático en base de datos si Gemini
                    no está disponible).
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={handleGenerateAiPreview}
                    disabled={generatingAi || sendingAiNow}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#D4AF37] hover:bg-[#e5c14f] disabled:opacity-60 text-[#0F3D2E] text-xs font-extrabold shadow-sm transition"
                  >
                    {generatingAi ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Sparkles className="w-4 h-4" />
                    )}
                    Generar vista previa con IA
                  </button>

                  <button
                    type="button"
                    onClick={handleSendAiRecipeNow}
                    disabled={sendingAiNow || generatingAi}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#C82333] hover:bg-[#a91c2a] disabled:opacity-60 text-white text-xs font-bold shadow-md transition"
                  >
                    {sendingAiNow ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Send className="w-4 h-4" />
                    )}
                    Enviar receta ahora
                  </button>
                </div>
              </div>

              {aiPreview && (
                <div className="rounded-2xl bg-[#FAF8F5] text-[#1A2421] p-5 border border-[#D4AF37] space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#0F3D2E]/10 pb-3">
                    <div>
                      <span
                        className={`inline-block text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                          aiPreview.source === "GEMINI"
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-amber-100 text-amber-900"
                        }`}
                      >
                        {aiPreview.source === "GEMINI"
                          ? "Generada por Gemini 2.5 Flash"
                          : "Receta de Respaldo BD"}
                      </span>
                      <h3 className="font-serif text-lg sm:text-xl font-bold text-[#0F3D2E] mt-1">
                        🎄 {aiPreview.recipe.title}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setAiPreview(null)}
                      className="p-1.5 rounded-lg text-[#52606D] hover:bg-[#0F3D2E]/10"
                      aria-label="Cerrar vista previa"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {aiPreview.fallbackReason && (
                    <p className="text-[11px] text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                      <strong>Nota:</strong> {aiPreview.fallbackReason}
                    </p>
                  )}

                  <p className="text-sm text-[#2C3531] leading-relaxed">
                    {aiPreview.recipe.intro}
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="rounded-xl bg-white p-4 border border-[#0F3D2E]/10">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-[#0F3D2E] mb-2">
                        Ingredientes
                      </h4>
                      <ul className="list-disc pl-5 space-y-1 text-xs text-[#2C3531]">
                        {aiPreview.recipe.ingredients.map((ing, i) => (
                          <li key={i}>{ing}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="rounded-xl bg-white p-4 border border-[#0F3D2E]/10">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-[#0F3D2E] mb-2">
                        Preparación
                      </h4>
                      <ol className="list-decimal pl-5 space-y-1.5 text-xs text-[#2C3531]">
                        {aiPreview.recipe.steps.map((step, i) => (
                          <li key={i}>{step}</li>
                        ))}
                      </ol>
                    </div>
                  </div>

                  <div className="rounded-xl bg-[#FFF8E7] border-l-4 border-[#D4AF37] p-3.5 text-xs text-[#1A2421]">
                    <strong className="text-[#C82333] uppercase block mb-0.5">
                      ✨ Consejo del Chef INEGO
                    </strong>
                    {aiPreview.recipe.chefTip}
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <form
                onSubmit={handleSendRecipe}
                className="lg:col-span-7 rounded-2xl bg-white border border-[#0F3D2E]/15 p-4 sm:p-6 shadow-sm space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div>
                    <h2 className="font-serif text-xl font-bold text-[#0F3D2E]">
                      Redactar Receta o Aviso Manual
                    </h2>
                    <p className="text-xs text-[#52606D]">
                      Se enviará por SMTP a todos los clientes con suscripciones
                      activas.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setRecipeTitle(
                        "🎄 Receta Especial: Pavo / Pierna al Vino Navideño"
                      );
                      setRecipeContent(SAMPLE_RECIPE_HTML);
                    }}
                    className="self-start sm:self-auto px-3 py-1.5 rounded-lg bg-[#D4AF37]/20 text-[#0F3D2E] text-xs font-bold hover:bg-[#D4AF37]/35 transition shrink-0"
                  >
                    Cargar ejemplo
                  </button>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#0F3D2E] mb-1">
                    Asunto / Título de la Receta *
                  </label>
                  <input
                    type="text"
                    required
                    value={recipeTitle}
                    onChange={(e) => setRecipeTitle(e.target.value)}
                    placeholder="Ej. Secreto para un Pavo Navideño Jugoso"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#0F3D2E]/20 text-sm focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#0F3D2E] mb-1">
                    Contenido (texto o HTML simple) *
                  </label>
                  <textarea
                    rows={8}
                    required
                    value={recipeContent}
                    onChange={(e) => setRecipeContent(e.target.value)}
                    placeholder="Escribe aquí la receta, ingredientes, tips o anuncio para tus clientes..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#0F3D2E]/20 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={sendingRecipe}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#0F3D2E] hover:bg-[#185A44] disabled:opacity-60 text-white text-sm font-semibold shadow-md transition"
                >
                  {sendingRecipe ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4 text-[#D4AF37]" />
                  )}
                  Enviar Difusión Manual
                </button>
              </form>

              <div className="lg:col-span-5 rounded-2xl bg-white border border-[#0F3D2E]/15 p-4 sm:p-6 shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-serif text-lg font-bold text-[#0F3D2E]">
                    Historial de Recetas Enviadas
                  </h3>
                  <span className="text-xs font-semibold text-[#52606D]">
                    {campaigns.length} envío(s)
                  </span>
                </div>
                {campaigns.length === 0 ? (
                  <p className="text-xs text-[#52606D]">
                    Aún no has enviado recetas o comunicados.
                  </p>
                ) : (
                  <div className="space-y-3 max-h-[460px] overflow-y-auto">
                    {campaigns.map((c) => (
                      <div
                        key={c.id}
                        className="p-3.5 rounded-xl bg-[#FAF8F5] border border-[#0F3D2E]/10"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-bold text-sm text-[#0F3D2E]">
                            {c.title}
                          </p>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#0F3D2E]/10 text-[#0F3D2E] shrink-0">
                            {c.source || "MANUAL"}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#52606D] mt-1">
                          Enviado a <strong>{c.recipientsCount}</strong>{" "}
                          cliente(s) •{" "}
                          {new Date(c.sentAt).toLocaleString("es-EC", {
                            dateStyle: "medium",
                            timeStyle: "short",
                          })}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: SETTINGS */}
        {activeTab === "settings" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            <div className="rounded-2xl bg-white border border-[#0F3D2E]/15 p-4 sm:p-6 shadow-sm space-y-5">
              <div>
                <h2 className="font-serif text-xl font-bold text-[#0F3D2E]">
                  Configuración de Automatización de Atrasos
                </h2>
                <p className="text-xs text-[#52606D] mt-1">
                  Define el día límite de pago de cada mes. Al pasar esta fecha,
                  el cron job automático marcará las cuotas pendientes como{" "}
                  <strong className="text-[#C82333]">ATRASADO</strong> y enviará
                  un recordatorio por correo.
                </p>
              </div>

              <form onSubmit={handleSaveSettings} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-[#0F3D2E] mb-1.5">
                    Día límite de pago mensual (1 al 28)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={28}
                    required
                    value={dueDayOfMonth}
                    onChange={(e) => setDueDayOfMonth(Number(e.target.value))}
                    className="w-32 px-3.5 py-2.5 rounded-xl border border-[#0F3D2E]/20 text-base font-bold text-[#0F3D2E]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={savingSettings}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0F3D2E] hover:bg-[#185A44] disabled:opacity-60 text-white text-sm font-semibold transition"
                >
                  {savingSettings && (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  )}
                  Guardar Día Límite
                </button>
              </form>

              <div className="pt-5 border-t border-[#0F3D2E]/10 space-y-2.5">
                <h3 className="font-serif text-base font-bold text-[#0F3D2E]">
                  Revisión Manual de Cuotas Atrasadas
                </h3>
                <p className="text-xs text-[#52606D]">
                  Ejecuta inmediatamente el proceso automático de{" "}
                  <code className="font-mono bg-[#FAF8F5] px-1.5 py-0.5 rounded">
                    /api/cron/check-overdue
                  </code>{" "}
                  para marcar cuotas vencidas y enviar recordatorios SMTP.
                </p>
                <button
                  type="button"
                  onClick={handleRunOverdueCheck}
                  disabled={runningCron}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#C82333] hover:bg-[#a91c2a] disabled:opacity-60 text-white text-xs font-semibold transition"
                >
                  {runningCron && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Ejecutar Revisión de Atrasos Ahora
                </button>
              </div>
            </div>

            {/* SMTP Diagnostics & Test Email */}
            <div className="rounded-2xl bg-white border border-[#0F3D2E]/15 p-4 sm:p-6 shadow-sm space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="font-serif text-xl font-bold text-[#0F3D2E]">
                    Correo Electrónico y Protocolo SMTP (Hostinger)
                  </h2>
                  <p className="text-xs text-[#52606D] mt-1">
                    Verifica la conexión SMTP del servidor y envía un correo de
                    prueba en vivo.
                  </p>
                </div>
                {smtpConfig && (
                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0 ${
                      smtpConfig.configured
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-amber-100 text-amber-900"
                    }`}
                  >
                    {smtpConfig.configured
                      ? "SMTP Configurado"
                      : "SMTP_PASS pendiente"}
                  </span>
                )}
              </div>

              {smtpConfig && (
                <div className="rounded-xl bg-[#FAF8F5] border border-[#0F3D2E]/10 p-3.5 text-xs space-y-1.5 text-[#2C3531]">
                  <p className="break-all">
                    <strong className="text-[#0F3D2E]">Host:</strong>{" "}
                    {smtpConfig.host}
                  </p>
                  <p>
                    <strong className="text-[#0F3D2E]">Puerto / Protocolo:</strong>{" "}
                    {smtpConfig.port} ({smtpConfig.protocol})
                  </p>
                  <p className="break-all">
                    <strong className="text-[#0F3D2E]">Usuario SMTP:</strong>{" "}
                    {smtpConfig.user || "Sin configurar"}
                  </p>
                  <p className="break-all">
                    <strong className="text-[#0F3D2E]">Remitente (From):</strong>{" "}
                    {smtpConfig.from}
                  </p>
                </div>
              )}

              <form onSubmit={handleTestSmtp} className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-[#0F3D2E] mb-1.5">
                    Enviar correo de prueba a:
                  </label>
                  <input
                    type="email"
                    required
                    value={smtpTestTo}
                    onChange={(e) => setSmtpTestTo(e.target.value)}
                    placeholder="tucorreo@ejemplo.com"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#0F3D2E]/20 text-sm focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={testingSmtp}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#0F3D2E] hover:bg-[#185A44] disabled:opacity-60 text-white text-xs sm:text-sm font-semibold transition"
                >
                  {testingSmtp ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4 text-[#D4AF37]" />
                  )}
                  Verificar SMTP y Enviar Correo de Prueba
                </button>
              </form>

              {smtpResult && (
                <div
                  className={`p-3.5 rounded-xl border text-xs space-y-1 ${
                    smtpResult.ok
                      ? "bg-emerald-50 border-emerald-300 text-emerald-900"
                      : "bg-red-50 border-[#C82333]/40 text-[#C82333]"
                  }`}
                >
                  <p className="font-bold">
                    {smtpResult.message} (etapa: {smtpResult.stage})
                  </p>
                  {smtpResult.error && (
                    <p className="font-mono text-[11px] break-all">
                      Detalle: {smtpResult.error}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Payment Recording / Receipt Inspection Modal */}
      <AnimatePresence>
        {payTarget && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="w-full max-w-md max-h-[92dvh] overflow-y-auto rounded-2xl bg-[#FAF8F5] border border-[#D4AF37]/50 shadow-2xl"
            >
              <div className="bg-[#0F3D2E] text-white px-4 py-3.5 sm:px-6 sm:py-4 flex items-center justify-between gap-2 border-b-2 border-[#D4AF37]">
                <div className="min-w-0">
                  <p className="text-[11px] uppercase tracking-widest text-[#D4AF37] font-bold truncate">
                    {payTarget.contractCode}
                  </p>
                  <h3 className="font-serif text-base sm:text-lg font-bold">
                    Cuota de {payTarget.installment.monthName} — USD $
                    {payTarget.installment.amount.toFixed(2)}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setPayTarget(null)}
                  className="p-1.5 rounded-lg hover:bg-white/10 shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {payTarget.installment.status === "PAGADO" ? (
                <div className="p-4 sm:p-6 space-y-4 text-sm">
                  <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-semibold flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    Esta cuota ya está marcada como PAGADA.
                  </div>

                  <div className="space-y-1.5 text-xs text-[#2C3531]">
                    <p>
                      <strong>Cliente:</strong> {payTarget.clientName}
                    </p>
                    <p>
                      <strong>Recibo:</strong>{" "}
                      <span className="font-mono font-bold">
                        {payTarget.installment.receiptCode}
                      </span>
                    </p>
                    <p>
                      <strong>Método:</strong>{" "}
                      {payTarget.installment.paymentMethod}
                    </p>
                    <p>
                      <strong>Comprobante:</strong>{" "}
                      {payTarget.installment.referenceNumber}
                    </p>
                  </div>

                  <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setPayTarget(null)}
                      className="w-full sm:w-auto px-4 py-2.5 sm:py-2 rounded-xl border border-[#0F3D2E]/20 text-xs font-semibold text-center"
                    >
                      Cerrar
                    </button>
                    <a
                      href={`/api/installments/${payTarget.installment.id}/receipt-pdf`}
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 sm:py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold"
                    >
                      <Download className="w-4 h-4" />
                      Descargar Recibo PDF
                    </a>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleRecordPayment} className="p-4 sm:p-6 space-y-4">
                  <div className="text-xs text-[#52606D] space-y-0.5">
                    <p>
                      <strong className="text-[#0F3D2E]">Cliente:</strong>{" "}
                      {payTarget.clientName}
                    </p>
                    <p>
                      <strong className="text-[#0F3D2E]">Combo:</strong>{" "}
                      {payTarget.comboName}
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#0F3D2E] mb-1">
                      Método / Banco *
                    </label>
                    <select
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#0F3D2E]/20 bg-white text-sm"
                    >
                      {PAYMENT_METHODS.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#0F3D2E] mb-1">
                      Número de Comprobante / Referencia *
                    </label>
                    <input
                      type="text"
                      required
                      value={referenceNumber}
                      onChange={(e) => setReferenceNumber(e.target.value)}
                      placeholder="Ej. TRF-8849201"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#0F3D2E]/20 bg-white text-sm"
                    />
                  </div>

                  <div className="flex flex-col-reverse sm:flex-row justify-end gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={() => setPayTarget(null)}
                      className="w-full sm:w-auto px-4 py-2.5 sm:py-2 rounded-xl border border-[#0F3D2E]/20 text-xs font-semibold text-center"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={submittingPay}
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-5 py-2.5 sm:py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-xs font-semibold shadow-md"
                    >
                      {submittingPay && (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      )}
                      Confirmar Pago y Emitir Recibo
                    </button>
                  </div>
                </form>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Disable Client Confirmation Modal */}
      <AnimatePresence>
        {disableTarget && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="w-full max-w-md max-h-[92dvh] overflow-y-auto rounded-2xl bg-[#FAF8F5] border border-[#C82333]/40 shadow-2xl"
            >
              <div className="bg-[#0F3D2E] text-white px-4 py-3.5 sm:px-6 sm:py-4 flex items-center justify-between gap-2 border-b-2 border-[#D4AF37]">
                <div className="min-w-0">
                  <p className="text-[11px] uppercase tracking-widest text-[#D4AF37] font-bold">
                    Inhabilitar Cliente
                  </p>
                  <h3 className="font-serif text-base sm:text-lg font-bold truncate">
                    {disableTarget.name}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setDisableTarget(null)}
                  className="p-1.5 rounded-lg hover:bg-white/10 shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleDisableClient} className="p-4 sm:p-6 space-y-4">
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 text-xs space-y-1">
                  <p className="font-bold">Su perfil NO será eliminado.</p>
                  <p className="leading-relaxed">
                    Todos sus datos personales, contratos, pagos y recibos quedarán guardados en la pestaña{" "}
                    <strong>Inhabilitados</strong>. El cliente ya no podrá iniciar sesión ni realizar nuevas acciones hasta que lo reactives.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#0F3D2E] mb-1">
                    Motivo de retiro o inhabilitación (opcional)
                  </label>
                  <input
                    type="text"
                    maxLength={500}
                    value={disableReason}
                    onChange={(e) => setDisableReason(e.target.value)}
                    placeholder="Ej. Solicitó retiro voluntario de la campaña"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#0F3D2E]/20 bg-white text-sm"
                  />
                </div>

                <div className="flex flex-col-reverse sm:flex-row justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setDisableTarget(null)}
                    className="w-full sm:w-auto px-4 py-2.5 sm:py-2 rounded-xl border border-[#0F3D2E]/20 text-xs font-semibold text-center"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={updatingUserStatus}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-5 py-2.5 sm:py-2 rounded-xl bg-[#C82333] hover:bg-[#a91d2b] disabled:opacity-60 text-white text-xs font-semibold shadow-md"
                  >
                    {updatingUserStatus && (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    )}
                    Confirmar Inhabilitación
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
