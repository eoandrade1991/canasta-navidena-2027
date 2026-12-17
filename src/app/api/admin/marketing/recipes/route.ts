import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { getDisabledUsersMap } from "@/lib/disabled-users";
import { getSiteConfig } from "@/lib/site-config";
import { logAuditEvent } from "@/lib/audit";
import {
  renderRecipeBroadcastHtml,
  sendMailSafe,
  sendRecipeBroadcastEmails,
} from "@/lib/mailer";
import {
  generateMonthlyRecipe,
  renderRecipeEmailHtml,
} from "@/lib/gemini-recipes";

const recipeSchema = z.object({
  title: z.string().trim().min(4, "Ingresa el título de la receta").max(190),
  intro: z.string().trim().min(10, "Escribe una breve introducción"),
  ingredients: z
    .array(z.string().trim().min(2))
    .min(3, "Agrega al menos 3 ingredientes"),
  steps: z.array(z.string().trim().min(4)).min(2, "Agrega al menos 2 pasos"),
  chefTip: z.string().trim().min(6, "Agrega un consejo del chef"),
});

const actionSchema = z.object({
  action: z.enum(["preview", "send"]),
  recipe: recipeSchema,
  testEmail: z.string().trim().email("Correo de prueba inválido").optional(),
});

// Solo clientes con al menos una canasta ACTIVA o COMPLETADA (y cuenta no inhabilitada)
async function getRecipeAudience() {
  const [clients, disabledMap] = await Promise.all([
    prisma.user.findMany({
      where: {
        role: "CLIENTE",
        subscriptions: {
          some: { status: { in: ["ACTIVA", "COMPLETADA"] } },
        },
      },
      select: { id: true, email: true, name: true },
    }),
    getDisabledUsersMap(),
  ]);
  return clients.filter((c) => !disabledMap.has(c.id));
}

export async function GET(request: Request) {
  const session = await getSessionUser();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);

  try {
    if (searchParams.get("suggest") === "1") {
      const result = await generateMonthlyRecipe();
      return NextResponse.json({
        recipe: result.recipe,
        source: result.source,
        fallbackReason: result.fallbackReason,
      });
    }

    const [audience, campaigns] = await Promise.all([
      getRecipeAudience(),
      prisma.recipeCampaign.findMany({
        orderBy: { sentAt: "desc" },
        take: 15,
      }),
    ]);

    return NextResponse.json({
      recipientCount: audience.length,
      campaigns: campaigns.map((c) => ({
        id: c.id,
        title: c.title,
        source: c.source,
        recipientsCount: c.recipientsCount,
        sentAt: c.sentAt.toISOString(),
      })),
    });
  } catch (error) {
    console.error("Error GET /api/admin/marketing/recipes:", error);
    return NextResponse.json(
      { error: "No se pudo cargar la información de recetas." },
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
    const parsed = actionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Datos inválidos" },
        { status: 400 }
      );
    }

    const { action, recipe, testEmail } = parsed.data;
    const contentHtml = renderRecipeEmailHtml(recipe);
    const siteConfig = await getSiteConfig();

    if (action === "preview") {
      const html = renderRecipeBroadcastHtml({
        title: recipe.title,
        contentHtml,
        recipientName: "Cliente Ejemplo",
        siteConfig,
      });
      return NextResponse.json({ html });
    }

    // Envío de prueba a un solo correo
    if (testEmail) {
      const res = await sendMailSafe({
        to: testEmail,
        subject: `[PRUEBA] ${recipe.title} — INEGO INDUSTRIAS`,
        html: renderRecipeBroadcastHtml({
          title: recipe.title,
          contentHtml,
          recipientName: "Cliente de Prueba",
          siteConfig,
        }),
      });
      return NextResponse.json({
        ok: true,
        isTest: true,
        message: res.sent
          ? `Receta de prueba enviada a ${testEmail}.`
          : res.skipped
            ? "Vista previa generada en consola (SMTP_PASS no configurado en local)."
            : `No se pudo enviar la prueba: ${res.error || "Error SMTP"}`,
      });
    }

    const audience = await getRecipeAudience();
    if (audience.length === 0) {
      return NextResponse.json(
        { error: "Aún no hay clientes con canastas contratadas para recibir la receta." },
        { status: 400 }
      );
    }

    const stats = await sendRecipeBroadcastEmails({
      title: recipe.title,
      contentHtml,
      recipients: audience.map((c) => ({ email: c.email, name: c.name })),
    });

    const campaign = await prisma.recipeCampaign.create({
      data: {
        title: recipe.title,
        contentHtml,
        source: "MARKETING",
        recipientsCount: audience.length,
      },
    });

    await logAuditEvent({
      actorUserId: session.userId,
      actorName: session.name,
      actorEmail: session.email,
      actorRole: session.role,
      action: "MARKETING_CAMPAIGN_SEND",
      entityType: "RecipeCampaign",
      entityId: campaign.id,
      summary: `Envió receta "${recipe.title}" a ${audience.length} cliente(s) con canastas (${stats.sentCount} enviados, ${stats.skippedCount} en modo dev, ${stats.failedCount} fallidos).`,
      metadata: { type: "RECETA", ...stats, total: audience.length },
    });

    return NextResponse.json(
      {
        ok: true,
        isTest: false,
        message: `Receta enviada a ${audience.length} cliente(s): ${stats.sentCount} enviados, ${stats.skippedCount} en modo dev, ${stats.failedCount} fallidos.`,
        stats,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error POST /api/admin/marketing/recipes:", error);
    return NextResponse.json(
      { error: "No se pudo procesar el envío de la receta." },
      { status: 500 }
    );
  }
}
