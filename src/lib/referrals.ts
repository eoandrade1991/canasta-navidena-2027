import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { getDisabledUsersMap, isUserDisabled } from "@/lib/disabled-users";

export const REQUIRED_REFERRAL_INSTALLMENTS = 6;

const REFERRAL_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export type ReferralStatus =
  | "EN_PROGRESO"
  | "GANADO"
  | "ENTREGADO"
  | "REFERENTE_INHABILITADO"
  | "REFERIDO_INHABILITADO";

export interface ClientReferralItem {
  id: string;
  referredName: string;
  comboName: string;
  contractCode: string;
  paidInstallments: number;
  requiredInstallments: number;
  status: ReferralStatus;
  rewardItem: string;
  rewardDeliveredAt: string | null;
  createdAt: string;
}

export interface ClientReferralSummary {
  eligible: boolean;
  code: string | null;
  totalReferrals: number;
  earnedChickens: number;
  pendingChickens: number;
  deliveredChickens: number;
  referrals: ClientReferralItem[];
}

export interface AdminReferralItem {
  id: string;
  codeUsed: string;
  rewardItem: string;
  rewardDeliveredAt: string | null;
  createdAt: string;
  paidInstallments: number;
  requiredInstallments: number;
  status: ReferralStatus;
  referrer: {
    id: string;
    name: string;
    email: string;
    cedula: string;
    phone: string;
    disabled: boolean;
  };
  referred: {
    id: string;
    name: string;
    email: string;
    cedula: string;
    phone: string;
    disabled: boolean;
  };
  firstSubscription: {
    id: string;
    contractCode: string;
    comboName: string;
    status: string;
  } | null;
}

export interface AdminReferralsData {
  summary: {
    totalReferrals: number;
    inProgressCount: number;
    earnedPendingDelivery: number;
    deliveredCount: number;
  };
  referrals: AdminReferralItem[];
}

let referralTablesEnsured = false;

/**
 * Ensures `referral_codes` and `referrals` exist even when deployments run without `prisma migrate deploy`.
 */
export async function ensureReferralTables(): Promise<void> {
  if (referralTablesEnsured) return;

  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS \`referral_codes\` (
      \`userId\` VARCHAR(191) NOT NULL,
      \`code\` VARCHAR(32) NOT NULL,
      \`createdAt\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      UNIQUE INDEX \`referral_codes_code_key\`(\`code\`),
      PRIMARY KEY (\`userId\`)
    ) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
  `);

  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS \`referrals\` (
      \`id\` VARCHAR(191) NOT NULL,
      \`referrerUserId\` VARCHAR(191) NOT NULL,
      \`referredUserId\` VARCHAR(191) NOT NULL,
      \`firstSubscriptionId\` VARCHAR(191) NOT NULL,
      \`codeUsed\` VARCHAR(32) NOT NULL,
      \`rewardItem\` VARCHAR(120) NOT NULL DEFAULT '1 Pollo navideño',
      \`rewardDeliveredAt\` DATETIME(3) NULL,
      \`deliveredBy\` VARCHAR(191) NULL,
      \`createdAt\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      \`updatedAt\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
      UNIQUE INDEX \`referrals_referredUserId_key\`(\`referredUserId\`),
      UNIQUE INDEX \`referrals_firstSubscriptionId_key\`(\`firstSubscriptionId\`),
      INDEX \`referrals_referrerUserId_idx\`(\`referrerUserId\`),
      PRIMARY KEY (\`id\`)
    ) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
  `);

  referralTablesEnsured = true;
}

export function generateReferralCodeString(): string {
  const bytes = crypto.randomBytes(6);
  let suffix = "";
  for (let i = 0; i < 6; i++) {
    suffix += REFERRAL_ALPHABET[bytes[i] % REFERRAL_ALPHABET.length];
  }
  return `REF-${suffix}`;
}

async function isReferrerEligible(userId: string): Promise<boolean> {
  const disabled = await isUserDisabled(userId);
  if (disabled) return false;

  const activeSubCount = await prisma.subscription.count({
    where: {
      userId,
      status: { in: ["ACTIVA", "COMPLETADA"] },
    },
  });

  return activeSubCount > 0;
}

