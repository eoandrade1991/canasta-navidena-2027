import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { getSystemSettings } from "@/lib/subscriptions";
import { getDisabledUsersMap } from "@/lib/disabled-users";
import { getAdminReferralsData } from "@/lib/referrals";
import { ensureInstallmentPaymentsTable, roundMoney } from "@/lib/installment-payments";
import { ensureCancellationRequestsTable } from "@/lib/cancellations";
import { ensureCorporateOrderTables } from "@/lib/corporate-orders";
import { ensureEmailMarketingTables } from "@/lib/email-marketing";
import { ensureTestimonialsTable } from "@/lib/testimonials";
import { getSiteConfig } from "@/lib/site-config";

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

    await Promise.all([
      ensureInstallmentPaymentsTable(),
      ensureCancellationRequestsTable(),
      ensureCorporateOrderTables(),
      ensureEmailMarketingTables(),
      ensureTestimonialsTable(),
    ]);

    const [
      totalClients,
      activeSubscriptions,
      overdueInstallments,
      activeInstallmentPayments,
      legacyPaidInstallments,
      pendingQuotes,
      pendingCancellations,
      activeCorporateOrders,
      marketingSubscribedCount,
      pendingTestimonials,
      approvedTestimonials,
      settings,
      referralsData,
      siteConfig,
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
      prisma.installmentPayment.findMany({
        where: { voidedAt: null },
        select: { installmentId: true, amount: true, paidAt: true },
      }),
      prisma.installment.findMany({
        where: { status: "PAGADO" },
        select: { id: true, amount: true, paidAt: true },
      }),
      prisma.corporateQuote.count({ where: { status: "PENDIENTE" } }),
      prisma.cancellationRequest.count({ where: { status: "PENDIENTE" } }),
      prisma.corporateOrder.count({ where: { status: "ACTIVA" } }),
      prisma.marketingContact.count({ where: { subscribed: true } }),
      prisma.deliveryTestimonial.count({ where: { status: "PENDIENTE" } }),
      prisma.deliveryTestimonial.count({ where: { status: "APROBADO" } }),
      getSystemSettings(),
      getAdminReferralsData(),
      getSiteConfig(),
    ]);

    const trackedInstallmentIds = new Set(
      activeInstallmentPayments.map((p) => p.installmentId)
    );

    let totalRevenue = 0;
    let monthlyRevenue = 0;
    let monthlyPaymentsCount = 0;

    for (const p of activeInstallmentPayments) {
      const amt = Number(p.amount);
      totalRevenue += amt;
      if (p.paidAt >= startOfMonth && p.paidAt <= endOfMonth) {
        monthlyRevenue += amt;
        monthlyPaymentsCount += 1;
      }
    }

    for (const inst of legacyPaidInstallments) {
      if (!trackedInstallmentIds.has(inst.id)) {
        const amt = Number(inst.amount);
        totalRevenue += amt;
        if (inst.paidAt && inst.paidAt >= startOfMonth && inst.paidAt <= endOfMonth) {
          monthlyRevenue += amt;
          monthlyPaymentsCount += 1;
        }
      }
    }

    return NextResponse.json({
      kpis: {
        totalClients,
        disabledClients: disabledIds.length,
        activeSubscriptions,
        monthlyRevenue: roundMoney(monthlyRevenue),
        monthlyPaymentsCount,
        totalRevenue: roundMoney(totalRevenue),
        overdueInstallments,
        pendingQuotes,
        pendingCancellations,
        activeCorporateOrders,
        marketingSubscribedCount,
        pendingTestimonials,
        approvedTestimonials,
        totalReferrals: referralsData.summary.totalReferrals,
        earnedReferralsPending: referralsData.summary.earnedPendingDelivery,
      },
      settings,
      siteConfig,
    });
  } catch (error) {
    console.error("Error en GET /api/admin/overview:", error);
    return NextResponse.json(
      { error: "No se pudieron cargar los indicadores." },
      { status: 500 }
    );
  }
}
