"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import AdminRecipeBroadcastPanel from "@/components/admin/AdminRecipeBroadcastPanel";
import {
  Building2,
  CheckCircle2,
  ChefHat,
  Eye,
  History,
  Loader2,
  Mail,
  MessageCircle,
  Monitor,
  Plus,
  RefreshCw,
  Search,
  Send,
  Smartphone,
  Sparkles,
  Trash2,
  Upload,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { buildWhatsappUrl, type SiteConfigData } from "@/lib/constants";
import {
  MARKETING_TEMPLATE_PRESETS,
  type MarketingAudience,
  type MarketingCampaignDraft,
  type MarketingTheme,
  renderMarketingEmailHtml,
} from "@/lib/marketing-templates";
import type {
  MarketingCampaignItem,
  MarketingContactItem,
} from "@/lib/email-marketing";

interface AdminEmailMarketingTabProps {
  siteConfig: SiteConfigData;
  adminEmail: string;
  showToast: (type: "success" | "error", text: string) => void;
  onContactsUpdated?: () => Promise<void> | void;
}

interface ParsedImportRow {
  type: "EMPRESA" | "PERSONA";
  email: string;
  contactName: string;
  companyName: string;
  whatsapp: string;
}

function parseContactsCsv(raw: string): ParsedImportRow[] {
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const results: ParsedImportRow[] = [];
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  for (const line of lines) {
    const sep = line.includes("\t")
      ? "\t"
      : line.includes(";")
        ? ";"
        : ",";
    const cols = line.split(sep).map((c) => c.trim().replace(/^"|"$/g, ""));
    const emailIdx = cols.findIndex((c) => emailRegex.test(c));
    if (emailIdx === -1) continue;

    const email = cols[emailIdx].toLowerCase();
    const otherCols = cols.filter((_, idx) => idx !== emailIdx);

    // Try smart mapping: [email, contactName, companyName, whatsapp, type]
    // or [contactName, email, companyName, whatsapp]
    let contactName = "";
    let companyName = "";
    let whatsapp = "";
    let type: "EMPRESA" | "PERSONA" = "PERSONA";

    for (const val of otherCols) {
      if (!val) continue;
      const upper = val.toUpperCase();
      if (upper === "EMPRESA" || upper === "CORPORATIVO" || upper === "B2B") {
        type = "EMPRESA";
      } else if (upper === "PERSONA" || upper === "NATURAL" || upper === "B2C") {
        type = "PERSONA";
      } else if (/^\+?[0-9\s\-()]{7,20}$/.test(val) && !whatsapp) {
        whatsapp = val;
      } else if (!contactName) {
        contactName = val;
      } else if (!companyName) {
        companyName = val;
        type = "EMPRESA";
      }
    }

    if (!contactName) {
      contactName = companyName || email.split("@")[0];
    }

    results.push({
      type,
      email,
      contactName,
      companyName,
      whatsapp,
    });
  }

  return results;
}

export default function AdminEmailMarketingTab({
  siteConfig,
  adminEmail,
  showToast,
  onContactsUpdated,
}: AdminEmailMarketingTabProps) {
  const [subTab, setSubTab] = useState<
    "studio" | "recipes" | "contacts" | "history"
  >(
    "studio"
  );

  // Contacts state
  const [contacts, setContacts] = useState<MarketingContactItem[]>([]);
  const [contactSummary, setContactSummary] = useState({
    total: 0,
    subscribed: 0,
    unsubscribed: 0,
    companies: 0,
    individuals: 0,
  });
  const [loadingContacts, setLoadingContacts] = useState(true);
  const [contactSearch, setContactSearch] = useState("");
  const [contactTypeFilter, setContactTypeFilter] = useState("ALL");
  const [contactStatusFilter, setContactStatusFilter] = useState("ALL");

  // Modals for contacts
  const [addContactOpen, setAddContactOpen] = useState(false);
  const [newType, setNewType] = useState<"EMPRESA" | "PERSONA">("EMPRESA");
  const [newCompanyName, setNewCompanyName] = useState("");
  const [newContactName, setNewContactName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newWhatsapp, setNewWhatsapp] = useState("");
  const [newNotes, setNewNotes] = useState("");
  const [newSubscribed, setNewSubscribed] = useState(true);
  const [savingContact, setSavingContact] = useState(false);

  const [importOpen, setImportOpen] = useState(false);
  const [importRawText, setImportRawText] = useState("");
  const [importing, setImporting] = useState(false);
  const [syncingClients, setSyncingClients] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  // Campaigns & Studio state
  const [campaigns, setCampaigns] = useState<MarketingCampaignItem[]>([]);
  const [loadingCampaigns, setLoadingCampaigns] = useState(false);
  const [audience, setAudience] = useState<MarketingAudience>("ALL");
  const [draft, setDraft] = useState<MarketingCampaignDraft>(
    MARKETING_TEMPLATE_PRESETS[0].draft
  );
  const [aiTopic, setAiTopic] = useState("");
  const [suggestingAi, setSuggestingAi] = useState(false);
  const [aiBadge, setAiBadge] = useState<string | null>(null);

  // Simulator state
  const [previewDevice, setPreviewDevice] = useState<"desktop" | "mobile">(
    "desktop"
  );
  const [previewSampleId, setPreviewSampleId] = useState<string>("auto");

  // Sending state
  const [testEmail, setTestEmail] = useState(adminEmail || siteConfig.email);
  const [sendingTest, setSendingTest] = useState(false);
  const [confirmSendOpen, setConfirmSendOpen] = useState(false);
  const [sendingCampaign, setSendingCampaign] = useState(false);

  const fetchContacts = useCallback(async () => {
    setLoadingContacts(true);
    try {
      const res = await fetch(
        `/api/admin/marketing/contacts?q=${encodeURIComponent(
          contactSearch.trim()
        )}&type=${contactTypeFilter}&status=${contactStatusFilter}`
      );
      if (res.ok) {
        const data = await res.json();
        setContacts(data.contacts || []);
        if (data.summary) setContactSummary(data.summary);
      }
    } finally {
      setLoadingContacts(false);
    }
  }, [contactSearch, contactTypeFilter, contactStatusFilter]);

  const fetchCampaigns = useCallback(async () => {
    setLoadingCampaigns(true);
    try {
      const res = await fetch("/api/admin/marketing/campaigns");
      if (res.ok) {
        const data = await res.json();
        setCampaigns(data.campaigns || []);
      }
    } finally {
      setLoadingCampaigns(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      fetchContacts();
    }, 200);
    return () => clearTimeout(t);
  }, [fetchContacts]);

  useEffect(() => {
    if (subTab === "history") {
      fetchCampaigns();
    }
  }, [subTab, fetchCampaigns]);

  const parsedImportRows = useMemo(
    () => parseContactsCsv(importRawText),
    [importRawText]
  );

  // Estimate active recipients for selected audience
  const [allSubscribedContacts, setAllSubscribedContacts] = useState<
    MarketingContactItem[]
  >([]);

  const refreshSubscribedSnapshot = useCallback(async () => {
    const res = await fetch("/api/admin/marketing/contacts?status=SUBSCRIBED");
    if (res.ok) {
      const data = await res.json();
      setAllSubscribedContacts(data.contacts || []);
    }
  }, []);

  useEffect(() => {
    refreshSubscribedSnapshot();
  }, [refreshSubscribedSnapshot, contactSummary.subscribed]);

  const targetCount = useMemo(() => {
    if (audience === "ALL") return allSubscribedContacts.length;
    return allSubscribedContacts.filter((c) => c.type === audience).length;
  }, [audience, allSubscribedContacts]);

  const previewSample = useMemo(() => {
    if (previewSampleId !== "auto") {
      const found = contacts.find((c) => c.id === previewSampleId);
      if (found) {
        return {
          name: found.contactName,
          company: found.companyName || "Su Empresa",
        };
      }
    }
    if (audience === "EMPRESA") {
      return { name: "Laura Méndez", company: "Corporación Pacífico S.A." };
    }
    return { name: "Carlos Mendoza", company: "tu empresa" };
  }, [previewSampleId, contacts, audience]);

  const previewHtml = useMemo(() => {
    const origin =
      typeof window !== "undefined"
        ? window.location.origin
        : "https://xn--canastanavidea-2nb.holdingzenith.com";
    return renderMarketingEmailHtml({
      draft,
      siteConfig,
      recipientName: previewSample.name,
      companyName: previewSample.company,
      unsubscribeUrl: `${origin}/unsubscribe?token=preview`,
      appBaseUrl: origin,
    });
  }, [draft, siteConfig, previewSample]);

  async function handleSuggestAi() {
    setSuggestingAi(true);
    setAiBadge(null);
    try {
      const res = await fetch("/api/admin/marketing/suggest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          audience,
          topic: aiTopic.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast("error", data.error || "No se pudo generar la sugerencia.");
      } else {
        setDraft(data.draft);
        setAiBadge(
          data.source === "GEMINI"
            ? "Sugerencia generada con Gemini AI (puedes editarla libremente)"
            : data.fallbackReason || "Plantilla minimalista sugerida"
        );
        showToast("success", "Sugerencia promocional cargada en el editor y simulador.");
      }
    } catch {
      showToast("error", "Error de conexión generando sugerencia.");
    } finally {
      setSuggestingAi(false);
    }
  }

  async function handleSendTest() {
    if (!testEmail.trim()) return;
    setSendingTest(true);
    try {
      const res = await fetch("/api/admin/marketing/campaigns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          audience,
          testEmail: testEmail.trim(),
          draft,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast("error", data.error || "No se pudo enviar la prueba.");
      } else {
        showToast(data.sent || data.skipped ? "success" : "error", data.message);
      }
    } finally {
      setSendingTest(false);
    }
  }

  async function handleSendCampaign() {
    setSendingCampaign(true);
    try {
      const res = await fetch("/api/admin/marketing/campaigns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          audience,
          draft,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast("error", data.error || "No se pudo enviar la campaña.");
      } else {
        setConfirmSendOpen(false);
        showToast("success", data.message || "Campaña enviada con éxito.");
        await fetchCampaigns();
      }
    } catch {
      showToast("error", "Error de conexión durante el envío masivo.");
    } finally {
      setSendingCampaign(false);
    }
  }

  async function handleCreateContact(e: React.FormEvent) {
    e.preventDefault();
    setSavingContact(true);
    try {
      const res = await fetch("/api/admin/marketing/contacts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: newType,
          companyName: newType === "EMPRESA" ? newCompanyName : null,
          contactName: newContactName,
          email: newEmail,
          whatsapp: newWhatsapp || null,
          notes: newNotes || null,
          subscribed: newSubscribed,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast("error", data.error || "No se pudo guardar el contacto.");
      } else {
        showToast("success", "Contacto guardado en Email Marketing.");
        setAddContactOpen(false);
        setNewCompanyName("");
        setNewContactName("");
        setNewEmail("");
        setNewWhatsapp("");
        setNewNotes("");
        setNewSubscribed(true);
        await Promise.all([
          fetchContacts(),
          refreshSubscribedSnapshot(),
          onContactsUpdated?.(),
        ]);
      }
    } finally {
      setSavingContact(false);
    }
  }

  async function handleImportContacts() {
    if (parsedImportRows.length === 0) {
      showToast("error", "No se detectaron correos válidos para importar.");
      return;
    }
    setImporting(true);
    try {
      const res = await fetch("/api/admin/marketing/contacts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "import",
          contacts: parsedImportRows,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast("error", data.error || "Error importando lista.");
      } else {
        showToast("success", data.message);
        setImportOpen(false);
        setImportRawText("");
        await Promise.all([
          fetchContacts(),
          refreshSubscribedSnapshot(),
          onContactsUpdated?.(),
        ]);
      }
    } finally {
      setImporting(false);
    }
  }

  async function handleSyncClients() {
    setSyncingClients(true);
    try {
      const res = await fetch("/api/admin/marketing/contacts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "sync-clients" }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast("error", data.error || "No se pudo sincronizar.");
      } else {
        showToast("success", data.message);
        await Promise.all([
          fetchContacts(),
          refreshSubscribedSnapshot(),
          onContactsUpdated?.(),
        ]);
      }
    } finally {
      setSyncingClients(false);
    }
  }

  async function handleToggleSubscribed(contact: MarketingContactItem) {
    setTogglingId(contact.id);
    try {
      const res = await fetch(`/api/admin/marketing/contacts/${contact.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subscribed: !contact.subscribed }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast("error", data.error || "No se pudo actualizar estado.");
      } else {
        showToast(
          "success",
          data.contact.subscribed
            ? `Envío activado para ${contact.email}.`
            : `Envío desactivado para ${contact.email}.`
        );
        await Promise.all([
          fetchContacts(),
          refreshSubscribedSnapshot(),
          onContactsUpdated?.(),
        ]);
      }
    } finally {
      setTogglingId(null);
    }
  }

  async function handleDeleteContact(contact: MarketingContactItem) {
    const res = await fetch(`/api/admin/marketing/contacts/${contact.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      showToast("success", `Contacto ${contact.email} eliminado.`);
      await Promise.all([
        fetchContacts(),
        refreshSubscribedSnapshot(),
        onContactsUpdated?.(),
      ]);
    }
  }

  function handleCsvFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setImportRawText(reader.result);
      }
    };
    reader.readAsText(file);
  }

  return (
    <div className="space-y-5">
      {/* Sub-navigation + Quick Stats */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 bg-white p-4 rounded-2xl border border-[#0F3D2E]/15 shadow-sm">
        <div className="flex flex-wrap gap-2">
          {(
            [
              {
                id: "studio",
                label: "Tipo 1: Promoción de Canastas",
                icon: Eye,
              },
              {
                id: "recipes",
                label: "Tipo 2: Recetas para Clientes",
                icon: ChefHat,
              },
              {
                id: "contacts",
                label: `Contactos (${contactSummary.subscribed}/${contactSummary.total} activos)`,
                icon: Users,
              },
              {
                id: "history",
                label: "Historial de Campañas",
                icon: History,
              },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = subTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSubTab(item.id)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition ${
                  active
                    ? "bg-[#0F3D2E] text-white shadow-sm"
                    : "bg-[#FAF8F5] text-[#0F3D2E] border border-[#0F3D2E]/15 hover:border-[#D4AF37]"
                }`}
              >
                <Icon
                  className={`w-4 h-4 ${active ? "text-[#D4AF37]" : "text-[#0F3D2E]/70"}`}
                />
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 font-bold">
            Activos: {contactSummary.subscribed}
          </span>
          <span className="px-2.5 py-1 rounded-full bg-[#0F3D2E]/10 text-[#0F3D2E] font-bold">
            Empresas: {contactSummary.companies}
          </span>
          <span className="px-2.5 py-1 rounded-full bg-[#D4AF37]/20 text-[#0F3D2E] font-bold">
            Personas: {contactSummary.individuals}
          </span>
        </div>
      </div>

      {subTab === "recipes" && (
        <AdminRecipeBroadcastPanel
          adminEmail={adminEmail || siteConfig.email}
          showToast={showToast}
        />
      )}

      {/* SUBTAB 1: DESIGN STUDIO + LIVE SIMULATOR */}
      {subTab === "studio" && (
        <div className="space-y-5">
          {/* Presets & Gemini AI Generator Bar */}
          <div className="rounded-2xl bg-gradient-to-br from-[#0F3D2E] to-[#144D3A] text-white p-4 sm:p-5 border border-[#D4AF37]/50 shadow-sm space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
              <div>
                <p className="text-[11px] uppercase tracking-widest text-[#D4AF37] font-bold">
                  Sugerencias Promocionales Minimalistas (B2B & B2C)
                </p>
                <h2 className="font-serif text-lg sm:text-xl font-bold mt-0.5">
                  Elige una sugerencia o pídele a Gemini una campaña nueva y edítala
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    { id: "ALL", label: "Todos" },
                    { id: "EMPRESA", label: "Solo Empresas" },
                    { id: "PERSONA", label: "Solo Personas" },
                  ] as const
                ).map((aud) => (
                  <button
                    key={aud.id}
                    type="button"
                    onClick={() => setAudience(aud.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                      audience === aud.id
                        ? "bg-[#D4AF37] text-[#0F3D2E]"
                        : "bg-white/10 hover:bg-white/20 text-white"
                    }`}
                  >
                    {aud.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Preset cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              {MARKETING_TEMPLATE_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    setDraft(preset.draft);
                    setAudience(preset.audience);
                    setAiBadge(`Plantilla cargada: ${preset.name}`);
                  }}
                  className="text-left rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 hover:border-[#D4AF37] p-3 transition space-y-1"
                >
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#D4AF37] block">
                    {preset.categoryLabel}
                  </span>
                  <p className="text-xs font-bold text-white leading-snug">
                    {preset.name}
                  </p>
                  <p className="text-[11px] text-white/75 line-clamp-2 leading-snug">
                    {preset.description}
                  </p>
                </button>
              ))}
            </div>

            {/* AI Prompt bar */}
            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <input
                type="text"
                value={aiTopic}
                onChange={(e) => setAiTopic(e.target.value)}
                placeholder="Tema opcional para la IA (ej. Descuento corporativo por pedido temprano, promoción de pavo para familias...)"
                className="flex-1 px-3.5 py-2.5 rounded-xl bg-white text-[#1A2421] text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
              />
              <button
                type="button"
                disabled={suggestingAi}
                onClick={handleSuggestAi}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#D4AF37] hover:bg-[#e5c14f] disabled:opacity-60 text-[#0F3D2E] text-xs sm:text-sm font-bold shrink-0 transition"
              >
                {suggestingAi ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Sparkles className="w-4 h-4" />
                )}
                Sugerir Campaña con IA
              </button>
            </div>

            {aiBadge && (
              <p className="text-[11px] text-[#F3E5AB] font-semibold">
                ✨ {aiBadge}
              </p>
            )}
          </div>

          {/* Split Studio: Left Editor + Right Live Simulator */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            {/* LEFT: VISUAL EDITOR */}
            <div className="xl:col-span-6 rounded-2xl bg-white border border-[#0F3D2E]/15 p-4 sm:p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-[#0F3D2E]/10 pb-3">
                <h3 className="font-serif text-lg font-bold text-[#0F3D2E]">
                  Editor de la Campaña Promocional
                </h3>
                <select
                  value={draft.theme}
                  onChange={(e) =>
                    setDraft((d) => ({
                      ...d,
                      theme: e.target.value as MarketingTheme,
                    }))
                  }
                  className="px-3 py-1.5 rounded-xl border border-[#0F3D2E]/20 bg-[#FAF8F5] text-xs font-bold text-[#0F3D2E]"
                >
                  <option value="festive-pine">Estilo: Pino Navideño</option>
                  <option value="ivory-gold">Estilo: Marfil & Oro</option>
                  <option value="ruby-minimal">Estilo: Rubí Minimalista</option>
                </select>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-bold text-[#0F3D2E] mb-1">
                    Asunto del Correo *
                  </label>
                  <input
                    type="text"
                    value={draft.subject}
                    onChange={(e) =>
                      setDraft((d) => ({ ...d, subject: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#0F3D2E]/20 text-sm font-semibold"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-[#0F3D2E] mb-1">
                      Pre-encabezado (vista en bandeja)
                    </label>
                    <input
                      type="text"
                      value={draft.preheader}
                      onChange={(e) =>
                        setDraft((d) => ({ ...d, preheader: e.target.value }))
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#0F3D2E]/20 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-[#0F3D2E] mb-1">
                      Etiqueta Superior
                    </label>
                    <input
                      type="text"
                      value={draft.eyebrow}
                      onChange={(e) =>
                        setDraft((d) => ({ ...d, eyebrow: e.target.value }))
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#0F3D2E]/20 text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-[#0F3D2E] mb-1">
                    Titular Principal
                  </label>
                  <input
                    type="text"
                    value={draft.headline}
                    onChange={(e) =>
                      setDraft((d) => ({ ...d, headline: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#0F3D2E]/20 text-sm font-bold"
                  />
                </div>

                <div>
                  <label className="block font-bold text-[#0F3D2E] mb-1">
                    Subtítulo
                  </label>
                  <input
                    type="text"
                    value={draft.subheadline}
                    onChange={(e) =>
                      setDraft((d) => ({ ...d, subheadline: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#0F3D2E]/20 text-xs"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-[#0F3D2E] mb-1">
                      Saludo
                    </label>
                    <input
                      type="text"
                      value={draft.greetingLine}
                      onChange={(e) =>
                        setDraft((d) => ({ ...d, greetingLine: e.target.value }))
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#0F3D2E]/20 text-xs"
                    />
                  </div>
                  <div className="flex items-end gap-1.5 pb-1">
                    <span className="text-[11px] text-[#52606D]">Variables:</span>
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((d) => ({
                          ...d,
                          bodyParagraph: `${d.bodyParagraph} {{NOMBRE}}`.trim(),
                        }))
                      }
                      className="px-2 py-1 rounded-lg bg-[#0F3D2E]/10 hover:bg-[#0F3D2E]/20 font-mono font-bold text-[#0F3D2E] text-[10px]"
                    >
                      + {"{{NOMBRE}}"}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((d) => ({
                          ...d,
                          bodyParagraph: `${d.bodyParagraph} {{EMPRESA}}`.trim(),
                        }))
                      }
                      className="px-2 py-1 rounded-lg bg-[#D4AF37]/25 hover:bg-[#D4AF37]/40 font-mono font-bold text-[#0F3D2E] text-[10px]"
                    >
                      + {"{{EMPRESA}}"}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-[#0F3D2E] mb-1">
                    Mensaje Promocional
                  </label>
                  <textarea
                    rows={3}
                    value={draft.bodyParagraph}
                    onChange={(e) =>
                      setDraft((d) => ({ ...d, bodyParagraph: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#0F3D2E]/20 text-xs leading-relaxed"
                  />
                </div>

                {/* 3 Graphic Highlight Cards */}
                <div className="space-y-2 pt-2 border-t border-[#0F3D2E]/10">
                  <p className="font-bold text-[#0F3D2E]">
                    3 Bloques Gráficos Destacados
                  </p>
                  <div className="space-y-2">
                    {draft.highlights.map((h, idx) => (
                      <div
                        key={idx}
                        className="grid grid-cols-12 gap-2 items-center bg-[#FAF8F5] p-2 rounded-xl border border-[#0F3D2E]/10"
                      >
                        <input
                          type="text"
                          value={h.icon}
                          onChange={(e) =>
                            setDraft((d) => ({
                              ...d,
                              highlights: d.highlights.map((item, i) =>
                                i === idx ? { ...item, icon: e.target.value } : item
                              ),
                            }))
                          }
                          className="col-span-2 px-2 py-1.5 rounded-lg border border-[#0F3D2E]/15 bg-white text-center text-sm"
                        />
                        <input
                          type="text"
                          value={h.title}
                          onChange={(e) =>
                            setDraft((d) => ({
                              ...d,
                              highlights: d.highlights.map((item, i) =>
                                i === idx ? { ...item, title: e.target.value } : item
                              ),
                            }))
                          }
                          placeholder="Título corto"
                          className="col-span-4 px-2 py-1.5 rounded-lg border border-[#0F3D2E]/15 bg-white font-bold"
                        />
                        <input
                          type="text"
                          value={h.subtitle}
                          onChange={(e) =>
                            setDraft((d) => ({
                              ...d,
                              highlights: d.highlights.map((item, i) =>
                                i === idx
                                  ? { ...item, subtitle: e.target.value }
                                  : item
                              ),
                            }))
                          }
                          placeholder="Descripción breve"
                          className="col-span-6 px-2 py-1.5 rounded-lg border border-[#0F3D2E]/15 bg-white"
                        />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Featured Combos */}
                <div className="space-y-2 pt-2 border-t border-[#0F3D2E]/10">
                  <div className="flex items-center justify-between">
                    <p className="font-bold text-[#0F3D2E]">
                      Canastas Destacadas en el Correo ({draft.featuredCombos.length})
                    </p>
                    {draft.featuredCombos.length < 3 && (
                      <button
                        type="button"
                        onClick={() =>
                          setDraft((d) => ({
                            ...d,
                            featuredCombos: [
                              ...d.featuredCombos,
                              {
                                name: "Combo #3 — Pierna de Chancho",
                                protein: "24 productos + Pierna navideña",
                                monthlyLabel: "$10.50 por mes",
                              },
                            ],
                          }))
                        }
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#0F3D2E]/10 text-[#0F3D2E] font-bold text-[11px]"
                      >
                        <Plus className="w-3 h-3" />
                        Agregar Tarjeta
                      </button>
                    )}
                  </div>

                  {draft.featuredCombos.map((c, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-12 gap-2 items-center bg-[#FAF8F5] p-2 rounded-xl border border-[#0F3D2E]/10"
                    >
                      <input
                        type="text"
                        value={c.name}
                        onChange={(e) =>
                          setDraft((d) => ({
                            ...d,
                            featuredCombos: d.featuredCombos.map((item, i) =>
                              i === idx ? { ...item, name: e.target.value } : item
                            ),
                          }))
                        }
                        placeholder="Nombre combo"
                        className="col-span-5 px-2 py-1.5 rounded-lg border border-[#0F3D2E]/15 bg-white font-bold"
                      />
                      <input
                        type="text"
                        value={c.protein}
                        onChange={(e) =>
                          setDraft((d) => ({
                            ...d,
                            featuredCombos: d.featuredCombos.map((item, i) =>
                              i === idx
                                ? { ...item, protein: e.target.value }
                                : item
                            ),
                          }))
                        }
                        placeholder="Detalle"
                        className="col-span-4 px-2 py-1.5 rounded-lg border border-[#0F3D2E]/15 bg-white"
                      />
                      <input
                        type="text"
                        value={c.monthlyLabel}
                        onChange={(e) =>
                          setDraft((d) => ({
                            ...d,
                            featuredCombos: d.featuredCombos.map((item, i) =>
                              i === idx
                                ? { ...item, monthlyLabel: e.target.value }
                                : item
                            ),
                          }))
                        }
                        placeholder="$10.50 por mes"
                        className="col-span-2 px-2 py-1.5 rounded-lg border border-[#0F3D2E]/15 bg-white font-bold text-[#C82333]"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setDraft((d) => ({
                            ...d,
                            featuredCombos: d.featuredCombos.filter(
                              (_, i) => i !== idx
                            ),
                          }))
                        }
                        className="col-span-1 p-1.5 text-[#C82333] hover:bg-red-100 rounded-lg flex justify-center"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                {/* CTA & Closing */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#0F3D2E]/10">
                  <div>
                    <label className="block font-bold text-[#0F3D2E] mb-1">
                      Texto del Botón Principal
                    </label>
                    <input
                      type="text"
                      value={draft.ctaText}
                      onChange={(e) =>
                        setDraft((d) => ({ ...d, ctaText: e.target.value }))
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#0F3D2E]/20"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-[#0F3D2E] mb-1">
                      Destino del Botón
                    </label>
                    <select
                      value={draft.ctaPath}
                      onChange={(e) =>
                        setDraft((d) => ({ ...d, ctaPath: e.target.value }))
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#0F3D2E]/20 bg-white"
                    >
                      <option value="/#combos">Catálogo de Canastas (/#combos)</option>
                      <option value="/#empresas">Sección Corporativa (/#empresas)</option>
                      <option value="/register">Formulario de Inscripción (/register)</option>
                      <option value="/login">Portal del Cliente (/login)</option>
                    </select>
                  </div>
                </div>

                <label className="flex items-center gap-2 font-semibold text-[#0F3D2E] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.showWhatsappButton}
                    onChange={(e) =>
                      setDraft((d) => ({
                        ...d,
                        showWhatsappButton: e.target.checked,
                      }))
                    }
                    className="w-4 h-4 accent-[#0F3D2E]"
                  />
                  Incluir botón directo a WhatsApp ({siteConfig.phone})
                </label>

                <div>
                  <label className="block font-bold text-[#0F3D2E] mb-1">
                    Nota de cierre
                  </label>
                  <input
                    type="text"
                    value={draft.closingNote}
                    onChange={(e) =>
                      setDraft((d) => ({ ...d, closingNote: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#0F3D2E]/20"
                  />
                </div>
              </div>

              {/* Send Controls */}
              <div className="pt-4 border-t border-[#0F3D2E]/15 space-y-3">
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="email"
                    value={testEmail}
                    onChange={(e) => setTestEmail(e.target.value)}
                    placeholder="Correo para enviar prueba..."
                    className="flex-1 px-3 py-2 rounded-xl border border-[#0F3D2E]/20 text-xs"
                  />
                  <button
                    type="button"
                    disabled={sendingTest || !testEmail.trim()}
                    onClick={handleSendTest}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl border border-[#0F3D2E]/25 bg-[#FAF8F5] hover:bg-[#0F3D2E]/5 text-[#0F3D2E] text-xs font-bold shrink-0"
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
                  disabled={targetCount === 0}
                  onClick={() => setConfirmSendOpen(true)}
                  className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#C82333] hover:bg-[#a91c2a] disabled:opacity-50 text-white text-sm font-bold shadow-md transition"
                >
                  <Send className="w-4 h-4" />
                  Enviar Campaña Masiva ({targetCount} destinatario(s) activo(s))
                </button>
              </div>
            </div>

            {/* RIGHT: LIVE CLIENT EMAIL SIMULATOR */}
            <div className="xl:col-span-6 rounded-2xl bg-white border border-[#0F3D2E]/15 p-4 sm:p-5 shadow-sm space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#0F3D2E]/10 pb-3">
                <div>
                  <h3 className="font-serif text-lg font-bold text-[#0F3D2E]">
                    Simulador en Vivo (Cómo llegará al cliente)
                  </h3>
                  <p className="text-[11px] text-[#52606D]">
                    Se actualiza en tiempo real al editar e incluye enlace de desuscripción automático.
                  </p>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPreviewDevice("desktop")}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold ${
                      previewDevice === "desktop"
                        ? "bg-[#0F3D2E] text-white"
                        : "bg-[#FAF8F5] text-[#0F3D2E] border border-[#0F3D2E]/15"
                    }`}
                  >
                    <Monitor className="w-3.5 h-3.5" />
                    PC
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewDevice("mobile")}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold ${
                      previewDevice === "mobile"
                        ? "bg-[#0F3D2E] text-white"
                        : "bg-[#FAF8F5] text-[#0F3D2E] border border-[#0F3D2E]/15"
                    }`}
                  >
                    <Smartphone className="w-3.5 h-3.5" />
                    Móvil
                  </button>
                </div>
              </div>

              {contacts.length > 0 && (
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-[#52606D] font-semibold">
                    Simular con contacto:
                  </span>
                  <select
                    value={previewSampleId}
                    onChange={(e) => setPreviewSampleId(e.target.value)}
                    className="flex-1 px-2.5 py-1.5 rounded-lg border border-[#0F3D2E]/15 bg-[#FAF8F5] text-xs font-semibold text-[#0F3D2E]"
                  >
                    <option value="auto">Ejemplo automático ({previewSample.name})</option>
                    {contacts.slice(0, 30).map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.contactName}
                        {c.companyName ? ` (${c.companyName})` : ""} — {c.email}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Simulated Inbox Header */}
              <div className="rounded-xl bg-[#FAF8F5] border border-[#0F3D2E]/15 p-3 text-xs space-y-1">
                <p className="text-[#52606D]">
                  <strong className="text-[#0F3D2E]">De:</strong> INEGO INDUSTRIAS{" "}
                  &lt;{siteConfig.email}&gt;
                </p>
                <p className="text-[#52606D]">
                  <strong className="text-[#0F3D2E]">Asunto:</strong>{" "}
                  {draft.subject
                    .replace(/\{\{\s*NOMBRE\s*\}\}/gi, previewSample.name)
                    .replace(/\{\{\s*EMPRESA\s*\}\}/gi, previewSample.company)}
                </p>
                <p className="text-[11px] text-[#52606D] italic">
                  {draft.preheader}
                </p>
              </div>

              {/* Iframe Preview */}
              <div className="bg-slate-200/70 rounded-xl p-3 flex justify-center overflow-x-auto">
                <iframe
                  title="Simulador Email Marketing"
                  srcDoc={previewHtml}
                  sandbox="allow-same-origin"
                  className={`bg-white rounded-xl shadow-lg border border-slate-300 transition-all duration-200 ${
                    previewDevice === "mobile"
                      ? "w-[360px] h-[680px]"
                      : "w-full min-w-[520px] max-w-[630px] h-[680px]"
                  }`}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 2: CONTACTS MANAGEMENT */}
      {subTab === "contacts" && (
        <div className="space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 bg-white p-4 rounded-2xl border border-[#0F3D2E]/15 shadow-sm">
            <div className="flex flex-col sm:flex-row gap-2.5 flex-1">
              <div className="relative flex-1 max-w-sm">
                <Search className="w-4 h-4 text-[#52606D] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={contactSearch}
                  onChange={(e) => setContactSearch(e.target.value)}
                  placeholder="Buscar por correo, empresa, contacto o WhatsApp..."
                  className="w-full pl-10 pr-4 py-2 rounded-xl bg-[#FAF8F5] border border-[#0F3D2E]/20 text-sm"
                />
              </div>

              <select
                value={contactTypeFilter}
                onChange={(e) => setContactTypeFilter(e.target.value)}
                className="px-3 py-2 rounded-xl bg-[#FAF8F5] border border-[#0F3D2E]/20 text-xs font-bold text-[#0F3D2E]"
              >
                <option value="ALL">Todos los tipos</option>
                <option value="EMPRESA">Solo Empresas</option>
                <option value="PERSONA">Solo Personas Naturales</option>
              </select>

              <select
                value={contactStatusFilter}
                onChange={(e) => setContactStatusFilter(e.target.value)}
                className="px-3 py-2 rounded-xl bg-[#FAF8F5] border border-[#0F3D2E]/20 text-xs font-bold text-[#0F3D2E]"
              >
                <option value="ALL">Todos los estados</option>
                <option value="SUBSCRIBED">Envío Activo</option>
                <option value="UNSUBSCRIBED">Desuscritos / Desactivados</option>
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={syncingClients}
                onClick={handleSyncClients}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#0F3D2E]/20 bg-[#FAF8F5] hover:bg-[#0F3D2E]/5 text-[#0F3D2E] text-xs font-bold"
              >
                {syncingClients ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="w-3.5 h-3.5" />
                )}
                Importar Clientes Registrados
              </button>

              <button
                type="button"
                onClick={() => setImportOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#0F3D2E]/20 bg-[#FAF8F5] hover:bg-[#0F3D2E]/5 text-[#0F3D2E] text-xs font-bold"
              >
                <Upload className="w-3.5 h-3.5" />
                Carga Masiva CSV
              </button>

              <button
                type="button"
                onClick={() => setAddContactOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0F3D2E] hover:bg-[#185A44] text-white text-xs font-bold"
              >
                <Plus className="w-3.5 h-3.5 text-[#D4AF37]" />
                Agregar Contacto
              </button>
            </div>
          </div>

          <div className="rounded-2xl bg-white border border-[#0F3D2E]/15 shadow-sm overflow-hidden">
            {loadingContacts ? (
              <div className="p-10 text-center text-xs text-[#52606D]">
                <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-[#0F3D2E]" />
                Cargando base de contactos...
              </div>
            ) : contacts.length === 0 ? (
              <div className="p-10 text-center text-xs text-[#52606D] space-y-2">
                <Users className="w-8 h-8 text-[#D4AF37] mx-auto" />
                <p>
                  No hay contactos aún. Agrega empresas o personas naturales, carga un CSV o sincroniza tus clientes registrados.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="bg-[#0F3D2E] text-white text-xs">
                      <th className="px-4 py-3 font-bold uppercase tracking-wider">
                        Tipo
                      </th>
                      <th className="px-4 py-3 font-bold uppercase tracking-wider">
                        Empresa / Contacto
                      </th>
                      <th className="px-4 py-3 font-bold uppercase tracking-wider">
                        Correo y WhatsApp
                      </th>
                      <th className="px-4 py-3 font-bold uppercase tracking-wider">
                        Envío Promocional
                      </th>
                      <th className="px-4 py-3 font-bold uppercase tracking-wider text-right">
                        Acciones
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#0F3D2E]/10 text-xs">
                    {contacts.map((c) => (
                      <tr key={c.id} className="hover:bg-[#FAF8F5]/70">
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              c.type === "EMPRESA"
                                ? "bg-[#0F3D2E]/10 text-[#0F3D2E]"
                                : "bg-[#D4AF37]/20 text-[#0F3D2E]"
                            }`}
                          >
                            {c.type === "EMPRESA" ? (
                              <Building2 className="w-3 h-3" />
                            ) : (
                              <UserCheck className="w-3 h-3" />
                            )}
                            {c.type}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          {c.companyName && (
                            <p className="font-bold text-[#0F3D2E] text-sm">
                              {c.companyName}
                            </p>
                          )}
                          <p
                            className={
                              c.companyName
                                ? "text-[#52606D]"
                                : "font-bold text-[#0F3D2E] text-sm"
                            }
                          >
                            {c.contactName}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-[#0F3D2E]">
                            {c.email}
                          </p>
                          {c.whatsapp && (
                            <p className="text-[11px] text-[#52606D]">
                              WhatsApp: {c.whatsapp}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            disabled={togglingId === c.id}
                            onClick={() => handleToggleSubscribed(c)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold transition ${
                              c.subscribed
                                ? "bg-emerald-100 hover:bg-emerald-200 text-emerald-800"
                                : "bg-slate-200 hover:bg-slate-300 text-slate-700"
                            }`}
                          >
                            {c.subscribed ? (
                              <>
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Activo
                              </>
                            ) : (
                              "Desactivado"
                            )}
                          </button>
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            {c.whatsapp && (
                              <a
                                href={buildWhatsappUrl(
                                  `Hola ${c.contactName}, te escribimos de INEGO INDUSTRIAS respecto a nuestra Campaña Canasta Navideña 2027.`,
                                  c.whatsapp
                                )}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#25D366]/20 hover:bg-[#25D366]/35 text-[#0F3D2E] font-bold"
                              >
                                <MessageCircle className="w-3 h-3" />
                                WA
                              </a>
                            )}
                            <button
                              type="button"
                              onClick={() => handleDeleteContact(c)}
                              aria-label="Eliminar contacto"
                              className="p-1.5 rounded-lg text-[#C82333] hover:bg-red-100"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUBTAB 3: CAMPAIGN HISTORY */}
      {subTab === "history" && (
        <div className="rounded-2xl bg-white border border-[#0F3D2E]/15 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-[#0F3D2E]/10 flex items-center justify-between">
            <h3 className="font-serif text-lg font-bold text-[#0F3D2E]">
              Campañas Promocionales Enviadas
            </h3>
            <span className="text-xs font-bold text-[#52606D]">
              {campaigns.length} campaña(s)
            </span>
          </div>
          {loadingCampaigns ? (
            <div className="p-8 text-center text-xs text-[#52606D]">
              <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-[#0F3D2E]" />
              Cargando historial...
            </div>
          ) : campaigns.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#52606D]">
              Aún no se han enviado campañas desde Email Marketing.
            </div>
          ) : (
            <div className="divide-y divide-[#0F3D2E]/10">
              {campaigns.map((camp) => (
                <div
                  key={camp.id}
                  className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-[11px]">
                      <span className="px-2 py-0.5 rounded-full bg-[#0F3D2E]/10 text-[#0F3D2E] font-bold">
                        Audiencia: {camp.audience}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold">
                        {camp.sentCount}/{camp.totalTargeted} enviados
                      </span>
                      {camp.failedCount > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-red-100 text-[#C82333] font-bold">
                          {camp.failedCount} fallidos
                        </span>
                      )}
                    </div>
                    <p className="font-bold text-sm text-[#0F3D2E]">
                      {camp.subject}
                    </p>
                    <p className="text-[11px] text-[#52606D]">
                      {new Date(camp.sentAt || camp.createdAt).toLocaleString(
                        "es-EC"
                      )}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setDraft(camp.designJson);
                      setAudience(camp.audience);
                      setSubTab("studio");
                      showToast("success", "Campaña cargada en el editor para reutilizar.");
                    }}
                    className="px-3.5 py-2 rounded-xl border border-[#0F3D2E]/20 hover:bg-[#FAF8F5] text-xs font-bold text-[#0F3D2E] self-start sm:self-auto"
                  >
                    Reutilizar en Editor
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Add Single Contact Modal */}
      {addContactOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-[#FAF8F5] border border-[#D4AF37]/50 shadow-2xl overflow-hidden">
            <div className="bg-[#0F3D2E] text-white px-5 py-4 flex items-center justify-between border-b-2 border-[#D4AF37]">
              <h3 className="font-serif text-lg font-bold">
                Nuevo Contacto de Email Marketing
              </h3>
              <button
                type="button"
                onClick={() => setAddContactOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateContact} className="p-5 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2">
                {(["EMPRESA", "PERSONA"] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setNewType(t)}
                    className={`py-2 rounded-xl font-bold border transition ${
                      newType === t
                        ? "bg-[#0F3D2E] text-white border-[#0F3D2E]"
                        : "bg-white text-[#0F3D2E] border-[#0F3D2E]/20"
                    }`}
                  >
                    {t === "EMPRESA" ? "Empresa (B2B)" : "Persona Natural (B2C)"}
                  </button>
                ))}
              </div>

              {newType === "EMPRESA" && (
                <div>
                  <label className="block font-bold text-[#0F3D2E] mb-1">
                    Nombre de la Empresa *
                  </label>
                  <input
                    type="text"
                    required
                    value={newCompanyName}
                    onChange={(e) => setNewCompanyName(e.target.value)}
                    placeholder="Ej. Distribuidora Andina S.A."
                    className="w-full px-3 py-2 rounded-xl border border-[#0F3D2E]/20 bg-white text-sm"
                  />
                </div>
              )}

              <div>
                <label className="block font-bold text-[#0F3D2E] mb-1">
                  {newType === "EMPRESA"
                    ? "Persona de Contacto *"
                    : "Nombre Completo *"}
                </label>
                <input
                  type="text"
                  required
                  value={newContactName}
                  onChange={(e) => setNewContactName(e.target.value)}
                  placeholder="Ej. María Fernanda López"
                  className="w-full px-3 py-2 rounded-xl border border-[#0F3D2E]/20 bg-white text-sm"
                />
              </div>

              <div>
                <label className="block font-bold text-[#0F3D2E] mb-1">
                  Correo Electrónico *
                </label>
                <input
                  type="email"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="contacto@empresa.com"
                  className="w-full px-3 py-2 rounded-xl border border-[#0F3D2E]/20 bg-white text-sm"
                />
              </div>

              <div>
                <label className="block font-bold text-[#0F3D2E] mb-1">
                  Número de WhatsApp (opcional)
                </label>
                <input
                  type="text"
                  value={newWhatsapp}
                  onChange={(e) => setNewWhatsapp(e.target.value)}
                  placeholder="Ej. 0991234567"
                  className="w-full px-3 py-2 rounded-xl border border-[#0F3D2E]/20 bg-white text-sm"
                />
              </div>

              <div>
                <label className="block font-bold text-[#0F3D2E] mb-1">
                  Notas (opcional)
                </label>
                <input
                  type="text"
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#0F3D2E]/20 bg-white text-sm"
                />
              </div>

              <label className="flex items-center gap-2 font-bold text-[#0F3D2E] cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={newSubscribed}
                  onChange={(e) => setNewSubscribed(e.target.checked)}
                  className="w-4 h-4 accent-[#0F3D2E]"
                />
                Envío promocional activo
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAddContactOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#0F3D2E]/20 font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingContact}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F3D2E] text-white font-semibold"
                >
                  {savingContact && (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  )}
                  Guardar Contacto
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bulk Import CSV Modal */}
      {importOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-xl rounded-2xl bg-[#FAF8F5] border border-[#D4AF37]/50 shadow-2xl overflow-hidden">
            <div className="bg-[#0F3D2E] text-white px-5 py-4 flex items-center justify-between border-b-2 border-[#D4AF37]">
              <h3 className="font-serif text-lg font-bold">
                Carga Masiva (CSV o Pegar Lista)
              </h3>
              <button
                type="button"
                onClick={() => setImportOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-4 text-xs">
              <div className="rounded-xl bg-white border border-[#0F3D2E]/15 p-3 text-[#52606D] space-y-1">
                <p className="font-bold text-[#0F3D2E]">
                  Formato flexible (uno por línea, separado por coma, punto y coma o tabulación):
                </p>
                <p className="font-mono text-[11px]">
                  correo@empresa.com, Nombre Contacto, Nombre Empresa, 0991234567, EMPRESA
                </p>
                <p className="font-mono text-[11px]">
                  persona@gmail.com, Juan Pérez, , 0987654321, PERSONA
                </p>
              </div>

              <div>
                <label className="block font-bold text-[#0F3D2E] mb-1">
                  Subir archivo .CSV (opcional)
                </label>
                <input
                  type="file"
                  accept=".csv,.txt"
                  onChange={handleCsvFileUpload}
                  className="text-xs"
                />
              </div>

              <textarea
                rows={6}
                value={importRawText}
                onChange={(e) => setImportRawText(e.target.value)}
                placeholder="Pega aquí las filas de Excel o CSV..."
                className="w-full px-3 py-2 rounded-xl border border-[#0F3D2E]/20 bg-white font-mono text-xs"
              />

              <p className="font-bold text-[#0F3D2E]">
                Contactos válidos detectados:{" "}
                <span className="text-emerald-700">{parsedImportRows.length}</span>
              </p>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setImportOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#0F3D2E]/20 font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={importing || parsedImportRows.length === 0}
                  onClick={handleImportContacts}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F3D2E] disabled:opacity-50 text-white font-semibold"
                >
                  {importing && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Importar {parsedImportRows.length} Contacto(s)
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Bulk Campaign Send Modal */}
      {confirmSendOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-[#FAF8F5] border border-[#C82333]/40 shadow-2xl overflow-hidden">
            <div className="bg-[#0F3D2E] text-white px-5 py-4 flex items-center justify-between border-b-2 border-[#D4AF37]">
              <h3 className="font-serif text-lg font-bold">
                Confirmar Envío Masivo
              </h3>
              <button
                type="button"
                onClick={() => setConfirmSendOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-4 text-xs">
              <p className="text-[#2C3531] leading-relaxed">
                Se enviará el correo <strong>&ldquo;{draft.subject}&rdquo;</strong> de forma individual (1 a 1) a{" "}
                <strong className="text-[#0F3D2E]">
                  {targetCount} contacto(s) activo(s)
                </strong>{" "}
                de la audiencia <strong>{audience}</strong>.
              </p>
              <p className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-amber-950">
                Cada correo incluirá enlace y cabecera automática de desuscripción. Los contactos desactivados o desuscritos no recibirán el envío.
              </p>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmSendOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#0F3D2E]/20 font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={sendingCampaign}
                  onClick={handleSendCampaign}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#C82333] hover:bg-[#a91c2b] text-white font-semibold"
                >
                  {sendingCampaign && (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  )}
                  Confirmar y Enviar Ahora
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
