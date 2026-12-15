import { prisma } from "@/lib/prisma";

export interface DisabledUserInfo {
  userId: string;
  reason: string | null;
  disabledBy: string | null;
  disabledAt: Date;
}

let tableEnsured = false;

/**
 * Ensures the `disabled_users` table exists even when deployments run without `prisma migrate deploy`.
 */
export async function ensureDisabledUsersTable(): Promise<void> {
  if (tableEnsured) return;
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS \`disabled_users\` (
      \`userId\` VARCHAR(191) NOT NULL,
      \`reason\` VARCHAR(500) NULL,
      \`disabledBy\` VARCHAR(191) NULL,
      \`disabledAt\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      \`createdAt\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      \`updatedAt\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
      PRIMARY KEY (\`userId\`)
    ) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
  `);
  tableEnsured = true;
}

export async function getDisabledUsersMap(): Promise<Map<string, DisabledUserInfo>> {
  await ensureDisabledUsersTable();
  const rows = await prisma.disabledUser.findMany({
    select: {
      userId: true,
      reason: true,
      disabledBy: true,
      disabledAt: true,
    },
  });
  return new Map(rows.map((row) => [row.userId, row]));
}

export async function isUserDisabled(userId: string): Promise<DisabledUserInfo | null> {
  await ensureDisabledUsersTable();
  const record = await prisma.disabledUser.findUnique({
    where: { userId },
    select: {
      userId: true,
      reason: true,
      disabledBy: true,
      disabledAt: true,
    },
  });
  return record;
}

export async function disableUserAccount(params: {
  userId: string;
  reason?: string | null;
  disabledBy?: string | null;
}): Promise<DisabledUserInfo> {
  await ensureDisabledUsersTable();
  const cleanReason = params.reason?.trim() ? params.reason.trim().slice(0, 500) : null;
  const disabledBy = params.disabledBy || null;
  const now = new Date();

  const [record] = await prisma.$transaction([
    prisma.disabledUser.upsert({
      where: { userId: params.userId },
      create: {
        userId: params.userId,
        reason: cleanReason,
        disabledBy,
        disabledAt: now,
      },
      update: {
        reason: cleanReason,
        disabledBy,
        disabledAt: now,
      },
      select: {
        userId: true,
        reason: true,
        disabledBy: true,
        disabledAt: true,
      },
    }),
    prisma.subscription.updateMany({
      where: {
        userId: params.userId,
        status: "ACTIVA",
      },
      data: {
        status: "CANCELADA",
      },
    }),
  ]);

  return record;
}

export async function enableUserAccount(userId: string): Promise<void> {
  await ensureDisabledUsersTable();
  await prisma.$transaction([
    prisma.disabledUser.deleteMany({
      where: { userId },
    }),
    prisma.subscription.updateMany({
      where: {
        userId,
        status: "CANCELADA",
      },
      data: {
        status: "ACTIVA",
      },
    }),
  ]);
}
