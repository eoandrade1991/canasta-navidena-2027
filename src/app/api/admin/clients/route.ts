import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { getDisabledUsersMap } from "@/lib/disabled-users";
import {
  computeInstallmentPaymentSummary,
  getPaymentsMapByInstallmentIds,
} from "@/lib/installment-payments";
import { getPendingCancellationMapBySubscriptionIds } from "@/lib/cancellations";

export async function GET(request: Request) {
  const session = await getSessionUser();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") || "").trim();
  const statusFilter =
    searchParams.get("status") === "disabled" ? "disabled" : "active";

  try {
    const disabledMap = await getDisabledUsersMap();
    const disabledIds = Array.from(disabledMap.keys());

    if (statusFilter === "disabled" && disabledIds.length === 0) {
      return NextResponse.json({ clients: [] });
    }

    const clients = await prisma.user.findMany({
      where: {
        role: "CLIENTE",
        ...(statusFilter === "disabled"
          ? { id: { in: disabledIds } }
          : disabledIds.length > 0
            ? { id: { notIn: disabledIds } }
            : {}),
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

    const subIds = clients.flatMap((c) => c.subscriptions.map((s) => s.id));
    const instIds = clients.flatMap((c) =>
      c.subscriptions.flatMap((s) => s.installments.map((i) => i.id))
    );
    const [paymentsMap, pendingCancelMap] = await Promise.all([
      getPaymentsMapByInstallmentIds(instIds),
      getPendingCancellationMapBySubscriptionIds(subIds),
    ]);

    const formatted = clients.map((c) => {
      const disabledInfo = disabledMap.get(c.id);
      return {
        ...c,
        createdAt: c.createdAt.toISOString(),
        disabledAt: disabledInfo ? disabledInfo.disabledAt.toISOString() : null,
        disabledReason: disabledInfo?.reason || null,
        subscriptions: c.subscriptions.map((sub) => ({
        id: sub.id,
        contractCode: sub.contractCode,
        year: sub.year,
        status: sub.status,
        contractAcceptedAt: sub.contractAcceptedAt.toISOString(),
        pendingCancellation: pendingCancelMap.get(sub.id) || null,
        combo: {
          id: sub.combo.id,
          code: sub.combo.code,
          name: sub.combo.name,
          proteinHighlight: sub.combo.proteinHighlight,
          monthlyPrice: Number(sub.combo.monthlyPrice),
          totalMonths: sub.combo.totalMonths,
          category: sub.combo.category,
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
            dueDate: inst.dueDate.toISOString(),
            amount: Number(inst.amount),
            paidAmount: paySummary.paidAmount,
            remainingAmount: paySummary.remainingAmount,
            payments: paySummary.payments,
            status: inst.status,
            paidAt: inst.paidAt ? inst.paidAt.toISOString() : null,
            paymentMethod: inst.paymentMethod,
            referenceNumber: inst.referenceNumber,
            receiptCode: inst.receiptCode,
          };
        }),
        })),
      };
    });

    return NextResponse.json({ clients: formatted });
  } catch (error) {
    console.error("Error en GET /api/admin/clients:", error);
    return NextResponse.json(
      { error: "Error buscando clientes." },
      { status: 500 }
    );
  }
}
