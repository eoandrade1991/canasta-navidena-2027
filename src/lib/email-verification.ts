import { prisma } from "@/lib/prisma";

let tableEnsured = false;
let ensurePromise: Promise<void> | null = null;

/**
 * Ensures the `email_verifications` table exists in MySQL/MariaDB so deployments
 * without manual `prisma migrate deploy` never fail on verification queries.
 */
export async function ensureEmailVerificationTable(): Promise<void> {
  if (tableEnsured) return;
  if (!ensurePromise) {
    ensurePromise = (async () => {
      try {
        await prisma.$executeRawUnsafe(`
          CREATE TABLE IF NOT EXISTS \`email_verifications\` (
            \`userId\` VARCHAR(191) NOT NULL,
            \`verifiedAt\` DATETIME(3) NULL,
            \`createdAt\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
            \`updatedAt\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
            PRIMARY KEY (\`userId\`)
          ) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
        `);
        tableEnsured = true;
      } finally {
        ensurePromise = null;
      }
    })();
  }
  await ensurePromise;
}

export async function createPendingVerification(userId: string): Promise<void> {
  await ensureEmailVerificationTable();
  await prisma.emailVerification.upsert({
    where: { userId },
    update: { verifiedAt: null },
    create: { userId, verifiedAt: null },
  });
}

export async function markEmailVerified(userId: string): Promise<void> {
  await ensureEmailVerificationTable();
  const now = new Date();
  await prisma.emailVerification.upsert({
    where: { userId },
    update: { verifiedAt: now },
    create: { userId, verifiedAt: now },
  });
}

export async function isUserPendingVerification(
  userId: string,
  role: "CLIENTE" | "ADMIN"
): Promise<boolean> {
  if (role === "ADMIN") {
    return false;
  }
  await ensureEmailVerificationTable();
  const row = await prisma.emailVerification.findUnique({
    where: { userId },
    select: { verifiedAt: true },
  });
  return Boolean(row && row.verifiedAt === null);
}
