import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ensureCorporateOrderTables } from "@/lib/corporate-orders";
import { logAuditEvent } from "@/lib/audit";

const patchOrderSchema = z.object({
  customizationTitle: z.string().trim().min(2).max(180).optional(),
  customizationDetails: z.string().trim().min(2).optional(),
  basketQuantity: z.coerce.number().int().min(1).optional(),
  status: z.enum(["ACTIVA", "COMPLETADA", "CANCELADA"]).optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSessionUser();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });
  }

  try {
    await ensureCorporateOrderTables();
    const { id } = await context.params;
    const body = await request.json();
    const parsed = patchOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Datos inválidos" },
        { status: 400 }
      );
    }

    const existing = await prisma.corporateOrder.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { error: "Pedido empresarial no encontrado." },
        { status: 404 }
      );
    }

    const updated = await prisma.corporateOrder.update({
      where: { id },
      data: {
        ...(parsed.data.customizationTitle !== undefined
          ? { customizationTitle: parsed.data.customizationTitle }
          : {}),
        ...(parsed.data.customizationDetails !== undefined
          ? { customizationDetails: parsed.data.customizationDetails }
          : {}),
        ...(parsed.data.basketQuantity !== undefined
          ? { basketQuantity: parsed.data.basketQuantity }
          : {}),
        ...(parsed.data.status !== undefined ? { status: parsed.data.status } : {}),
      },
    });

    await logAuditEvent({
      actorUserId: session.userId,
      actorName: session.name,
      actorEmail: session.email,
      actorRole: session.role,
      targetUserId: updated.userId,
      targetUserName: updated.companyName,
      action: "CORPORATE_ORDER_UPDATE",
      entityType: "CorporateOrder",
      entityId: updated.id,
      summary: `Actualizó pedido empresarial ${updated.orderCode} (${updated.companyName}) — Estado: ${updated.status}, Personalización: ${updated.customizationTitle}.`,
      metadata: parsed.data,
    });

    return NextResponse.json({ ok: true, order: updated });
  } catch (error) {
    console.error("Error PATCH /api/admin/corporate-orders/[id]:", error);
    return NextResponse.json(
      { error: "No se pudo actualizar el pedido empresarial." },
      { status: 500 }
    );
  }
}
