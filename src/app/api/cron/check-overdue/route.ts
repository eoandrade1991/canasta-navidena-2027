import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { getSystemSettings } from "@/lib/subscriptions";
import { sendOverdueAlertEmail } from "@/lib/mailer";

async function isAuthorizedCronOrAdmin(request: Request): Promise<boolean> {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = request.headers.get("authorization");
  const { searchParams } = new URL(request.url);
  const querySecret = searchParams.get("secret");

  if (
    cronSecret &&
    (authHeader === `Bearer ${cronSecret}` || querySecret === cronSecret)
  ) {
    return true;
  }

  const session = await getSessionUser();
  return session?.role === "ADMIN";
}

async function runOverdueCheck(request: Request) {
  const authorized = await isAuthorizedCronOrAdmin(request);
  if (!authorized) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  try {
    const now = new Date();
    const settings = await getSystemSettings();

    const overdueCandidates = await prisma.installment.findMany({
      where: {
        status: "PENDIENTE",
        dueDate: { lt: now },
        subscription: {
          status: "ACTIVA",
        },
      },
      include: {
        subscription: {
          include: {
            user: true,
            combo: true,
          },
        },
      },
    });

    let updatedCount = 0;
    let emailsSent = 0;

    for (const inst of overdueCandidates) {
      await prisma.installment.update({
        where: { id: inst.id },
        data: {
          status: "ATRASADO",
          overdueNotifiedAt: now,
        },
      });
      updatedCount++;

      const emailRes = await sendOverdueAlertEmail({
        clientName: inst.subscription.user.name,
        clientEmail: inst.subscription.user.email,
        contractCode: inst.subscription.contractCode,
        comboName: inst.subscription.combo.name,
        monthName: inst.monthName,
        year: inst.subscription.year,
        amount: Number(inst.amount).toFixed(2),
        dueDay: settings.dueDayOfMonth,
      });

      if (emailRes.sent) emailsSent++;
    }

    return NextResponse.json({
      ok: true,
      checkedAt: now.toISOString(),
      markedOverdue: updatedCount,
      emailsSent,
    });
  } catch (error) {
    console.error("Error en /api/cron/check-overdue:", error);
    return NextResponse.json(
      { error: "Error ejecutando la revisión automática de atrasos." },
      { status: 500 }
    );
  }
}

export async function GET(request: Request) {
  return runOverdueCheck(request);
}

export async function POST(request: Request) {
  return runOverdueCheck(request);
}
