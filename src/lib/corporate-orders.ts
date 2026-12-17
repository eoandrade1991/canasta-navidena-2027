import bcrypt from "bcryptjs";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { INSTALLMENT_MONTHS } from "@/lib/constants";
import {
  generateReceiptCode,
  getSystemSettings,
} from "@/lib/subscriptions";
import { roundMoney } from "@/lib/installment-payments";

export interface CorporatePaymentItem {
  id: string;
  installmentId: string;
  amount: number;
  paymentMethod: string;
  referenceNumber: string;
  receiptCode: string;
  notes: string | null;
  paidAt: string;
}

export interface CorporateInstallmentItem {
  id: string;
  orderId: string;
  installmentNumber: number;
  label: string;
  dueDate: string;
  amount: number;
  paidAmount: number;
  remainingAmount: number;
  status: string;
  paidAt: string | null;
  payments: CorporatePaymentItem[];
}

export interface CorporateOrderItem {
  id: string;
  quoteId: string | null;
  userId: string | null;
  orderCode: string;
  companyName: string;
  ruc: string | null;
  contactName: string;
  email: string;
  phone: string;
  basketQuantity: number;
  totalInstallments: number;
  installmentAmount: number;
  customizationTitle: string;
  customizationDetails: string;
  status: string;
  createdAt: string;
  hasPortalAccess: boolean;
  installments: CorporateInstallmentItem[];
}

export class CorporateOrderError extends Error {
  statusCode: number;
  constructor(message: string, statusCode: number) {
    super(message);
    this.statusCode = statusCode;
  }
}

let corporateTablesEnsured = false;

export async function ensureCorporateOrderTables(): Promise<void> {
  if (corporateTablesEnsured) return;

  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS \`corporate_orders\` (
      \`id\` VARCHAR(191) NOT NULL,
      \`quoteId\` VARCHAR(191) NULL,
      \`userId\` VARCHAR(191) NULL,
      \`orderCode\` VARCHAR(60) NOT NULL,
      \`companyName\` VARCHAR(180) NOT NULL,
      \`ruc\` VARCHAR(30) NULL,
      \`contactName\` VARCHAR(150) NOT NULL,
      \`email\` VARCHAR(191) NOT NULL,
      \`phone\` VARCHAR(30) NOT NULL,
      \`basketQuantity\` INTEGER NOT NULL,
      \`totalInstallments\` INTEGER NOT NULL DEFAULT 11,
      \`installmentAmount\` DECIMAL(10, 2) NOT NULL,
      \`customizationTitle\` VARCHAR(180) NOT NULL,
      \`customizationDetails\` TEXT NOT NULL,
      \`status\` VARCHAR(30) NOT NULL DEFAULT 'ACTIVA',
      \`createdAt\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      \`updatedAt\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
      UNIQUE INDEX \`corporate_orders_orderCode_key\`(\`orderCode\`),
      INDEX \`corporate_orders_userId_idx\`(\`userId\`),
      INDEX \`corporate_orders_status_idx\`(\`status\`),
      PRIMARY KEY (\`id\`)
    ) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
  `);

  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS \`corporate_installments\` (
      \`id\` VARCHAR(191) NOT NULL,
      \`orderId\` VARCHAR(191) NOT NULL,
      \`installmentNumber\` INTEGER NOT NULL,
      \`label\` VARCHAR(60) NOT NULL,
      \`dueDate\` DATETIME(3) NOT NULL,
      \`amount\` DECIMAL(10, 2) NOT NULL,
      \`status\` VARCHAR(30) NOT NULL DEFAULT 'PENDIENTE',
      \`paidAt\` DATETIME(3) NULL,
      \`createdAt\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      \`updatedAt\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
      UNIQUE INDEX \`corporate_installments_orderId_installmentNumber_key\`(\`orderId\`, \`installmentNumber\`),
      PRIMARY KEY (\`id\`)
    ) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
  `);

  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS \`corporate_installment_payments\` (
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
      \`createdAt\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      UNIQUE INDEX \`corporate_installment_payments_receiptCode_key\`(\`receiptCode\`),
      INDEX \`corporate_installment_payments_installmentId_voidedAt_idx\`(\`installmentId\`, \`voidedAt\`),
      PRIMARY KEY (\`id\`)
    ) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
  `);

  corporateTablesEnsured = true;
}

