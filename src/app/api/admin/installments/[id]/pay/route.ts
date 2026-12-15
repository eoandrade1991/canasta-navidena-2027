import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { generateReceiptCode } from "@/lib/subscriptions";
import { formatDateTimeEcuador } from "@/lib/contract";
import { sendPaymentReceiptEmail } from "@/lib/mailer";

const paySchema = z.object({
  paymentMethod: z.string().trim().min(2, "Selecciona el método de pago"),
  referenceNumber: z
    .string()
    .trim()
    .min(2, "Ingresa el número de comprobante o referencia"),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSessionUser();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });
  }

  const { id } = await context.params;

  try {
    const body = await request.json();
    const parsed = paySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Datos inválidos" },
        { status: 400 }
      );
    }

    const installment = await prisma.installment.findUnique({
      where: { id },
      include: {
        subscription: {
          include: {
            user: true,
            combo: true,
            installments: true,
          },
        },
      },
    });

    if (!installment) {
      return NextResponse.json(
        { error: "Cuota no encontrada." },
        { status: 404 }
      );
    }

    if (installment.status === "PAGADO") {
      return NextResponse.json(
        { error: "Esta cuota ya fue registrada como pagada." },
        { status: 409 }
      );
    }

    const receiptCode = generateReceiptCode(installment.subscription.year);
    const paidAt = new Date();

    const updated = await prisma.installment.update({
      where: { id },
      data: {
        status: "PAGADO",
        paidAt,
        paymentMethod: parsed.data.paymentMethod,
        referenceNumber: parsed.data.referenceNumber,
        receiptCode,
      },
    });

    // Check if all installments in this subscription are now PAGADO
    const remainingUnpaid = await prisma.installment.count({
      where: {
        subscriptionId: installment.subscriptionId,
        status: { not: "PAGADO" },
      },
    });

    if (remainingUnpaid === 0) {
      await prisma.subscription.update({
        where: { id: installment.subscriptionId },
        data: { status: "COMPLETADA" },
      });
    }

    const totalMonths = installment.subscription.combo.totalMonths;
    const paidCount = totalMonths - remainingUnpaid;

    const emailResult = await sendPaymentReceiptEmail({
      receiptCode,
      contractCode: installment.subscription.contractCode,
      clientName: installment.subscription.user.name,
      clientCedula: installment.subscription.user.cedula,
      clientEmail: installment.subscription.user.email,
      comboName: installment.subscription.combo.name,
      monthName: installment.monthName,
      monthNumber: installment.monthNumber,
      year: installment.subscription.year,
      amount: Number(installment.amount).toFixed(2),
      paymentMethod: parsed.data.paymentMethod,
      referenceNumber: parsed.data.referenceNumber,
      paidAt: formatDateTimeEcuador(paidAt),
      paidCount,
      totalMonths,
    });

    return NextResponse.json({
      message: "Pago registrado con éxito.",
      emailSent: emailResult.sent,
      installment: {
        id: updated.id,
        status: updated.status,
        paidAt: updated.paidAt?.toISOString() ?? null,
        paymentMethod: updated.paymentMethod,
        referenceNumber: updated.referenceNumber,
        receiptCode: updated.receiptCode,
      },
      subscriptionCompleted: remainingUnpaid === 0,
    });
  } catch (error) {
    console.error("Error en POST /api/admin/installments/[id]/pay:", error);
    return NextResponse.json(
      { error: "No se pudo registrar el pago." },
      { status: 500 }
    );
  }
}
