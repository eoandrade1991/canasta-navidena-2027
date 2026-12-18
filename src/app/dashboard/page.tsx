import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getActiveCombos } from "@/lib/catalog";
import { getSystemSettings } from "@/lib/subscriptions";
import { isUserDisabled } from "@/lib/disabled-users";
import { getClientReferralSummary } from "@/lib/referrals";
import { getSiteConfig } from "@/lib/site-config";
import {
  computeInstallmentPaymentSummary,
  getPaymentsMapByInstallmentIds,
} from "@/lib/installment-payments";
import { getPendingCancellationMapBySubscriptionIds } from "@/lib/cancellations";
import { getCorporateOrdersForUser } from "@/lib/corporate-orders";
import { getClientTestimonialsAndEligibility } from "@/lib/testimonials";
import DashboardClient, {
  DashboardSubscription,
} from "@/components/dashboard/DashboardClient";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const session = await getSessionUser();
  if (!session) {
    redirect("/login?redirect=/dashboard");
  }

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      cedula: true,
      address: true,
      role: true,
    },
  });

  if (!user) {
    redirect("/login");
  }

  if (user.role !== "ADMIN" && (await isUserDisabled(user.id))) {
    redirect("/login?disabled=1");
  }

  const [subscriptions, combos, settings, referralSummary, siteConfig, corporateOrders, testimonialsData] =
    await Promise.all([
      prisma.subscription.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: "desc" },
        include: {
          combo: true,
          installments: {
            orderBy: { monthNumber: "asc" },
          },
        },
      }),
      getActiveCombos(),
      getSystemSettings(),
      getClientReferralSummary(user.id),
      getSiteConfig(),
      getCorporateOrdersForUser(user.id, user.email),
      getClientTestimonialsAndEligibility(user.id, user.email),
    ]);

  const subIds = subscriptions.map((s) => s.id);
  const instIds = subscriptions.flatMap((s) => s.installments.map((i) => i.id));
  const [paymentsMap, pendingCancelMap] = await Promise.all([
    getPaymentsMapByInstallmentIds(instIds),
    getPendingCancellationMapBySubscriptionIds(subIds),
  ]);

  const formattedSubs: DashboardSubscription[] = subscriptions.map((sub) => ({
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
  }));

  return (
    <DashboardClient
      user={user}
      initialSubscriptions={formattedSubs}
      initialReferralSummary={referralSummary}
      initialSiteConfig={siteConfig}
      initialCorporateOrders={corporateOrders}
      initialTestimonialsData={testimonialsData}
      combos={combos}
      dueDayOfMonth={settings.dueDayOfMonth}
    />
  );
}
