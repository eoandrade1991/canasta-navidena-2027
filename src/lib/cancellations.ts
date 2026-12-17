import { prisma } from "@/lib/prisma";

export interface PendingCancellationInfo {
  id: string;
  subscriptionId: string;
  reason: string | null;
  createdAt: string;
}

export interface AdminCancellationItem {
  id: string;
  subscriptionId: string;
  userId: string;
  reason: string | null;
  status: string;
  adminNotes: string | null;
  resolvedAt: string | null;
  createdAt: string;
  user: {
    name: string;
    email: string;
    cedula: string;
    phone: string;
  };
  subscription: {
    contractCode: string;
    comboName: string;
    status: string;
    paidInstallments: number;
    totalMonths: number;
  };
}

export class CancellationActionError extends Error {
  statusCode: number;
  constructor(message: string, statusCode: number) {
    super(message);
    this.statusCode = statusCode;
  }
}

let cancellationsTableEnsured = false;

export async function ensureCancellationRequestsTable(): Promise<void> {
  if (cancellationsTableEnsured) return;
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS \`cancellation_requests\` (
      \`id\` VARCHAR(191) NOT NULL,
      \`subscriptionId\` VARCHAR(191) NOT NULL,
      \`userId\` VARCHAR(191) NOT NULL,
      \`reason\` VARCHAR(500) NULL,
      \`status\` VARCHAR(30) NOT NULL DEFAULT 'PENDIENTE',
      \`adminNotes\` VARCHAR(500) NULL,
      \`resolvedBy\` VARCHAR(191) NULL,
      \`resolvedAt\` DATETIME(3) NULL,
      \`createdAt\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      \`updatedAt\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
      INDEX \`cancellation_requests_subscriptionId_status_idx\`(\`subscriptionId\`, \`status\`),
      INDEX \`cancellation_requests_status_createdAt_idx\`(\`status\`, \`createdAt\`),
      PRIMARY KEY (\`id\`)
    ) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
  `);
  cancellationsTableEnsured = true;
}

export async function getPendingCancellationMapBySubscriptionIds(
  subscriptionIds: string[]
): Promise<Map<string, PendingCancellationInfo>> {
  await ensureCancellationRequestsTable();
  const map = new Map<string, PendingCancellationInfo>();
  if (subscriptionIds.length === 0) return map;

  const rows = await prisma.cancellationRequest.findMany({
    where: {
      subscriptionId: { in: subscriptionIds },
      status: "PENDIENTE",
    },
    orderBy: { createdAt: "desc" },
  });

  for (const r of rows) {
    if (!map.has(r.subscriptionId)) {
      map.set(r.subscriptionId, {
        id: r.id,
        subscriptionId: r.subscriptionId,
        reason: r.reason,
        createdAt: r.createdAt.toISOString(),
      });
    }
  }
  return map;
}

export async function createCancellationRequest(params: {
  subscriptionId: string;
  userId: string;
  reason?: string | null;
}) {
  await ensureCancellationRequestsTable();

  const subscription = await prisma.subscription.findUnique({
    where: { id: params.subscriptionId },
    include: { user: true, combo: true },
  });

  if (!subscription) {
    throw new CancellationActionError("Suscripción no encontrada.", 404);
  }
  if (subscription.userId !== params.userId) {
    throw new CancellationActionError("Acceso denegado.", 403);
  }
  if (subscription.status === "CANCELADA") {
    throw new CancellationActionError("Este pedido ya está cancelado.", 400);
  }
  if (subscription.status === "COMPLETADA") {
    throw new CancellationActionError(
      "Este pedido ya completó todas sus cuotas.",
      400
    );
  }

  const existing = await prisma.cancellationRequest.findFirst({
    where: {
      subscriptionId: subscription.id,
      status: "PENDIENTE",
    },
  });
  if (existing) {
    throw new CancellationActionError(
      "Ya existe una solicitud de cancelación pendiente para esta canasta.",
      409
    );
  }

  const cleanReason = params.reason?.trim()
    ? params.reason.trim().slice(0, 500)
    : null;

  const created = await prisma.cancellationRequest.create({
    data: {
      subscriptionId: subscription.id,
      userId: params.userId,
      reason: cleanReason,
      status: "PENDIENTE",
    },
  });

  return { request: created, subscription };
}