export async function getOrCreateReferralCode(
  userId: string
): Promise<{ eligible: boolean; code: string | null }> {
  await ensureReferralTables();

  const eligible = await isReferrerEligible(userId);
  if (!eligible) {
    return { eligible: false, code: null };
  }

  const existing = await prisma.referralCode.findUnique({
    where: { userId },
    select: { code: true },
  });
  if (existing) {
    return { eligible: true, code: existing.code };
  }

  for (let attempt = 0; attempt < 5; attempt++) {
    const candidate = generateReferralCodeString();
    try {
      const created = await prisma.referralCode.create({
        data: { userId, code: candidate },
        select: { code: true },
      });
      return { eligible: true, code: created.code };
    } catch {
      const raceExisting = await prisma.referralCode.findUnique({
        where: { userId },
        select: { code: true },
      });
      if (raceExisting) {
        return { eligible: true, code: raceExisting.code };
      }
    }
  }

  throw new Error("No se pudo generar un código de referido único.");
}

export async function validateReferralCode(
  rawCode: string,
  candidate?: { email?: string; cedula?: string; userId?: string }
): Promise<
  | { valid: true; referrerUserId: string; referrerName: string; code: string }
  | { valid: false; error: string }
> {
  await ensureReferralTables();
  const normalized = rawCode.trim().toUpperCase();
  if (!normalized) {
    return { valid: false, error: "Ingresa un código de referido válido." };
  }

  const record = await prisma.referralCode.findUnique({
    where: { code: normalized },
    select: { userId: true, code: true },
  });

  if (!record) {
    return { valid: false, error: "El código de referido ingresado no existe." };
  }

  const referrer = await prisma.user.findUnique({
    where: { id: record.userId },
    select: { id: true, name: true, email: true, cedula: true, role: true },
  });

  if (!referrer) {
    return { valid: false, error: "Este código de referido no está activo." };
  }

  const eligible = await isReferrerEligible(referrer.id);
  if (!eligible) {
    return { valid: false, error: "Este código de referido no está activo." };
  }

  const candidateEmail = candidate?.email?.trim().toLowerCase();
  const candidateCedula = candidate?.cedula?.trim();
  if (
    (candidate?.userId && candidate.userId === referrer.id) ||
    (candidateEmail && candidateEmail === referrer.email.toLowerCase()) ||
    (candidateCedula && candidateCedula === referrer.cedula.trim())
  ) {
    return { valid: false, error: "No puedes usar tu propio código de referido." };
  }

  return {
    valid: true,
    referrerUserId: referrer.id,
    referrerName: referrer.name,
    code: record.code,
  };
}

export async function registerReferral(params: {
  referrerUserId: string;
  referredUserId: string;
  firstSubscriptionId: string;
  codeUsed: string;
}): Promise<void> {
  await ensureReferralTables();

  const existing = await prisma.referral.findUnique({
    where: { referredUserId: params.referredUserId },
    select: { id: true },
  });
  if (existing) {
    throw new Error("Este usuario ya utilizó un código de referido anteriormente.");
  }

  await prisma.referral.create({
    data: {
      referrerUserId: params.referrerUserId,
      referredUserId: params.referredUserId,
      firstSubscriptionId: params.firstSubscriptionId,
      codeUsed: params.codeUsed.trim().toUpperCase(),
    },
  });
}

export function computeReferralStatus(params: {
  paidInstallments: number;
  referrerActive: boolean;
  referredDisabled: boolean;
  rewardDeliveredAt: Date | null;
}): ReferralStatus {
  if (params.rewardDeliveredAt) {
    return "ENTREGADO";
  }
  if (
    params.paidInstallments >= REQUIRED_REFERRAL_INSTALLMENTS &&
    params.referrerActive
  ) {
    return "GANADO";
  }
  if (
    params.paidInstallments >= REQUIRED_REFERRAL_INSTALLMENTS &&
    !params.referrerActive
  ) {
    return "REFERENTE_INHABILITADO";
  }
  if (params.referredDisabled) {
    return "REFERIDO_INHABILITADO";
  }
  return "EN_PROGRESO";
}

