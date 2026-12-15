import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";

export async function GET(request: Request) {
  const session = await getSessionUser();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") || "").trim();

  try {
    const clients = await prisma.user.findMany({
      where: {
        role: "CLIENTE",
        ...(q
          ? {
              OR: [
                { name: { contains: q } },
                { email: { contains: q } },
                { cedula: { contains: q } },
                { phone: { contains: q } },
              ],
            }
          : {}),
      },
      orderBy: { createdAt: "desc" },
      take: 200,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        cedula: true,
        address: true,
        createdAt: true,
        subscriptions: {
          orderBy: { createdAt: "desc" },
          include: {
            combo: true,
            installments: {
              orderBy: { monthNumber: "asc" },
            },
          },
        },
      },
    });

    const formatted = clients.map((c) => ({
      ...c,
      createdAt: c.createdAt.toISOString(),
      subscriptions: c.subscriptions.map((sub) => ({
        id: sub.id,
        contractCode: sub.contractCode,
        year: sub.year,
        status: sub.status,
        contractAcceptedAt: sub.contractAcceptedAt.toISOString(),
        combo: {
          id: sub.combo.id,
          code: sub.combo.code,
          name: sub.combo.name,
          proteinHighlight: sub.combo.proteinHighlight,
          monthlyPrice: Number(sub.combo.monthlyPrice),
          totalMonths: sub.combo.totalMonths,
          category: sub.combo.category,
        },
        installments: sub.installments.map((inst) => ({
          id: inst.id,
          monthNumber: inst.monthNumber,
          monthName: inst.monthName,
          dueDate: inst.dueDate.toISOString(),
          amount: Number(inst.amount),
          status: inst.status,
          paidAt: inst.paidAt ? inst.paidAt.toISOString() : null,
          paymentMethod: inst.paymentMethod,
          referenceNumber: inst.referenceNumber,
          receiptCode: inst.receiptCode,
        })),
      })),
    }));

    return NextResponse.json({ clients: formatted });
  } catch (error) {
    console.error("Error en GET /api/admin/clients:", error);
    return NextResponse.json(
      { error: "Error buscando clientes." },
      { status: 500 }
    );
  }
}
