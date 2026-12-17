import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  BANK_ACCOUNTS,
  BankAccountInfo,
  DEFAULT_SITE_CONFIG,
  SiteConfigData,
  normalizeWhatsappUrl,
} from "@/lib/constants";

let siteConfigEnsured = false;

export async function ensureSiteConfigTable(): Promise<void> {
  if (siteConfigEnsured) return;
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS \`site_configs\` (
      \`id\` INTEGER NOT NULL DEFAULT 1,
      \`phone\` VARCHAR(30) NOT NULL,
      \`email\` VARCHAR(191) NOT NULL,
      \`responsibleName\` VARCHAR(150) NOT NULL,
      \`bankAccountsJson\` JSON NOT NULL,
      \`updatedAt\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
      PRIMARY KEY (\`id\`)
    ) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
  `);
  siteConfigEnsured = true;
}

function parseBankAccounts(raw: unknown): BankAccountInfo[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    return BANK_ACCOUNTS;
  }
  const clean: BankAccountInfo[] = [];
  for (const item of raw) {
    if (
      item &&
      typeof item === "object" &&
      typeof (item as BankAccountInfo).bank === "string" &&
      typeof (item as BankAccountInfo).accountNumber === "string"
    ) {
      const b = item as Partial<BankAccountInfo>;
      if (b.bank?.trim() && b.accountNumber?.trim()) {
        clean.push({
          bank: b.bank.trim(),
          accountType: (b.accountType || "Cuenta de Ahorros").trim(),
          accountNumber: b.accountNumber.trim(),
          holder: (b.holder || DEFAULT_SITE_CONFIG.responsibleName).trim(),
        });
      }
    }
  }
  return clean.length > 0 ? clean : BANK_ACCOUNTS;
}

export async function getSiteConfig(): Promise<SiteConfigData> {
  try {
    await ensureSiteConfigTable();
    const row = await prisma.siteConfig.findUnique({ where: { id: 1 } });
    if (!row) {
      return DEFAULT_SITE_CONFIG;
    }
    const phone = row.phone.trim() || DEFAULT_SITE_CONFIG.phone;
    return {
      phone,
      whatsappUrl: normalizeWhatsappUrl(phone),
      email: row.email.trim() || DEFAULT_SITE_CONFIG.email,
      responsibleName:
        row.responsibleName.trim() || DEFAULT_SITE_CONFIG.responsibleName,
      bankAccounts: parseBankAccounts(row.bankAccountsJson),
    };
  } catch (err) {
    console.warn("getSiteConfig fallback to defaults:", err);
    return DEFAULT_SITE_CONFIG;
  }
}

export async function updateSiteConfig(input: {
  phone: string;
  email: string;
  responsibleName: string;
  bankAccounts: BankAccountInfo[];
}): Promise<SiteConfigData> {
  await ensureSiteConfigTable();
  const phone = input.phone.trim();
  const email = input.email.trim();
  const responsibleName = input.responsibleName.trim();
  const bankAccounts = parseBankAccounts(input.bankAccounts);

  await prisma.siteConfig.upsert({
    where: { id: 1 },
    create: {
      id: 1,
      phone,
      email,
      responsibleName,
      bankAccountsJson: bankAccounts as unknown as Prisma.InputJsonValue,
    },
    update: {
      phone,
      email,
      responsibleName,
      bankAccountsJson: bankAccounts as unknown as Prisma.InputJsonValue,
    },
  });

  return {
    phone,
    whatsappUrl: normalizeWhatsappUrl(phone),
    email,
    responsibleName,
    bankAccounts,
  };
}
