import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import {
  generatedRecipeSchema,
  generateMonthlyRecipe,
  renderRecipeEmailHtml,
  GeneratedRecipe,
} from "@/lib/gemini-recipes";
import { sendRecipeBroadcastEmails } from "@/lib/mailer";

async function isAuthorizedCronOrAdmin(request: Request): Promise<boolean> {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = request.headers.get("authorization");
  const { searchParams } = new URL(request.url);
  const querySecret = searchParams.get("secret");

  if (
    cronSecret &&
    (authHeader === `Bearer ${cronSecret}` || querySecret === cronSecret)
  ) {
    return true;
  }

  const session = await getSessionUser();
  return session?.role === "ADMIN";
}

async function handleMonthlyRecipe(request: Request) {
  const authorized = await isAuthorizedCronOrAdmin(request);
  if (!authorized) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  try {
    let recipe: GeneratedRecipe | null = null;
    let source: "GEMINI" | "FALLBACK" = "GEMINI";
    let fallbackReason: string | undefined;

    // Allow Admin to send an already-previewed recipe payload via POST
    if (request.method === "POST") {
      try {
        const body = await request.json();
        if (body?.recipe) {
          const parsed = generatedRecipeSchema.safeParse(body.recipe);
          if (parsed.success) {
            recipe = parsed.data;
            source = body.source === "FALLBACK" ? "FALLBACK" : "GEMINI";
          }
        }
      } catch {
        // Empty body is normal for cron calls
      }
    }

    if (!recipe) {
      const generated = await generateMonthlyRecipe();
      recipe = generated.recipe;
      source = generated.source;
      fallbackReason = generated.fallbackReason;
    }

    const contentHtml = renderRecipeEmailHtml(recipe);

    // Query all clients with at least one ACTIVA subscription
    const activeClients = await prisma.user.findMany({
      where: {
        role: "CLIENTE",
        subscriptions: {
          some: { status: "ACTIVA" },
        },
      },
      select: { email: true, name: true },
    });

    const stats = await sendRecipeBroadcastEmails({
      title: `🎄 ${recipe.title}`,
      contentHtml,
      recipients: activeClients,
    });

    const campaign = await prisma.recipeCampaign.create({
      data: {
        title: recipe.title,
        contentHtml,
        source,
        recipientsCount: activeClients.length,
      },
    });

    return NextResponse.json({
      ok: true,
      source,
      fallbackReason,
      recipe,
      recipientsCount: activeClients.length,
      stats,
      campaign: {
        ...campaign,
        sentAt: campaign.sentAt.toISOString(),
      },
      message: `Receta "${recipe.title}" procesada para ${activeClients.length} cliente(s) activos (${stats.sentCount} enviados por SMTP).`,
    });
  } catch (error) {
    console.error("Error en /api/cron/monthly-recipe:", error);
    return NextResponse.json(
      { error: "No se pudo generar o enviar la receta mensual." },
      { status: 500 }
    );
  }
}

export async function GET(request: Request) {
  return handleMonthlyRecipe(request);
}

export async function POST(request: Request) {
  return handleMonthlyRecipe(request);
}
