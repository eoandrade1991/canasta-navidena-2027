import {
  DEFAULT_SITE_CONFIG,
  SiteConfigData,
  buildWhatsappUrl,
} from "@/lib/constants";

export type MarketingAudience = "ALL" | "EMPRESA" | "PERSONA";
export type MarketingTheme = "festive-pine" | "ivory-gold" | "ruby-minimal";

export interface MarketingHighlight {
  icon: string;
  title: string;
  subtitle: string;
}

export interface MarketingComboCard {
  name: string;
  protein: string;
  monthlyLabel: string;
  badge?: string;
}

export interface MarketingCampaignDraft {
  theme: MarketingTheme;
  eyebrow: string;
  subject: string;
  preheader: string;
  headline: string;
  subheadline: string;
  greetingLine: string;
  bodyParagraph: string;
  highlights: MarketingHighlight[];
  featuredCombos: MarketingComboCard[];
  ctaText: string;
  ctaPath: string;
  showWhatsappButton: boolean;
  closingNote: string;
}

export interface MarketingTemplatePreset {
  id: string;
  audience: MarketingAudience;
  categoryLabel: string;
  name: string;
  description: string;
  draft: MarketingCampaignDraft;
}

const THEME_TOKENS: Record<
  MarketingTheme,
  {
    outerBg: string;
    headerBg: string;
    headerAccent: string;
    headerTitle: string;
    headerSub: string;
    cardBg: string;
    accentPillBg: string;
    accentPillText: string;
    ctaBg: string;
    ctaText: string;
    borderColor: string;
  }
> = {
  "festive-pine": {
    outerBg: "#F3EFE7",
    headerBg: "#0F3D2E",
    headerAccent: "#D4AF37",
    headerTitle: "#FFFFFF",
    headerSub: "#F3E5AB",
    cardBg: "#FFFFFF",
    accentPillBg: "#EBF4F0",
    accentPillText: "#0F3D2E",
    ctaBg: "#C82333",
    ctaText: "#FFFFFF",
    borderColor: "#D4AF37",
  },
  "ivory-gold": {
    outerBg: "#F7F4EE",
    headerBg: "#FAF8F5",
    headerAccent: "#9A7418",
    headerTitle: "#0F3D2E",
    headerSub: "#52606D",
    cardBg: "#FFFFFF",
    accentPillBg: "#FBF4E0",
    accentPillText: "#7C5B10",
    ctaBg: "#0F3D2E",
    ctaText: "#FFFFFF",
    borderColor: "#D4AF37",
  },
  "ruby-minimal": {
    outerBg: "#F5F1F1",
    headerBg: "#9F1B29",
    headerAccent: "#F3E5AB",
    headerTitle: "#FFFFFF",
    headerSub: "#FCE8EA",
    cardBg: "#FFFFFF",
    accentPillBg: "#FDF2F3",
    accentPillText: "#9F1B29",
    ctaBg: "#0F3D2E",
    ctaText: "#FFFFFF",
    borderColor: "#E4C5C8",
  },
};