export async function getClientReferralSummary(
  userId: string
): Promise<ClientReferralSummary> {
  await ensureReferralTables();

  const [{ eligible, code }, disabledMap, rawReferrals] = await Promise.all([
    getOrCreateReferralCode(userId),
    getDisabledUsersMap(),
    prisma.referral.findMany({
      where: { referrerUserId: userId },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  if (rawReferrals.length === 0) {
    return {
      eligible,
      code,
      totalReferrals: 0,
      earnedChickens: 0,
      pendingChickens: 0,
      deliveredChickens: 0,
      referrals: [],
    };
  }

  const referredIds = rawReferrals.map((r) => r.referredUserId);
  const subIds = rawReferrals.map((r) => r.firstSubscriptionId);

  const [referredUsers, subscriptions] = await Promise.all([
    prisma.user.findMany({
      where: { id: { in: referredIds } },
      select: { id: true, name: true },
    }),
    prisma.subscription.findMany({
      where: { id: { in: subIds } },
      select: {
        id: true,
        contractCode: true,
        combo: { select: { name: true } },
        installments: {
          where: { status: "PAGADO" },
          select: { id: true },
        },
      },
    }),
  ]);

  const userMap = new Map(referredUsers.map((u) => [u.id, u]));
  const subMap = new Map(subscriptions.map((s) => [s.id, s]));

  let earnedChickens = 0;
  let pendingChickens = 0;
  let deliveredChickens = 0;

  const referrals: ClientReferralItem[] = rawReferrals.map((r) => {
    const referredUser = userMap.get(r.referredUserId);
    const sub = subMap.get(r.firstSubscriptionId);
    const paidInstallments = sub ? sub.installments.length : 0;
    const status = computeReferralStatus({
      paidInstallments,
      referrerActive: eligible,
      referredDisabled: disabledMap.has(r.referredUserId),
      rewardDeliveredAt: r.rewardDeliveredAt,
    });

    if (status === "GANADO") {
      earnedChickens += 1;
      pendingChickens += 1;
    } else if (status === "ENTREGADO") {
      earnedChickens += 1;
      deliveredChickens += 1;
    }

    return {
      id: r.id,
      referredName: referredUser?.name || "Cliente referido",
      comboName: sub?.combo.name || "Canasta Navideña",
      contractCode: sub?.contractCode || "—",
      paidInstallments,
      requiredInstallments: REQUIRED_REFERRAL_INSTALLMENTS,
      status,
      rewardItem: r.rewardItem,
      rewardDeliveredAt: r.rewardDeliveredAt
        ? r.rewardDeliveredAt.toISOString()
        : null,
      createdAt: r.createdAt.toISOString(),
    };
  });

  return {
    eligible,
    code,
    totalReferrals: referrals.length,
    earnedChickens,
    pendingChickens,
    deliveredChickens,
    referrals,
  };
}

export async function getAdminReferralsData(
  q?: string
): Promise<AdminReferralsData> {
  await ensureReferralTables();

  const [rawReferrals, disabledMap] = await Promise.all([
    prisma.referral.findMany({ orderBy: { createdAt: "desc" } }),
    getDisabledUsersMap(),
  ]);

  if (rawReferrals.length === 0) {
    return {
      summary: {
        totalReferrals: 0,
        inProgressCount: 0,
        earnedPendingDelivery: 0,
        deliveredCount: 0,
      },
      referrals: [],
    };
  }

  const referrerIds = Array.from(new Set(rawReferrals.map((r) => r.referrerUserId)));
  const allUserIds = Array.from(
    new Set([
      ...referrerIds,
      ...rawReferrals.map((r) => r.referredUserId),
    ])
  );
  const subIds = rawReferrals.map((r) => r.firstSubscriptionId);

  const [users, referrerActiveSubs, subs] = await Promise.all([
    prisma.user.findMany({
      where: { id: { in: allUserIds } },
      select: { id: true, name: true, email: true, cedula: true, phone: true },
    }),
    prisma.subscription.findMany({
      where: {
        userId: { in: referrerIds },
        status: { in: ["ACTIVA", "COMPLETADA"] },
      },
      select: { userId: true },
    }),
    prisma.subscription.findMany({
      where: { id: { in: subIds } },
      select: {
        id: true,
        contractCode: true,
        status: true,
        combo: { select: { name: true } },
        installments: {
          where: { status: "PAGADO" },
          select: { id: true },
        },
      },
    }),
  ]);

  const userMap = new Map(users.map((u) => [u.id, u]));
  const subMap = new Map(subs.map((s) => [s.id, s]));
  const activeReferrerIds = new Set(referrerActiveSubs.map((s) => s.userId));

  let inProgressCount = 0;
  let earnedPendingDelivery = 0;
  let deliveredCount = 0;

  const allItems: AdminReferralItem[] = rawReferrals.map((r) => {
    const referrerUser = userMap.get(r.referrerUserId);
    const referredUser = userMap.get(r.referredUserId);
    const sub = subMap.get(r.firstSubscriptionId);
    const paidInstallments = sub ? sub.installments.length : 0;

    const referrerDisabled = disabledMap.has(r.referrerUserId);
    const referredDisabled = disabledMap.has(r.referredUserId);
    const referrerActive = !referrerDisabled && activeReferrerIds.has(r.referrerUserId);

    const status = computeReferralStatus({
      paidInstallments,
      referrerActive,
      referredDisabled,
      rewardDeliveredAt: r.rewardDeliveredAt,
    });

    if (status === "EN_PROGRESO") inProgressCount += 1;
    if (status === "GANADO") earnedPendingDelivery += 1;
    if (status === "ENTREGADO") deliveredCount += 1;

    return {
      id: r.id,
      codeUsed: r.codeUsed,
      rewardItem: r.rewardItem,
      rewardDeliveredAt: r.rewardDeliveredAt
        ? r.rewardDeliveredAt.toISOString()
        : null,
      createdAt: r.createdAt.toISOString(),
      paidInstallments,
      requiredInstallments: REQUIRED_REFERRAL_INSTALLMENTS,
      status,
      referrer: {
        id: r.referrerUserId,
        name: referrerUser?.name || "Usuario no encontrado",
        email: referrerUser?.email || "",
        cedula: referrerUser?.cedula || "",
        phone: referrerUser?.phone || "",
        disabled: referrerDisabled,
      },
      referred: {
        id: r.referredUserId,
        name: referredUser?.name || "Usuario no encontrado",
        email: referredUser?.email || "",
        cedula: referredUser?.cedula || "",
        phone: referredUser?.phone || "",
        disabled: referredDisabled,
      },
      firstSubscription: sub
        ? {
            id: sub.id,
            contractCode: sub.contractCode,
            comboName: sub.combo.name,
            status: sub.status,
          }
        : null,
    };
  });

  const cleanQ = (q || "").trim().toLowerCase();
  const filtered = cleanQ
    ? allItems.filter(
        (item) =>
          item.codeUsed.toLowerCase().includes(cleanQ) ||
          item.referrer.name.toLowerCase().includes(cleanQ) ||
          item.referrer.cedula.toLowerCase().includes(cleanQ) ||
          item.referrer.email.toLowerCase().includes(cleanQ) ||
          item.referred.name.toLowerCase().includes(cleanQ) ||
          item.referred.cedula.toLowerCase().includes(cleanQ) ||
          item.referred.email.toLowerCase().includes(cleanQ)
      )
    : allItems;

  return {
    summary: {
      totalReferrals: allItems.length,
      inProgressCount,
      earnedPendingDelivery,
      deliveredCount,
    },
    referrals: filtered,
  };
}

export class ReferralActionError extends Error {
  statusCode: number;
  constructor(message: string, statusCode: number) {
    super(message);
    this.statusCode = statusCode;
  }
}

export async function setReferralRewardDelivery(params: {
  referralId: string;
  delivered: boolean;
  adminUserId: string;
}): Promise<{ rewardDeliveredAt: Date | null }> {
  await ensureReferralTables();

  const referral = await prisma.referral.findUnique({
    where: { id: params.referralId },
  });
  if (!referral) {
    throw new ReferralActionError("Registro de referido no encontrado.", 404);
  }

  if (params.delivered) {
    const [paidInstallments, referrerActive] = await Promise.all([
      prisma.installment.count({
        where: {
          subscriptionId: referral.firstSubscriptionId,
          status: "PAGADO",
        },
      }),
      isReferrerEligible(referral.referrerUserId),
    ]);

    if (paidInstallments < REQUIRED_REFERRAL_INSTALLMENTS) {
      throw new ReferralActionError(
        `El referido aún tiene ${paidInstallments}/${REQUIRED_REFERRAL_INSTALLMENTS} cuotas pagadas.`,
        400
      );
    }

    if (!referrerActive) {
      throw new ReferralActionError(
        "El cliente referente está inhabilitado o no tiene una canasta activa/completada.",
        400
      );
    }
  }

  const rewardDeliveredAt = params.delivered ? new Date() : null;
  const deliveredBy = params.delivered ? params.adminUserId : null;

  await prisma.referral.update({
    where: { id: params.referralId },
    data: {
      rewardDeliveredAt,
      deliveredBy,
    },
  });

  return { rewardDeliveredAt };
}
