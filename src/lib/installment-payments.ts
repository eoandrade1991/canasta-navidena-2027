import { prisma } from "@/lib/prisma";
import { generateReceiptCode } from "@/lib/subscriptions";

export interface InstallmentPaymentItem {
  id: string;
  installmentId: string;
  amount: number;
  paymentMethod: string;
  referenceNumber: string;
  receiptCode: string;
  notes: string | null;
  paidAt: string;
  isLegacy?: boolean;
}

export class PaymentActionError extends Error {
  statusCode: number;
  constructor(message: string, statusCode: number) {
    super(message);
    this.statusCode = statusCode;
  }
}

export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

let installmentPaymentsEnsured = false;

export async function ensureInstallmentPaymentsTable(): Promise<void> {
  if (installmentPaymentsEnsured) return;
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS \`installment_payments\` (
      \`id\` VARCHAR(191) NOT NULL,
      \`installmentId\` VARCHAR(191) NOT NULL,
      \`amount\` DECIMAL(10, 2) NOT NULL,
      \`paymentMethod\` VARCHAR(80) NOT NULL,
      \`referenceNumber\` VARCHAR(100) NOT NULL,
      \`receiptCode\` VARCHAR(60) NOT NULL,
      \`notes\` VARCHAR(500) NULL,
      \`paidAt\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      \`recordedBy\` VARCHAR(191) NULL,
      \`voidedAt\` DATETIME(3) NULL,
      \`voidReason\` VARCHAR(300) NULL,
      \`voidedBy\` VARCHAR(191) NULL,
      \`createdAt\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      \`updatedAt\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
      UNIQUE INDEX \`installment_payments_receiptCode_key\`(\`receiptCode\`),
      INDEX \`installment_payments_installmentId_voidedAt_idx\`(\`installmentId\`, \`voidedAt\`),
      PRIMARY KEY (\`id\`)
    ) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
  `);
  installmentPaymentsEnsured = true;
}

export async function getPaymentsMapByInstallmentIds(
  installmentIds: string[]
): Promise<Map<string, InstallmentPaymentItem[]>> {
  await ensureInstallmentPaymentsTable();
  const map = new Map<string, InstallmentPaymentItem[]>();
  if (installmentIds.length === 0) return map;

  const rows = await prisma.installmentPayment.findMany({
    where: {
      installmentId: { in: installmentIds },
      voidedAt: null,
    },
    orderBy: { paidAt: "asc" },
  });

  for (const r of rows) {
    const list = map.get(r.installmentId) || [];
    list.push({
      id: r.id,
      installmentId: r.installmentId,
      amount: Number(r.amount),
      paymentMethod: r.paymentMethod,
      referenceNumber: r.referenceNumber,
      receiptCode: r.receiptCode,
      notes: r.notes,
      paidAt: r.paidAt.toISOString(),
    });
    map.set(r.installmentId, list);
  }
  return map;
}

export function computeInstallmentPaymentSummary(
  inst: {
    id: string;
    amount: unknown;
    status: string;
    paidAt: Date | null;
    paymentMethod: string | null;
    referenceNumber: string | null;
    receiptCode: string | null;
  },
  activePayments: InstallmentPaymentItem[]
): {
  paidAmount: number;
  remainingAmount: number;
  payments: InstallmentPaymentItem[];
} {
  const totalAmount = roundMoney(Number(inst.amount));

  if (activePayments.length > 0) {
    const paidAmount = roundMoney(
      activePayments.reduce((acc, p) => acc + p.amount, 0)
    );
    const remainingAmount = roundMoney(Math.max(0, totalAmount - paidAmount));
    return { paidAmount, remainingAmount, payments: activePayments };
  }

  // Backward compatibility for historical paid installments without rows in installment_payments
  if (inst.status === "PAGADO") {
    const legacyPayment: InstallmentPaymentItem = {
      id: "legacy",
      installmentId: inst.id,
      amount: totalAmount,
      paymentMethod: inst.paymentMethod || "Transferencia Bancaria",
      referenceNumber: inst.referenceNumber || "Confirmado",
      receiptCode:
        inst.receiptCode || `REC-LEG-${inst.id.slice(0, 8).toUpperCase()}`,
      notes: null,
      paidAt: (inst.paidAt || new Date()).toISOString(),
      isLegacy: true,
    };
    return {
      paidAmount: totalAmount,
      remainingAmount: 0,
      payments: [legacyPayment],
    };
  }

  return {
    paidAmount: 0,
    remainingAmount: totalAmount,
    payments: [],
  };
}

