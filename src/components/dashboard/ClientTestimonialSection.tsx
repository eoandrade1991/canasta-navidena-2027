"use client";

import { useState } from "react";
import {
  Building2,
  Camera,
  CheckCircle2,
  Clock,
  EyeOff,
  Loader2,
  Send,
  Star,
  Trash2,
  Users,
  XCircle,
} from "lucide-react";
import {
  compressImageFileToBase64,
  rotateCompressedImage90,
  type CompressedImagePayload,
} from "@/lib/image-client";
import type {
  ClientTestimonialsEligibility,
  PhotoFramingConfig,
  TestimonialCustomerType,
  TestimonialItem,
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

interface ClientTestimonialSectionProps {
  userName: string;
  initialData: ClientTestimonialsEligibility;
}

export default function ClientTestimonialSection({
  userName,
  initialData,
}: ClientTestimonialSectionProps) {
  const [data, setData] = useState<ClientTestimonialsEligibility>(initialData);
  const [displayName, setDisplayName] = useState(
    initialData.defaultCompanyName || userName
  );
  const [customerType, setCustomerType] = useState<TestimonialCustomerType>(
    initialData.defaultCustomerType
  );
  const [city, setCity] = useState("");
  const [seasonLabel, setSeasonLabel] = useState("Navidad 2026");
  const [comboLabel, setComboLabel] = useState(
    initialData.suggestedCombos[0] || ""
  );
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");

  const [photoPayload, setPhotoPayload] =
    useState<CompressedImagePayload | null>(null);
  const [framing, setFraming] = useState<PhotoFramingConfig>(DEFAULT_FRAMING);
  const [rotatingPhoto, setRotatingPhoto] = useState(false);
  const [compressingPhoto, setCompressingPhoto] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    setCompressingPhoto(true);
    try {
      const compressed = await compressImageFileToBase64(file);
      setPhotoPayload(compressed);
      setFraming(DEFAULT_FRAMING);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "No se pudo procesar la foto."
      );
    } finally {
      setCompressingPhoto(false);
      e.target.value = "";
    }
  };

  const handleRotatePhoto = async () => {
    if (!photoPayload) return;
    setRotatingPhoto(true);
    try {
      const rotated = await rotateCompressedImage90(photoPayload);
      setPhotoPayload(rotated);
      setFraming((prev) => ({ ...prev, photoCrop: null }));
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "No se pudo rotar la imagen."
      );
    } finally {
      setRotatingPhoto(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!photoPayload) {
      setErrorMsg("Selecciona una foto de tu canasta o entrega para continuar.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/client/testimonials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName,
          customerType,
          city: city || null,
          seasonLabel: seasonLabel || "Navidad 2026",
          comboLabel: comboLabel || null,
          rating,
          comment,
          photoFit: framing.photoFit,
          photoPosX: framing.photoPosX,
          photoPosY: framing.photoPosY,
          photoZoom: framing.photoZoom,
          photoCrop: framing.photoCrop ?? null,
          photoUpload: {
            base64Data: photoPayload.base64Data,
            mimeType: photoPayload.mimeType,
            fileName: photoPayload.fileName,
          },
        }),
      });

      const body = await res.json();
      if (!res.ok) {
        throw new Error(body.error || "No se pudo enviar tu testimonio.");
      }

      const createdItem = body.testimonial as TestimonialItem;
      setData((prev) => ({
        ...prev,
        myTestimonials: [createdItem, ...prev.myTestimonials],
      }));
      setComment("");
      setPhotoPayload(null);
      setFraming(DEFAULT_FRAMING);
      setRating(5);
      setSuccessMsg(
        "¡Gracias! Tu foto y comentario fueron enviados. Te notificaremos por correo apenas administración los apruebe y publique."
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Error enviando tu experiencia."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const statusBadge = (status: TestimonialItem["status"]) => {
    if (status === "APROBADO") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold">
          <CheckCircle2 className="w-3 h-3" />
          Publicado en la web
        </span>
      );
    }
    if (status === "PENDIENTE") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[11px] font-bold">
          <Clock className="w-3 h-3" />
          Pendiente de aprobación
        </span>
      );
    }
    if (status === "RECHAZADO") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-800 text-[11px] font-bold">
          <XCircle className="w-3 h-3" />
          No publicado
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

  return (
    <section
      id="compartir-experiencia"
      className="bg-white rounded-2xl border border-[#D4AF37]/40 p-5 sm:p-6 shadow-sm space-y-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#0F3D2E]/10 text-[#0F3D2E] text-[11px] font-bold uppercase tracking-wider">
            <Camera className="w-3.5 h-3.5 text-[#D4AF37]" />
            Comparte tu Experiencia
          </span>
          <h2 className="mt-1.5 font-serif text-xl font-bold text-[#0F3D2E]">
            Publica tu Foto y Comentario en Entregas Reales
          </h2>
          <p className="text-xs sm:text-sm text-[#52606D]">
            Sube una fotografía con tu canasta o reserva y califica nuestro
            servicio. Administración la revisará antes de publicarla.
          </p>
        </div>
      </div>

      {!data.eligible ? (
        <div className="rounded-xl bg-[#FAF8F5] border border-[#0F3D2E]/15 p-4 text-xs sm:text-sm text-[#52606D]">
          Esta opción se habilita automáticamente cuando tengas al menos{" "}
          <strong>1 canasta activa o completada</strong> (personal o
          empresarial) en tu cuenta.
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-[#C82333]/10 border border-[#C82333]/30 text-[#C82333] text-xs font-semibold">
              {errorMsg}
            </div>
          )}
          {successMsg && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-semibold">
              {successMsg}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Photo picker */}
            <div className="lg:col-span-5 space-y-2.5">
              <label className="block text-xs font-bold text-[#0F3D2E]">
                Fotografía de tu entrega / canasta *
              </label>

              {photoPayload ? (
                <div className="space-y-3">
                  <PhotoFramingEditor
                    src={photoPayload.dataUrl}
                    value={framing}
                    onChange={setFraming}
                    onRotate90={handleRotatePhoto}
                    rotating={rotatingPhoto}
                    compact
                  />
                  <div className="px-3 py-2 rounded-xl bg-[#FAF8F5] border border-[#0F3D2E]/15 flex items-center justify-between text-[11px] text-[#52606D]">
                    <span className="truncate">
                      {photoPayload.fileName} (
                      {Math.max(1, Math.round(photoPayload.sizeBytes / 1024))}{" "}
                      KB)
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setPhotoPayload(null);
                        setFraming(DEFAULT_FRAMING);
                      }}
                      className="inline-flex items-center gap-1 text-[#C82333] font-bold hover:underline shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Cambiar foto
                    </button>
                  </div>
                </div>
              ) : (
                <label className="flex flex-col items-center justify-center h-52 rounded-2xl border-2 border-dashed border-[#0F3D2E]/25 bg-[#FAF8F5] hover:border-[#D4AF37] cursor-pointer transition px-4 text-center">
                  {compressingPhoto ? (
                    <Loader2 className="w-7 h-7 animate-spin text-[#0F3D2E]" />
                  ) : (
                    <Camera className="w-8 h-8 text-[#D4AF37] mb-2" />
                  )}
                  <span className="text-xs font-bold text-[#0F3D2E]">
                    {compressingPhoto
                      ? "Optimizando imagen..."
                      : "Toca aquí para tomar o elegir una foto"}
                  </span>
                  <span className="text-[11px] text-[#52606D] mt-1">
                    JPG, PNG o WebP • Se optimiza automáticamente
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>
              )}

              {/* Star Rating */}
              <div className="pt-1">
                <span className="block text-xs font-bold text-[#0F3D2E] mb-1.5">
                  Calificación ({rating}/5 estrellas)
                </span>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((starValue) => (
                    <button
                      key={starValue}
                      type="button"
                      onClick={() => setRating(starValue)}
                      aria-label={`${starValue} estrellas`}
                      className="p-1.5 rounded-lg hover:bg-[#D4AF37]/15 transition"
                    >
                      <Star
                        className={`w-6 h-6 ${
                          starValue <= rating
                            ? "text-[#D4AF37] fill-[#D4AF37]"
                            : "text-slate-300"
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Metadata + Comment */}
            <div className="lg:col-span-7 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#0F3D2E] mb-1">
                    Nombre a mostrar en la web *
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={150}
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Ej. Familia Andrade o Empresa ABC"
                    className="w-full px-3 py-2 rounded-xl border border-[#0F3D2E]/20 text-xs sm:text-sm text-[#0F3D2E]"
                  />
                  <p className="text-[10px] text-[#52606D] mt-0.5">
                    Puedes usar tu nombre completo, iniciales o nombre de
                    familia/empresa.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#0F3D2E] mb-1">
                    Tipo de cliente
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setCustomerType("PERSONA")}
                      className={`py-2 px-2.5 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1.5 ${
                        customerType === "PERSONA"
                          ? "bg-[#0F3D2E] text-white border-[#0F3D2E]"
                          : "bg-white text-[#0F3D2E] border-[#0F3D2E]/20"
                      }`}
                    >
                      <Users className="w-3.5 h-3.5" />
                      Familia
                    </button>
                    <button
                      type="button"
                      onClick={() => setCustomerType("EMPRESA")}
                      className={`py-2 px-2.5 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1.5 ${
                        customerType === "EMPRESA"
                          ? "bg-[#0F3D2E] text-white border-[#0F3D2E]"
                          : "bg-white text-[#0F3D2E] border-[#0F3D2E]/20"
                      }`}
                    >
                      <Building2 className="w-3.5 h-3.5" />
                      Empresa
                    </button>
                  </div>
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
                    placeholder="Ej. Guayaquil"
                    className="w-full px-3 py-2 rounded-xl border border-[#0F3D2E]/20 text-xs sm:text-sm text-[#0F3D2E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#0F3D2E] mb-1">
                    Temporada
                  </label>
                  <input
                    type="text"
                    maxLength={60}
                    value={seasonLabel}
                    onChange={(e) => setSeasonLabel(e.target.value)}
                    placeholder="Navidad 2026"
                    className="w-full px-3 py-2 rounded-xl border border-[#0F3D2E]/20 text-xs sm:text-sm text-[#0F3D2E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#0F3D2E] mb-1">
                    Canasta / Combo
                  </label>
                  <input
                    type="text"
                    maxLength={120}
                    list="client-suggested-combos"
                    value={comboLabel}
                    onChange={(e) => setComboLabel(e.target.value)}
                    placeholder="Ej. Combo #1A Pavo"
                    className="w-full px-3 py-2 rounded-xl border border-[#0F3D2E]/20 text-xs sm:text-sm text-[#0F3D2E]"
                  />
                  <datalist id="client-suggested-combos">
                    {data.suggestedCombos.map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold text-[#0F3D2E]">
                    Tu comentario o testimonio *
                  </label>
                  <span className="text-[10px] text-[#52606D]">
                    {comment.length}/600
                  </span>
                </div>
                <textarea
                  required
                  minLength={10}
                  maxLength={600}
                  rows={3}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Cuéntanos cómo fue tu experiencia con la entrega, la calidad de los productos o el plan en cuotas..."
                  className="w-full px-3 py-2 rounded-xl border border-[#0F3D2E]/20 text-xs sm:text-sm text-[#0F3D2E]"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={submitting || compressingPhoto}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#C82333] hover:bg-[#a91c2a] disabled:opacity-60 text-white text-xs sm:text-sm font-semibold shadow-sm transition"
                >
                  {submitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                  Enviar Foto y Comentario para Aprobación
                </button>
              </div>
            </div>
          </div>
        </form>
      )}

      {/* Client's own submissions */}
      {data.myTestimonials.length > 0 && (
        <div className="pt-4 border-t border-[#0F3D2E]/10 space-y-3">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#0F3D2E]">
            Tus envíos ({data.myTestimonials.length})
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {data.myTestimonials.map((item) => (
              <div
                key={item.id}
                className="rounded-xl bg-[#FAF8F5] border border-[#0F3D2E]/15 p-3 flex gap-3 items-start"
              >
                <div className="w-16 aspect-[4/5] rounded-lg overflow-hidden shrink-0 border border-[#D4AF37]/40">
                  <FramedTestimonialImage
                    src={item.photoUrl}
                    alt={item.displayName}
                    photoFit={item.photoFit}
                    photoPosX={item.photoPosX}
                    photoPosY={item.photoPosY}
                    photoZoom={item.photoZoom}
                    photoCrop={item.photoCrop}
                  />
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <p className="text-xs font-bold text-[#0F3D2E] truncate">
                      {item.displayName}
                    </p>
                    {statusBadge(item.status)}
                  </div>
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star
                        key={n}
                        className={`w-3 h-3 ${
                          n <= item.rating
                            ? "text-[#D4AF37] fill-[#D4AF37]"
                            : "text-slate-300"
                        }`}
                      />
                    ))}
                  </div>
                  <p className="text-[11px] text-[#52606D] line-clamp-2 italic">
                    &ldquo;{item.comment}&rdquo;
                  </p>
                  {item.adminNotes && item.status === "RECHAZADO" && (
                    <p className="text-[10px] text-rose-700 font-semibold">
                      Nota: {item.adminNotes}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
