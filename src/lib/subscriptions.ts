import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { INSTALLMENT_MONTHS } from "@/lib/constants";

export function generateContractCode(year = 2027): string {
  const randomPart = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `INEGO-${year}-${randomPart}`;
}

export function generateReceiptCode(year = 2027): string {
  const randomPart = crypto.randomBytes(4).toString("hex").toUpperCase();
  return `REC-${year}-${randomPart}`;
}

export async function getSystemSettings() {
  const existing = await prisma.systemSetting.findUnique({ where: { id: 1 } });
  if (existing) return existing;
  return prisma.systemSetting.create({
    data: { id: 1, dueDayOfMonth: 10, campaignYear: 2027 },
  });
}

export async function createSubscriptionWithInstallments(params: {
  userId: string;
  comboIdentifier: string; // combo.id or combo.code
}) {
  const combo = await prisma.combo.findFirst({
    where: {
      active: true,
      OR: [{ id: params.comboIdentifier }, { code: params.comboIdentifier }],
    },
  });

  if (!combo) {
    throw new Error("El combo seleccionado no existe o no está disponible.");
  }

  const settings = await getSystemSettings();
  const year = settings.campaignYear || 2027;
  const dueDay = Math.min(Math.max(settings.dueDayOfMonth || 10, 1), 28);
  const contractCode = generateContractCode(year);
  const acceptedAt = new Date();

  const subscription = await prisma.subscription.create({
    data: {
      userId: params.userId,
      comboId: combo.id,
      year,
      status: "ACTIVA",
      contractCode,
      contractAcceptedAt: acceptedAt,
      installments: {
        create: INSTALLMENT_MONTHS.slice(0, combo.totalMonths).map((m) => ({
          monthNumber: m.monthNumber,
          monthName: m.monthName,
          dueDate: new Date(Date.UTC(year, m.monthNumber - 1, dueDay, 23, 59, 59)),
          amount: combo.monthlyPrice,
          status: "PENDIENTE",
        })),
      },
    },
    include: {
      combo: true,
      user: true,
      installments: {
        orderBy: { monthNumber: "asc" },
      },
    },
  });

  return { subscription, dueDay };
}
