"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Building2,
  Camera,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Quote,
  Sparkles,
  Star,
  Users,
  X,
} from "lucide-react";
import type {
  PublicTestimonialsResponse,
  TestimonialItem,
} from "@/lib/testimonials";
import FramedTestimonialImage from "@/components/testimonials/FramedTestimonialImage";

interface TestimonialsSectionProps {
  data: PublicTestimonialsResponse;
}

function StarRow({ rating, size = "sm" }: { rating: number; size?: "sm" | "md" }) {
  const iconCls = size === "md" ? "w-4 h-4" : "w-3.5 h-3.5";
  return (
    <div
      className="inline-flex items-center gap-0.5"
      aria-label={`${rating} de 5 estrellas`}
    >
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          className={`${iconCls} ${
            n <= rating
              ? "text-[#D4AF37] fill-[#D4AF37]"
              : "text-slate-300 fill-slate-200"
          }`}
        />
      ))}
    </div>
  );
}

export default function TestimonialsSection({
  data,
}: TestimonialsSectionProps) {
  const [filter, setFilter] = useState<"ALL" | "PERSONA" | "EMPRESA">("ALL");
  const [lightboxItem, setLightboxItem] = useState<TestimonialItem | null>(
    null
  );

  const { items, stats } = data;

  const explicitFeatured = items.filter((item) => item.isFeatured).slice(0, 3);
  const featuredItems =
    explicitFeatured.length > 0 ? explicitFeatured : items.slice(0, 2);

  const filteredGallery = items.filter((item) => {
    if (filter === "ALL") return true;
    return item.customerType === filter;
  });

  useEffect(() => {
    if (!lightboxItem) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setLightboxItem(null);
      } else if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        const list = filteredGallery.length > 0 ? filteredGallery : items;
        const idx = list.findIndex((i) => i.id === lightboxItem.id);
        if (idx === -1 || list.length <= 1) return;
        const nextIdx =
          e.key === "ArrowRight"
            ? (idx + 1) % list.length
            : (idx - 1 + list.length) % list.length;
        setLightboxItem(list[nextIdx]);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxItem, filteredGallery, items]);

  const navigateLightbox = (dir: 1 | -1) => {
    if (!lightboxItem) return;
    const list = filteredGallery.length > 0 ? filteredGallery : items;
    const idx = list.findIndex((i) => i.id === lightboxItem.id);
    if (idx === -1 || list.length <= 1) return;
    const nextIdx = (idx + dir + list.length) % list.length;
    setLightboxItem(list[nextIdx]);
  };

  return (
    <section
      id="entregas"
      className="py-14 sm:py-20 bg-white border-t border-[#D4AF37]/25"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6 mb-10">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#0F3D2E]/10 text-[#0F3D2E] text-xs font-bold uppercase tracking-wider">
              <Camera className="w-3.5 h-3.5 text-[#D4AF37]" />
              Entregas Reales y Testimonios
            </span>
            <h2 className="mt-3 font-serif text-3xl sm:text-4xl font-bold text-[#0F3D2E]">
              Familias y Empresas que Ya Recibieron su Canasta
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#52606D] leading-relaxed">
              Fotografías y opiniones reales de nuestros clientes en todo el
              Ecuador. Cada entrega cumplida respalda tu reserva para la
              Navidad 2027.
            </p>
          </div>

          {stats.totalCount > 0 && (
            <div className="inline-flex items-center gap-3.5 px-4 py-3 rounded-2xl bg-[#FAF8F5] border border-[#D4AF37]/40 shadow-sm shrink-0">
              <div className="w-11 h-11 rounded-xl bg-[#0F3D2E] text-[#D4AF37] flex items-center justify-center font-serif font-bold text-lg">
                {stats.averageRating.toFixed(1)}
              </div>
              <div>
                <StarRow rating={Math.round(stats.averageRating)} size="md" />
                <p className="text-xs font-semibold text-[#0F3D2E] mt-0.5">
                  {stats.totalCount}{" "}
                  {stats.totalCount === 1
                    ? "entrega verificada"
                    : "entregas verificadas"}
                </p>
              </div>
            </div>
          )}
        </div>

        {items.length === 0 ? (
          <div className="rounded-3xl bg-[#FAF8F5] border border-[#D4AF37]/40 p-8 sm:p-10 text-center max-w-3xl mx-auto">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-[#0F3D2E]/10 text-[#0F3D2E] flex items-center justify-center mb-4">
              <Camera className="w-7 h-7 text-[#D4AF37]" />
            </div>
            <h3 className="font-serif text-xl sm:text-2xl font-bold text-[#0F3D2E]">
              Muy Pronto Verás Aquí Nuestras Fotos de Entregas Reales
            </h3>
            <p className="mt-2 text-sm text-[#52606D] max-w-xl mx-auto leading-relaxed">
              ¿Ya recibiste o reservaste tu Canasta Navideña con INEGO
              INDUSTRIAS? Ingresa a tu cuenta y comparte tu fotografía y
              comentario para inspirar confianza a más familias y empresas.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <Link
                href="/dashboard#compartir-experiencia"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0F3D2E] hover:bg-[#09261C] text-white text-sm font-semibold shadow-sm transition"
              >
                <Sparkles className="w-4 h-4 text-[#D4AF37]" />
                Compartir mi Foto y Opinión
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-12">
            {/* Opción C — Bloque 1: Historias Destacadas */}
            {featuredItems.length > 0 && (
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <Sparkles className="w-4 h-4 text-[#D4AF37]" />
                  <h3 className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#0F3D2E]">
                    Experiencias Destacadas
                  </h3>
                </div>

                <div
                  className={`grid gap-6 ${
                    featuredItems.length === 1
                      ? "grid-cols-1 max-w-md"
                      : featuredItems.length === 2
                        ? "grid-cols-1 lg:grid-cols-2 max-w-5xl"
                        : "grid-cols-1 md:grid-cols-2 lg:grid-cols-3"
                  }`}
                >
                  {featuredItems.map((item, idx) => (
                    <motion.article
                      key={`featured-${item.id}`}
                      initial={{ opacity: 0, y: 12 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ delay: idx * 0.06 }}
                      className="rounded-3xl bg-[#FAF8F5] border border-[#D4AF37]/45 shadow-md overflow-hidden flex flex-col hover:shadow-xl transition"
                    >
                      <button
                        type="button"
                        onClick={() => setLightboxItem(item)}
                        className="relative aspect-[4/5] w-full overflow-hidden bg-[#0F3D2E]/10 group text-left"
                      >
                        <FramedTestimonialImage
                          src={item.photoUrl}
                          alt={`Entrega de canasta a ${item.displayName}`}
                          photoFit={item.photoFit}
                          photoPosX={item.photoPosX}
                          photoPosY={item.photoPosY}
                          photoZoom={item.photoZoom}
                          photoCrop={item.photoCrop}
                        />
                        <div className="absolute inset-0 z-10 bg-gradient-to-t from-black/50 via-transparent to-transparent pointer-events-none" />
                        <div className="absolute top-3 left-3 z-20 flex flex-wrap gap-1.5">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold shadow-sm ${
                              item.customerType === "EMPRESA"
                                ? "bg-[#0F3D2E] text-[#D4AF37]"
                                : "bg-white/95 text-[#0F3D2E]"
                            }`}
                          >
                            {item.customerType === "EMPRESA" ? (
                              <Building2 className="w-3 h-3" />
                            ) : (
                              <Users className="w-3 h-3" />
                            )}
                            {item.customerType === "EMPRESA"
                              ? "Empresa"
                              : "Familia"}
                          </span>
                          {item.seasonLabel && (
                            <span className="px-2.5 py-1 rounded-full bg-black/55 backdrop-blur-sm text-white text-[11px] font-semibold">
                              {item.seasonLabel}
                            </span>
                          )}
                        </div>
                        <span className="absolute bottom-3 right-3 z-20 px-2.5 py-1 rounded-lg bg-black/55 backdrop-blur-sm text-white text-[11px] font-semibold opacity-90 group-hover:opacity-100">
                          Ampliar foto
                        </span>
                      </button>

                      <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between gap-4">
                        <div className="space-y-3">
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <StarRow rating={item.rating} size="md" />
                            {item.comboLabel && (
                              <span className="text-[11px] font-bold text-[#C82333] bg-[#C82333]/10 px-2.5 py-0.5 rounded-full">
                                {item.comboLabel}
                              </span>
                            )}
                          </div>
                          <div className="relative">
                            <Quote className="w-5 h-5 text-[#D4AF37]/60 mb-1" />
                            <p className="text-sm sm:text-[15px] text-[#2C3531] leading-relaxed italic">
                              &ldquo;{item.comment}&rdquo;
                            </p>
                          </div>
                        </div>

                        <div className="pt-3 border-t border-[#0F3D2E]/10 flex items-center justify-between gap-2">
                          <div>
                            <p className="font-serif font-bold text-[#0F3D2E] text-base">
                              {item.displayName}
                            </p>
                            {item.city && (
                              <p className="inline-flex items-center gap-1 text-xs text-[#52606D]">
                                <MapPin className="w-3 h-3 text-[#D4AF37]" />
                                {item.city}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    </motion.article>
                  ))}
                </div>
              </div>
            )}

            {/* Opción C — Bloque 2: Galería Filtrable */}
            <div>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
                <h3 className="font-serif text-xl sm:text-2xl font-bold text-[#0F3D2E]">
                  Galería de Entregas
                </h3>

                <div className="inline-flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setFilter("ALL")}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold transition border ${
                      filter === "ALL"
                        ? "bg-[#0F3D2E] text-white border-[#0F3D2E] shadow-sm"
                        : "bg-[#FAF8F5] text-[#0F3D2E] border-[#0F3D2E]/15 hover:border-[#D4AF37]"
                    }`}
                  >
                    Todas ({stats.totalCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilter("PERSONA")}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition border ${
                      filter === "PERSONA"
                        ? "bg-[#0F3D2E] text-white border-[#0F3D2E] shadow-sm"
                        : "bg-[#FAF8F5] text-[#0F3D2E] border-[#0F3D2E]/15 hover:border-[#D4AF37]"
                    }`}
                  >
                    <Users className="w-3.5 h-3.5" />
                    Familias ({stats.familyCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilter("EMPRESA")}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition border ${
                      filter === "EMPRESA"
                        ? "bg-[#0F3D2E] text-white border-[#0F3D2E] shadow-sm"
                        : "bg-[#FAF8F5] text-[#0F3D2E] border-[#0F3D2E]/15 hover:border-[#D4AF37]"
                    }`}
                  >
                    <Building2 className="w-3.5 h-3.5" />
                    Empresas ({stats.corporateCount})
                  </button>
                </div>
              </div>

              {filteredGallery.length === 0 ? (
                <div className="rounded-2xl bg-[#FAF8F5] border border-[#0F3D2E]/10 p-8 text-center text-sm text-[#52606D]">
                  Aún no hay entregas registradas en esta categoría.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {filteredGallery.map((item) => (
                    <article
                      key={`gallery-${item.id}`}
                      onClick={() => setLightboxItem(item)}
                      className="cursor-pointer rounded-2xl bg-white border border-[#0F3D2E]/15 hover:border-[#D4AF37] shadow-sm hover:shadow-lg transition overflow-hidden flex flex-col group"
                    >
                      <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#FAF8F5]">
                        <FramedTestimonialImage
                          src={item.photoUrl}
                          alt={`Entrega a ${item.displayName}`}
                          photoFit={item.photoFit}
                          photoPosX={item.photoPosX}
                          photoPosY={item.photoPosY}
                          photoZoom={item.photoZoom}
                          photoCrop={item.photoCrop}
                        />
                        <div className="absolute top-2.5 left-2.5 z-20 px-2.5 py-1 rounded-full bg-white/95 text-[#0F3D2E] text-[11px] font-bold shadow-sm inline-flex items-center gap-1">
                          {item.customerType === "EMPRESA" ? (
                            <Building2 className="w-3 h-3 text-[#C82333]" />
                          ) : (
                            <Users className="w-3 h-3 text-[#0F3D2E]" />
                          )}
                          {item.customerType === "EMPRESA"
                            ? "Empresa"
                            : "Familia"}
                        </div>
                        <div className="absolute top-2.5 right-2.5 z-20 px-2 py-1 rounded-full bg-black/60 backdrop-blur-sm">
                          <StarRow rating={item.rating} size="sm" />
                        </div>
                      </div>

                      <div className="p-4 flex-1 flex flex-col justify-between gap-2.5">
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <h4 className="font-serif font-bold text-[#0F3D2E] text-sm truncate">
                              {item.displayName}
                            </h4>
                            {item.seasonLabel && (
                              <span className="text-[10px] font-semibold text-[#52606D] shrink-0">
                                {item.seasonLabel}
                              </span>
                            )}
                          </div>
                          {item.city && (
                            <p className="inline-flex items-center gap-1 text-[11px] text-[#52606D] mt-0.5">
                              <MapPin className="w-3 h-3 text-[#D4AF37]" />
                              {item.city}
                            </p>
                          )}
                          <p className="mt-2 text-xs text-[#2C3531] leading-relaxed line-clamp-3">
                            &ldquo;{item.comment}&rdquo;
                          </p>
                        </div>

                        {item.comboLabel && (
                          <p className="pt-2 border-t border-[#0F3D2E]/10 text-[11px] font-semibold text-[#0F3D2E] truncate">
                            {item.comboLabel}
                          </p>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>

            {/* Bottom CTA for active clients */}
            <div className="rounded-2xl bg-[#FAF8F5] border border-[#D4AF37]/40 px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#0F3D2E] text-[#D4AF37] flex items-center justify-center shrink-0">
                  <Camera className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-[#0F3D2E]">
                    ¿Ya tienes una canasta con nosotros?
                  </p>
                  <p className="text-xs text-[#52606D]">
                    Sube tu foto y cuéntanos tu experiencia desde tu Portal del
                    Cliente.
                  </p>
                </div>
              </div>
              <Link
                href="/dashboard#compartir-experiencia"
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0F3D2E] hover:bg-[#09261C] text-white text-xs font-semibold shrink-0 transition"
              >
                Compartir mi Experiencia
              </Link>
            </div>
          </div>
        )}
      </div>

      {/* Lightbox Modal */}
      <AnimatePresence>
        {lightboxItem && (
          <div
            onClick={() => setLightboxItem(null)}
            className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-sm"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-4xl max-h-[92dvh] overflow-y-auto rounded-3xl bg-[#FAF8F5] border border-[#D4AF37]/60 shadow-2xl overflow-hidden grid grid-cols-1 md:grid-cols-5"
            >
              <div className="md:col-span-3 relative bg-black flex items-center justify-center min-h-[260px] sm:min-h-[380px]">
                <img
                  src={lightboxItem.photoUrl}
                  alt={lightboxItem.displayName}
                  className="w-full h-full max-h-[70dvh] object-contain"
                />
                {items.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() => navigateLightbox(-1)}
                      aria-label="Anterior"
                      className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/60 hover:bg-black/85 text-white flex items-center justify-center"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateLightbox(1)}
                      aria-label="Siguiente"
                      className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/60 hover:bg-black/85 text-white flex items-center justify-center"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </>
                )}
              </div>

              <div className="md:col-span-2 p-5 sm:p-6 flex flex-col justify-between gap-4 bg-[#FAF8F5]">
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap gap-1.5">
                      <span className="px-2.5 py-0.5 rounded-full bg-[#0F3D2E] text-[#D4AF37] text-[11px] font-bold">
                        {lightboxItem.customerType === "EMPRESA"
                          ? "Empresa"
                          : "Familia"}
                      </span>
                      {lightboxItem.seasonLabel && (
                        <span className="px-2.5 py-0.5 rounded-full bg-[#D4AF37]/20 text-[#0F3D2E] text-[11px] font-semibold">
                          {lightboxItem.seasonLabel}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setLightboxItem(null)}
                      aria-label="Cerrar"
                      className="p-1.5 rounded-lg text-[#52606D] hover:bg-[#0F3D2E]/10"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <div>
                    <StarRow rating={lightboxItem.rating} size="md" />
                    <h4 className="mt-2 font-serif text-xl font-bold text-[#0F3D2E]">
                      {lightboxItem.displayName}
                    </h4>
                    {lightboxItem.city && (
                      <p className="inline-flex items-center gap-1 text-xs text-[#52606D] mt-0.5">
                        <MapPin className="w-3.5 h-3.5 text-[#D4AF37]" />
                        {lightboxItem.city}
                      </p>
                    )}
                  </div>

                  {lightboxItem.comboLabel && (
                    <div className="px-3 py-2 rounded-xl bg-white border border-[#D4AF37]/30 text-xs font-semibold text-[#0F3D2E]">
                      Canasta: {lightboxItem.comboLabel}
                    </div>
                  )}

                  <div className="pt-2">
                    <Quote className="w-5 h-5 text-[#D4AF37] mb-1" />
                    <p className="text-sm text-[#2C3531] leading-relaxed italic">
                      &ldquo;{lightboxItem.comment}&rdquo;
                    </p>
                  </div>
                </div>

                <div className="pt-3 border-t border-[#0F3D2E]/10 text-[11px] text-[#52606D]">
                  Entrega verificada • INEGO INDUSTRIAS
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
}