function generateCorporateOrderCode(year: number): string {
  const token = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `EMP-${year}-${token}`;
}

async function hydrateOrders(
  orders: Array<{
    id: string;
    quoteId: string | null;
    userId: string | null;
    orderCode: string;
    companyName: string;
    ruc: string | null;
    contactName: string;
    email: string;
    phone: string;
    basketQuantity: number;
    totalInstallments: number;
    installmentAmount: unknown;
    customizationTitle: string;
    customizationDetails: string;
    status: string;
    createdAt: Date;
  }>
): Promise<CorporateOrderItem[]> {
  if (orders.length === 0) return [];
  const orderIds = orders.map((o) => o.id);
  const installments = await prisma.corporateInstallment.findMany({
    where: { orderId: { in: orderIds } },
    orderBy: { installmentNumber: "asc" },
  });
  const instIds = installments.map((i) => i.id);
  const payments =
    instIds.length > 0
      ? await prisma.corporateInstallmentPayment.findMany({
          where: { installmentId: { in: instIds }, voidedAt: null },
          orderBy: { paidAt: "asc" },
        })
      : [];

  const payMap = new Map<string, CorporatePaymentItem[]>();
  for (const p of payments) {
    const list = payMap.get(p.installmentId) || [];
    list.push({
      id: p.id,
      installmentId: p.installmentId,
      amount: Number(p.amount),
      paymentMethod: p.paymentMethod,
      referenceNumber: p.referenceNumber,
      receiptCode: p.receiptCode,
      notes: p.notes,
      paidAt: p.paidAt.toISOString(),
    });
    payMap.set(p.installmentId, list);
  }

  const instMap = new Map<string, CorporateInstallmentItem[]>();
  for (const inst of installments) {
    const list = instMap.get(inst.orderId) || [];
    const activePays = payMap.get(inst.id) || [];
    const total = roundMoney(Number(inst.amount));
    const paidAmount = roundMoney(activePays.reduce((s, p) => s + p.amount, 0));
    const remainingAmount = roundMoney(Math.max(0, total - paidAmount));
    list.push({
      id: inst.id,
      orderId: inst.orderId,
      installmentNumber: inst.installmentNumber,
      label: inst.label,
      dueDate: inst.dueDate.toISOString(),
      amount: total,
      paidAmount,
      remainingAmount,
      status: inst.status,
      paidAt: inst.paidAt ? inst.paidAt.toISOString() : null,
      payments: activePays,
    });
    instMap.set(inst.orderId, list);
  }

  return orders.map((o) => ({
    id: o.id,
    quoteId: o.quoteId,
    userId: o.userId,
    orderCode: o.orderCode,
    companyName: o.companyName,
    ruc: o.ruc,
    contactName: o.contactName,
    email: o.email,
    phone: o.phone,
    basketQuantity: o.basketQuantity,
    totalInstallments: o.totalInstallments,
    installmentAmount: Number(o.installmentAmount),
    customizationTitle: o.customizationTitle,
    customizationDetails: o.customizationDetails,
    status: o.status,
    createdAt: o.createdAt.toISOString(),
    hasPortalAccess: Boolean(o.userId),
    installments: instMap.get(o.id) || [],
  }));
}

