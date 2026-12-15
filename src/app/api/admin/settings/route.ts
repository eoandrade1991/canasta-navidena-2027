import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { getSystemSettings } from "@/lib/subscriptions";

const settingsSchema = z.object({
  dueDayOfMonth: z.coerce
    .number()
    .int()
    .min(1, "El día mínimo es 1")
    .max(28, "El día máximo es 28"),
  updatePendingInstallments: z.boolean().optional().default(true),
});

export async function GET() {
  const session = await getSessionUser();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });
  }

  const settings = await getSystemSettings();
  return NextResponse.json({ settings });
}

export async function PATCH(request: Request) {
  const session = await getSessionUser();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const parsed = settingsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Valor inválido" },
        { status: 400 }
      );
    }

    const { dueDayOfMonth, updatePendingInstallments } = parsed.data;

    const settings = await prisma.systemSetting.upsert({
      where: { id: 1 },
      update: { dueDayOfMonth },
      create: { id: 1, dueDayOfMonth, campaignYear: 2027 },
    });

    let updatedCount = 0;
    if (updatePendingInstallments) {
      const pending = await prisma.installment.findMany({
        where: { status: "PENDIENTE" },
        include: { subscription: { select: { year: true } } },
      });

      for (const inst of pending) {
        const newDueDate = new Date(
          Date.UTC(inst.subscription.year, inst.monthNumber - 1, dueDayOfMonth, 23, 59, 59)
        );
        await prisma.installment.update({
          where: { id: inst.id },
          data: { dueDate: newDueDate },
        });
        updatedCount++;
      }
    }

    return NextResponse.json({
      message: `Día límite actualizado al día ${dueDayOfMonth} de cada mes.`,
      settings,
      updatedPendingInstallments: updatedCount,
    });
  } catch (error) {
    console.error("Error en PATCH /api/admin/settings:", error);
    return NextResponse.json(
      { error: "No se pudo guardar la configuración." },
      { status: 500 }
    );
  }
}
