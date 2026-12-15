import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { sendRecipeBroadcastEmails } from "@/lib/mailer";

const recipeSchema = z.object({
  title: z.string().trim().min(3, "Ingresa un título para la receta o aviso"),
  contentHtml: z.string().trim().min(10, "Ingresa el contenido del mensaje"),
});

export async function GET() {
  const session = await getSessionUser();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });
  }

  try {
    const campaigns = await prisma.recipeCampaign.findMany({
      orderBy: { sentAt: "desc" },
      take: 30,
    });

    return NextResponse.json({
      campaigns: campaigns.map((c) => ({
        ...c,
        sentAt: c.sentAt.toISOString(),
      })),
    });
  } catch (error) {
    console.error("Error en GET /api/admin/recipes:", error);
    return NextResponse.json(
      { error: "No se pudo cargar el historial de recetas." },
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
    const parsed = recipeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Datos inválidos" },
        { status: 400 }
      );
    }

    const activeClients = await prisma.user.findMany({
      where: {
        role: "CLIENTE",
        subscriptions: {
          some: { status: { in: ["ACTIVA", "COMPLETADA"] } },
        },
      },
      select: { email: true, name: true },
    });

    const broadcastStats = await sendRecipeBroadcastEmails({
      title: parsed.data.title,
      contentHtml: parsed.data.contentHtml,
      recipients: activeClients,
    });

    const campaign = await prisma.recipeCampaign.create({
      data: {
        title: parsed.data.title,
        contentHtml: parsed.data.contentHtml,
        recipientsCount: activeClients.length,
      },
    });

    return NextResponse.json(
      {
        message: `Difusión procesada para ${activeClients.length} cliente(s) activos (${broadcastStats.sentCount} enviados por SMTP).`,
        stats: broadcastStats,
        campaign: {
          ...campaign,
          sentAt: campaign.sentAt.toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error en POST /api/admin/recipes:", error);
    return NextResponse.json(
      { error: "No se pudo enviar la difusión." },
      { status: 500 }
    );
  }
}
