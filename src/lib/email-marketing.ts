import crypto from "crypto";
import { Prisma } from "@prisma/client";
import { GoogleGenAI, Type } from "@google/genai";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getDisabledUsersMap } from "@/lib/disabled-users";
import { getSiteConfig } from "@/lib/site-config";
import { sendMailSafe } from "@/lib/mailer";
import { logAuditEvent } from "@/lib/audit";
import {
  MARKETING_TEMPLATE_PRESETS,
  MarketingAudience,
  MarketingCampaignDraft,
  renderMarketingEmailHtml,
} from "@/lib/marketing-templates";

export interface MarketingContactItem {
  id: string;
  type: "EMPRESA" | "PERSONA";
  email: string;
  companyName: string | null;
  contactName: string;
  whatsapp: string | null;
  source: string;
  subscribed: boolean;
  unsubscribedAt: string | null;
  unsubscribeToken: string;
  notes: string | null;
  createdAt: string;
}

export interface MarketingCampaignItem {
  id: string;
  audience: MarketingAudience;
  subject: string;
  preheader: string | null;
  designJson: MarketingCampaignDraft;
  status: string;
  totalTargeted: number;
  sentCount: number;
  failedCount: number;
  skippedCount: number;
  sentAt: string | null;
  createdAt: string;
}

export class MarketingActionError extends Error {
  statusCode: number;
  constructor(message: string, statusCode: number) {
    super(message);
    this.statusCode = statusCode;
  }
}

let marketingTablesEnsured = false;

export async function ensureEmailMarketingTables(): Promise<void> {
  if (marketingTablesEnsured) return;

  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS \`marketing_contacts\` (
      \`id\` VARCHAR(191) NOT NULL,
      \`type\` VARCHAR(20) NOT NULL DEFAULT 'PERSONA',
      \`email\` VARCHAR(191) NOT NULL,
      \`companyName\` VARCHAR(180) NULL,
      \`contactName\` VARCHAR(150) NOT NULL,
      \`whatsapp\` VARCHAR(40) NULL,
      \`source\` VARCHAR(30) NOT NULL DEFAULT 'MANUAL',
      \`subscribed\` BOOLEAN NOT NULL DEFAULT true,
      \`unsubscribedAt\` DATETIME(3) NULL,
      \`unsubscribeToken\` VARCHAR(120) NOT NULL,
      \`notes\` VARCHAR(500) NULL,
      \`createdAt\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      \`updatedAt\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
      UNIQUE INDEX \`marketing_contacts_email_key\`(\`email\`),
      UNIQUE INDEX \`marketing_contacts_unsubscribeToken_key\`(\`unsubscribeToken\`),
      INDEX \`marketing_contacts_type_subscribed_idx\`(\`type\`, \`subscribed\`),
      PRIMARY KEY (\`id\`)
    ) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
  `);

  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS \`marketing_campaigns\` (
      \`id\` VARCHAR(191) NOT NULL,
      \`audience\` VARCHAR(20) NOT NULL DEFAULT 'ALL',
      \`subject\` VARCHAR(200) NOT NULL,
      \`preheader\` VARCHAR(250) NULL,
      \`designJson\` JSON NOT NULL,
      \`renderedHtml\` LONGTEXT NOT NULL,
      \`status\` VARCHAR(30) NOT NULL DEFAULT 'ENVIADA',
      \`totalTargeted\` INTEGER NOT NULL DEFAULT 0,
      \`sentCount\` INTEGER NOT NULL DEFAULT 0,
      \`failedCount\` INTEGER NOT NULL DEFAULT 0,
      \`skippedCount\` INTEGER NOT NULL DEFAULT 0,
      \`sentBy\` VARCHAR(191) NULL,
      \`sentAt\` DATETIME(3) NULL,
      \`createdAt\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      \`updatedAt\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
      INDEX \`marketing_campaigns_createdAt_idx\`(\`createdAt\`),
      PRIMARY KEY (\`id\`)
    ) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
  `);

  marketingTablesEnsured = true;
}

