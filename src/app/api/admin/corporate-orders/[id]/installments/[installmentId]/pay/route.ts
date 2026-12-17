import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import {
  CorporateOrderError,
  editCorporatePayment,
  recordCorporatePayment,
  undoCorporatePayment,
} from "@/lib/corporate-orders";
import { roundMoney } from "@/lib/installment-payments";
import { logAuditEvent } from "@/lib/audit";
import { sendCorporatePaymentEmail } from "@/lib/mailer";

const paySchema = z.object({
  amount: z.coerce.number().positive("El monto debe ser mayor a 0").optional(),
  paymentMethod: z.string().trim().min(2, "Selecciona el método de pago"),
  referenceNumber: z.string().trim().min(2, "Ingresa el comprobante"),
  notes: z.string().trim().max(500).optional(),
});

const editSchema = z.object({
  paymentId: z.string().trim().min(1, "Falta paymentId"),
  amount: z.coerce.number().positive("El monto debe ser mayor a 0"),
  paymentMethod: z.string().trim().min(2),
  referenceNumber: z.string().trim().min(2),
  notes: z.string().trim().max(500).optional(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string; installmentId: string }> }
) {
  const session = await getSessionUser();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });
  }

  try {
    const { id, installmentId } = await context.params;
    const body = await request.json();
    const parsed = paySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Datos inválidos" },
        { status: 400 }
      );
    }

    const result = await recordCorporatePayment({
      orderId: id,
      installmentId,
      amount: parsed.data.amount,
      paymentMethod: parsed.data.paymentMethod,
      referenceNumber: parsed.data.referenceNumber,
      notes: parsed.data.notes,
      recordedBy: session.userId,
    });

    const payAmount = roundMoney(Number(result.payment.amount));

    await Promise.all([
      logAuditEvent({
        actorUserId: session.userId,
        actorName: session.name,
        actorEmail: session.email,
        actorRole: session.role,
        targetUserId: result.order.userId,
        targetUserName: result.order.companyName,
        action: "CORPORATE_PAYMENT_RECORD",
        entityType: "CorporateInstallmentPayment",
        entityId: result.payment.id,
        summary: `Registró pago empresarial de USD $${payAmount.toFixed(2)} en ${result.installment.label} (${result.order.orderCode} — ${result.order.companyName}). Saldo: USD $${result.remainingAmount.toFixed(2)}.`,
        metadata: {
          orderId: result.order.id,
          orderCode: result.order.orderCode,
          installmentId: result.installment.id,
          amount: payAmount,
          remainingAmount: result.remainingAmount,
          receiptCode: result.payment.receiptCode,
        },
      }),
      sendCorporatePaymentEmail({
        companyName: result.order.companyName,
        contactName: result.order.contactName,
        email: result.order.email,
        orderCode: result.order.orderCode,
        installmentLabel: result.installment.label,
        actionLabel: result.isFullyPaid ? "Pago Confirmado" : "Abono Parcial Registrado",
        amount: payAmount.toFixed(2),
        remainingAmount: result.remainingAmount.toFixed(2),
        statusLabel: result.nextStatus,
        notes: `${parsed.data.paymentMethod} • Ref: ${parsed.data.referenceNumber}`,
      }),
    ]);

    return NextResponse.json({
      ok: true,
      message: result.isFullyPaid
        ? "Cuota empresarial pagada al 100%."
        : `Abono de USD $${payAmount.toFixed(2)} registrado en cuota empresarial.`,
    });
  } catch (error) {
    if (error instanceof CorporateOrderError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode }
      );
    }
    console.error("Error POST corporate payment:", error);
    return NextResponse.json(
      { error: "No se pudo registrar el pago empresarial." },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string; installmentId: string }> }
) {
  const session = await getSessionUser();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });
  }

  try {
    const { id, installmentId } = await context.params;
    const body = await request.json();
    const parsed = editSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Datos inválidos" },
        { status: 400 }
      );
    }

    const result = await editCorporatePayment({
      orderId: id,
      installmentId,
      paymentId: parsed.data.paymentId,
      amount: parsed.data.amount,
      paymentMethod: parsed.data.paymentMethod,
      referenceNumber: parsed.data.referenceNumber,
      notes: parsed.data.notes,
    });

    const newAmount = roundMoney(Number(result.payment.amount));

    await Promise.all([
      logAuditEvent({
        actorUserId: session.userId,
        actorName: session.name,
        actorEmail: session.email,
        actorRole: session.role,
        targetUserId: result.order.userId,
        targetUserName: result.order.companyName,
        action: "CORPORATE_PAYMENT_EDIT",
        entityType: "CorporateInstallmentPayment",
        entityId: result.payment.id,
        summary: `Editó pago empresarial ${result.payment.receiptCode} (${result.order.orderCode}) a USD $${newAmount.toFixed(2)}.`,
        metadata: {
          orderId: result.order.id,
          installmentId: result.installment.id,
          amount: newAmount,
          remainingAmount: result.remainingAmount,
        },
      }),
      sendCorporatePaymentEmail({
        companyName: result.order.companyName,
        contactName: result.order.contactName,
        email: result.order.email,
        orderCode: result.order.orderCode,
        installmentLabel: result.installment.label,
        actionLabel: "Pago Editado",
        amount: newAmount.toFixed(2),
        remainingAmount: result.remainingAmount.toFixed(2),
        statusLabel: result.nextStatus,
        notes: `${parsed.data.paymentMethod} • Ref: ${parsed.data.referenceNumber}`,
      }),
    ]);

    return NextResponse.json({ ok: true, message: "Pago empresarial editado." });
  } catch (error) {
    if (error instanceof CorporateOrderError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode }
      );
    }
    console.error("Error PATCH corporate payment:", error);
    return NextResponse.json(
      { error: "No se pudo editar el pago empresarial." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string; installmentId: string }> }
) {
  const session = await getSessionUser();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });
  }

  try {
    const { id, installmentId } = await context.params;
    const body = await request.json().catch(() => ({}));
    const paymentId = typeof body?.paymentId === "string" ? body.paymentId : "";
    const reason = typeof body?.reason === "string" ? body.reason : undefined;

    if (!paymentId) {
      return NextResponse.json(
        { error: "Falta paymentId para revertir el pago." },
        { status: 400 }
      );
    }

    const result = await undoCorporatePayment({
      orderId: id,
      installmentId,
      paymentId,
      reason,
    });

    const voidAmount = roundMoney(Number(result.voidedPayment.amount));

    await Promise.all([
      logAuditEvent({
        actorUserId: session.userId,
        actorName: session.name,
        actorEmail: session.email,
        actorRole: session.role,
        targetUserId: result.order.userId,
        targetUserName: result.order.companyName,
        action: "CORPORATE_PAYMENT_UNDO",
        entityType: "CorporateInstallmentPayment",
        entityId: result.voidedPayment.id,
        summary: `Deshizo pago empresarial ${result.voidedPayment.receiptCode} (USD $${voidAmount.toFixed(2)}) en ${result.order.orderCode}. Motivo: ${result.voidReason}.`,
        metadata: {
          orderId: result.order.id,
          installmentId: result.installment.id,
          voidedAmount: voidAmount,
          voidReason: result.voidReason,
        },
      }),
      sendCorporatePaymentEmail({
        companyName: result.order.companyName,
        contactName: result.order.contactName,
        email: result.order.email,
        orderCode: result.order.orderCode,
        installmentLabel: result.installment.label,
        actionLabel: "Pago Revertido",
        amount: voidAmount.toFixed(2),
        remainingAmount: result.remainingAmount.toFixed(2),
        statusLabel: result.nextStatus,
        notes: result.voidReason,
      }),
    ]);

    return NextResponse.json({
      ok: true,
      message: "Pago empresarial revertido correctamente.",
    });
  } catch (error) {
    if (error instanceof CorporateOrderError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode }
      );
    }
    console.error("Error DELETE corporate payment:", error);
    return NextResponse.json(
      { error: "No se pudo revertir el pago empresarial." },
      { status: 500 }
    );
  }
}
