import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { getSystemSettings } from "@/lib/subscriptions";
import { getSiteConfig } from "@/lib/site-config";
import { formatDateTimeEcuador } from "@/lib/contract";
import { generateContractPdf } from "@/lib/pdf";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const { id } = await context.params;

  const subscription = await prisma.subscription.findUnique({
    where: { id },
    include: { user: true, combo: true },
  });

  if (!subscription) {
    return NextResponse.json(
      { error: "Suscripción no encontrada" },
      { status: 404 }
    );
  }

  if (session.role !== "ADMIN" && subscription.userId !== session.userId) {
    return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });
  }

  const [settings, siteConfig] = await Promise.all([
    getSystemSettings(),
    getSiteConfig(),
  ]);
  const monthlyPrice = Number(subscription.combo.monthlyPrice);
  const totalValue = monthlyPrice * subscription.combo.totalMonths;

  const pdfBytes = await generateContractPdf({
    codigoSuscripcion: subscription.contractCode,
    fechaAceptacion: formatDateTimeEcuador(subscription.contractAcceptedAt),
    nombreCliente: subscription.user.name,
    cedulaCliente: subscription.user.cedula,
    direccionCliente: subscription.user.address,
    emailCliente: subscription.user.email,
    telefonoCliente: subscription.user.phone,
    nombreCombo: subscription.combo.name,
    valorMensual: monthlyPrice.toFixed(2),
    valorTotal: totalValue.toFixed(2),
    diaLimite: settings.dueDayOfMonth,
    siteConfig,
  });

  return new NextResponse(Buffer.from(pdfBytes), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="Contrato-${subscription.contractCode}.pdf"`,
    },
  });
}