function makeUnsubscribeToken(): string {
  return crypto.randomBytes(24).toString("hex");
}

function formatContact(r: {
  id: string;
  type: string;
  email: string;
  companyName: string | null;
  contactName: string;
  whatsapp: string | null;
  source: string;
  subscribed: boolean;
  unsubscribedAt: Date | null;
  unsubscribeToken: string;
  notes: string | null;
  createdAt: Date;
}): MarketingContactItem {
  return {
    id: r.id,
    type: r.type === "EMPRESA" ? "EMPRESA" : "PERSONA",
    email: r.email,
    companyName: r.companyName,
    contactName: r.contactName,
    whatsapp: r.whatsapp,
    source: r.source,
    subscribed: r.subscribed,
    unsubscribedAt: r.unsubscribedAt ? r.unsubscribedAt.toISOString() : null,
    unsubscribeToken: r.unsubscribeToken,
    notes: r.notes,
    createdAt: r.createdAt.toISOString(),
  };
}

export async function listMarketingContacts(filters?: {
  q?: string;
  type?: string;
  status?: string;
}) {
  await ensureEmailMarketingTables();

  const allContacts = await prisma.marketingContact.findMany({
    orderBy: { createdAt: "desc" },
  });

  const summary = {
    total: allContacts.length,
    subscribed: allContacts.filter((c) => c.subscribed).length,
    unsubscribed: allContacts.filter((c) => !c.subscribed).length,
    companies: allContacts.filter((c) => c.type === "EMPRESA").length,
    individuals: allContacts.filter((c) => c.type !== "EMPRESA").length,
  };

  const q = (filters?.q || "").trim().toLowerCase();
  const type = (filters?.type || "ALL").toUpperCase();
  const status = (filters?.status || "ALL").toUpperCase();

  const filtered = allContacts.filter((c) => {
    if (type !== "ALL" && c.type !== type) return false;
    if (status === "SUBSCRIBED" && !c.subscribed) return false;
    if (status === "UNSUBSCRIBED" && c.subscribed) return false;
    if (q) {
      const hay = [
        c.email,
        c.contactName,
        c.companyName || "",
        c.whatsapp || "",
      ]
        .join(" ")
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return {
    summary,
    contacts: filtered.map(formatContact),
  };
}

export async function createOrUpdateMarketingContact(input: {
  type: "EMPRESA" | "PERSONA";
  email: string;
  companyName?: string | null;
  contactName: string;
  whatsapp?: string | null;
  source?: string;
  subscribed?: boolean;
  notes?: string | null;
}): Promise<MarketingContactItem> {
  await ensureEmailMarketingTables();
  const email = input.email.trim().toLowerCase();
  const type = input.type === "EMPRESA" ? "EMPRESA" : "PERSONA";
  const contactName = input.contactName.trim().slice(0, 150);
  const companyName = input.companyName?.trim()
    ? input.companyName.trim().slice(0, 180)
    : null;
  const whatsapp = input.whatsapp?.trim()
    ? input.whatsapp.trim().slice(0, 40)
    : null;
  const notes = input.notes?.trim() ? input.notes.trim().slice(0, 500) : null;

  const existing = await prisma.marketingContact.findUnique({ where: { email } });
  if (existing) {
    const updated = await prisma.marketingContact.update({
      where: { id: existing.id },
      data: {
        type,
        contactName,
        companyName,
        whatsapp,
        notes,
        ...(input.subscribed !== undefined
          ? {
              subscribed: input.subscribed,
              unsubscribedAt: input.subscribed ? null : new Date(),
            }
          : {}),
      },
    });
    return formatContact(updated);
  }

  const created = await prisma.marketingContact.create({
    data: {
      type,
      email,
      companyName,
      contactName,
      whatsapp,
      source: input.source || "MANUAL",
      subscribed: input.subscribed ?? true,
      unsubscribedAt: input.subscribed === false ? new Date() : null,
      unsubscribeToken: makeUnsubscribeToken(),
      notes,
    },
  });
  return formatContact(created);
}

export async function bulkImportMarketingContacts(
  items: Array<{
    type?: "EMPRESA" | "PERSONA";
    email: string;
    companyName?: string | null;
    contactName?: string | null;
    whatsapp?: string | null;
  }>
): Promise<{ createdCount: number; updatedCount: number; skippedCount: number }> {
  await ensureEmailMarketingTables();
  let createdCount = 0;
  let updatedCount = 0;
  let skippedCount = 0;

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const seen = new Set<string>();

  for (const raw of items) {
    const email = (raw.email || "").trim().toLowerCase();
    if (!email || !emailRegex.test(email) || seen.has(email)) {
      skippedCount += 1;
      continue;
    }
    seen.add(email);

    const companyName = raw.companyName?.trim()
      ? raw.companyName.trim().slice(0, 180)
      : null;
    const type: "EMPRESA" | "PERSONA" =
      raw.type === "EMPRESA" || Boolean(companyName) ? "EMPRESA" : "PERSONA";
    const contactName =
      raw.contactName?.trim() ||
      companyName ||
      email.split("@")[0];
    const whatsapp = raw.whatsapp?.trim()
      ? raw.whatsapp.trim().slice(0, 40)
      : null;

    const existing = await prisma.marketingContact.findUnique({
      where: { email },
      select: { id: true },
    });

    if (existing) {
      await prisma.marketingContact.update({
        where: { id: existing.id },
        data: { type, contactName, companyName, whatsapp },
      });
      updatedCount += 1;
    } else {
      await prisma.marketingContact.create({
        data: {
          type,
          email,
          companyName,
          contactName: contactName.slice(0, 150),
          whatsapp,
          source: "IMPORT",
          subscribed: true,
          unsubscribeToken: makeUnsubscribeToken(),
        },
      });
      createdCount += 1;
    }
  }

  return { createdCount, updatedCount, skippedCount };
}

export async function syncRegisteredClientsToMarketing(): Promise<{
  addedCount: number;
  existingCount: number;
}> {
  await ensureEmailMarketingTables();
  const disabledMap = await getDisabledUsersMap();
  const disabledIds = Array.from(disabledMap.keys());

  const users = await prisma.user.findMany({
    where: {
      role: "CLIENTE",
      ...(disabledIds.length > 0 ? { id: { notIn: disabledIds } } : {}),
    },
    select: { name: true, email: true, phone: true },
  });

  let addedCount = 0;
  let existingCount = 0;

  for (const u of users) {
    const email = u.email.trim().toLowerCase();
    const existing = await prisma.marketingContact.findUnique({
      where: { email },
      select: { id: true },
    });
    if (existing) {
      existingCount += 1;
      continue;
    }
    await prisma.marketingContact.create({
      data: {
        type: "PERSONA",
        email,
        contactName: u.name.slice(0, 150),
        whatsapp: u.phone?.slice(0, 40) || null,
        source: "CLIENT_SYNC",
        subscribed: true,
        unsubscribeToken: makeUnsubscribeToken(),
      },
    });
    addedCount += 1;
  }

  return { addedCount, existingCount };
}

export async function setMarketingContactSubscribed(
  id: string,
  subscribed: boolean
): Promise<MarketingContactItem> {
  await ensureEmailMarketingTables();
  const existing = await prisma.marketingContact.findUnique({ where: { id } });
  if (!existing) {
    throw new MarketingActionError("Contacto no encontrado.", 404);
  }
  const updated = await prisma.marketingContact.update({
    where: { id },
    data: {
      subscribed,
      unsubscribedAt: subscribed ? null : new Date(),
    },
  });
  return formatContact(updated);
}

export async function updateMarketingContactById(
  id: string,
  input: {
    type?: "EMPRESA" | "PERSONA";
    companyName?: string | null;
    contactName?: string;
    whatsapp?: string | null;
    subscribed?: boolean;
    notes?: string | null;
  }
): Promise<MarketingContactItem> {
  await ensureEmailMarketingTables();
  const existing = await prisma.marketingContact.findUnique({ where: { id } });
  if (!existing) {
    throw new MarketingActionError("Contacto no encontrado.", 404);
  }

  const updated = await prisma.marketingContact.update({
    where: { id },
    data: {
      ...(input.type !== undefined ? { type: input.type } : {}),
      ...(input.companyName !== undefined
        ? {
            companyName: input.companyName?.trim()
              ? input.companyName.trim().slice(0, 180)
              : null,
          }
        : {}),
      ...(input.contactName !== undefined
        ? { contactName: input.contactName.trim().slice(0, 150) }
        : {}),
      ...(input.whatsapp !== undefined
        ? {
            whatsapp: input.whatsapp?.trim()
              ? input.whatsapp.trim().slice(0, 40)
              : null,
          }
        : {}),
      ...(input.notes !== undefined
        ? {
            notes: input.notes?.trim() ? input.notes.trim().slice(0, 500) : null,
          }
        : {}),
      ...(input.subscribed !== undefined
        ? {
            subscribed: input.subscribed,
            unsubscribedAt: input.subscribed ? null : new Date(),
          }
        : {}),
    },
  });
  return formatContact(updated);
}

export async function deleteMarketingContactById(id: string): Promise<void> {
  await ensureEmailMarketingTables();
  await prisma.marketingContact.deleteMany({ where: { id } });
}

export async function getContactByUnsubscribeToken(token: string) {
  await ensureEmailMarketingTables();
  const record = await prisma.marketingContact.findUnique({
    where: { unsubscribeToken: token },
  });
  if (!record) return null;
  return formatContact(record);
}

export async function setSubscriptionByToken(
  token: string,
  subscribed: boolean
): Promise<MarketingContactItem | null> {
  await ensureEmailMarketingTables();
  const record = await prisma.marketingContact.findUnique({
    where: { unsubscribeToken: token },
  });
  if (!record) return null;

  const updated = await prisma.marketingContact.update({
    where: { id: record.id },
    data: {
      subscribed,
      unsubscribedAt: subscribed ? null : new Date(),
    },
  });

  if (!subscribed) {
    await logAuditEvent({
      actorUserId: null,
      actorName: updated.contactName,
      actorEmail: updated.email,
      actorRole: updated.type,
      action: "MARKETING_UNSUBSCRIBE",
      entityType: "MarketingContact",
      entityId: updated.id,
      summary: `Contacto ${updated.email} se desuscribió de boletines promocionales.`,
    });
  }

  return formatContact(updated);
}

const aiDraftSchema = z.object({
  theme: z.enum(["festive-pine", "ivory-gold", "ruby-minimal"]),
  eyebrow: z.string().min(3),
  subject: z.string().min(5),
  preheader: z.string().min(5),
  headline: z.string().min(5),
  subheadline: z.string().min(5),
  greetingLine: z.string().min(3),
  bodyParagraph: z.string().min(20),
  highlights: z
    .array(
      z.object({
        icon: z.string().min(1),
        title: z.string().min(2),
        subtitle: z.string().min(4),
      })
    )
    .min(2)
    .max(3),
  featuredCombos: z
    .array(
      z.object({
        name: z.string().min(2),
        protein: z.string().min(2),
        monthlyLabel: z.string().min(2),
        badge: z.string().optional(),
      })
    )
    .min(1)
    .max(3),
  ctaText: z.string().min(3),
  ctaPath: z.string().min(1),
  closingNote: z.string().min(4),
});

export async function generateAiMarketingSuggestion(params: {
  audience: MarketingAudience;
  topic?: string;
}): Promise<{
  draft: MarketingCampaignDraft;
  source: "GEMINI" | "FALLBACK";
  fallbackReason?: string;
}> {
  const fallbackPreset =
    MARKETING_TEMPLATE_PRESETS.find((p) => p.audience === params.audience) ||
    MARKETING_TEMPLATE_PRESETS[0];

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return {
      draft: fallbackPreset.draft,
      source: "FALLBACK",
      fallbackReason:
        "GEMINI_API_KEY no configurada en .env (usando sugerencia minimalista precargada).",
    };
  }

  try {
    const ai = new GoogleGenAI({ apiKey, httpOptions: { timeout: 15000 } });
    const audienceDesc =
      params.audience === "EMPRESA"
        ? "Empresas (Gerencia, RRHH, Compras) interesadas en pedidos corporativos de 10+ canastas personalizables en cuotas."
        : params.audience === "PERSONA"
          ? "Personas naturales y familias interesadas en reservar su canasta navideña 2027 en 11 cuotas desde $6.50 por mes (Solo Carnes) o $10.50 por mes (Canastas Completas)."
          : "Público general (familias y empresas).";

    const prompt = `Eres un especialista en email marketing minimalista y gráfico trabajando para INEGO INDUSTRIAS (Campaña Canasta Navideña 2027 en Ecuador).

AUDIENCIA OBJETIVO: ${audienceDesc}
ENFOQUE O TEMA SOLICITADO: ${params.topic?.trim() || "Promoción atractiva de nuestras canastas navideñas 2027 en cuotas cómodas"}

REGLAS OBLIGATORIAS:
1. Estilo minimalista, claro, cálido y persuasivo en español (asunto corto < 65 caracteres, puedes usar variables {{NOMBRE}} y {{EMPRESA}} cuando aplique).
2. NUNCA menciones marcas comerciales en productos (usa nombres genéricos: aceite vegetal, atún, vino, pavo, pierna de chancho, lechón, etc.).
3. NUNCA muestres montos totales acumulados de 11 meses; menciona solo cuotas mensuales ("$6.50 por mes", "$10.50 por mes", "$13.50 por mes" o "Cuotas programadas").
4. Incluye 3 bloques highlights gráficos breves (con 1 emoji en icon) y 2 combos destacados en featuredCombos.
5. Para ctaPath usa "/#empresas" si es para empresas, "/#combos" si es catálogo general, o "/register".
6. Devuelve JSON válido que cumpla exactamente el esquema.`;

    const preferredModel = process.env.GEMINI_MODEL?.trim();
    const candidateModels = [
      ...(preferredModel ? [preferredModel] : []),
      "gemini-3.5-flash-lite",
      "gemini-3.1-flash-lite",
      "gemini-4-hydrogen",
    ].filter((m, idx, arr) => arr.indexOf(m) === idx);

    let validatedDraft: z.infer<typeof aiDraftSchema> | null = null;
    let lastError: unknown = null;

    for (const model of candidateModels) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents: prompt,
          config: {
            temperature: 0.8,
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                theme: {
                  type: Type.STRING,
                  enum: ["festive-pine", "ivory-gold", "ruby-minimal"],
                },
                eyebrow: { type: Type.STRING },
                subject: { type: Type.STRING },
                preheader: { type: Type.STRING },
                headline: { type: Type.STRING },
                subheadline: { type: Type.STRING },
                greetingLine: { type: Type.STRING },
                bodyParagraph: { type: Type.STRING },
                highlights: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      icon: { type: Type.STRING },
                      title: { type: Type.STRING },
                      subtitle: { type: Type.STRING },
                    },
                    required: ["icon", "title", "subtitle"],
                  },
                },
                featuredCombos: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      name: { type: Type.STRING },
                      protein: { type: Type.STRING },
                      monthlyLabel: { type: Type.STRING },
                      badge: { type: Type.STRING },
                    },
                    required: ["name", "protein", "monthlyLabel"],
                  },
                },
                ctaText: { type: Type.STRING },
                ctaPath: { type: Type.STRING },
                closingNote: { type: Type.STRING },
              },
              required: [
                "theme",
                "eyebrow",
                "subject",
                "preheader",
                "headline",
                "subheadline",
                "greetingLine",
                "bodyParagraph",
                "highlights",
                "featuredCombos",
                "ctaText",
                "ctaPath",
                "closingNote",
              ],
            },
          },
        });

        const raw = response.text?.trim();
        if (!raw) throw new Error(`Respuesta vacía de Gemini (${model})`);
        const parsed = aiDraftSchema.safeParse(JSON.parse(raw));
        if (!parsed.success) {
          throw new Error(`Formato JSON inválido de Gemini (${model})`);
        }

        validatedDraft = parsed.data;
        break;
      } catch (err) {
        lastError = err;
        console.warn(
          `[GEMINI MARKETING RETRY ${model}]`,
          err instanceof Error ? err.message : err
        );
      }
    }

    if (!validatedDraft) {
      throw lastError instanceof Error
        ? lastError
        : new Error("Todos los modelos Gemini fallaron");
    }

    return {
      draft: {
        ...validatedDraft,
        showWhatsappButton: true,
      },
      source: "GEMINI",
    };
  } catch (err) {
    const reason = err instanceof Error ? err.message : "Error Gemini";
    console.warn("[GEMINI MARKETING FALLBACK]", reason);
    return {
      draft: fallbackPreset.draft,
      source: "FALLBACK",
      fallbackReason: reason,
    };
  }
}