export async function getCancellationRequestsForAdmin(): Promise<
  AdminCancellationItem[]
> {
  await ensureCancellationRequestsTable();

  const rows = await prisma.cancellationRequest.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  if (rows.length === 0) return [];

  const userIds = Array.from(new Set(rows.map((r) => r.userId)));
  const subIds = Array.from(new Set(rows.map((r) => r.subscriptionId)));

  const [users, subs] = await Promise.all([
    prisma.user.findMany({
      where: { id: { in: userIds } },
      select: { id: true, name: true, email: true, cedula: true, phone: true },
    }),
    prisma.subscription.findMany({
      where: { id: { in: subIds } },
      include: {
        combo: { select: { name: true, totalMonths: true } },
        installments: { where: { status: "PAGADO" }, select: { id: true } },
      },
    }),
  ]);

  const userMap = new Map(users.map((u) => [u.id, u]));
  const subMap = new Map(subs.map((s) => [s.id, s]));

  return rows.map((r) => {
    const u = userMap.get(r.userId);
    const s = subMap.get(r.subscriptionId);
    return {
      id: r.id,
      subscriptionId: r.subscriptionId,
      userId: r.userId,
      reason: r.reason,
      status: r.status,
      adminNotes: r.adminNotes,
      resolvedAt: r.resolvedAt ? r.resolvedAt.toISOString() : null,
      createdAt: r.createdAt.toISOString(),
      user: {
        name: u?.name || "Usuario",
        email: u?.email || "",
        cedula: u?.cedula || "",
        phone: u?.phone || "",
      },
      subscription: {
        contractCode: s?.contractCode || "—",
        comboName: s?.combo.name || "Canasta",
        status: s?.status || "ACTIVA",
        paidInstallments: s?.installments.length || 0,
        totalMonths: s?.combo.totalMonths || 11,
      },
    };
  });
}

export async function resolveCancellationRequest(params: {
  requestId: string;
  decision: "approve" | "reject";
  adminNotes?: string | null;
  adminUserId: string;
}) {
  await ensureCancellationRequestsTable();

  const reqRecord = await prisma.cancellationRequest.findUnique({
    where: { id: params.requestId },
  });
  if (!reqRecord) {
    throw new CancellationActionError("Solicitud no encontrada.", 404);
  }
  if (reqRecord.status !== "PENDIENTE") {
    throw new CancellationActionError(
      "Esta solicitud ya fue atendida anteriormente.",
      409
    );
  }

  const subscription = await prisma.subscription.findUnique({
    where: { id: reqRecord.subscriptionId },
    include: { user: true, combo: true },
  });
  if (!subscription) {
    throw new CancellationActionError("Suscripción asociada no encontrada.", 404);
  }

  const nextStatus = params.decision === "approve" ? "APROBADA" : "RECHAZADA";
  const adminNotes = params.adminNotes?.trim()
    ? params.adminNotes.trim().slice(0, 500)
    : null;
  const now = new Date();

  if (params.decision === "approve") {
    await prisma.$transaction([
      prisma.cancellationRequest.update({
        where: { id: reqRecord.id },
        data: {
          status: nextStatus,
          adminNotes,
          resolvedBy: params.adminUserId,
          resolvedAt: now,
        },
      }),
      prisma.subscription.update({
        where: { id: subscription.id },
        data: { status: "CANCELADA" },
      }),
    ]);
  } else {
    await prisma.cancellationRequest.update({
      where: { id: reqRecord.id },
      data: {
        status: nextStatus,
        adminNotes,
        resolvedBy: params.adminUserId,
        resolvedAt: now,
      },
    });
  }

  return {
    request: { ...reqRecord, status: nextStatus, adminNotes, resolvedAt: now },
    subscription,
  };
}