async function ensureLegacyPaymentMigrated(instId: string): Promise<void> {
  await ensureInstallmentPaymentsTable();
  const existingCount = await prisma.installmentPayment.count({
    where: { installmentId: instId },
  });
  if (existingCount > 0) return;

  const inst = await prisma.installment.findUnique({
    where: { id: instId },
    include: { subscription: { select: { year: true } } },
  });
  if (!inst || inst.status !== "PAGADO") return;

  const receiptCode =
    inst.receiptCode || generateReceiptCode(inst.subscription.year);

  await prisma.installmentPayment.create({
    data: {
      installmentId: inst.id,
      amount: Number(inst.amount),
      paymentMethod: inst.paymentMethod || "Transferencia Bancaria",
      referenceNumber: inst.referenceNumber || "Confirmado",
      receiptCode,
      notes: "Pago migrado al historial de abonos",
      paidAt: inst.paidAt || new Date(),
    },
  });
}

async function syncInstallmentFromPayments(installmentId: string) {
  await ensureInstallmentPaymentsTable();
  const inst = await prisma.installment.findUnique({
    where: { id: installmentId },
    include: {
      subscription: {
        select: { id: true, status: true, year: true },
      },
    },
  });
  if (!inst) {
    throw new PaymentActionError("Cuota no encontrada.", 404);
  }

  const activePayments = await prisma.installmentPayment.findMany({
    where: { installmentId, voidedAt: null },
    orderBy: { paidAt: "asc" },
  });

  const totalAmount = roundMoney(Number(inst.amount));
  const paidAmount = roundMoney(
    activePayments.reduce((sum, p) => sum + Number(p.amount), 0)
  );
  const remainingAmount = roundMoney(Math.max(0, totalAmount - paidAmount));
  const isFullyPaid = paidAmount >= totalAmount - 0.009;

  const now = new Date();
  const newStatus = isFullyPaid
    ? "PAGADO"
    : inst.dueDate < now
      ? "ATRASADO"
      : "PENDIENTE";

  const latestPayment =
    activePayments.length > 0
      ? activePayments[activePayments.length - 1]
      : null;

  const updatedInstallment = await prisma.installment.update({
    where: { id: installmentId },
    data: {
      status: newStatus,
      paidAt: isFullyPaid && latestPayment ? latestPayment.paidAt : null,
      paymentMethod: latestPayment ? latestPayment.paymentMethod : null,
      referenceNumber: latestPayment ? latestPayment.referenceNumber : null,
      receiptCode: latestPayment ? latestPayment.receiptCode : null,
    },
  });

  // Keep subscription status in sync if not CANCELADA
  if (inst.subscription.status !== "CANCELADA") {
    const remainingUnpaid = await prisma.installment.count({
      where: {
        subscriptionId: inst.subscriptionId,
        status: { not: "PAGADO" },
      },
    });
    const nextSubStatus = remainingUnpaid === 0 ? "COMPLETADA" : "ACTIVA";
    if (nextSubStatus !== inst.subscription.status) {
      await prisma.subscription.update({
        where: { id: inst.subscriptionId },
        data: { status: nextSubStatus },
      });
    }
  }

  return {
    updatedInstallment,
    paidAmount,
    remainingAmount,
    isFullyPaid,
    payments: activePayments.map((p) => ({
      id: p.id,
      installmentId: p.installmentId,
      amount: Number(p.amount),
      paymentMethod: p.paymentMethod,
      referenceNumber: p.referenceNumber,
      receiptCode: p.receiptCode,
      notes: p.notes,
      paidAt: p.paidAt.toISOString(),
    })),
  };
}

export async function recordInstallmentPayment(params: {
  installmentId: string;
  amount?: number;
  paymentMethod: string;
  referenceNumber: string;
  notes?: string | null;
  recordedBy: string;
}) {
  await ensureInstallmentPaymentsTable();
  await ensureLegacyPaymentMigrated(params.installmentId);

  const inst = await prisma.installment.findUnique({
    where: { id: params.installmentId },
    include: {
      subscription: {
        include: {
          user: true,
          combo: true,
        },
      },
    },
  });
  if (!inst) {
    throw new PaymentActionError("Cuota no encontrada.", 404);
  }

  const activePayments = await prisma.installmentPayment.findMany({
    where: { installmentId: inst.id, voidedAt: null },
  });
  const totalAmount = roundMoney(Number(inst.amount));
  const alreadyPaid = roundMoney(
    activePayments.reduce((sum, p) => sum + Number(p.amount), 0)
  );
  const remaining = roundMoney(Math.max(0, totalAmount - alreadyPaid));

  if (remaining <= 0.009) {
    throw new PaymentActionError(
      "Esta cuota ya está pagada al 100%. Puedes editar o deshacer un pago existente si hubo un error.",
      409
    );
  }

  const payAmount =
    params.amount !== undefined ? roundMoney(params.amount) : remaining;

  if (!Number.isFinite(payAmount) || payAmount < 0.01) {
    throw new PaymentActionError("El monto debe ser mayor a $0.00.", 400);
  }
  if (payAmount > remaining + 0.009) {
    throw new PaymentActionError(
      `El monto ($${payAmount.toFixed(2)}) supera el saldo pendiente de la cuota ($${remaining.toFixed(2)}).`,
      400
    );
  }

  const receiptCode = generateReceiptCode(inst.subscription.year);
  const paidAt = new Date();
  const payment = await prisma.installmentPayment.create({
    data: {
      installmentId: inst.id,
      amount: payAmount,
      paymentMethod: params.paymentMethod.trim(),
      referenceNumber: params.referenceNumber.trim(),
      receiptCode,
      notes: params.notes?.trim() ? params.notes.trim().slice(0, 500) : null,
      paidAt,
      recordedBy: params.recordedBy,
    },
  });

  const syncResult = await syncInstallmentFromPayments(inst.id);
  const paidInstallmentsCount = await prisma.installment.count({
    where: {
      subscriptionId: inst.subscriptionId,
      status: "PAGADO",
    },
  });

  return {
    payment,
    installment: inst,
    paidInstallmentsCount,
    ...syncResult,
  };
}