export async function getCorporateOrdersForAdmin(
  q?: string
): Promise<CorporateOrderItem[]> {
  await ensureCorporateOrderTables();
  const cleanQ = (q || "").trim();
  const orders = await prisma.corporateOrder.findMany({
    where: cleanQ
      ? {
          OR: [
            { companyName: { contains: cleanQ } },
            { contactName: { contains: cleanQ } },
            { email: { contains: cleanQ } },
            { orderCode: { contains: cleanQ } },
            { customizationTitle: { contains: cleanQ } },
          ],
        }
      : {},
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  return hydrateOrders(orders);
}

export async function getCorporateOrdersForUser(
  userId: string,
  email: string
): Promise<CorporateOrderItem[]> {
  await ensureCorporateOrderTables();
  const orders = await prisma.corporateOrder.findMany({
    where: {
      OR: [{ userId }, { email: email.toLowerCase() }],
    },
    orderBy: { createdAt: "desc" },
  });
  return hydrateOrders(orders);
}

export async function createCorporateOrder(params: {
  quoteId?: string | null;
  companyName: string;
  ruc?: string | null;
  contactName: string;
  email: string;
  phone: string;
  basketQuantity: number;
  totalInstallments: number;
  installmentAmount: number;
  customizationTitle: string;
  customizationDetails: string;
  createPortalAccess?: boolean;
  portalPassword?: string;
}) {
  await ensureCorporateOrderTables();
  const settings = await getSystemSettings();
  const email = params.email.trim().toLowerCase();

  let linkedUserId: string | null = null;
  const existingUser = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });

  if (existingUser) {
    linkedUserId = existingUser.id;
  } else if (params.createPortalAccess) {
    const rawPass = (params.portalPassword || "").trim();
    if (rawPass.length < 6) {
      throw new CorporateOrderError(
        "Para crear acceso al portal empresarial ingresa una contraseña de al menos 6 caracteres.",
        400
      );
    }
    const cleanCedulaBase =
      (params.ruc || "").replace(/\D/g, "").slice(0, 18) ||
      `EMP${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
    const existingCedula = await prisma.user.findUnique({
      where: { cedula: cleanCedulaBase },
      select: { id: true },
    });
    const finalCedula = existingCedula
      ? `${cleanCedulaBase.slice(0, 12)}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`
      : cleanCedulaBase;

    const passwordHash = await bcrypt.hash(rawPass, 12);
    const createdUser = await prisma.user.create({
      data: {
        name: `${params.companyName.trim()} (${params.contactName.trim()})`.slice(
          0,
          150
        ),
        email,
        phone: params.phone.trim().slice(0, 30),
        cedula: finalCedula.slice(0, 20),
        address: `Pedido Empresarial — ${params.companyName.trim()}`.slice(
          0,
          255
        ),
        passwordHash,
        role: "CLIENTE",
      },
    });
    await prisma.emailVerification.upsert({
      where: { userId: createdUser.id },
      create: { userId: createdUser.id, verifiedAt: new Date() },
      update: { verifiedAt: new Date() },
    });
    linkedUserId = createdUser.id;
  }

  const orderCode = generateCorporateOrderCode(settings.campaignYear);
  const installmentAmount = roundMoney(params.installmentAmount);

  const createdOrder = await prisma.$transaction(async (tx) => {
    const order = await tx.corporateOrder.create({
      data: {
        quoteId: params.quoteId || null,
        userId: linkedUserId,
        orderCode,
        companyName: params.companyName.trim(),
        ruc: params.ruc?.trim() || null,
        contactName: params.contactName.trim(),
        email,
        phone: params.phone.trim(),
        basketQuantity: params.basketQuantity,
        totalInstallments: params.totalInstallments,
        installmentAmount,
        customizationTitle: params.customizationTitle.trim(),
        customizationDetails: params.customizationDetails.trim(),
        status: "ACTIVA",
      },
    });

    const installmentsData = Array.from(
      { length: params.totalInstallments },
      (_, idx) => {
        const num = idx + 1;
        const monthMeta = INSTALLMENT_MONTHS[idx];
        const label = monthMeta
          ? `${monthMeta.monthName} (Cuota ${num})`
          : `Cuota ${num}`;
        const monthIndex = monthMeta ? monthMeta.monthNumber - 1 : idx % 12;
        const dueDate = new Date(
          settings.campaignYear,
          monthIndex,
          settings.dueDayOfMonth,
          23,
          59,
          59
        );
        return {
          orderId: order.id,
          installmentNumber: num,
          label,
          dueDate,
          amount: installmentAmount,
          status: "PENDIENTE",
        };
      }
    );

    await tx.corporateInstallment.createMany({ data: installmentsData });

    if (params.quoteId) {
      await tx.corporateQuote.updateMany({
        where: { id: params.quoteId },
        data: { status: "CERRADO" },
      });
    }

    return order;
  });

  const hydrated = await hydrateOrders([createdOrder]);
  return { order: hydrated[0], portalUserCreated: !existingUser && Boolean(linkedUserId) };
}

async function syncCorporateInstallment(installmentId: string) {
  const inst = await prisma.corporateInstallment.findUnique({
    where: { id: installmentId },
  });
  if (!inst) throw new CorporateOrderError("Cuota empresarial no encontrada.", 404);

  const payments = await prisma.corporateInstallmentPayment.findMany({
    where: { installmentId, voidedAt: null },
    orderBy: { paidAt: "asc" },
  });

  const totalAmount = roundMoney(Number(inst.amount));
  const paidAmount = roundMoney(
    payments.reduce((s, p) => s + Number(p.amount), 0)
  );
  const remainingAmount = roundMoney(Math.max(0, totalAmount - paidAmount));
  const isFullyPaid = paidAmount >= totalAmount - 0.009;
  const now = new Date();
  const nextStatus = isFullyPaid
    ? "PAGADO"
    : inst.dueDate < now
      ? "ATRASADO"
      : "PENDIENTE";
  const latest = payments.length > 0 ? payments[payments.length - 1] : null;

  await prisma.corporateInstallment.update({
    where: { id: installmentId },
    data: {
      status: nextStatus,
      paidAt: isFullyPaid && latest ? latest.paidAt : null,
    },
  });

  const order = await prisma.corporateOrder.findUnique({
    where: { id: inst.orderId },
  });
  if (order && order.status !== "CANCELADA") {
    const unpaidCount = await prisma.corporateInstallment.count({
      where: { orderId: order.id, status: { not: "PAGADO" } },
    });
    const nextOrderStatus = unpaidCount === 0 ? "COMPLETADA" : "ACTIVA";
    if (nextOrderStatus !== order.status) {
      await prisma.corporateOrder.update({
        where: { id: order.id },
        data: { status: nextOrderStatus },
      });
    }
  }

  return { paidAmount, remainingAmount, isFullyPaid, nextStatus };
}

export async function recordCorporatePayment(params: {
  orderId: string;
  installmentId: string;
  amount?: number;
  paymentMethod: string;
  referenceNumber: string;
  notes?: string | null;
  recordedBy: string;
}) {
  await ensureCorporateOrderTables();
  const order = await prisma.corporateOrder.findUnique({
    where: { id: params.orderId },
  });
  if (!order) throw new CorporateOrderError("Pedido empresarial no encontrado.", 404);

  const inst = await prisma.corporateInstallment.findUnique({
    where: { id: params.installmentId },
  });
  if (!inst || inst.orderId !== order.id) {
    throw new CorporateOrderError("Cuota empresarial no encontrada.", 404);
  }

  const activePayments = await prisma.corporateInstallmentPayment.findMany({
    where: { installmentId: inst.id, voidedAt: null },
  });
  const totalAmount = roundMoney(Number(inst.amount));
  const alreadyPaid = roundMoney(
    activePayments.reduce((s, p) => s + Number(p.amount), 0)
  );
  const remaining = roundMoney(Math.max(0, totalAmount - alreadyPaid));

  if (remaining <= 0.009) {
    throw new CorporateOrderError("Esta cuota empresarial ya está pagada.", 409);
  }

  const payAmount =
    params.amount !== undefined ? roundMoney(params.amount) : remaining;
  if (!Number.isFinite(payAmount) || payAmount < 0.01) {
    throw new CorporateOrderError("El monto debe ser mayor a $0.00.", 400);
  }
  if (payAmount > remaining + 0.009) {
    throw new CorporateOrderError(
      `El monto ($${payAmount.toFixed(2)}) supera el saldo pendiente ($${remaining.toFixed(2)}).`,
      400
    );
  }

  const settings = await getSystemSettings();
  const receiptCode = generateReceiptCode(settings.campaignYear);
  const payment = await prisma.corporateInstallmentPayment.create({
    data: {
      installmentId: inst.id,
      amount: payAmount,
      paymentMethod: params.paymentMethod.trim(),
      referenceNumber: params.referenceNumber.trim(),
      receiptCode,
      notes: params.notes?.trim() ? params.notes.trim().slice(0, 500) : null,
      paidAt: new Date(),
      recordedBy: params.recordedBy,
    },
  });

  const sync = await syncCorporateInstallment(inst.id);
  return { order, installment: inst, payment, ...sync };
}

export async function editCorporatePayment(params: {
  orderId: string;
  installmentId: string;
  paymentId: string;
  amount: number;
  paymentMethod: string;
  referenceNumber: string;
  notes?: string | null;
}) {
  await ensureCorporateOrderTables();
  const order = await prisma.corporateOrder.findUnique({
    where: { id: params.orderId },
  });
  const inst = await prisma.corporateInstallment.findUnique({
    where: { id: params.installmentId },
  });
  if (!order || !inst || inst.orderId !== order.id) {
    throw new CorporateOrderError("Cuota empresarial no encontrada.", 404);
  }

  const activePayments = await prisma.corporateInstallmentPayment.findMany({
    where: { installmentId: inst.id, voidedAt: null },
  });
  const target = activePayments.find((p) => p.id === params.paymentId);
  if (!target) {
    throw new CorporateOrderError("Pago empresarial no encontrado.", 404);
  }

  const newAmount = roundMoney(params.amount);
  const otherPaid = roundMoney(
    activePayments
      .filter((p) => p.id !== target.id)
      .reduce((s, p) => s + Number(p.amount), 0)
  );
  const maxAllowed = roundMoney(Math.max(0, Number(inst.amount) - otherPaid));
  if (!Number.isFinite(newAmount) || newAmount < 0.01 || newAmount > maxAllowed + 0.009) {
    throw new CorporateOrderError(
      `Monto inválido. Máximo permitido: $${maxAllowed.toFixed(2)}.`,
      400
    );
  }

  const updated = await prisma.corporateInstallmentPayment.update({
    where: { id: target.id },
    data: {
      amount: newAmount,
      paymentMethod: params.paymentMethod.trim(),
      referenceNumber: params.referenceNumber.trim(),
      notes: params.notes?.trim() ? params.notes.trim().slice(0, 500) : null,
    },
  });

  const sync = await syncCorporateInstallment(inst.id);
  return { order, installment: inst, payment: updated, ...sync };
}

export async function undoCorporatePayment(params: {
  orderId: string;
  installmentId: string;
  paymentId: string;
  reason?: string | null;
}) {
  await ensureCorporateOrderTables();
  const order = await prisma.corporateOrder.findUnique({
    where: { id: params.orderId },
  });
  const inst = await prisma.corporateInstallment.findUnique({
    where: { id: params.installmentId },
  });
  if (!order || !inst || inst.orderId !== order.id) {
    throw new CorporateOrderError("Cuota empresarial no encontrada.", 404);
  }

  const target = await prisma.corporateInstallmentPayment.findFirst({
    where: { id: params.paymentId, installmentId: inst.id, voidedAt: null },
  });
  if (!target) {
    throw new CorporateOrderError("Pago empresarial no encontrado.", 404);
  }

  const voidReason = params.reason?.trim()
    ? params.reason.trim().slice(0, 300)
    : "Anulado por administración";

  await prisma.corporateInstallmentPayment.update({
    where: { id: target.id },
    data: {
      voidedAt: new Date(),
      voidReason,
    },
  });

  const sync = await syncCorporateInstallment(inst.id);
  return { order, installment: inst, voidedPayment: target, voidReason, ...sync };
}
