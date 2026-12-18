"use client";

import { Fragment, useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  Building2,
  Camera,
  CheckCircle2,
  ChefHat,
  DollarSign,
  Download,
  Edit3,
  ExternalLink,
  FileText,
  Gift,
  History,
  Loader2,
  LogOut,
  Mail,
  Menu,
  MessageCircle,
  Printer,
  RotateCcw,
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
import {
  buildWhatsappUrl,
  DEFAULT_SITE_CONFIG,
  INSTALLMENT_MONTHS,
  type SiteConfigData,
} from "@/lib/constants";
import type {
  DashboardInstallment,
  DashboardSubscription,
} from "@/components/dashboard/DashboardClient";
import type { AdminReferralItem, AdminReferralsData } from "@/lib/referrals";
import type { InstallmentPaymentItem } from "@/lib/installment-payments";
import type { AdminCancellationItem } from "@/lib/cancellations";
import AdminAuditTab from "@/components/admin/AdminAuditTab";
import AdminCorporateTab from "@/components/admin/AdminCorporateTab";
import AdminSiteSettingsCard from "@/components/admin/AdminSiteSettingsCard";
import AdminEmailMarketingTab from "@/components/admin/AdminEmailMarketingTab";
import AdminTestimonialsTab from "@/components/admin/AdminTestimonialsTab";
import AdminBulkReceiptsModal from "@/components/admin/AdminBulkReceiptsModal";

interface AdminKpis {
  totalClients: number;
  disabledClients: number;
  activeSubscriptions: number;
  monthlyRevenue: number;
  monthlyPaymentsCount: number;
  totalRevenue: number;
  overdueInstallments: number;
  pendingQuotes: number;
  pendingCancellations: number;
  activeCorporateOrders: number;
  marketingSubscribedCount: number;
  pendingTestimonials: number;
  approvedTestimonials: number;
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
  initialSiteConfig,
}: {
  adminName: string;
  initialSiteConfig?: SiteConfigData;
}) {
  const router = useRouter();
  const [siteConfig, setSiteConfig] = useState<SiteConfigData>(
    initialSiteConfig || DEFAULT_SITE_CONFIG
  );
  const [activeTab, setActiveTab] = useState<
    | "clients"
    | "disabled"
    | "marketing"
    | "testimonials"
    | "referrals"
    | "quotes"
    | "audit"
    | "recipes"
    | "settings"
  >("clients");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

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
    pendingCancellations: 0,
    activeCorporateOrders: 0,
    marketingSubscribedCount: 0,
    pendingTestimonials: 0,
    approvedTestimonials: 0,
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

  // Bulk physical-control receipts modal (4 per A4 vertical)
  const [bulkReceiptsOpen, setBulkReceiptsOpen] = useState(false);
  const [bulkReceiptsMode, setBulkReceiptsMode] = useState<"month" | "client">(
    "month"
  );
  const [bulkReceiptsUserId, setBulkReceiptsUserId] = useState("");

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

  // Payment modal (supports partial payments, edit, and undo)
  const [payTarget, setPayTarget] = useState<SelectedPayTarget | null>(null);
  const [payAmount, setPayAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState(PAYMENT_METHODS[0]);
  const [referenceNumber, setReferenceNumber] = useState("");
  const [payNotes, setPayNotes] = useState("");
  const [submittingPay, setSubmittingPay] = useState(false);
  const [editingPayItem, setEditingPayItem] =
    useState<InstallmentPaymentItem | null>(null);
  const [editPayAmount, setEditPayAmount] = useState("");
  const [editPayMethod, setEditPayMethod] = useState(PAYMENT_METHODS[0]);
  const [editPayRef, setEditPayRef] = useState("");
  const [editPayNotes, setEditPayNotes] = useState("");
  const [undoPayItem, setUndoPayItem] = useState<InstallmentPaymentItem | null>(
    null
  );
  const [undoPayReason, setUndoPayReason] = useState("");

  // Cancellation requests
  const [cancellations, setCancellations] = useState<AdminCancellationItem[]>(
    []
  );
  const [resolvingCancelId, setResolvingCancelId] = useState<string | null>(
    null
  );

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
      if (data.siteConfig) {
        setSiteConfig(data.siteConfig);
      }
    }
  }, []);

  const fetchCancellations = useCallback(async () => {
    const res = await fetch("/api/admin/cancellations");
    if (res.ok) {
      const data = await res.json();
      setCancellations(data.requests || []);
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
    fetchCancellations();
    fetchSmtpConfig();
  }, [fetchOverview, fetchClients, fetchCancellations, fetchSmtpConfig]);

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

  async function handleResolveCancellation(
    requestId: string,
    decision: "approve" | "reject"
  ) {
    setResolvingCancelId(requestId);
    try {
      const res = await fetch(`/api/admin/cancellations/${requestId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast("error", data.error || "No se pudo resolver la solicitud.");
      } else {
        showToast(
          "success",
          decision === "approve"
            ? "Cancelación aprobada. El pedido cambió a CANCELADA conservando su historial."
            : "Solicitud rechazada. El pedido sigue activo."
        );
        await Promise.all([
          fetchCancellations(),
          fetchClients(searchQuery),
          fetchOverview(),
        ]);
      }
    } catch {
      showToast("error", "Error de conexión al resolver cancelación.");
    } finally {
      setResolvingCancelId(null);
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
          body: JSON.stringify({
            amount: Number(payAmount),
            paymentMethod,
            referenceNumber,
            notes: payNotes.trim() || undefined,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        showToast("error", data.error || "No se pudo registrar el pago.");
      } else {
        showToast("success", data.message || "Pago registrado con éxito.");
        setReferenceNumber("");
        setPayNotes("");
        setPayTarget((prev) =>
          prev && data.installment
            ? {
                ...prev,
                installment: {
                  ...prev.installment,
                  ...data.installment,
                },
              }
            : null
        );
        if (data.installment?.remainingAmount !== undefined) {
          setPayAmount(Number(data.installment.remainingAmount).toFixed(2));
        }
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

  async function handleEditPayment(e: React.FormEvent) {
    e.preventDefault();
    if (!payTarget || !editingPayItem) return;
    setSubmittingPay(true);
    try {
      const res = await fetch(
        `/api/admin/installments/${payTarget.installment.id}/pay`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            paymentId: editingPayItem.id,
            amount: Number(editPayAmount),
            paymentMethod: editPayMethod,
            referenceNumber: editPayRef,
            notes: editPayNotes.trim() || undefined,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        showToast("error", data.error || "No se pudo editar el pago.");
      } else {
        showToast("success", data.message || "Pago actualizado.");
        setEditingPayItem(null);
        setPayTarget((prev) =>
          prev && data.installment
            ? {
                ...prev,
                installment: {
                  ...prev.installment,
                  ...data.installment,
                },
              }
            : prev
        );
        if (data.installment?.remainingAmount !== undefined) {
          setPayAmount(Number(data.installment.remainingAmount).toFixed(2));
        }
        await Promise.all([
          fetchClients(searchQuery),
          fetchDisabledClients(disabledSearchQuery),
          fetchReferrals(referralsSearchQuery),
          fetchOverview(),
        ]);
      }
    } catch {
      showToast("error", "Error de conexión al editar el pago.");
    } finally {
      setSubmittingPay(false);
    }
  }

  async function handleUndoPayment() {
    if (!payTarget || !undoPayItem) return;
    setSubmittingPay(true);
    try {
      const res = await fetch(
        `/api/admin/installments/${payTarget.installment.id}/pay`,
        {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            paymentId: undoPayItem.id,
            reason: undoPayReason.trim() || undefined,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        showToast("error", data.error || "No se pudo deshacer el pago.");
      } else {
        showToast("success", data.message || "Pago revertido.");
        setUndoPayItem(null);
        setUndoPayReason("");
        setPayTarget((prev) =>
          prev && data.installment
            ? {
                ...prev,
                installment: {
                  ...prev.installment,
                  ...data.installment,
                },
              }
            : prev
        );
        if (data.installment?.remainingAmount !== undefined) {
          setPayAmount(Number(data.installment.remainingAmount).toFixed(2));
        }
        await Promise.all([
          fetchClients(searchQuery),
          fetchDisabledClients(disabledSearchQuery),
          fetchReferrals(referralsSearchQuery),
          fetchOverview(),
        ]);
      }
    } catch {
      showToast("error", "Error de conexión al revertir el pago.");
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
                    `Hola ${client.name}, te escribimos de INEGO INDUSTRIAS respecto a tu Canasta Navideña 2027.`,
                    siteConfig.whatsappUrl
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
                        {mode === "active" && (
                          <button
                            type="button"
                            onClick={() => {
                              setBulkReceiptsMode("client");
                              setBulkReceiptsUserId(client.id);
                              setBulkReceiptsOpen(true);
                            }}
                            title="Imprimir talonario de 11 meses (4 por hoja A4)"
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#0F3D2E]/10 hover:bg-[#0F3D2E]/20 text-[#0F3D2E] text-[10px] font-bold transition"
                          >
                            <Printer className="w-3 h-3" />
                            Talonario
                          </button>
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
                                {sub.status !== "ACTIVA" && (
                                  <span
                                    className={`px-1.5 py-0.5 rounded font-bold ${
                                      sub.status === "CANCELADA"
                                        ? "bg-slate-200 text-slate-700"
                                        : "bg-emerald-100 text-emerald-800"
                                    }`}
                                  >
                                    {sub.status}
                                  </span>
                                )}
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
                              const paidAmt =
                                inst.paidAmount ?? (isPaid ? inst.amount : 0);
                              const remainingAmt =
                                inst.remainingAmount ??
                                Math.max(0, inst.amount - paidAmt);
                              const isPartial = !isPaid && paidAmt > 0;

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
                                      setPayAmount(remainingAmt.toFixed(2));
                                      setReferenceNumber("");
                                      setPayNotes("");
                                      setEditingPayItem(null);
                                      setUndoPayItem(null);
                                    }}
                                    className={`w-full rounded-lg px-2 py-1.5 border text-center transition cursor-pointer ${
                                      isPaid
                                        ? "bg-emerald-100 border-emerald-400 text-emerald-900 hover:bg-emerald-200"
                                        : isPartial
                                        ? "bg-amber-100 border-amber-400 text-amber-950 hover:bg-amber-200"
                                        : isOverdue
                                        ? "bg-red-100 border-[#C82333] text-[#C82333] hover:bg-red-200"
                                        : "bg-[#FAF8F5] border-slate-200 text-[#0F3D2E] hover:border-[#D4AF37] hover:bg-amber-50/40"
                                    }`}
                                  >
                                    <span className="flex items-center justify-center gap-1 text-[11px] font-extrabold leading-tight">
                                      {isPaid && (
                                        <CheckCircle2 className="w-3 h-3 shrink-0" />
                                      )}
                                      {isOverdue && !isPartial && (
                                        <AlertTriangle className="w-3 h-3 shrink-0" />
                                      )}
                                      {isPartial
                                        ? `$${paidAmt.toFixed(2)}/${inst.amount.toFixed(2)}`
                                        : `$${inst.amount.toFixed(2)}`}
                                    </span>
                                    <span className="block text-[9px] font-bold uppercase tracking-wide mt-0.5 opacity-90">
                                      {isPaid
                                        ? "Pagado"
                                        : isPartial
                                        ? "Abonado"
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

  const navGroups = [
    {
      title: "Operación",
      items: [
        {
          id: "clients" as const,
          label: "Clientes y Pagos",
          icon: Users,
          badge:
            kpis.pendingCancellations > 0
              ? `${kpis.pendingCancellations}`
              : null,
          badgeAlert: kpis.pendingCancellations > 0,
        },
        {
          id: "disabled" as const,
          label: "Inhabilitados",
          icon: UserX,
          badge: `${kpis.disabledClients}`,
          badgeAlert: false,
        },
      ],
    },
    {
      title: "Marketing y Crecimiento",
      items: [
        {
          id: "marketing" as const,
          label: "Email Marketing",
          icon: Mail,
          badge: `${kpis.marketingSubscribedCount}`,
          badgeAlert: false,
        },
        {
          id: "testimonials" as const,
          label: "Galería y Testimonios",
          icon: Camera,
          badge:
            kpis.pendingTestimonials > 0
              ? `${kpis.pendingTestimonials}`
              : `${kpis.approvedTestimonials}`,
          badgeAlert: kpis.pendingTestimonials > 0,
        },
        {
          id: "referrals" as const,
          label: "Referidos",
          icon: Gift,
          badge:
            kpis.earnedReferralsPending > 0
              ? `${kpis.earnedReferralsPending}`
              : null,
          badgeAlert: false,
        },
        {
          id: "recipes" as const,
          label: "Recetas y Difusión",
          icon: ChefHat,
          badge: null,
          badgeAlert: false,
        },
      ],
    },
    {
      title: "Empresas",
      items: [
        {
          id: "quotes" as const,
          label: "Corporativas",
          icon: Building2,
          badge:
            kpis.pendingQuotes > 0
              ? `${kpis.pendingQuotes} nov.`
              : `${kpis.activeCorporateOrders}`,
          badgeAlert: kpis.pendingQuotes > 0,
        },
      ],
    },
    {
      title: "Sistema",
      items: [
        {
          id: "audit" as const,
          label: "Auditoría",
          icon: History,
          badge: null,
          badgeAlert: false,
        },
        {
          id: "settings" as const,
          label: "Configuración",
          icon: Settings,
          badge: null,
          badgeAlert: false,
        },
      ],
    },
  ];

  const sectionMeta: Record<
    typeof activeTab,
    { title: string; subtitle: string }
  > = {
    clients: {
      title: "Clientes, Canastas y Pagos",
      subtitle:
        "Matriz mensual de abonos, pagos parciales, ediciones, recibos PDF y cancelaciones.",
    },
    disabled: {
      title: "Clientes Inhabilitados",
      subtitle:
        "Perfiles retirados de la campaña con todo su historial y comprobantes conservados.",
    },
    marketing: {
      title: "Estudio de Email Marketing",
      subtitle:
        "Gestiona contactos B2B/B2C, diseña campañas minimalistas con IA, simula en PC/móvil y envía masivamente.",
    },
    testimonials: {
      title: "Entregas Reales y Testimonios",
      subtitle:
        "Publica fotos desde Google Drive (5 TB), aprueba testimonios de clientes y gestiona historias destacadas.",
    },
    referrals: {
      title: "Programa de Referidos",
      subtitle:
        "Seguimiento de códigos REF-..., progreso de 6 cuotas y entrega de pollos navideños.",
    },
    quotes: {
      title: "Canastas Empresariales y Cotizaciones",
      subtitle:
        "Control de cuotas empresariales, apartado de personalización, portales B2B y cotizaciones.",
    },
    audit: {
      title: "Auditoría de Transacciones",
      subtitle:
        "Registro cronológico inmutable de cada pago, abono, edición, anulación, cancelación y cambio.",
    },
    recipes: {
      title: "Recetas Navideñas y Difusión",
      subtitle:
        "Automatización mensual con Gemini AI y envío de recetas a clientes suscritos.",
    },
    settings: {
      title: "Administrar Página, SMTP y Atrasos",
      subtitle:
        "Edita teléfono WhatsApp, cuentas bancarias, día límite mensual y verifica el servidor SMTP.",
    },
  };

  function renderSidebarContent() {
    return (
      <div className="flex flex-col h-full">
        {/* Brand */}
        <div className="px-5 py-5 border-b border-white/10 flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#D4AF37] text-[#0F3D2E] flex items-center justify-center shrink-0 shadow-sm">
              <Sparkles className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <span className="font-serif font-bold text-sm text-white block leading-tight truncate">
                INEGO INDUSTRIAS
              </span>
              <span className="text-[10px] uppercase tracking-[0.16em] text-[#D4AF37] font-bold block truncate">
                Admin • Navidad 2027
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            aria-label="Cerrar menú"
            className="lg:hidden p-1.5 rounded-lg hover:bg-white/10 text-white/80"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Grouped Navigation */}
        <nav className="flex-1 overflow-y-auto px-3.5 py-4 space-y-5">
          {navGroups.map((group) => (
            <div key={group.title} className="space-y-1.5">
              <p className="px-3 text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#D4AF37]/80">
                {group.title}
              </p>
              <div className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveTab(item.id);
                        setMobileNavOpen(false);
                      }}
                      className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold transition ${
                        active
                          ? "bg-white text-[#0F3D2E] shadow-md font-bold"
                          : "text-[#FAF8F5]/85 hover:bg-white/10 hover:text-white"
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon
                          className={`w-4 h-4 shrink-0 ${
                            active ? "text-[#C82333]" : "text-[#D4AF37]"
                          }`}
                        />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {item.badge !== null && (
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold shrink-0 ${
                            item.badgeAlert
                              ? "bg-[#C82333] text-white"
                              : active
                              ? "bg-[#0F3D2E]/10 text-[#0F3D2E]"
                              : "bg-white/15 text-[#F3E5AB]"
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Footer / Admin Identity */}
        <div className="p-4 border-t border-white/10 space-y-2.5 bg-[#09261C]/50">
          <div className="px-2">
            <p className="text-[10px] uppercase tracking-wider text-[#D4AF37] font-bold">
              Administrador
            </p>
            <p className="text-xs font-semibold text-white truncate">
              {adminName}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Link
              href="/"
              className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-[11px] font-semibold text-white transition"
            >
              <ExternalLink className="w-3.5 h-3.5 text-[#D4AF37]" />
              Landing
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl border border-white/20 hover:bg-white/10 text-[11px] font-semibold text-white transition"
            >
              <LogOut className="w-3.5 h-3.5" />
              Salir
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#1A2421]">
      {/* Fixed Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 z-30 bg-[#0F3D2E] text-[#FAF8F5] border-r-2 border-[#D4AF37]/70 shadow-xl">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer Sidebar */}
      <AnimatePresence>
        {mobileNavOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileNavOpen(false)}
              className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: "tween", duration: 0.2 }}
              className="relative z-10 w-72 max-w-[85vw] bg-[#0F3D2E] text-[#FAF8F5] border-r-2 border-[#D4AF37] shadow-2xl"
            >
              {renderSidebarContent()}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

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

      {/* Main Content Shell */}
      <div className="lg:pl-64 min-h-screen flex flex-col min-w-0">
        {/* Clean Contextual Top Bar */}
        <header className="sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-[#0F3D2E]/10 px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Abrir menú"
              className="lg:hidden p-2 rounded-xl bg-[#0F3D2E] text-white shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="font-serif font-bold text-base sm:text-xl text-[#0F3D2E] truncate">
                {sectionMeta[activeTab].title}
              </h1>
              <p className="hidden sm:block text-xs text-[#52606D] truncate">
                {sectionMeta[activeTab].subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab("marketing")}
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0F3D2E]/10 hover:bg-[#0F3D2E]/15 text-[#0F3D2E] text-xs font-bold transition"
            >
              <Mail className="w-3.5 h-3.5 text-[#C82333]" />
              Campañas ({kpis.marketingSubscribedCount})
            </button>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#0F3D2E]/20 hover:border-[#D4AF37] text-xs font-semibold text-[#0F3D2E] transition"
            >
              <ExternalLink className="w-3.5 h-3.5 text-[#D4AF37]" />
              <span className="hidden sm:inline">Ver Web</span>
            </Link>
          </div>
        </header>

        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6 min-w-0">
          {/* KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <div className="rounded-2xl bg-white border border-[#0F3D2E]/15 border-l-4 border-l-[#0F3D2E] p-3.5 sm:p-4 shadow-sm">
              <div className="flex items-center justify-between text-[#0F3D2E]/70 gap-1">
                <span className="text-[11px] font-bold uppercase tracking-wider">
                  Clientes Activos
                </span>
                <Users className="w-4 h-4 text-[#D4AF37] shrink-0" />
              </div>
              <p className="text-2xl sm:text-3xl font-extrabold text-[#0F3D2E] mt-1.5 break-words">
                {kpis.totalClients}
              </p>
              <p className="text-[11px] text-[#52606D] mt-0.5">
                {kpis.disabledClients > 0
                  ? `${kpis.disabledClients} inhabilitado(s)`
                  : "Campaña 2027"}
              </p>
            </div>

            <div className="rounded-2xl bg-white border border-[#0F3D2E]/15 border-l-4 border-l-[#D4AF37] p-3.5 sm:p-4 shadow-sm">
              <div className="flex items-center justify-between text-[#0F3D2E]/70 gap-1">
                <span className="text-[11px] font-bold uppercase tracking-wider">
                  Canastas Activas
                </span>
                <ShoppingBasket className="w-4 h-4 text-[#D4AF37] shrink-0" />
              </div>
              <p className="text-2xl sm:text-3xl font-extrabold text-[#0F3D2E] mt-1.5 break-words">
                {kpis.activeSubscriptions}
              </p>
              <p className="text-[11px] text-[#52606D] mt-0.5">
                Empresariales activos: {kpis.activeCorporateOrders}
              </p>
            </div>

            <div className="rounded-2xl bg-white border border-[#0F3D2E]/15 border-l-4 border-l-emerald-600 p-3.5 sm:p-4 shadow-sm">
              <div className="flex items-center justify-between text-[#0F3D2E]/70 gap-1">
                <span className="text-[11px] font-bold uppercase tracking-wider">
                  Recaudación del Mes
                </span>
                <DollarSign className="w-4 h-4 text-emerald-600 shrink-0" />
              </div>
              <p className="text-2xl sm:text-3xl font-extrabold text-emerald-700 mt-1.5 break-words">
                ${kpis.monthlyRevenue.toFixed(2)}
              </p>
              <p className="text-[11px] text-[#52606D] mt-0.5 break-words">
                Acumulado: USD ${kpis.totalRevenue.toFixed(2)}
              </p>
            </div>

            <div className="rounded-2xl bg-white border border-[#0F3D2E]/15 border-l-4 border-l-[#C82333] p-3.5 sm:p-4 shadow-sm">
              <div className="flex items-center justify-between text-[#0F3D2E]/70 gap-1">
                <span className="text-[11px] font-bold uppercase tracking-wider">
                  Cuotas Atrasadas
                </span>
                <AlertTriangle className="w-4 h-4 text-[#C82333] shrink-0" />
              </div>
              <p
                className={`text-2xl sm:text-3xl font-extrabold mt-1.5 break-words ${
                  kpis.overdueInstallments > 0
                    ? "text-[#C82333]"
                    : "text-emerald-700"
                }`}
              >
                {kpis.overdueInstallments}
              </p>
              <p className="text-[11px] text-[#52606D] mt-0.5">
                Suscritos Marketing: {kpis.marketingSubscribedCount}
              </p>
            </div>
          </div>

          {/* TAB 1: CLIENTS & PAYMENTS (EXCEL-STYLE MATRIX TABLE) */}
        {activeTab === "clients" && (
          <div className="space-y-4">
            {/* Pending Cancellation Requests Banner */}
            {cancellations.filter((c) => c.status === "PENDIENTE").length >
              0 && (
              <div className="rounded-2xl bg-amber-50 border border-amber-300 p-4 space-y-3 shadow-sm">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-amber-950 flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 text-[#C82333]" />
                    Solicitudes de Cancelación Pendientes (
                    {cancellations.filter((c) => c.status === "PENDIENTE").length}
                    )
                  </p>
                </div>
                <div className="space-y-2">
                  {cancellations
                    .filter((c) => c.status === "PENDIENTE")
                    .map((req) => (
                      <div
                        key={req.id}
                        className="rounded-xl bg-white border border-amber-200 p-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs"
                      >
                        <div>
                          <p className="font-bold text-[#0F3D2E]">
                            {req.user.name} — {req.subscription.comboName} (
                            {req.subscription.contractCode})
                          </p>
                          <p className="text-[#52606D]">
                            {req.subscription.paidInstallments}/
                            {req.subscription.totalMonths} cuotas pagadas • Motivo:{" "}
                            {req.reason || "No especificado"}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            disabled={resolvingCancelId === req.id}
                            onClick={() =>
                              handleResolveCancellation(req.id, "reject")
                            }
                            className="px-3 py-1.5 rounded-lg border border-[#0F3D2E]/20 hover:bg-slate-100 text-[#0F3D2E] font-semibold"
                          >
                            Rechazar
                          </button>
                          <button
                            type="button"
                            disabled={resolvingCancelId === req.id}
                            onClick={() =>
                              handleResolveCancellation(req.id, "approve")
                            }
                            className="px-3 py-1.5 rounded-lg bg-[#C82333] hover:bg-[#a91d2b] text-white font-semibold"
                          >
                            Aprobar Cancelación
                          </button>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            )}

            {/* Search & Legend Toolbar */}
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 bg-white p-3.5 sm:p-4 rounded-2xl border border-[#0F3D2E]/15 shadow-sm">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1">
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
                <button
                  type="button"
                  onClick={() => {
                    setBulkReceiptsMode("month");
                    setBulkReceiptsUserId("");
                    setBulkReceiptsOpen(true);
                  }}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0F3D2E] hover:bg-[#09261C] text-white text-xs font-bold shadow-sm transition shrink-0"
                >
                  <Printer className="w-3.5 h-3.5 text-[#D4AF37]" />
                  Imprimir Comprobantes (4/A4)
                </button>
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
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                  Abono parcial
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

        {/* EMAIL MARKETING TAB */}
        {activeTab === "marketing" && (
          <AdminEmailMarketingTab
            siteConfig={siteConfig}
            adminEmail={siteConfig.email}
            showToast={showToast}
            onContactsUpdated={fetchOverview}
          />
        )}

        {/* TESTIMONIALS / GALLERY TAB */}
        {activeTab === "testimonials" && (
          <AdminTestimonialsTab
            showToast={showToast}
            onMetricsChanged={fetchOverview}
          />
        )}

        {/* TAB 4: CORPORATE QUOTES & ORDERS */}
        {activeTab === "quotes" && (
          <AdminCorporateTab
            quotes={quotes}
            loadingQuotes={loadingQuotes}
            onQuoteStatusChange={handleQuoteStatusChange}
            onRefreshAll={async () => {
              await Promise.all([fetchQuotes(), fetchOverview()]);
            }}
            showToast={showToast}
            paymentMethods={PAYMENT_METHODS}
          />
        )}

        {/* TAB 5: AUDIT LOG */}
        {activeTab === "audit" && <AdminAuditTab />}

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
          <div className="space-y-6">
            <AdminSiteSettingsCard
              siteConfig={siteConfig}
              onSaved={(updated) => {
                setSiteConfig(updated);
                fetchOverview();
                fetchSmtpConfig();
              }}
              showToast={showToast}
            />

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
          </div>
        )}
        </main>
      </div>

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

              {(() => {
                const inst = payTarget.installment;
                const isPaid = inst.status === "PAGADO";
                const paidAmt = inst.paidAmount ?? (isPaid ? inst.amount : 0);
                const remainingAmt =
                  inst.remainingAmount ?? Math.max(0, inst.amount - paidAmt);
                const activePays = inst.payments || [];

                return (
                  <div className="p-4 sm:p-6 space-y-4 text-xs">
                    <div className="text-[#52606D] space-y-0.5">
                      <p>
                        <strong className="text-[#0F3D2E]">Cliente:</strong>{" "}
                        {payTarget.clientName}
                      </p>
                      <p>
                        <strong className="text-[#0F3D2E]">Combo:</strong>{" "}
                        {payTarget.comboName}
                      </p>
                    </div>

                    {/* 3-Metric Summary */}
                    <div className="grid grid-cols-3 gap-2 rounded-xl bg-white border border-[#0F3D2E]/15 p-3 text-center">
                      <div>
                        <span className="text-[10px] text-[#52606D] block">
                          Cuota
                        </span>
                        <strong className="text-sm text-[#0F3D2E]">
                          ${inst.amount.toFixed(2)}
                        </strong>
                      </div>
                      <div>
                        <span className="text-[10px] text-[#52606D] block">
                          Abonado
                        </span>
                        <strong className="text-sm text-emerald-700">
                          ${paidAmt.toFixed(2)}
                        </strong>
                      </div>
                      <div>
                        <span className="text-[10px] text-[#52606D] block">
                          Pendiente
                        </span>
                        <strong className="text-sm text-[#C82333]">
                          ${remainingAmt.toFixed(2)}
                        </strong>
                      </div>
                    </div>

                    {/* Recorded Payments List with Edit & Undo */}
                    {activePays.length > 0 && (
                      <div className="space-y-2">
                        <p className="font-bold text-[#0F3D2E] uppercase tracking-wider text-[11px]">
                          Pagos / Abonos Registrados ({activePays.length})
                        </p>
                        {activePays.map((p) => (
                          <div
                            key={p.id}
                            className="rounded-xl bg-white border border-[#0F3D2E]/15 p-3 space-y-2"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div>
                                <p className="font-bold text-[#0F3D2E]">
                                  USD ${p.amount.toFixed(2)} • {p.paymentMethod}
                                </p>
                                <p className="text-[11px] text-[#52606D]">
                                  Ref: {p.referenceNumber} •{" "}
                                  <span className="font-mono font-bold">
                                    {p.receiptCode}
                                  </span>
                                </p>
                              </div>
                              <div className="flex flex-wrap items-center gap-1.5">
                                <a
                                  href={`/api/installments/${inst.id}/receipt-pdf?paymentId=${encodeURIComponent(
                                    p.id
                                  )}`}
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-100 hover:bg-emerald-200 text-emerald-800 font-bold"
                                >
                                  <Download className="w-3 h-3" />
                                  PDF
                                </a>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingPayItem(p);
                                    setEditPayAmount(p.amount.toFixed(2));
                                    setEditPayMethod(p.paymentMethod);
                                    setEditPayRef(p.referenceNumber);
                                    setEditPayNotes(p.notes || "");
                                    setUndoPayItem(null);
                                  }}
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold"
                                >
                                  <Edit3 className="w-3 h-3" />
                                  Editar
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setUndoPayItem(p);
                                    setUndoPayReason("");
                                    setEditingPayItem(null);
                                  }}
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-red-100 hover:bg-red-200 text-[#C82333] font-bold"
                                >
                                  <RotateCcw className="w-3 h-3" />
                                  Deshacer
                                </button>
                              </div>
                            </div>

                            {editingPayItem?.id === p.id && (
                              <form
                                onSubmit={handleEditPayment}
                                className="pt-2 border-t border-[#0F3D2E]/10 space-y-2"
                              >
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                  <div>
                                    <label className="block text-[10px] font-bold text-[#0F3D2E] mb-0.5">
                                      Monto (USD)
                                    </label>
                                    <input
                                      type="number"
                                      step="0.01"
                                      min="0.01"
                                      required
                                      value={editPayAmount}
                                      onChange={(e) =>
                                        setEditPayAmount(e.target.value)
                                      }
                                      className="w-full px-2.5 py-1.5 rounded-lg border border-[#0F3D2E]/20"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[10px] font-bold text-[#0F3D2E] mb-0.5">
                                      Método
                                    </label>
                                    <select
                                      value={editPayMethod}
                                      onChange={(e) =>
                                        setEditPayMethod(e.target.value)
                                      }
                                      className="w-full px-2.5 py-1.5 rounded-lg border border-[#0F3D2E]/20 bg-white"
                                    >
                                      {PAYMENT_METHODS.map((m) => (
                                        <option key={m} value={m}>
                                          {m}
                                        </option>
                                      ))}
                                    </select>
                                  </div>
                                </div>
                                <input
                                  type="text"
                                  required
                                  value={editPayRef}
                                  onChange={(e) =>
                                    setEditPayRef(e.target.value)
                                  }
                                  placeholder="Comprobante"
                                  className="w-full px-2.5 py-1.5 rounded-lg border border-[#0F3D2E]/20"
                                />
                                <div className="flex justify-end gap-2">
                                  <button
                                    type="button"
                                    onClick={() => setEditingPayItem(null)}
                                    className="px-2.5 py-1 rounded-lg border"
                                  >
                                    Cancelar
                                  </button>
                                  <button
                                    type="submit"
                                    disabled={submittingPay}
                                    className="px-3 py-1 rounded-lg bg-[#0F3D2E] text-white font-semibold"
                                  >
                                    Guardar Edición
                                  </button>
                                </div>
                              </form>
                            )}

                            {undoPayItem?.id === p.id && (
                              <div className="pt-2 border-t border-red-200 space-y-2">
                                <input
                                  type="text"
                                  value={undoPayReason}
                                  onChange={(e) =>
                                    setUndoPayReason(e.target.value)
                                  }
                                  placeholder="Motivo para deshacer el pago (opcional)"
                                  className="w-full px-2.5 py-1.5 rounded-lg border border-red-300"
                                />
                                <div className="flex justify-end gap-2">
                                  <button
                                    type="button"
                                    onClick={() => setUndoPayItem(null)}
                                    className="px-2.5 py-1 rounded-lg border"
                                  >
                                    Cancelar
                                  </button>
                                  <button
                                    type="button"
                                    disabled={submittingPay}
                                    onClick={handleUndoPayment}
                                    className="px-3 py-1 rounded-lg bg-[#C82333] text-white font-semibold"
                                  >
                                    Confirmar Deshacer Pago
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    {/* New Payment or Partial Payment Form */}
                    {remainingAmt > 0 ? (
                      <form
                        onSubmit={handleRecordPayment}
                        className="rounded-xl bg-white border border-[#0F3D2E]/15 p-4 space-y-3"
                      >
                        <p className="font-bold text-[#0F3D2E]">
                          Registrar Pago Completo o Abono Parcial
                        </p>

                        <div>
                          <label className="block text-xs font-bold text-[#0F3D2E] mb-1">
                            Monto a Pagar / Abonar (USD) *
                          </label>
                          <input
                            type="number"
                            step="0.01"
                            min="0.01"
                            max={remainingAmt}
                            required
                            value={payAmount}
                            onChange={(e) => setPayAmount(e.target.value)}
                            className="w-full px-3.5 py-2 rounded-xl border border-[#0F3D2E]/20 bg-white text-sm font-bold"
                          />
                          <p className="text-[10px] text-[#52606D] mt-1">
                            Puedes editar este valor si abonó una parte; el resto quedará pendiente.
                          </p>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-[#0F3D2E] mb-1">
                            Método / Banco *
                          </label>
                          <select
                            value={paymentMethod}
                            onChange={(e) => setPaymentMethod(e.target.value)}
                            className="w-full px-3.5 py-2 rounded-xl border border-[#0F3D2E]/20 bg-white text-sm"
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
                            className="w-full px-3.5 py-2 rounded-xl border border-[#0F3D2E]/20 bg-white text-sm"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-[#0F3D2E] mb-1">
                            Nota (opcional)
                          </label>
                          <input
                            type="text"
                            value={payNotes}
                            onChange={(e) => setPayNotes(e.target.value)}
                            placeholder="Ej. Primer abono efectivo"
                            className="w-full px-3.5 py-2 rounded-xl border border-[#0F3D2E]/20 bg-white text-sm"
                          />
                        </div>

                        <div className="flex flex-col-reverse sm:flex-row justify-end gap-2.5 pt-1">
                          <button
                            type="button"
                            onClick={() => setPayTarget(null)}
                            className="w-full sm:w-auto px-4 py-2 rounded-xl border border-[#0F3D2E]/20 text-xs font-semibold text-center"
                          >
                            Cerrar
                          </button>
                          <button
                            type="submit"
                            disabled={submittingPay}
                            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-xs font-semibold shadow-md"
                          >
                            {submittingPay && (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            )}
                            Confirmar Pago y Enviar Correo
                          </button>
                        </div>
                      </form>
                    ) : (
                      <div className="space-y-3">
                        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 font-semibold flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 shrink-0" />
                          Cuota pagada al 100%. Puedes editar o deshacer cualquier pago arriba.
                        </div>
                        <div className="flex justify-end">
                          <button
                            type="button"
                            onClick={() => setPayTarget(null)}
                            className="px-4 py-2 rounded-xl border border-[#0F3D2E]/20 text-xs font-semibold"
                          >
                            Cerrar
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}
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

      <AdminBulkReceiptsModal
        isOpen={bulkReceiptsOpen}
        onClose={() => setBulkReceiptsOpen(false)}
        clients={clients.map((c) => ({
          id: c.id,
          name: c.name,
          cedula: c.cedula,
          subscriptionsCount: c.subscriptions.filter(
            (s) => s.status === "ACTIVA"
          ).length,
        }))}
        initialMode={bulkReceiptsMode}
        initialUserId={bulkReceiptsUserId}
        showToast={showToast}
      />
    </div>
  );
}
