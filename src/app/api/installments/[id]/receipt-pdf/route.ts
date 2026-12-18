import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { getSiteConfig } from "@/lib/site-config";
import { getPaymentsMapByInstallmentIds } from "@/lib/installment-payments";
import { formatDateTimeEcuador } from "@/lib/contract";
import { generateReceiptPdf } from "@/lib/pdf";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const { id } = await context.params;
  const { searchParams } = new URL(request.url);
  const paymentIdParam = (searchParams.get("paymentId") || "").trim();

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

  const [paymentsMap, siteConfig] = await Promise.all([
    getPaymentsMapByInstallmentIds([installment.id]),
    getSiteConfig(),
  ]);
  const activePayments = paymentsMap.get(installment.id) || [];
  const selectedPayment =
    paymentIdParam && paymentIdParam !== "legacy"
      ? activePayments.find((p) => p.id === paymentIdParam)
      : activePayments[activePayments.length - 1];

  if (installment.status !== "PAGADO" && !selectedPayment) {
    return NextResponse.json(
      { error: "Esta cuota aún no tiene pagos o abonos registrados." },
      { status: 400 }
    );
  }

  const paidCount = installment.subscription.installments.filter(
    (i) => i.status === "PAGADO"
  ).length;

  const receiptCode =
    selectedPayment?.receiptCode ||
    installment.receiptCode ||
    `REC-${installment.id.slice(0, 8).toUpperCase()}`;

  const pdfBytes = await generateReceiptPdf({
    receiptCode,
    contractCode: installment.subscription.contractCode,
    clientName: installment.subscription.user.name,
    clientCedula: installment.subscription.user.cedula,
    clientPhone: installment.subscription.user.phone,
    clientEmail: installment.subscription.user.email,
    comboName: installment.subscription.combo.name,
    monthName: installment.monthName,
    monthNumber: installment.monthNumber,
    year: installment.subscription.year,
    amount: (
      selectedPayment ? selectedPayment.amount : Number(installment.amount)
    ).toFixed(2),
    paymentMethod:
      selectedPayment?.paymentMethod ||
      installment.paymentMethod ||
      "Transferencia Bancaria",
    referenceNumber:
      selectedPayment?.referenceNumber ||
      installment.referenceNumber ||
      "Confirmado",
    paidAt: formatDateTimeEcuador(
      selectedPayment
        ? new Date(selectedPayment.paidAt)
        : installment.paidAt || new Date()
    ),
    paidCount,
    totalMonths: installment.subscription.combo.totalMonths,
    siteConfig,
    colorMode: searchParams.get("inkSaver") === "1" ? "bw" : "color",
  });

  return new NextResponse(Buffer.from(pdfBytes), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="Recibo-${
        receiptCode || installment.monthName
      }.pdf"`,
    },
  });
}
