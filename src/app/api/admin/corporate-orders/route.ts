import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import {
  CorporateOrderError,
  createCorporateOrder,
  getCorporateOrdersForAdmin,
} from "@/lib/corporate-orders";
import { logAuditEvent } from "@/lib/audit";

const createOrderSchema = z.object({
  quoteId: z.string().trim().optional().nullable(),
  companyName: z.string().trim().min(2, "Ingresa el nombre de la empresa"),
  ruc: z.string().trim().max(30).optional().nullable(),
  contactName: z.string().trim().min(2, "Ingresa el nombre del contacto"),
  email: z.string().trim().email("Correo inválido"),
  phone: z.string().trim().min(7, "Ingresa un teléfono válido"),
  basketQuantity: z.coerce.number().int().min(1, "Mínimo 1 canasta"),
  totalInstallments: z.coerce.number().int().min(1).max(24).default(11),
  installmentAmount: z.coerce
    .number()
    .positive("El valor por cuota debe ser mayor a 0"),
  customizationTitle: z
    .string()
    .trim()
    .min(2, "Ingresa el título de la canasta personalizada"),
  customizationDetails: z
    .string()
    .trim()
    .min(3, "Detalla los productos/personalización de la canasta"),
  createPortalAccess: z.boolean().optional(),
  portalPassword: z.string().optional(),
});

export async function GET(request: Request) {
  const session = await getSessionUser();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q") || "";

  try {
    const orders = await getCorporateOrdersForAdmin(q);
    return NextResponse.json({ orders });
  } catch (error) {
    console.error("Error GET /api/admin/corporate-orders:", error);
    return NextResponse.json(
      { error: "No se pudieron cargar los pedidos empresariales." },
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
    const parsed = createOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Datos inválidos" },
        { status: 400 }
      );
    }

    const result = await createCorporateOrder(parsed.data);

    await logAuditEvent({
      actorUserId: session.userId,
      actorName: session.name,
      actorEmail: session.email,
      actorRole: session.role,
      targetUserId: result.order.userId,
      targetUserName: result.order.companyName,
      action: "CORPORATE_ORDER_CREATE",
      entityType: "CorporateOrder",
      entityId: result.order.id,
      summary: `Creó pedido empresarial ${result.order.orderCode} para ${result.order.companyName}: ${result.order.basketQuantity} canastas, ${result.order.totalInstallments} cuotas de USD $${result.order.installmentAmount.toFixed(2)}.`,
      metadata: {
        orderCode: result.order.orderCode,
        basketQuantity: result.order.basketQuantity,
        totalInstallments: result.order.totalInstallments,
        installmentAmount: result.order.installmentAmount,
        portalUserCreated: result.portalUserCreated,
      },
    });

    return NextResponse.json(
      {
        message: result.portalUserCreated
          ? "Pedido empresarial creado y cuenta de acceso al portal habilitada."
          : "Pedido empresarial creado con éxito.",
        order: result.order,
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof CorporateOrderError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode }
      );
    }
    console.error("Error POST /api/admin/corporate-orders:", error);
    return NextResponse.json(
      { error: "No se pudo crear el pedido empresarial." },
      { status: 500 }
    );
  }
}
