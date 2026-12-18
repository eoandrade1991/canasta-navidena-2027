"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Building2,
  Camera,
  CheckCircle2,
  Clock,
  Cloud,
  CloudOff,
  Edit3,
  Eye,
  EyeOff,
  HardDrive,
  HelpCircle,
  Link2,
  Loader2,
  MapPin,
  Plus,
  RefreshCw,
  Star,
  Trash2,
  Users,
  X,
  XCircle,
} from "lucide-react";
import {
  compressImageFileToBase64,
  rotateCompressedImage90,
  type CompressedImagePayload,
} from "@/lib/image-client";
import type {
  PhotoFramingConfig,
  TestimonialCustomerType,
  TestimonialItem,
  TestimonialStatus,
} from "@/lib/testimonials";
import FramedTestimonialImage from "@/components/testimonials/FramedTestimonialImage";
import PhotoFramingEditor from "@/components/testimonials/PhotoFramingEditor";

const DEFAULT_FRAMING: PhotoFramingConfig = {
  photoFit: "cover",
  photoPosX: 50,
  photoPosY: 50,
  photoZoom: 1,
  photoCrop: null,
};

function extractClientDriveId(input: string): string | null {
  const raw = input.trim();
  if (!raw) return null;
  if (/^[a-zA-Z0-9_-]{20,80}$/.test(raw)) return raw;
  const patterns = [
    /drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]{10,120})/i,
    /drive\.google\.com\/open\?(?:[^#]*&)?id=([a-zA-Z0-9_-]{10,120})/i,
    /drive\.google\.com\/uc\?(?:[^#]*&)?id=([a-zA-Z0-9_-]{10,120})/i,
    /drive\.google\.com\/thumbnail\?(?:[^#]*&)?id=([a-zA-Z0-9_-]{10,120})/i,
    /lh3\.googleusercontent\.com\/d\/([a-zA-Z0-9_-]{10,120})/i,
  ];
  for (const re of patterns) {
    const m = raw.match(re);
    if (m?.[1]) return m[1];
  }
  return null;
}

interface AdminTestimonialsTabProps {
  showToast: (type: "success" | "error", text: string) => void;
  onMetricsChanged?: () => void;
}

interface CountsSummary {
  total: number;
  pending: number;
  approved: number;
  hidden: number;
  rejected: number;
}

type StatusFilter = "ALL" | "PENDIENTE" | "APROBADO" | "HIDDEN_REJECTED";

export default function AdminTestimonialsTab({
  showToast,
  onMetricsChanged,
}: AdminTestimonialsTabProps) {
  const [items, setItems] = useState<TestimonialItem[]>([]);
  const [counts, setCounts] = useState<CountsSummary>({
    total: 0,
    pending: 0,
    approved: 0,
    hidden: 0,
    rejected: 0,
  });
  const [driveConfigured, setDriveConfigured] = useState(false);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [loading, setLoading] = useState(true);
  const [testingDrive, setTestingDrive] = useState(false);
  const [drivePingMsg, setDrivePingMsg] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);
  const [showDriveGuide, setShowDriveGuide] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [previewPhoto, setPreviewPhoto] = useState<TestimonialItem | null>(
    null
  );
  const [deleteTarget, setDeleteTarget] = useState<TestimonialItem | null>(
    null
  );

  // Create / Edit modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<TestimonialItem | null>(null);
  const [photoMode, setPhotoMode] = useState<"UPLOAD" | "LINK">("UPLOAD");
  const [photoUpload, setPhotoUpload] =
    useState<CompressedImagePayload | null>(null);
  const [driveLink, setDriveLink] = useState("");
  const [framing, setFraming] = useState<PhotoFramingConfig>(DEFAULT_FRAMING);
  const [rotating, setRotating] = useState(false);
  const [compressing, setCompressing] = useState(false);

  const [displayName, setDisplayName] = useState("");
  const [customerType, setCustomerType] =
    useState<TestimonialCustomerType>("PERSONA");
  const [city, setCity] = useState("");
  const [seasonLabel, setSeasonLabel] = useState("Navidad 2026");
  const [comboLabel, setComboLabel] = useState("");
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [status, setStatus] = useState<TestimonialStatus>("APROBADO");
  const [isFeatured, setIsFeatured] = useState(false);
  const [sortOrder, setSortOrder] = useState(0);
  const [adminNotes, setAdminNotes] = useState("");
  const [savingForm, setSavingForm] = useState(false);

  const fetchTestimonials = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/admin/testimonials?status=${encodeURIComponent(statusFilter)}`
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "No se pudo cargar la galería.");
      }
      setItems(data.items || []);
      setCounts(
        data.counts || {
          total: 0,
          pending: 0,
          approved: 0,
          hidden: 0,
          rejected: 0,
        }
      );
      setDriveConfigured(Boolean(data.driveConfigured));
    } catch (err) {
      showToast(
        "error",
        err instanceof Error ? err.message : "Error cargando testimonios."
      );
    } finally {
      setLoading(false);
    }
  }, [statusFilter, showToast]);

  useEffect(() => {
    fetchTestimonials();
  }, [fetchTestimonials]);

  const handleTestDrive = async () => {
    setTestingDrive(true);
    setDrivePingMsg(null);
    try {
      const res = await fetch("/api/admin/testimonials?testDrive=1");
      const data = await res.json();
      setDrivePingMsg({
        ok: Boolean(data.ok),
        text: data.message || "Sin respuesta del bridge.",
      });
      if (data.ok) {
        showToast("success", data.message);
      } else {
        showToast("error", data.message);
      }
    } catch {
      setDrivePingMsg({
        ok: false,
        text: "No se pudo verificar la conexión con Google Drive.",
      });
    } finally {
      setTestingDrive(false);
    }
  };

  const openCreateModal = () => {
    setEditingItem(null);
    setPhotoMode("UPLOAD");
    setPhotoUpload(null);
    setDriveLink("");
    setFraming(DEFAULT_FRAMING);
    setDisplayName("");
    setCustomerType("PERSONA");
    setCity("");
    setSeasonLabel("Navidad 2026");
    setComboLabel("");
    setRating(5);
    setComment("");
    setStatus("APROBADO");
    setIsFeatured(false);
    setSortOrder(0);
    setAdminNotes("");
    setModalOpen(true);
  };

  const openEditModal = (item: TestimonialItem) => {
    setEditingItem(item);
    setPhotoMode("UPLOAD");
    setPhotoUpload(null);
    setDriveLink("");
    setFraming({
      photoFit: item.photoFit || "cover",
      photoPosX: item.photoPosX ?? 50,
      photoPosY: item.photoPosY ?? 50,
      photoZoom: item.photoZoom ?? 1,
      photoCrop: item.photoCrop ?? null,
    });
    setDisplayName(item.displayName);
    setCustomerType(item.customerType);
    setCity(item.city || "");
    setSeasonLabel(item.seasonLabel || "Navidad 2026");
    setComboLabel(item.comboLabel || "");
    setRating(item.rating);
    setComment(item.comment);
    setStatus(item.status);
    setIsFeatured(item.isFeatured);
    setSortOrder(item.sortOrder || 0);
    setAdminNotes(item.adminNotes || "");
    setModalOpen(true);
  };

  const handleModalFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCompressing(true);
    try {
      const compressed = await compressImageFileToBase64(file);
      setPhotoUpload(compressed);
      setFraming(DEFAULT_FRAMING);
    } catch (err) {
      showToast(
        "error",
        err instanceof Error ? err.message : "Error procesando la imagen."
      );
    } finally {
      setCompressing(false);
      e.target.value = "";
    }
  };

  const handleRotateUpload = async () => {
    if (!photoUpload) return;
    setRotating(true);
    try {
      const rotated = await rotateCompressedImage90(photoUpload);
      setPhotoUpload(rotated);
      setFraming((prev) => ({ ...prev, photoCrop: null }));
    } catch (err) {
      showToast(
        "error",
        err instanceof Error ? err.message : "No se pudo rotar la imagen."
      );
    } finally {
      setRotating(false);
    }
  };

  const handleSaveModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem && photoMode === "UPLOAD" && !photoUpload) {
      showToast("error", "Selecciona una foto para publicar.");
      return;
    }
    if (!editingItem && photoMode === "LINK" && !driveLink.trim()) {
      showToast("error", "Pega el enlace o ID de la foto en Google Drive.");
      return;
    }

    setSavingForm(true);
    try {
      const payload: Record<string, unknown> = {
        displayName,
        customerType,
        city: city.trim() || null,
        seasonLabel: seasonLabel.trim() || "Navidad 2026",
        comboLabel: comboLabel.trim() || null,
        rating,
        comment,
        status,
        isFeatured,
        sortOrder,
        adminNotes: adminNotes.trim() || null,
        photoFit: framing.photoFit,
        photoPosX: framing.photoPosX,
        photoPosY: framing.photoPosY,
        photoZoom: framing.photoZoom,
        photoCrop: framing.photoCrop ?? null,
      };

      if (photoMode === "UPLOAD" && photoUpload) {
        payload.photoUpload = {
          base64Data: photoUpload.base64Data,
          mimeType: photoUpload.mimeType,
          fileName: photoUpload.fileName,
        };
      } else if (photoMode === "LINK" && driveLink.trim()) {
        payload.driveLink = driveLink.trim();
      }

      const url = editingItem
        ? `/api/admin/testimonials/${editingItem.id}`
        : "/api/admin/testimonials";
      const method = editingItem ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = await res.json();
      if (!res.ok) {
        throw new Error(body.error || "No se pudo guardar el testimonio.");
      }

      showToast(
        "success",
        editingItem
          ? "Testimonio actualizado correctamente."
          : body.driveFallback
            ? "Publicado en modo respaldo temporal (conecta Google Drive para subir directo a tus 5 TB)."
            : "Entrega publicada y foto guardada en Google Drive."
      );
      setModalOpen(false);
      await fetchTestimonials();
      onMetricsChanged?.();
    } catch (err) {
      showToast(
        "error",
        err instanceof Error ? err.message : "Error guardando publicación."
      );
    } finally {
      setSavingForm(false);
    }
  };

  const handleQuickPatch = async (
    item: TestimonialItem,
    patch: Record<string, unknown>,
    successMsg: string
  ) => {
    setBusyId(item.id);
    try {
      const res = await fetch(`/api/admin/testimonials/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const body = await res.json();
      if (!res.ok) {
        throw new Error(body.error || "No se pudo actualizar.");
      }
      showToast("success", successMsg);
      await fetchTestimonials();
      onMetricsChanged?.();
    } catch (err) {
      showToast(
        "error",
        err instanceof Error ? err.message : "Error actualizando."
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setBusyId(deleteTarget.id);
    try {
      const res = await fetch(`/api/admin/testimonials/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const body = await res.json();
      if (!res.ok) {
        throw new Error(body.error || "No se pudo eliminar.");
      }
      showToast("success", "Publicación eliminada.");
      setDeleteTarget(null);
      await fetchTestimonials();
      onMetricsChanged?.();
    } catch (err) {
      showToast(
        "error",
        err instanceof Error ? err.message : "Error eliminando."
      );
    } finally {
      setBusyId(null);
    }
  };

  const statusPill = (st: TestimonialStatus) => {
    if (st === "APROBADO") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold">
          <CheckCircle2 className="w-3 h-3" />
          Publicado
        </span>
      );
    }
    if (st === "PENDIENTE") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[11px] font-bold">
          <Clock className="w-3 h-3" />
          Pendiente aprobación
        </span>
      );
    }
    if (st === "RECHAZADO") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-800 text-[11px] font-bold">
          <XCircle className="w-3 h-3" />
          Rechazado
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-200 text-slate-700 text-[11px] font-bold">
        <EyeOff className="w-3 h-3" />
        Oculto
      </span>
    );
  };

  const providerPill = (provider: string) => {
    if (provider === "GOOGLE_DRIVE") {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-50 text-blue-800 text-[10px] font-semibold border border-blue-200">
          <HardDrive className="w-3 h-3" />
          Google Drive (5 TB)
        </span>
      );
    }
    if (provider === "GOOGLE_DRIVE_LINK") {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-800 text-[10px] font-semibold border border-indigo-200">
          <Link2 className="w-3 h-3" />
          Enlace Drive
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 text-[10px] font-semibold border border-amber-200">
        Respaldo temporal
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Google Drive 5 TB Bridge Banner */}
      <div
        className={`rounded-2xl border p-4 sm:p-5 space-y-3 ${
          driveConfigured
            ? "bg-emerald-50/70 border-emerald-200"
            : "bg-amber-50/80 border-amber-200"
        }`}
      >
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                driveConfigured
                  ? "bg-emerald-700 text-white"
                  : "bg-amber-600 text-white"
              }`}
            >
              {driveConfigured ? (
                <Cloud className="w-5 h-5" />
              ) : (
                <CloudOff className="w-5 h-5" />
              )}
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#0F3D2E]">
                {driveConfigured
                  ? "Almacenamiento Google Drive (5 TB) conectado"
                  : "Google Drive (5 TB) pendiente de conectar"}
              </h3>
              <p className="text-xs text-[#52606D] mt-0.5">
                {driveConfigured
                  ? "Todas las fotos nuevas subidas desde aquí o desde el portal de clientes se guardarán automáticamente en tu carpeta de Google Drive."
                  : "Mientras configuras el Apps Script de tu cuenta de 5 TB, puedes publicar usando enlaces directos de Drive o el respaldo temporal automático."}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleTestDrive}
              disabled={testingDrive}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-[#0F3D2E]/20 text-xs font-bold text-[#0F3D2E] hover:border-[#D4AF37] transition"
            >
              {testingDrive ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <RefreshCw className="w-3.5 h-3.5" />
              )}
              Probar conexión Drive
            </button>
            <button
              type="button"
              onClick={() => setShowDriveGuide((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#0F3D2E] text-white text-xs font-bold hover:bg-[#09261C] transition"
            >
              <HelpCircle className="w-3.5 h-3.5 text-[#D4AF37]" />
              {showDriveGuide ? "Ocultar guía" : "Cómo conectar Drive"}
            </button>
          </div>
        </div>

        {drivePingMsg && (
          <div
            className={`px-3 py-2 rounded-xl text-xs font-semibold ${
              drivePingMsg.ok
                ? "bg-emerald-100 text-emerald-900"
                : "bg-rose-100 text-rose-900"
            }`}
          >
            {drivePingMsg.text}
          </div>
        )}

        {showDriveGuide && (
          <div className="rounded-xl bg-white border border-[#0F3D2E]/15 p-4 text-xs text-[#2C3531] space-y-2 leading-relaxed">
            <p className="font-bold text-[#0F3D2E]">
              Pasos para conectar tu carpeta de Google Drive (5 TB):
            </p>
            <ol className="list-decimal pl-5 space-y-1">
              <li>
                Crea una carpeta en tu Google Drive y copia el ID que aparece en
                la URL después de <code>/folders/</code>.
              </li>
              <li>
                Abre{" "}
                <a
                  href="https://script.google.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-700 underline font-semibold"
                >
                  script.google.com
                </a>{" "}
                con tu cuenta de 5 TB, crea un proyecto nuevo y pega el código
                del archivo <code>scripts/google-drive-apps-script.gs</code>.
              </li>
              <li>
                Configura tu <code>UPLOAD_SECRET</code> y{" "}
                <code>DEFAULT_FOLDER_ID</code>, luego haz clic en{" "}
                <strong>Implementar → Nueva implementación → Aplicación web</strong>{" "}
                (Ejecutar como: <strong>Yo</strong>, Acceso:{" "}
                <strong>Cualquier persona</strong>).
              </li>
              <li>
                Guarda las variables{" "}
                <code>GOOGLE_DRIVE_UPLOAD_URL</code>,{" "}
                <code>GOOGLE_DRIVE_UPLOAD_SECRET</code> y{" "}
                <code>GOOGLE_DRIVE_FOLDER_ID</code> en tu <code>.env</code>{" "}
                local y en <strong>Hostinger → Variables de entorno</strong>.
              </li>
            </ol>
          </div>
        )}
      </div>

      {/* Filters & Primary CTA */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setStatusFilter("ALL")}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition ${
              statusFilter === "ALL"
                ? "bg-[#0F3D2E] text-white border-[#0F3D2E]"
                : "bg-white text-[#0F3D2E] border-[#0F3D2E]/15 hover:border-[#D4AF37]"
            }`}
          >
            Todos ({counts.total})
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter("PENDIENTE")}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition ${
              statusFilter === "PENDIENTE"
                ? "bg-[#C82333] text-white border-[#C82333]"
                : "bg-white text-[#0F3D2E] border-[#0F3D2E]/15 hover:border-[#D4AF37]"
            }`}
          >
            Pendientes ({counts.pending})
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter("APROBADO")}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition ${
              statusFilter === "APROBADO"
                ? "bg-emerald-700 text-white border-emerald-700"
                : "bg-white text-[#0F3D2E] border-[#0F3D2E]/15 hover:border-[#D4AF37]"
            }`}
          >
            Publicados ({counts.approved})
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter("HIDDEN_REJECTED")}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition ${
              statusFilter === "HIDDEN_REJECTED"
                ? "bg-slate-700 text-white border-slate-700"
                : "bg-white text-[#0F3D2E] border-[#0F3D2E]/15 hover:border-[#D4AF37]"
            }`}
          >
            Ocultos / Rechazados ({counts.hidden + counts.rejected})
          </button>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#C82333] hover:bg-[#a91c2a] text-white text-xs sm:text-sm font-bold shadow-sm transition shrink-0"
        >
          <Plus className="w-4 h-4" />
          Publicar Entrega / Foto
        </button>
      </div>

      {/* Cards List */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-[#0F3D2E]/10 p-10 flex items-center justify-center gap-2 text-sm text-[#52606D]">
          <Loader2 className="w-5 h-5 animate-spin text-[#0F3D2E]" />
          Cargando entregas y testimonios...
        </div>
      ) : items.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#0F3D2E]/10 p-10 text-center space-y-3">
          <Camera className="w-10 h-10 text-[#D4AF37] mx-auto" />
          <p className="font-serif text-lg font-bold text-[#0F3D2E]">
            No hay publicaciones en esta vista
          </p>
          <p className="text-xs text-[#52606D] max-w-md mx-auto">
            Publica fotos de tus entregas anteriores o espera a que tus clientes
            activos envíen sus experiencias desde el portal.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {items.map((item) => {
            const isBusy = busyId === item.id;
            return (
              <div
                key={item.id}
                className={`bg-white rounded-2xl border p-4 shadow-sm flex flex-col sm:flex-row gap-4 ${
                  item.status === "PENDIENTE"
                    ? "border-amber-300 bg-amber-50/20"
                    : "border-[#0F3D2E]/15"
                }`}
              >
                <button
                  type="button"
                  onClick={() => setPreviewPhoto(item)}
                  className="relative w-full sm:w-36 aspect-[4/5] rounded-xl overflow-hidden bg-[#FAF8F5] border border-[#D4AF37]/40 shrink-0 group"
                >
                  <FramedTestimonialImage
                    src={item.photoUrl}
                    alt={item.displayName}
                    photoFit={item.photoFit}
                    photoPosX={item.photoPosX}
                    photoPosY={item.photoPosY}
                    photoZoom={item.photoZoom}
                    photoCrop={item.photoCrop}
                  />
                  {item.isFeatured && (
                    <span className="absolute top-2 left-2 z-20 px-2 py-0.5 rounded-full bg-[#D4AF37] text-[#0F3D2E] text-[10px] font-extrabold shadow">
                      Destacada
                    </span>
                  )}
                </button>

                <div className="flex-1 min-w-0 flex flex-col justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {statusPill(item.status)}
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#0F3D2E]/10 text-[#0F3D2E] text-[10px] font-bold">
                          {item.customerType === "EMPRESA" ? (
                            <Building2 className="w-3 h-3" />
                          ) : (
                            <Users className="w-3 h-3" />
                          )}
                          {item.customerType === "EMPRESA"
                            ? "Empresa"
                            : "Familia"}
                        </span>
                        {providerPill(item.storageProvider)}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <h4 className="font-serif text-base font-bold text-[#0F3D2E] truncate">
                        {item.displayName}
                      </h4>
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <Star
                            key={n}
                            className={`w-3.5 h-3.5 ${
                              n <= item.rating
                                ? "text-[#D4AF37] fill-[#D4AF37]"
                                : "text-slate-300"
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-[#52606D]">
                      {item.city && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-[#D4AF37]" />
                          {item.city}
                        </span>
                      )}
                      {item.seasonLabel && <span>{item.seasonLabel}</span>}
                      {item.comboLabel && (
                        <span className="font-semibold text-[#0F3D2E]">
                          {item.comboLabel}
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-[#2C3531] leading-relaxed italic line-clamp-3">
                      &ldquo;{item.comment}&rdquo;
                    </p>

                    {item.submittedByRole === "CLIENTE" && item.submitterEmail && (
                      <p className="text-[10px] text-[#52606D]">
                        Enviado por cliente:{" "}
                        <strong>{item.submitterName}</strong> (
                        {item.submitterEmail})
                      </p>
                    )}
                  </div>

                  {/* Quick Actions */}
                  <div className="pt-2 border-t border-[#0F3D2E]/10 flex flex-wrap gap-1.5">
                    {item.status !== "APROBADO" && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          handleQuickPatch(
                            item,
                            { status: "APROBADO" },
                            "Testimonio aprobado y publicado en la página principal."
                          )
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-bold transition"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Aprobar y Publicar
                      </button>
                    )}

                    {item.status === "PENDIENTE" && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          handleQuickPatch(
                            item,
                            { status: "RECHAZADO" },
                            "Testimonio marcado como rechazado."
                          )
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-800 text-[11px] font-bold transition"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Rechazar
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        handleQuickPatch(
                          item,
                          { isFeatured: !item.isFeatured },
                          item.isFeatured
                            ? "Quitado de historias destacadas."
                            : "Marcado como historia destacada."
                        )
                      }
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition ${
                        item.isFeatured
                          ? "bg-[#D4AF37]/20 border-[#D4AF37] text-[#0F3D2E]"
                          : "bg-white border-[#0F3D2E]/20 text-[#0F3D2E] hover:border-[#D4AF37]"
                      }`}
                    >
                      <Star className="w-3.5 h-3.5" />
                      {item.isFeatured ? "Quitar destacado" : "Destacar"}
                    </button>

                    {item.status === "APROBADO" ? (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          handleQuickPatch(
                            item,
                            { status: "OCULTO" },
                            "Testimonio ocultado de la web pública."
                          )
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold transition"
                      >
                        <EyeOff className="w-3.5 h-3.5" />
                        Ocultar
                      </button>
                    ) : item.status === "OCULTO" ? (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          handleQuickPatch(
                            item,
                            { status: "APROBADO" },
                            "Testimonio visible nuevamente en la web."
                          )
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-100 hover:bg-emerald-200 text-emerald-800 text-[11px] font-bold transition"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Mostrar
                      </button>
                    ) : null}

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => openEditModal(item)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#FAF8F5] hover:bg-[#0F3D2E]/10 border border-[#0F3D2E]/15 text-[#0F3D2E] text-[11px] font-bold transition"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      Editar
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => setDeleteTarget(item)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white hover:bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-bold transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Eliminar
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-2xl max-h-[92dvh] overflow-y-auto rounded-2xl bg-[#FAF8F5] border border-[#D4AF37]/60 shadow-2xl">
            <div className="bg-[#0F3D2E] text-white px-5 py-4 flex items-center justify-between border-b-2 border-[#D4AF37]">
              <div>
                <p className="text-[10px] uppercase tracking-widest text-[#D4AF37] font-bold">
                  Entregas Reales y Testimonios
                </p>
                <h3 className="font-serif text-lg font-bold">
                  {editingItem
                    ? `Editar: ${editingItem.displayName}`
                    : "Publicar Nueva Entrega / Foto"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveModal} className="p-5 space-y-4">
              {/* Photo input selector */}
              <div className="rounded-xl bg-white border border-[#0F3D2E]/15 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-xs font-bold text-[#0F3D2E]">
                    {editingItem
                      ? "Fotografía (opcional cambiarla)"
                      : "Fotografía de la entrega *"}
                  </span>
                  <div className="inline-flex rounded-lg border border-[#0F3D2E]/20 p-0.5 bg-[#FAF8F5]">
                    <button
                      type="button"
                      onClick={() => setPhotoMode("UPLOAD")}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-bold ${
                        photoMode === "UPLOAD"
                          ? "bg-[#0F3D2E] text-white"
                          : "text-[#0F3D2E]"
                      }`}
                    >
                      Subir foto
                    </button>
                    <button
                      type="button"
                      onClick={() => setPhotoMode("LINK")}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-bold ${
                        photoMode === "LINK"
                          ? "bg-[#0F3D2E] text-white"
                          : "text-[#0F3D2E]"
                      }`}
                    >
                      Pegar enlace Drive
                    </button>
                  </div>
                </div>

                {photoMode === "UPLOAD" ? (
                  <label className="w-full flex flex-col items-center justify-center py-4 px-3 rounded-xl border-2 border-dashed border-[#0F3D2E]/25 bg-[#FAF8F5] hover:border-[#D4AF37] cursor-pointer text-center">
                    {compressing ? (
                      <Loader2 className="w-5 h-5 animate-spin text-[#0F3D2E]" />
                    ) : (
                      <Camera className="w-5 h-5 text-[#D4AF37] mb-1" />
                    )}
                    <span className="text-xs font-bold text-[#0F3D2E]">
                      {compressing
                        ? "Optimizando imagen..."
                        : photoUpload
                          ? `Seleccionada: ${photoUpload.fileName}`
                          : editingItem
                            ? "Cambiar fotografía (opcional)"
                            : "Elegir fotografía desde PC o celular"}
                    </span>
                    <span className="text-[10px] text-[#52606D]">
                      {driveConfigured
                        ? "Se subirá automáticamente a tu Google Drive (5 TB)"
                        : "Se guardará optimizada (o conecta Apps Script para Drive)"}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleModalFile}
                      className="hidden"
                    />
                  </label>
                ) : (
                  <div className="space-y-1.5">
                    <input
                      type="text"
                      value={driveLink}
                      onChange={(e) => setDriveLink(e.target.value)}
                      placeholder="https://drive.google.com/file/d/1ABC.../view?usp=sharing"
                      className="w-full px-3 py-2 rounded-xl border border-[#0F3D2E]/20 text-xs text-[#0F3D2E]"
                    />
                    <p className="text-[10px] text-[#52606D]">
                      Asegúrate de que la foto en Google Drive tenga permiso{" "}
                      <strong>&ldquo;Cualquier persona con el enlace (Lector)&rdquo;</strong>.
                    </p>
                  </div>
                )}

                {(() => {
                  const linkId =
                    photoMode === "LINK" ? extractClientDriveId(driveLink) : null;
                  const framingPreviewSrc =
                    photoMode === "UPLOAD"
                      ? photoUpload?.dataUrl || editingItem?.photoUrl || null
                      : linkId
                        ? `/api/testimonials/image/${encodeURIComponent(linkId)}`
                        : editingItem?.photoUrl || null;
                  if (!framingPreviewSrc) return null;
                  return (
                    <PhotoFramingEditor
                      src={framingPreviewSrc}
                      value={framing}
                      onChange={setFraming}
                      onRotate90={photoUpload ? handleRotateUpload : undefined}
                      rotating={rotating}
                      compact
                    />
                  );
                })()}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#0F3D2E] mb-1">
                    Nombre / Familia / Empresa *
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={150}
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Ej. Familia Andrade / Comercial XYZ"
                    className="w-full px-3 py-2 rounded-xl border border-[#0F3D2E]/20 bg-white text-xs sm:text-sm text-[#0F3D2E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#0F3D2E] mb-1">
                    Categoría
                  </label>
                  <select
                    value={customerType}
                    onChange={(e) =>
                      setCustomerType(e.target.value as TestimonialCustomerType)
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#0F3D2E]/20 bg-white text-xs sm:text-sm text-[#0F3D2E]"
                  >
                    <option value="PERSONA">Familia / Persona Natural</option>
                    <option value="EMPRESA">Empresa / Corporativo</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#0F3D2E] mb-1">
                    Ciudad / Sector
                  </label>
                  <input
                    type="text"
                    maxLength={100}
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Ej. Quito, Norte"
                    className="w-full px-3 py-2 rounded-xl border border-[#0F3D2E]/20 bg-white text-xs sm:text-sm text-[#0F3D2E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#0F3D2E] mb-1">
                    Temporada / Año
                  </label>
                  <input
                    type="text"
                    maxLength={60}
                    value={seasonLabel}
                    onChange={(e) => setSeasonLabel(e.target.value)}
                    placeholder="Navidad 2026"
                    className="w-full px-3 py-2 rounded-xl border border-[#0F3D2E]/20 bg-white text-xs sm:text-sm text-[#0F3D2E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#0F3D2E] mb-1">
                    Canasta / Cantidad
                  </label>
                  <input
                    type="text"
                    maxLength={120}
                    value={comboLabel}
                    onChange={(e) => setComboLabel(e.target.value)}
                    placeholder="Ej. Combo #1A Pavo / 25 canastas"
                    className="w-full px-3 py-2 rounded-xl border border-[#0F3D2E]/20 bg-white text-xs sm:text-sm text-[#0F3D2E]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
                <div>
                  <span className="block text-xs font-bold text-[#0F3D2E] mb-1">
                    Calificación ({rating}/5)
                  </span>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setRating(n)}
                        className="p-1"
                      >
                        <Star
                          className={`w-5 h-5 ${
                            n <= rating
                              ? "text-[#D4AF37] fill-[#D4AF37]"
                              : "text-slate-300"
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#0F3D2E] mb-1">
                    Estado
                  </label>
                  <select
                    value={status}
                    onChange={(e) =>
                      setStatus(e.target.value as TestimonialStatus)
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#0F3D2E]/20 bg-white text-xs sm:text-sm text-[#0F3D2E]"
                  >
                    <option value="APROBADO">Aprobado (Visible)</option>
                    <option value="PENDIENTE">Pendiente</option>
                    <option value="OCULTO">Oculto</option>
                    {editingItem && (
                      <option value="RECHAZADO">Rechazado</option>
                    )}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#0F3D2E] mb-1">
                    Orden (menor primero)
                  </label>
                  <input
                    type="number"
                    value={sortOrder}
                    onChange={(e) => setSortOrder(Number(e.target.value) || 0)}
                    className="w-full px-3 py-2 rounded-xl border border-[#0F3D2E]/20 bg-white text-xs sm:text-sm text-[#0F3D2E]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0F3D2E] mb-1">
                  Descripción / Comentario del cliente *
                </label>
                <textarea
                  required
                  minLength={5}
                  maxLength={600}
                  rows={3}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Ej. Excelente atención y puntualidad, todos los productos completos y frescos para nuestra cena navideña."
                  className="w-full px-3 py-2 rounded-xl border border-[#0F3D2E]/20 bg-white text-xs sm:text-sm text-[#0F3D2E]"
                />
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <label className="inline-flex items-center gap-2 text-xs font-bold text-[#0F3D2E] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isFeatured}
                    onChange={(e) => setIsFeatured(e.target.checked)}
                    className="rounded border-[#0F3D2E]/30 text-[#0F3D2E]"
                  />
                  Destacar en la parte superior de Entregas Reales
                </label>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0F3D2E] mb-1">
                  Nota interna admin (opcional, visible al cliente si se rechaza)
                </label>
                <input
                  type="text"
                  maxLength={400}
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  placeholder="Ej. Foto verificada por equipo de entregas"
                  className="w-full px-3 py-2 rounded-xl border border-[#0F3D2E]/20 bg-white text-xs text-[#0F3D2E]"
                />
              </div>

              <div className="pt-2 flex flex-col-reverse sm:flex-row justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-[#0F3D2E]/20 text-xs font-bold text-[#0F3D2E]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingForm || compressing}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#0F3D2E] hover:bg-[#09261C] disabled:opacity-60 text-white text-xs font-bold shadow-sm"
                >
                  {savingForm && <Loader2 className="w-4 h-4 animate-spin" />}
                  {editingItem ? "Guardar Cambios" : "Publicar Ahora"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Photo Preview Modal */}
      {previewPhoto && (
        <div
          onClick={() => setPreviewPhoto(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-3xl w-full bg-white rounded-2xl overflow-hidden shadow-2xl"
          >
            <img
              src={previewPhoto.photoUrl}
              alt={previewPhoto.displayName}
              className="w-full max-h-[75dvh] object-contain bg-black"
            />
            <div className="p-4 flex items-center justify-between gap-4">
              <div>
                <p className="font-serif font-bold text-[#0F3D2E]">
                  {previewPhoto.displayName}
                </p>
                <p className="text-xs text-[#52606D] italic">
                  &ldquo;{previewPhoto.comment}&rdquo;
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewPhoto(null)}
                className="px-3 py-1.5 rounded-lg bg-[#0F3D2E] text-white text-xs font-bold"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60">
          <div className="max-w-md w-full rounded-2xl bg-white p-5 shadow-2xl space-y-4">
            <h4 className="font-serif text-lg font-bold text-[#0F3D2E]">
              ¿Eliminar publicación?
            </h4>
            <p className="text-xs text-[#52606D]">
              Se eliminará permanentemente el testimonio de{" "}
              <strong>{deleteTarget.displayName}</strong>. Si prefieres solo
              quitarlo de la vista pública, usa el botón <strong>Ocultar</strong>.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-xl border border-[#0F3D2E]/20 text-xs font-bold text-[#0F3D2E]"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={busyId === deleteTarget.id}
                onClick={handleDelete}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#C82333] text-white text-xs font-bold"
              >
                {busyId === deleteTarget.id && (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                )}
                Sí, eliminar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
