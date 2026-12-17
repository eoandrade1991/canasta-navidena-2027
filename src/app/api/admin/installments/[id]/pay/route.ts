import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { formatDateTimeEcuador } from "@/lib/contract";
import {
  sendPartialPaymentEmail,
  sendPaymentModifiedEmail,
  sendPaymentReceiptEmail,
  sendPaymentUndoneEmail,
} from "@/lib/mailer";
import {
  editInstallmentPayment,
  PaymentActionError,
  recordInstallmentPayment,
  roundMoney,
  undoInstallmentPayment,
} from "@/lib/installment-payments";
import { logAuditEvent } from "@/lib/audit";

const paySchema = z.object({
  amount: z.coerce.number().positive("El monto debe ser mayor a 0").optional(),
  paymentMethod: z.string().trim().min(2, "Selecciona el método de pago"),
  referenceNumber: z
    .string()
    .trim()
    .min(2, "Ingresa el número de comprobante o referencia"),
  notes: z.string().trim().max(500).optional(),
});

const editPaySchema = z.object({
  paymentId: z.string().trim().optional(),
  amount: z.coerce.number().positive("El monto debe ser mayor a 0"),
  paymentMethod: z.string().trim().min(2, "Selecciona el método de pago"),
  referenceNumber: z
    .string()
    .trim()
    .min(2, "Ingresa el número de comprobante o referencia"),
  notes: z.string().trim().max(500).optional(),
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

    const result = await recordInstallmentPayment({
      installmentId: id,
      amount: parsed.data.amount,
      paymentMethod: parsed.data.paymentMethod,
      referenceNumber: parsed.data.referenceNumber,
      notes: parsed.data.notes,
      recordedBy: session.userId,
    });

    const inst = result.installment;
    const totalQuota = roundMoney(Number(inst.amount));
    const payAmount = roundMoney(Number(result.payment.amount));
    const totalMonths = inst.subscription.combo.totalMonths;

    await logAuditEvent({
      actorUserId: session.userId,
      actorName: session.name,
      actorEmail: session.email,
      actorRole: session.role,
      targetUserId: inst.subscription.userId,
      targetUserName: inst.subscription.user.name,
      action: result.isFullyPaid ? "PAYMENT_RECORD" : "PAYMENT_PARTIAL",
      entityType: "InstallmentPayment",
      entityId: result.payment.id,
      summary: `${
        result.isFullyPaid ? "Completó pago" : "Registró abono parcial"
      } de USD $${payAmount.toFixed(2)} en ${inst.monthName} (${inst.subscription.contractCode}). Saldo pendiente: USD $${result.remainingAmount.toFixed(2)}.`,
      metadata: {
        installmentId: inst.id,
        subscriptionId: inst.subscriptionId,
        contractCode: inst.subscription.contractCode,
        monthName: inst.monthName,
        amount: payAmount,
        paidAmount: result.paidAmount,
        remainingAmount: result.remainingAmount,
        receiptCode: result.payment.receiptCode,
        paymentMethod: parsed.data.paymentMethod,
        referenceNumber: parsed.data.referenceNumber,
      },
    });

    const emailResult = result.isFullyPaid
      ? await sendPaymentReceiptEmail({
          receiptCode: result.payment.receiptCode,
          contractCode: inst.subscription.contractCode,
          clientName: inst.subscription.user.name,
          clientCedula: inst.subscription.user.cedula,
          clientEmail: inst.subscription.user.email,
          comboName: inst.subscription.combo.name,
          monthName: inst.monthName,
          monthNumber: inst.monthNumber,
          year: inst.subscription.year,
          amount: payAmount.toFixed(2),
          paymentMethod: parsed.data.paymentMethod,
          referenceNumber: parsed.data.referenceNumber,
          paidAt: formatDateTimeEcuador(result.payment.paidAt),
          paidCount: result.paidInstallmentsCount,
          totalMonths,
        })
      : await sendPartialPaymentEmail({
          receiptCode: result.payment.receiptCode,
          contractCode: inst.subscription.contractCode,
          clientName: inst.subscription.user.name,
          clientCedula: inst.subscription.user.cedula,
          clientEmail: inst.subscription.user.email,
          comboName: inst.subscription.combo.name,
          monthName: inst.monthName,
          monthNumber: inst.monthNumber,
          year: inst.subscription.year,
          amount: payAmount.toFixed(2),
          totalQuotaAmount: totalQuota.toFixed(2),
          totalPaidAmount: result.paidAmount.toFixed(2),
          remainingAmount: result.remainingAmount.toFixed(2),
          paymentMethod: parsed.data.paymentMethod,
          referenceNumber: parsed.data.referenceNumber,
          paidAt: formatDateTimeEcuador(result.payment.paidAt),
          paidCount: result.paidInstallmentsCount,
          totalMonths,
        });

    return NextResponse.json({
      message: result.isFullyPaid
        ? "Pago confirmado con éxito."
        : `Abono de USD $${payAmount.toFixed(2)} registrado. Saldo pendiente: USD $${result.remainingAmount.toFixed(2)}.`,
      emailSent: emailResult.sent,
      installment: {
        id: result.updatedInstallment.id,
        status: result.updatedInstallment.status,
        paidAt: result.updatedInstallment.paidAt?.toISOString() || null,
        paymentMethod: result.updatedInstallment.paymentMethod,
        referenceNumber: result.updatedInstallment.referenceNumber,
        receiptCode: result.updatedInstallment.receiptCode,
        paidAmount: result.paidAmount,
        remainingAmount: result.remainingAmount,
        payments: result.payments,
      },
      payment: {
        id: result.payment.id,
        amount: payAmount,
        receiptCode: result.payment.receiptCode,
      },
    });
  } catch (error) {
    if (error instanceof PaymentActionError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode }
      );
    }
    console.error("Error registrando pago/abono:", error);
    return NextResponse.json(
      { error: "No se pudo registrar el pago." },
      { status: 500 }
    );
  }
}