export const MARKETING_TEMPLATE_PRESETS: MarketingTemplatePreset[] = [
  {
    id: "b2b-catalogo-anticipado",
    audience: "EMPRESA",
    categoryLabel: "Empresas • Planificación",
    name: "Catálogo Corporativo Anticipado",
    description:
      "Ideal para gerencia y RRHH: resuelve las canastas de su equipo pagando en cuotas programadas.",
    draft: {
      theme: "festive-pine",
      eyebrow: "PROPUESTA EMPRESARIAL • NAVIDAD 2027",
      subject: "{{EMPRESA}}: aseguren sus Canastas Navideñas 2027 sin golpe financiero",
      preheader:
        "Canastas personalizables desde 10 unidades con pago en cuotas y logística coordinada.",
      headline: "Canastas Navideñas 2027 pensadas para tu equipo",
      subheadline:
        "Planifica con tiempo el obsequio de fin de año en {{EMPRESA}} con cuotas cómodas y cero carga operativa.",
      greetingLine: "Estimado(a) {{NOMBRE}},",
      bodyParagraph:
        "En INEGO INDUSTRIAS ayudamos a empresas como {{EMPRESA}} a asegurar canastas navideñas frescas y completas mediante cuotas programadas durante el año, evitando un fuerte desembolso en diciembre y delegándonos todo el armado y la logística.",
      highlights: [
        {
          icon: "🎄",
          title: "100% Personalizables",
          subtitle: "Ajustamos proteína, productos y empaque al presupuesto de tu empresa.",
        },
        {
          icon: "📅",
          title: "Cuotas Programadas",
          subtitle: "Flujo cómodo mes a mes sin intereses y con recibos digitales.",
        },
        {
          icon: "🚚",
          title: "Cero Logística para RRHH",
          subtitle: "Nos encargamos de selección, empaque y entrega coordinada en diciembre.",
        },
      ],
      featuredCombos: [
        {
          name: "Combo #1A — Pavo (7 a 8 kl.)",
          protein: "24 productos base + Pavo entero",
          monthlyLabel: "$10.50 por mes",
          badge: "Preferido Empresas",
        },
        {
          name: "Combo #2 — Doble Proteína",
          protein: "24 productos base + Pavo + Pierna",
          monthlyLabel: "$13.50 por mes",
          badge: "Ejecutivo",
        },
      ],
      ctaText: "Solicitar Cotización Empresarial",
      ctaPath: "/#empresas",
      showWhatsappButton: true,
      closingNote:
        "¿Desean una propuesta a la medida según su número de colaboradores? Responde este correo o escríbenos por WhatsApp.",
    },
  },
  {
    id: "b2b-personalizadas-portal",
    audience: "EMPRESA",
    categoryLabel: "Empresas • Portal & Control",
    name: "Canastas a Medida + Portal Corporativo",
    description:
      "Destaca la personalización de productos y el seguimiento transparente de cuotas en línea.",
    draft: {
      theme: "ivory-gold",
      eyebrow: "SOLUCIONES CORPORATIVAS • INEGO INDUSTRIAS",
      subject: "Personaliza las canastas de {{EMPRESA}} con control de cuotas en línea",
      preheader:
        "Detalle de productos personalizado, recibos oficiales y acceso al portal empresarial.",
      headline: "Regalos corporativos a la medida, con control total en línea",
      subheadline:
        "Define exactamente qué llevará cada canasta y revisa tus cuotas al instante desde tu portal.",
      greetingLine: "Hola {{NOMBRE}},",
      bodyParagraph:
        "Para {{EMPRESA}} diseñamos pedidos corporativos desde 10 canastas con apartado exclusivo de personalización, cronograma claro de cuotas, abonos flexibles y acceso directo a su portal para consultar el estado de cada pago.",
      highlights: [
        {
          icon: "🧺",
          title: "Detalle a Medida",
          subtitle: "Elige entre pavo, pierna de chancho, lechón o carnes selectas.",
        },
        {
          icon: "🖥️",
          title: "Portal Empresarial",
          subtitle: "Consulta cada cuota, abono parcial y detalle acordado en todo momento.",
        },
        {
          icon: "📄",
          title: "Respaldo y Confianza",
          subtitle: "Contrato digital claro y comprobantes por cada transacción.",
        },
      ],
      featuredCombos: [
        {
          name: "Pedido Corporativo A Medida (10+ u.)",
          protein: "Proteína y productos según presupuesto",
          monthlyLabel: "Cuotas programadas",
          badge: "Personalizable",
        },
        {
          name: "Combo #3 — Pierna de Chancho",
          protein: "24 productos base + Pierna navideña",
          monthlyLabel: "$10.50 por mes",
        },
      ],
      ctaText: "Ver Opciones Corporativas",
      ctaPath: "/#empresas",
      showWhatsappButton: true,
      closingNote:
        "Atención directa para Compras y Talento Humano con cotización rápida en menos de 24 horas.",
    },
  },
  {
    id: "b2c-ahorro-mensual",
    audience: "PERSONA",
    categoryLabel: "Personas • Ahorro Navideño",
    name: "Ahorro Inteligente desde $6.50 por mes",
    description:
      "Campaña minimalista para familias: resalta lo accesible de las 11 cuotas mensuales.",
    draft: {
      theme: "festive-pine",
      eyebrow: "CAMPAÑA CANASTA NAVIDEÑA 2027",
      subject: "{{NOMBRE}}, asegura tu Canasta Navideña 2027 desde $6.50 por mes 🎄",
      preheader:
        "Plan de 11 mensualidades de enero a noviembre, sin intereses y con transporte gratis.",
      headline: "Tu mesa navideña completa, pagando poquito cada mes",
      subheadline:
        "Desde $6.50 por mes en Solo Carnes o $10.50 por mes en Canastas Completas con 25 productos.",
      greetingLine: "¡Hola, {{NOMBRE}}!",
      bodyParagraph:
        "No dejes que los gastos de diciembre se acumulen. Con nuestro Plan de Ahorro 2027 reservas hoy tu pavo, pierna de chancho o canasta completa en 11 cuotas iguales, con contrato digital y recibo oficial en cada pago.",
      highlights: [
        {
          icon: "💵",
          title: "Desde $6.50 por mes",
          subtitle: "Cuotas accesibles de enero a noviembre, sin intereses por mora.",
        },
        {
          icon: "🚚",
          title: "Transporte Promocional",
          subtitle: "Beneficio de entrega promocional asumido por INEGO INDUSTRIAS.",
        },
        {
          icon: "📱",
          title: "Todo en Tu Portal",
          subtitle: "Revisa tus 11 meses, descarga recibos PDF y contrato digital.",
        },
      ],
      featuredCombos: [
        {
          name: "Combo #1A — Pavo (7 a 8 kl.)",
          protein: "24 productos + Pavo entero",
          monthlyLabel: "$10.50 por mes",
          badge: "Más Popular",
        },
        {
          name: "Combo #5 — Solo Carnes",
          protein: "Pavo 7-8 kl. + Adobo, Vino y Bandeja",
          monthlyLabel: "$6.50 por mes",
          badge: "Económico",
        },
      ],
      ctaText: "Elegir Mi Combo 2027",
      ctaPath: "/#combos",
      showWhatsappButton: true,
      closingNote:
        "Reserva en menos de 2 minutos y empieza a asegurar tu Navidad 2027 hoy mismo.",
    },
  },
  {
    id: "b2c-referidos-pollo",
    audience: "PERSONA",
    categoryLabel: "Personas • Referidos",
    name: "Invita Amigos y Gana 1 Pollo",
    description:
      "Promociona el programa de referidos: 1 pollo acumulable por cada persona que pague 6 cuotas.",
    draft: {
      theme: "ruby-minimal",
      eyebrow: "BENEFICIO EXCLUSIVO • REFERIDOS 2027",
      subject: "{{NOMBRE}}, gana 1 pollo adicional por cada amigo que invites 🎁",
      preheader:
        "Comparte tu código único de referido y acumula pollos navideños para tu entrega.",
      headline: "¡Comparte tu mesa y gana pollos navideños gratis!",
      subheadline:
        "Por cada persona nueva que se inscriba con tu código y complete 6 cuotas, recibes 1 pollo en diciembre.",
      greetingLine: "¡Hola, {{NOMBRE}}!",
      bodyParagraph:
        "¿Sabías que puedes multiplicar tu cena navideña? Al activar tu primera canasta obtienes un código único (REF-...) para compartir con familiares o compañeros de trabajo. No hay límite: es 1 pollo acumulable por cada referido distinto.",
      highlights: [
        {
          icon: "🎁",
          title: "1 Pollo por Referido",
          subtitle: "Acumulable por cada usuario nuevo distinto que se suscriba.",
        },
        {
          icon: "✅",
          title: "Solo 6 Cuotas",
          subtitle: "Cuando tu invitado pague su 6ta cuota, tu premio queda desbloqueado.",
        },
        {
          icon: "🔗",
          title: "Enlace Listo en Tu Portal",
          subtitle: "Copia tu código o compártelo directo por WhatsApp en 1 toque.",
        },
      ],
      featuredCombos: [
        {
          name: "Combo #2 — Familiar Doble Proteína",
          protein: "Pavo 7-8 kl. + Pierna 4-5 kl. + 24 productos",
          monthlyLabel: "$13.50 por mes",
          badge: "Ideal Familias",
        },
        {
          name: "Combo #4 — Lechón",
          protein: "Lechón 5-6 kl. + 24 productos",
          monthlyLabel: "$10.50 por mes",
        },
      ],
      ctaText: "Ir a Mi Portal o Registrarme",
      ctaPath: "/register",
      showWhatsappButton: true,
      closingNote:
        "Válido con la primera canasta de cada usuario referido. Aplican condiciones de cuenta activa.",
    },
  },
  {
    id: "b2c-guia-proteinas",
    audience: "ALL",
    categoryLabel: "General • Guía Visual",
    name: "Guía Minimalista: ¿Qué Proteína Elegir?",
    description:
      "Correo limpio comparando Pavo, Pierna de Chancho, Lechón y Doble Proteína.",
    draft: {
      theme: "ivory-gold",
      eyebrow: "CATÁLOGO OFICIAL 2027 • INEGO INDUSTRIAS",
      subject: "¿Pavo, Pierna de Chancho o Lechón? Elige tu Canasta 2027 🍽️",
      preheader:
        "Compara nuestras opciones con 24 productos esenciales y cuotas mensuales accesibles.",
      headline: "Cuatro formas de celebrar en grande esta Navidad",
      subheadline:
        "Todas nuestras canastas incluyen 24 productos esenciales de despensa más tu proteína favorita.",
      greetingLine: "Hola {{NOMBRE}},",
      bodyParagraph:
        "Queremos ayudarte a elegir el combo ideal para tu hogar o equipo. Cada opción cuenta con plan de 11 mensualidades de enero a noviembre, contrato digital transparente y abonos flexibles registrados en tu portal.",
      highlights: [
        {
          icon: "🦃",
          title: "Pavo Clásico (7 a 8 kl.)",
          subtitle: "La tradición navideña favorita para compartir en familia.",
        },
        {
          icon: "🍖",
          title: "Pierna o Lechón",
          subtitle: "Corte tierno y jugoso listo para hornear con adobo incluido.",
        },
        {
          icon: "🥂",
          title: "Solo Carnes ($6.50/mes)",
          subtitle: "Proteína selecta + Adobo, Vino 750ml y Bandeja para hornear.",
        },
      ],
      featuredCombos: [
        {
          name: "Combo #1A — Pavo",
          protein: "24 productos + Pavo 7 a 8 kl.",
          monthlyLabel: "$10.50 por mes",
        },
        {
          name: "Combo #3 — Pierna de Chancho",
          protein: "24 productos + Pierna 6 a 7 kl.",
          monthlyLabel: "$10.50 por mes",
        },
      ],
      ctaText: "Explorar Catálogo Completo",
      ctaPath: "/#combos",
      showWhatsappButton: true,
      closingNote:
        "¿Prefieres reservar más de una canasta? Puedes sumar combos adicionales en cualquier momento desde tu cuenta.",
    },
  },
];

