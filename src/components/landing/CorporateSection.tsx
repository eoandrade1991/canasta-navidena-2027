"use client";

import { useState } from "react";
import { Building2, CheckCircle2, Loader2, MessageCircle, Send } from "lucide-react";
import { buildWhatsappUrl, type SiteConfigData } from "@/lib/constants";

export default function CorporateSection({
  siteConfig,
}: {
  siteConfig?: SiteConfigData;
}) {
  const [companyName, setCompanyName] = useState("");
  const [contactName, setContactName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [quantity, setQuantity] = useState("15");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setLoading(true);

    try {
      const res = await fetch("/api/corporate-quotes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyName,
          contactName,
          email,
          phone,
          quantity: Number(quantity),
          notes,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "No se pudo enviar tu solicitud.");
      } else {
        setSuccess(
          "¡Solicitud recibida! Nuestro equipo corporativo se pondrá en contacto contigo a la brevedad."
        );
        setCompanyName("");
        setContactName("");
        setEmail("");
        setPhone("");
        setQuantity("15");
        setNotes("");
      }
    } catch {
      setError("Error de conexión. También puedes escribirnos directo por WhatsApp.");
    } finally {
      setLoading(false);
    }
  }

  const whatsappCorporateUrl = buildWhatsappUrl(
    `Hola INEGO INDUSTRIAS, deseo solicitar una cotización corporativa para la Campaña Canasta Navideña 2027 (pedido de ${
      quantity || "10+"
    } canastas).`,
    siteConfig?.whatsappUrl
  );

  return (
    <section id="empresas" className="py-14 sm:py-20 bg-[#0F3D2E] text-[#FAF8F5] relative overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-24 w-96 h-96 rounded-full bg-[#D4AF37]/15 blur-3xl"
      />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Left copy */}
          <div className="lg:col-span-6 space-y-5">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#D4AF37]/20 border border-[#D4AF37]/40 text-[#F3E5AB] text-xs font-bold uppercase tracking-wider">
              <Building2 className="w-4 h-4 text-[#D4AF37]" />
              Plan Corporativo y Empresas
            </span>

            <h2 className="font-serif text-3xl sm:text-4xl font-bold leading-tight">
              Pedidos Corporativos a partir de{" "}
              <span className="text-[#D4AF37]">10 canastas navideñas</span>
            </h2>

            <p className="text-[#FAF8F5]/80 text-sm sm:text-base leading-relaxed">
              Reconoce el esfuerzo de tus colaboradores, clientes o socios con
              canastas navideñas de primera calidad. Ofrecemos atención
              personalizada, cronograma empresarial de pagos y logística
              coordinada de entrega en diciembre 2027.
            </p>

            <ul className="space-y-2.5 text-sm text-[#FAF8F5]/90">
              {[
                "Cotizaciones a medida desde 10 hasta 500+ canastas",
                "Facturación y gestión centralizada para talento humano",
                "Combinación flexible de Combos #1 al #4 y Solo Carnes",
                "Atención directa con la responsable de campaña",
              ].map((benefit) => (
                <li key={benefit} className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#D4AF37] mt-0.5 shrink-0" />
                  <span>{benefit}</span>
                </li>
              ))}
            </ul>

            <div className="pt-2">
              <a
                href={whatsappCorporateUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-6 py-3 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-[#082414] font-bold text-sm shadow-lg transition"
              >
                <MessageCircle className="w-5 h-5" />
                Cotizar directo por WhatsApp
              </a>
            </div>
          </div>

          {/* Right Form */}
          <div className="lg:col-span-6">
            <form
              onSubmit={handleSubmit}
              className="rounded-2xl bg-[#FAF8F5] text-[#1A2421] p-5 sm:p-8 shadow-2xl border border-[#D4AF37]/40 space-y-4"
            >
              <div>
                <h3 className="font-serif text-2xl font-bold text-[#0F3D2E]">
                  Solicitar Cotización Personalizada
                </h3>
                <p className="text-xs text-[#52606D] mt-1">
                  Completa los datos de tu empresa (mínimo 10 canastas) y recibe
                  una propuesta formal.
                </p>
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-[#C82333]/10 border border-[#C82333]/30 text-[#C82333] text-xs font-semibold">
                  {error}
                </div>
              )}

              {success && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-semibold">
                  {success}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#0F3D2E] mb-1">
                    Nombre de la Empresa *
                  </label>
                  <input
                    type="text"
                    required
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="Ej. Constructora del Pacífico S.A."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#0F3D2E]/20 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#0F3D2E] mb-1">
                    Persona de Contacto *
                  </label>
                  <input
                    type="text"
                    required
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder="Ej. María José Paredes"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#0F3D2E]/20 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-1">
                  <label className="block text-xs font-bold text-[#0F3D2E] mb-1">
                    Cantidad (mín. 10) *
                  </label>
                  <input
                    type="number"
                    min={10}
                    required
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#0F3D2E]/20 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
                  />
                </div>
                <div className="sm:col-span-1">
                  <label className="block text-xs font-bold text-[#0F3D2E] mb-1">
                    Teléfono / WhatsApp *
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="099..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#0F3D2E]/20 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
                  />
                </div>
                <div className="sm:col-span-1">
                  <label className="block text-xs font-bold text-[#0F3D2E] mb-1">
                    Correo Corporativo *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="rrhh@empresa.com"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#0F3D2E]/20 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0F3D2E] mb-1">
                  Detalles o Combos de Interés (opcional)
                </label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Indícanos qué combos te interesan, ciudad de entrega o comentarios adicionales..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#0F3D2E]/20 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 rounded-xl bg-[#C82333] hover:bg-[#a91c2a] disabled:opacity-60 text-white font-semibold text-sm shadow-md transition"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
                Enviar Solicitud Corporativa
              </button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
