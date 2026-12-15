import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { formatDateTimeEcuador } from "@/lib/contract";
import { generateReceiptPdf } from "@/lib/pdf";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const { id } = await context.params;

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
    return NextResponse.json({ error: "Cuota no encontrada" }, { status: 404 });
  }

  if (
    session.role !== "ADMIN" &&
    installment.subscription.userId !== session.userId
  ) {
    return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });
  }

  if (installment.status !== "PAGADO") {
    return NextResponse.json(
      { error: "Solo se pueden generar recibos de cuotas pagadas." },
      { status: 400 }
    );
  }

  const paidCount = installment.subscription.installments.filter(
    (i) => i.status === "PAGADO"
  ).length;

  const pdfBytes = await generateReceiptPdf({
    receiptCode: installment.receiptCode || `REC-${installment.id.slice(0, 8).toUpperCase()}`,
    contractCode: installment.subscription.contractCode,
    clientName: installment.subscription.user.name,
    clientCedula: installment.subscription.user.cedula,
    clientEmail: installment.subscription.user.email,
    comboName: installment.subscription.combo.name,
    monthName: installment.monthName,
    monthNumber: installment.monthNumber,
    year: installment.subscription.year,
    amount: Number(installment.amount).toFixed(2),
    paymentMethod: installment.paymentMethod || "Transferencia Bancaria",
    referenceNumber: installment.referenceNumber || "Confirmado",
    paidAt: formatDateTimeEcuador(installment.paidAt || new Date()),
    paidCount,
    totalMonths: installment.subscription.combo.totalMonths,
  });

  return new NextResponse(Buffer.from(pdfBytes), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="Recibo-${
        installment.receiptCode || installment.monthName
      }.pdf"`,
    },
  });
}