export async function PATCH(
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
    const parsed = editPaySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Datos inválidos" },
        { status: 400 }
      );
    }

    const result = await editInstallmentPayment({
      installmentId: id,
      paymentId: parsed.data.paymentId,
      amount: parsed.data.amount,
      paymentMethod: parsed.data.paymentMethod,
      referenceNumber: parsed.data.referenceNumber,
      notes: parsed.data.notes,
    });

    const inst = result.installment;
    const newAmount = roundMoney(Number(result.payment.amount));

    await Promise.all([
      logAuditEvent({
        actorUserId: session.userId,
        actorName: session.name,
        actorEmail: session.email,
        actorRole: session.role,
        targetUserId: inst.subscription.userId,
        targetUserName: inst.subscription.user.name,
        action: "PAYMENT_EDIT",
        entityType: "InstallmentPayment",
        entityId: result.payment.id,
        summary: `Editó pago ${result.payment.receiptCode} en ${inst.monthName} (${inst.subscription.contractCode}): USD $${result.previousAmount.toFixed(2)} → $${newAmount.toFixed(2)}.`,
        metadata: {
          installmentId: inst.id,
          receiptCode: result.payment.receiptCode,
          previousAmount: result.previousAmount,
          newAmount,
          previousMethod: result.previousMethod,
          newMethod: parsed.data.paymentMethod,
          previousReference: result.previousReference,
          newReference: parsed.data.referenceNumber,
          remainingAmount: result.remainingAmount,
        },
      }),
      sendPaymentModifiedEmail({
        clientName: inst.subscription.user.name,
        clientEmail: inst.subscription.user.email,
        contractCode: inst.subscription.contractCode,
        comboName: inst.subscription.combo.name,
        monthName: inst.monthName,
        year: inst.subscription.year,
        receiptCode: result.payment.receiptCode,
        amount: newAmount.toFixed(2),
        paymentMethod: parsed.data.paymentMethod,
        referenceNumber: parsed.data.referenceNumber,
        remainingAmount: result.remainingAmount.toFixed(2),
        quotaStatus: result.updatedInstallment.status,
      }),
    ]);

    return NextResponse.json({
      message: "Pago actualizado con éxito.",
      installment: {
        id: result.updatedInstallment.id,
        status: result.updatedInstallment.status,
        paidAmount: result.paidAmount,
        remainingAmount: result.remainingAmount,
        payments: result.payments,
      },
    });
  } catch (error) {
    if (error instanceof PaymentActionError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode }
      );
    }
    console.error("Error editando pago:", error);
    return NextResponse.json(
      { error: "No se pudo editar el pago." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSessionUser();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });
  }

  const { id } = await context.params;

  try {
    const body = await request.json().catch(() => ({}));
    const paymentId =
      typeof body?.paymentId === "string" ? body.paymentId : undefined;
    const reason = typeof body?.reason === "string" ? body.reason : undefined;

    const result = await undoInstallmentPayment({
      installmentId: id,
      paymentId,
      reason,
      voidedBy: session.userId,
    });

    const inst = result.installment;
    const voidedAmount = roundMoney(Number(result.voidedPayment.amount));

    await Promise.all([
      logAuditEvent({
        actorUserId: session.userId,
        actorName: session.name,
        actorEmail: session.email,
        actorRole: session.role,
        targetUserId: inst.subscription.userId,
        targetUserName: inst.subscription.user.name,
        action: "PAYMENT_UNDO",
        entityType: "InstallmentPayment",
        entityId: result.voidedPayment.id,
        summary: `Deshizo pago ${result.voidedPayment.receiptCode} (USD $${voidedAmount.toFixed(2)}) en ${inst.monthName} (${inst.subscription.contractCode}). Motivo: ${result.voidReason}.`,
        metadata: {
          installmentId: inst.id,
          receiptCode: result.voidedPayment.receiptCode,
          voidedAmount,
          voidReason: result.voidReason,
          newStatus: result.updatedInstallment.status,
          remainingAmount: result.remainingAmount,
        },
      }),
      sendPaymentUndoneEmail({
        clientName: inst.subscription.user.name,
        clientEmail: inst.subscription.user.email,
        contractCode: inst.subscription.contractCode,
        comboName: inst.subscription.combo.name,
        monthName: inst.monthName,
        year: inst.subscription.year,
        voidedAmount: voidedAmount.toFixed(2),
        voidReason: result.voidReason,
        remainingAmount: result.remainingAmount.toFixed(2),
        quotaStatus: result.updatedInstallment.status,
      }),
    ]);

    return NextResponse.json({
      message: "Pago revertido correctamente.",
      installment: {
        id: result.updatedInstallment.id,
        status: result.updatedInstallment.status,
        paidAmount: result.paidAmount,
        remainingAmount: result.remainingAmount,
        payments: result.payments,
      },
    });
  } catch (error) {
    if (error instanceof PaymentActionError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode }
      );
    }
    console.error("Error deshaciendo pago:", error);
    return NextResponse.json(
      { error: "No se pudo deshacer el pago." },
      { status: 500 }
    );
  }
}