function interpolateSubject(
  subject: string,
  contactName: string,
  companyName: string | null
): string {
  return subject
    .replace(/\{\{\s*NOMBRE\s*\}\}/gi, contactName || "Cliente")
    .replace(/\{\{\s*EMPRESA\s*\}\}/gi, companyName || "tu empresa");
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function sendMarketingCampaign(params: {
  audience: MarketingAudience;
  draft: MarketingCampaignDraft;
  appBaseUrl: string;
  adminUser: { userId: string; name: string; email: string; role: string };
  testEmail?: string;
}) {
  await ensureEmailMarketingTables();
  const siteConfig = await getSiteConfig();

  if (params.testEmail) {
    const cleanTest = params.testEmail.trim().toLowerCase();
    const previewHtml = renderMarketingEmailHtml({
      draft: params.draft,
      siteConfig,
      recipientName: "Cliente de Prueba",
      companyName: "Empresa Ejemplo S.A.",
      unsubscribeUrl: `${params.appBaseUrl}/unsubscribe?token=preview`,
      appBaseUrl: params.appBaseUrl,
    });
    const subject = `[PRUEBA] ${interpolateSubject(
      params.draft.subject,
      "Cliente de Prueba",
      "Empresa Ejemplo S.A."
    )}`;
    const res = await sendMailSafe({
      to: cleanTest,
      subject,
      html: previewHtml,
    });
    return {
      isTest: true,
      sent: res.sent,
      skipped: Boolean(res.skipped),
      error: res.error,
    };
  }

  const recipients = await prisma.marketingContact.findMany({
    where: {
      subscribed: true,
      ...(params.audience !== "ALL" ? { type: params.audience } : {}),
    },
    orderBy: { createdAt: "asc" },
  });

  if (recipients.length === 0) {
    throw new MarketingActionError(
      "No hay contactos activos (suscritos) para la audiencia seleccionada.",
      400
    );
  }

  let sentCount = 0;
  let failedCount = 0;
  let skippedCount = 0;

  for (let i = 0; i < recipients.length; i++) {
    const recipient = recipients[i];
    const unsubUrl = `${params.appBaseUrl}/unsubscribe?token=${encodeURIComponent(
      recipient.unsubscribeToken
    )}`;
    const html = renderMarketingEmailHtml({
      draft: params.draft,
      siteConfig,
      recipientName: recipient.contactName,
      companyName: recipient.companyName || undefined,
      unsubscribeUrl: unsubUrl,
      appBaseUrl: params.appBaseUrl,
    });
    const subject = interpolateSubject(
      params.draft.subject,
      recipient.contactName,
      recipient.companyName
    );

    const mailRes = await sendMailSafe({
      to: recipient.email,
      subject,
      html,
      headers: {
        "List-Unsubscribe": `<${unsubUrl}>`,
        "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
      },
    });

    if (mailRes.sent) sentCount += 1;
    else if (mailRes.skipped) skippedCount += 1;
    else failedCount += 1;

    // Throttle batches gently for Hostinger SMTP reputation
    if (i < recipients.length - 1 && (mailRes.sent || !mailRes.skipped)) {
      await sleep(300);
    }
  }

  const samplePreviewHtml = renderMarketingEmailHtml({
    draft: params.draft,
    siteConfig,
    recipientName: "{{NOMBRE}}",
    companyName: "{{EMPRESA}}",
    unsubscribeUrl: `${params.appBaseUrl}/unsubscribe`,
    appBaseUrl: params.appBaseUrl,
  });

  const campaign = await prisma.marketingCampaign.create({
    data: {
      audience: params.audience,
      subject: params.draft.subject.slice(0, 200),
      preheader: params.draft.preheader.slice(0, 250),
      designJson: params.draft as unknown as Prisma.InputJsonValue,
      renderedHtml: samplePreviewHtml,
      status: "ENVIADA",
      totalTargeted: recipients.length,
      sentCount,
      failedCount,
      skippedCount,
      sentBy: params.adminUser.userId,
      sentAt: new Date(),
    },
  });

  await logAuditEvent({
    actorUserId: params.adminUser.userId,
    actorName: params.adminUser.name,
    actorEmail: params.adminUser.email,
    actorRole: params.adminUser.role,
    action: "MARKETING_CAMPAIGN_SEND",
    entityType: "MarketingCampaign",
    entityId: campaign.id,
    summary: `Envió campaña de Email Marketing "${campaign.subject}" a audiencia ${params.audience}: ${recipients.length} objetivo(s) (${sentCount} enviados, ${skippedCount} en modo dev, ${failedCount} fallidos).`,
    metadata: {
      audience: params.audience,
      totalTargeted: recipients.length,
      sentCount,
      failedCount,
      skippedCount,
    },
  });

  return {
    isTest: false,
    campaign: {
      id: campaign.id,
      audience: params.audience,
      subject: campaign.subject,
      preheader: campaign.preheader,
      designJson: params.draft,
      status: campaign.status,
      totalTargeted: campaign.totalTargeted,
      sentCount: campaign.sentCount,
      failedCount: campaign.failedCount,
      skippedCount: campaign.skippedCount,
      sentAt: campaign.sentAt?.toISOString() || null,
      createdAt: campaign.createdAt.toISOString(),
    },
  };
}

export async function listMarketingCampaigns(): Promise<
  MarketingCampaignItem[]
> {
  await ensureEmailMarketingTables();
  const rows = await prisma.marketingCampaign.findMany({
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  return rows.map((r) => ({
    id: r.id,
    audience: (r.audience as MarketingAudience) || "ALL",
    subject: r.subject,
    preheader: r.preheader,
    designJson: r.designJson as unknown as MarketingCampaignDraft,
    status: r.status,
    totalTargeted: r.totalTargeted,
    sentCount: r.sentCount,
    failedCount: r.failedCount,
    skippedCount: r.skippedCount,
    sentAt: r.sentAt ? r.sentAt.toISOString() : null,
    createdAt: r.createdAt.toISOString(),
  }));
}