function escapeHtml(text: string): string {
  return (text || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function interpolateVariables(
  text: string,
  vars: { recipientName: string; companyName: string }
): string {
  return (text || "")
    .replace(/\{\{\s*NOMBRE\s*\}\}/gi, vars.recipientName)
    .replace(/\{\{\s*EMPRESA\s*\}\}/gi, vars.companyName);
}

export function renderMarketingEmailHtml(params: {
  draft: MarketingCampaignDraft;
  siteConfig?: SiteConfigData;
  recipientName?: string;
  companyName?: string;
  unsubscribeUrl?: string;
  appBaseUrl?: string;
}): string {
  const { draft } = params;
  const cfg = params.siteConfig || DEFAULT_SITE_CONFIG;
  const theme = THEME_TOKENS[draft.theme] || THEME_TOKENS["festive-pine"];
  const baseUrl = (params.appBaseUrl || "https://xn--canastanavidea-2nb.holdingzenith.com").replace(
    /\/+$/,
    ""
  );

  const vars = {
    recipientName: params.recipientName?.trim() || "Cliente",
    companyName: params.companyName?.trim() || "tu empresa",
  };

  const interp = (val: string) => escapeHtml(interpolateVariables(val, vars));
  const ctaHref = draft.ctaPath.startsWith("http")
    ? draft.ctaPath
    : `${baseUrl}${draft.ctaPath.startsWith("/") ? "" : "/"}${draft.ctaPath}`;

  const whatsappHref = buildWhatsappUrl(
    `Hola INEGO INDUSTRIAS, soy ${vars.recipientName}${
      params.companyName ? ` (${params.companyName})` : ""
    }. Recibí su promoción "${draft.subject}" y deseo más información.`,
    cfg.whatsappUrl
  );

  const unsubscribeHref = params.unsubscribeUrl || `${baseUrl}/unsubscribe`;

  const highlightsHtml =
    draft.highlights.length > 0
      ? `
      <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:20px 0;">
        <tr>
          ${draft.highlights
            .slice(0, 3)
            .map(
              (h, idx) => `
            <td width="33%" valign="top" style="padding:${
              idx === 1 ? "0 6px" : idx === 0 ? "0 6px 0 0" : "0 0 0 6px"
            };">
              <div style="background:${theme.cardBg};border:1px solid ${theme.borderColor};border-radius:12px;padding:14px 10px;text-align:center;">
                <div style="font-size:24px;line-height:1.1;margin-bottom:6px;">${escapeHtml(
                  h.icon
                )}</div>
                <p style="margin:0 0 4px 0;font-size:12px;font-weight:700;color:#0F3D2E;">
                  ${interp(h.title)}
                </p>
                <p style="margin:0;font-size:11px;line-height:1.45;color:#52606D;">
                  ${interp(h.subtitle)}
                </p>
              </div>
            </td>
          `
            )
            .join("")}
        </tr>
      </table>
    `
      : "";

  const combosHtml =
    draft.featuredCombos.length > 0
      ? `
      <div style="margin:18px 0;">
        ${draft.featuredCombos
          .slice(0, 3)
          .map(
            (c) => `
          <div style="background:${theme.cardBg};border:1px solid #E2DDD2;border-left:4px solid ${theme.borderColor};border-radius:10px;padding:12px 14px;margin-bottom:10px;">
            <table width="100%" cellpadding="0" cellspacing="0" border="0">
              <tr>
                <td valign="middle">
                  ${
                    c.badge
                      ? `<span style="display:inline-block;background:${theme.accentPillBg};color:${theme.accentPillText};font-size:10px;font-weight:700;padding:2px 8px;border-radius:999px;margin-bottom:4px;">${interp(
                          c.badge
                        )}</span><br/>`
                      : ""
                  }
                  <strong style="font-size:14px;color:#0F3D2E;">${interp(
                    c.name
                  )}</strong>
                  <p style="margin:2px 0 0 0;font-size:12px;color:#52606D;">${interp(
                    c.protein
                  )}</p>
                </td>
                <td valign="middle" align="right" style="white-space:nowrap;padding-left:10px;">
                  <span style="font-size:15px;font-weight:800;color:#C82333;">${interp(
                    c.monthlyLabel
                  )}</span>
                </td>
              </tr>
            </table>
          </div>
        `
          )
          .join("")}
      </div>
    `
      : "";

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${interp(draft.subject)}</title>
</head>
<body style="margin:0;padding:20px 10px;background:${theme.outerBg};font-family:Arial,Helvetica,sans-serif;color:#1A2421;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${interp(
    draft.preheader
  )}</div>
  <div style="max-width:600px;margin:0 auto;background:#FAF8F5;border-radius:18px;overflow:hidden;border:1px solid ${theme.borderColor};">
    <div style="background:${theme.headerBg};padding:28px 24px;text-align:center;border-bottom:3px solid ${theme.borderColor};">
      <p style="margin:0 0 8px 0;font-size:11px;font-weight:700;letter-spacing:1.8px;text-transform:uppercase;color:${theme.headerAccent};">
        🎄 ${interp(draft.eyebrow)}
      </p>
      <h1 style="margin:0 0 8px 0;font-family:Georgia,serif;font-size:24px;line-height:1.25;color:${theme.headerTitle};">
        ${interp(draft.headline)}
      </h1>
      <p style="margin:0;font-size:13px;line-height:1.5;color:${theme.headerSub};">
        ${interp(draft.subheadline)}
      </p>
    </div>

    <div style="padding:24px 22px;">
      <p style="margin:0 0 10px 0;font-size:15px;font-weight:700;color:#0F3D2E;">
        ${interp(draft.greetingLine)}
      </p>
      <p style="margin:0 0 14px 0;font-size:14px;line-height:1.65;color:#2C3531;">
        ${interp(draft.bodyParagraph)}
      </p>

      ${highlightsHtml}
      ${combosHtml}

      <div style="text-align:center;margin:24px 0 14px 0;">
        <a href="${escapeHtml(
          ctaHref
        )}" style="display:inline-block;background:${theme.ctaBg};color:${theme.ctaText};font-size:14px;font-weight:700;text-decoration:none;padding:13px 26px;border-radius:12px;">
          ${interp(draft.ctaText)}
        </a>
        ${
          draft.showWhatsappButton
            ? `<div style="margin-top:10px;">
                <a href="${escapeHtml(
                  whatsappHref
                )}" style="display:inline-block;background:#25D366;color:#082414;font-size:12px;font-weight:700;text-decoration:none;padding:10px 20px;border-radius:10px;">
                  💬 Consultar por WhatsApp (${escapeHtml(cfg.phone)})
                </a>
              </div>`
            : ""
        }
      </div>

      ${
        draft.closingNote.trim()
          ? `<p style="margin:14px 0 0 0;font-size:12px;line-height:1.55;color:#52606D;text-align:center;">
              ${interp(draft.closingNote)}
            </p>`
          : ""
      }
    </div>

    <div style="background:#09261C;padding:18px 20px;text-align:center;color:#FAF8F5;font-size:11px;line-height:1.65;">
      <strong>INEGO INDUSTRIAS</strong> • Campaña Canasta Navideña 2027<br/>
      Responsable: ${escapeHtml(cfg.responsibleName)} • WhatsApp: ${escapeHtml(
        cfg.phone
      )} • ${escapeHtml(cfg.email)}<br/>
      <div style="margin-top:10px;padding-top:10px;border-top:1px solid rgba(255,255,255,0.16);color:#D7E2DD;">
        ¿No deseas recibir boletines ni promociones navideñas?
        <a href="${escapeHtml(
          unsubscribeHref
        )}" style="color:#F3E5AB;font-weight:700;text-decoration:underline;">
          Haz clic aquí para desuscribirte
        </a>.
      </div>
    </div>
  </div>
</body>
</html>`;
}
