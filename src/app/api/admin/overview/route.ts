import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { getSystemSettings } from "@/lib/subscriptions";
import { getDisabledUsersMap } from "@/lib/disabled-users";
import { getAdminReferralsData } from "@/lib/referrals";

export async function GET() {
  const session = await getSessionUser();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });
  }

  try {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);

    const disabledMap = await getDisabledUsersMap();
    const disabledIds = Array.from(disabledMap.keys());

    const [
      totalClients,
      activeSubscriptions,
      overdueInstallments,
      monthlyPayments,
      allPaidPayments,
      pendingQuotes,
      settings,
      referralsData,
    ] = await Promise.all([
      prisma.user.count({
        where: {
          role: "CLIENTE",
          ...(disabledIds.length > 0 ? { id: { notIn: disabledIds } } : {}),
        },
      }),
      prisma.subscription.count({ where: { status: "ACTIVA" } }),
      prisma.installment.count({
        where: {
          status: "ATRASADO",
          subscription: { status: "ACTIVA" },
        },
      }),
      prisma.installment.aggregate({
        where: {
          status: "PAGADO",
          paidAt: { gte: startOfMonth, lte: endOfMonth },
        },
        _sum: { amount: true },
        _count: { id: true },
      }),
      prisma.installment.aggregate({
        where: { status: "PAGADO" },
        _sum: { amount: true },
      }),
      prisma.corporateQuote.count({ where: { status: "PENDIENTE" } }),
      getSystemSettings(),
      getAdminReferralsData(),
    ]);

    return NextResponse.json({
      kpis: {
        totalClients,
        disabledClients: disabledIds.length,
        activeSubscriptions,
        monthlyRevenue: Number(monthlyPayments._sum.amount || 0),
        monthlyPaymentsCount: monthlyPayments._count.id,
        totalRevenue: Number(allPaidPayments._sum.amount || 0),
        overdueInstallments,
        pendingQuotes,
        totalReferrals: referralsData.summary.totalReferrals,
        earnedReferralsPending: referralsData.summary.earnedPendingDelivery,
      },
      settings,
    });
  } catch (error) {
    console.error("Error en GET /api/admin/overview:", error);
    return NextResponse.json(
      { error: "No se pudieron cargar los indicadores." },
      { status: 500 }
    );
  }
}
