import { NextResponse } from "next/server";
import { z } from "zod";
import { getAppBaseUrl, getSessionUser } from "@/lib/auth";
import {
  MarketingActionError,
  listMarketingCampaigns,
  sendMarketingCampaign,
} from "@/lib/email-marketing";

const draftSchema = z.object({
  theme: z.enum(["festive-pine", "ivory-gold", "ruby-minimal"]),
  eyebrow: z.string().trim().min(2),
  subject: z.string().trim().min(3),
  preheader: z.string().trim().default(""),
  headline: z.string().trim().min(3),
  subheadline: z.string().trim().default(""),
  greetingLine: z.string().trim().min(2),
  bodyParagraph: z.string().trim().min(10),
  highlights: z
    .array(
      z.object({
        icon: z.string().trim().min(1),
        title: z.string().trim().min(1),
        subtitle: z.string().trim().min(1),
      })
    )
    .default([]),
  featuredCombos: z
    .array(
      z.object({
        name: z.string().trim().min(1),
        protein: z.string().trim().min(1),
        monthlyLabel: z.string().trim().min(1),
        badge: z.string().optional(),
      })
    )
    .default([]),
  ctaText: z.string().trim().min(2),
  ctaPath: z.string().trim().min(1),
  showWhatsappButton: z.boolean().default(true),
  closingNote: z.string().trim().default(""),
});

const sendSchema = z.object({
  audience: z.enum(["ALL", "EMPRESA", "PERSONA"]).default("ALL"),
  testEmail: z.string().trim().email("Correo de prueba inválido").optional(),
  draft: draftSchema,
});

export async function GET() {
  const session = await getSessionUser();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });
  }

  try {
    const campaigns = await listMarketingCampaigns();
    return NextResponse.json({ campaigns });
  } catch (error) {
    console.error("Error GET /api/admin/marketing/campaigns:", error);
    return NextResponse.json(
      { error: "No se pudieron cargar las campañas." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const session = await getSessionUser();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const parsed = sendSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Datos de campaña inválidos" },
        { status: 400 }
      );
    }

    const result = await sendMarketingCampaign({
      audience: parsed.data.audience,
      draft: parsed.data.draft,
      testEmail: parsed.data.testEmail,
      appBaseUrl: getAppBaseUrl(request),
      adminUser: session,
    });

    if (result.isTest) {
      return NextResponse.json({
        ok: true,
        isTest: true,
        sent: result.sent,
        skipped: result.skipped,
        message: result.sent
          ? `Correo de prueba enviado a ${parsed.data.testEmail}.`
          : result.skipped
            ? "Vista previa generada en consola (SMTP_PASS no configurado en local)."
            : `No se pudo enviar la prueba: ${result.error || "Error SMTP"}`,
      });
    }

    return NextResponse.json(
      {
        ok: true,
        isTest: false,
        campaign: result.campaign,
        message: `Campaña procesada: ${result.campaign?.sentCount ?? 0} enviado(s), ${result.campaign?.skippedCount ?? 0} en modo dev, ${result.campaign?.failedCount ?? 0} fallido(s).`,
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof MarketingActionError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode }
      );
    }
    console.error("Error POST /api/admin/marketing/campaigns:", error);
    return NextResponse.json(
      { error: "No se pudo procesar el envío de la campaña." },
      { status: 500 }
    );
  }
}