export async function editInstallmentPayment(params: {
  installmentId: string;
  paymentId?: string;
  amount: number;
  paymentMethod: string;
  referenceNumber: string;
  notes?: string | null;
}) {
  await ensureInstallmentPaymentsTable();
  await ensureLegacyPaymentMigrated(params.installmentId);

  const inst = await prisma.installment.findUnique({
    where: { id: params.installmentId },
    include: {
      subscription: { include: { user: true, combo: true } },
    },
  });
  if (!inst) {
    throw new PaymentActionError("Cuota no encontrada.", 404);
  }

  const activePayments = await prisma.installmentPayment.findMany({
    where: { installmentId: inst.id, voidedAt: null },
    orderBy: { paidAt: "desc" },
  });

  const target =
    params.paymentId && params.paymentId !== "legacy"
      ? activePayments.find((p) => p.id === params.paymentId)
      : activePayments[0];

  if (!target) {
    throw new PaymentActionError("Pago o abono no encontrado.", 404);
  }

  const newAmount = roundMoney(params.amount);
  if (!Number.isFinite(newAmount) || newAmount < 0.01) {
    throw new PaymentActionError("El monto debe ser mayor a $0.00.", 400);
  }

  const otherPaid = roundMoney(
    activePayments
      .filter((p) => p.id !== target.id)
      .reduce((sum, p) => sum + Number(p.amount), 0)
  );
  const maxAllowed = roundMoney(Math.max(0, Number(inst.amount) - otherPaid));
  if (newAmount > maxAllowed + 0.009) {
    throw new PaymentActionError(
      `El nuevo monto ($${newAmount.toFixed(2)}) supera el máximo permitido ($${maxAllowed.toFixed(2)}).`,
      400
    );
  }

  const updatedPayment = await prisma.installmentPayment.update({
    where: { id: target.id },
    data: {
      amount: newAmount,
      paymentMethod: params.paymentMethod.trim(),
      referenceNumber: params.referenceNumber.trim(),
      notes: params.notes?.trim() ? params.notes.trim().slice(0, 500) : null,
    },
  });

  const syncResult = await syncInstallmentFromPayments(inst.id);
  return {
    payment: updatedPayment,
    previousAmount: Number(target.amount),
    previousMethod: target.paymentMethod,
    previousReference: target.referenceNumber,
    installment: inst,
    ...syncResult,
  };
}

export async function undoInstallmentPayment(params: {
  installmentId: string;
  paymentId?: string;
  reason?: string | null;
  voidedBy: string;
}) {
  await ensureInstallmentPaymentsTable();
  await ensureLegacyPaymentMigrated(params.installmentId);

  const inst = await prisma.installment.findUnique({
    where: { id: params.installmentId },
    include: {
      subscription: { include: { user: true, combo: true } },
    },
  });
  if (!inst) {
    throw new PaymentActionError("Cuota no encontrada.", 404);
  }

  const activePayments = await prisma.installmentPayment.findMany({
    where: { installmentId: inst.id, voidedAt: null },
    orderBy: { paidAt: "desc" },
  });

  const target =
    params.paymentId && params.paymentId !== "legacy"
      ? activePayments.find((p) => p.id === params.paymentId)
      : activePayments[0];

  if (!target) {
    throw new PaymentActionError("No hay pagos activos para deshacer.", 404);
  }

  const voidReason = params.reason?.trim()
    ? params.reason.trim().slice(0, 300)
    : "Anulado por administración";

  await prisma.installmentPayment.update({
    where: { id: target.id },
    data: {
      voidedAt: new Date(),
      voidReason,
      voidedBy: params.voidedBy,
    },
  });

  const syncResult = await syncInstallmentFromPayments(inst.id);
  return {
    voidedPayment: target,
    voidReason,
    installment: inst,
    ...syncResult,
  };
}
