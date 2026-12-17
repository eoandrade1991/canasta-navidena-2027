import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { isUserDisabled } from "@/lib/disabled-users";
import { logAuditEvent } from "@/lib/audit";
import {
  computeInstallmentPaymentSummary,
  getPaymentsMapByInstallmentIds,
} from "@/lib/installment-payments";
import { getPendingCancellationMapBySubscriptionIds } from "@/lib/cancellations";
import { createSubscriptionWithInstallments } from "@/lib/subscriptions";
import { formatDateTimeEcuador } from "@/lib/contract";
import { sendWelcomeContractEmail } from "@/lib/mailer";

const createSubSchema = z.object({
  comboCode: z.string().trim().min(1, "Selecciona un combo"),
  contractAccepted: z.literal(true, {
    message: "Debes aceptar el Contrato Digital para suscribirte.",
  }),
});

export async function GET() {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }
  if (session.role !== "ADMIN" && (await isUserDisabled(session.userId))) {
    return NextResponse.json(
      { error: "Tu cuenta está inhabilitada.", code: "ACCOUNT_DISABLED" },
      { status: 403 }
    );
  }

  try {
    const subscriptions = await prisma.subscription.findMany({
      where: { userId: session.userId },
      orderBy: { createdAt: "desc" },
      include: {
        combo: true,
        installments: {
          orderBy: { monthNumber: "asc" },
        },
      },
    });

    const subIds = subscriptions.map((s) => s.id);
    const instIds = subscriptions.flatMap((s) =>
      s.installments.map((i) => i.id)
    );
    const [paymentsMap, pendingCancelMap] = await Promise.all([
      getPaymentsMapByInstallmentIds(instIds),
      getPendingCancellationMapBySubscriptionIds(subIds),
    ]);

    const formatted = subscriptions.map((sub) => ({
      id: sub.id,
      contractCode: sub.contractCode,
      year: sub.year,
      status: sub.status,
      contractAcceptedAt: sub.contractAcceptedAt,
      createdAt: sub.createdAt,
      pendingCancellation: pendingCancelMap.get(sub.id) || null,
      combo: {
        id: sub.combo.id,
        code: sub.combo.code,
        name: sub.combo.name,
        proteinHighlight: sub.combo.proteinHighlight,
        monthlyPrice: Number(sub.combo.monthlyPrice),
        totalMonths: sub.combo.totalMonths,
        category: sub.combo.category,
        items: Array.isArray(sub.combo.itemsJson)
          ? (sub.combo.itemsJson as string[])
          : [],
      },
      installments: sub.installments.map((inst) => {
        const paySummary = computeInstallmentPaymentSummary(
          inst,
          paymentsMap.get(inst.id) || []
        );
        return {
          id: inst.id,
          monthNumber: inst.monthNumber,
          monthName: inst.monthName,
          dueDate: inst.dueDate,
          amount: Number(inst.amount),
          paidAmount: paySummary.paidAmount,
          remainingAmount: paySummary.remainingAmount,
          payments: paySummary.payments,
          status: inst.status,
          paidAt: inst.paidAt,
          paymentMethod: inst.paymentMethod,
          referenceNumber: inst.referenceNumber,
          receiptCode: inst.receiptCode,
        };
      }),
    }));

    return NextResponse.json({ subscriptions: formatted });
  } catch (error) {
    console.error("Error en GET /api/subscriptions:", error);
    return NextResponse.json(
      { error: "No se pudieron cargar tus suscripciones." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }
  if (session.role !== "ADMIN" && (await isUserDisabled(session.userId))) {
    return NextResponse.json(
      { error: "Tu cuenta está inhabilitada.", code: "ACCOUNT_DISABLED" },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const parsed = createSubSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Datos inválidos" },
        { status: 400 }
      );
    }

    const { subscription, dueDay } = await createSubscriptionWithInstallments({
      userId: session.userId,
      comboIdentifier: parsed.data.comboCode,
    });

    const monthlyPrice = Number(subscription.combo.monthlyPrice);
    await sendWelcomeContractEmail({
      codigoSuscripcion: subscription.contractCode,
      fechaAceptacion: formatDateTimeEcuador(subscription.contractAcceptedAt),
      nombreCliente: subscription.user.name,
      cedulaCliente: subscription.user.cedula,
      direccionCliente: subscription.user.address,
      emailCliente: subscription.user.email,
      telefonoCliente: subscription.user.phone,
      nombreCombo: subscription.combo.name,
      valorMensual: monthlyPrice.toFixed(2),
      valorTotal: (monthlyPrice * subscription.combo.totalMonths).toFixed(2),
      diaLimite: dueDay,
    });

    await logAuditEvent({
      actorUserId: session.userId,
      actorName: session.name,
      actorEmail: session.email,
      actorRole: session.role,
      targetUserId: session.userId,
      targetUserName: subscription.user.name,
      action: "SUBSCRIPTION_CREATE",
      entityType: "Subscription",
      entityId: subscription.id,
      summary: `Contrató nueva canasta ${subscription.combo.name} (${subscription.contractCode}).`,
      metadata: {
        comboCode: subscription.combo.code,
        contractCode: subscription.contractCode,
        monthlyPrice,
      },
    });

    return NextResponse.json(
      {
        message: "Suscripción creada con éxito.",
        subscriptionId: subscription.id,
        contractCode: subscription.contractCode,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error en POST /api/subscriptions:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "No se pudo crear la suscripción.",
      },
      { status: 500 }
    );
  }
}
