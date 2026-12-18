import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export type AuditAction =
  | "USER_REGISTER"
  | "SUBSCRIPTION_CREATE"
  | "PAYMENT_RECORD"
  | "PAYMENT_PARTIAL"
  | "PAYMENT_EDIT"
  | "PAYMENT_UNDO"
  | "CANCEL_REQUEST_CREATE"
  | "CANCEL_REQUEST_APPROVE"
  | "CANCEL_REQUEST_REJECT"
  | "CLIENT_DISABLE"
  | "CLIENT_ENABLE"
  | "REFERRAL_DELIVER"
  | "SITE_CONFIG_UPDATE"
  | "CORPORATE_ORDER_CREATE"
  | "CORPORATE_ORDER_UPDATE"
  | "CORPORATE_PAYMENT_RECORD"
  | "CORPORATE_PAYMENT_EDIT"
  | "CORPORATE_PAYMENT_UNDO"
  | "MARKETING_CAMPAIGN_SEND"
  | "MARKETING_CONTACTS_IMPORT"
  | "MARKETING_UNSUBSCRIBE"
  | "TESTIMONIAL_CREATE"
  | "TESTIMONIAL_APPROVE"
  | "TESTIMONIAL_REJECT"
  | "TESTIMONIAL_UPDATE"
  | "TESTIMONIAL_DELETE";

export interface AuditLogItem {
  id: string;
  actorUserId: string | null;
  actorName: string;
  actorEmail: string;
  actorRole: string;
  targetUserId: string | null;
  targetUserName: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  summary: string;
  metadataJson: unknown;
  createdAt: string;
}

let auditTableEnsured = false;

export async function ensureAuditLogsTable(): Promise<void> {
  if (auditTableEnsured) return;
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS \`audit_logs\` (
      \`id\` VARCHAR(191) NOT NULL,
      \`actorUserId\` VARCHAR(191) NULL,
      \`actorName\` VARCHAR(150) NOT NULL,
      \`actorEmail\` VARCHAR(191) NOT NULL,
      \`actorRole\` VARCHAR(30) NOT NULL,
      \`targetUserId\` VARCHAR(191) NULL,
      \`targetUserName\` VARCHAR(150) NULL,
      \`action\` VARCHAR(80) NOT NULL,
      \`entityType\` VARCHAR(60) NOT NULL,
      \`entityId\` VARCHAR(191) NULL,
      \`summary\` TEXT NOT NULL,
      \`metadataJson\` JSON NULL,
      \`createdAt\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      INDEX \`audit_logs_createdAt_idx\`(\`createdAt\`),
      INDEX \`audit_logs_action_idx\`(\`action\`),
      INDEX \`audit_logs_targetUserId_idx\`(\`targetUserId\`),
      INDEX \`audit_logs_actorUserId_idx\`(\`actorUserId\`),
      PRIMARY KEY (\`id\`)
    ) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
  `);
  auditTableEnsured = true;
}

export async function logAuditEvent(params: {
  actorUserId?: string | null;
  actorName: string;
  actorEmail: string;
  actorRole: string;
  targetUserId?: string | null;
  targetUserName?: string | null;
  action: AuditAction | string;
  entityType: string;
  entityId?: string | null;
  summary: string;
  metadata?: Record<string, unknown> | null;
}): Promise<void> {
  try {
    await ensureAuditLogsTable();
    await prisma.auditLog.create({
      data: {
        actorUserId: params.actorUserId || null,
        actorName: params.actorName.slice(0, 150),
        actorEmail: params.actorEmail.slice(0, 191),
        actorRole: params.actorRole.slice(0, 30),
        targetUserId: params.targetUserId || null,
        targetUserName: params.targetUserName
          ? params.targetUserName.slice(0, 150)
          : null,
        action: params.action.slice(0, 80),
        entityType: params.entityType.slice(0, 60),
        entityId: params.entityId || null,
        summary: params.summary,
        metadataJson: params.metadata
          ? (params.metadata as Prisma.InputJsonValue)
          : Prisma.JsonNull,
      },
    });
  } catch (err) {
    console.error("Failed to write audit log:", err);
  }
}

export async function getAuditLogs(options?: {
  q?: string;
  action?: string;
  limit?: number;
}): Promise<AuditLogItem[]> {
  await ensureAuditLogsTable();
  const cleanQ = (options?.q || "").trim();
  const cleanAction = (options?.action || "").trim();
  const limit = Math.min(Math.max(options?.limit || 150, 10), 400);

  const actionGroups: Record<string, string[]> = {
    PAYMENTS: ["PAYMENT_RECORD", "PAYMENT_PARTIAL"],
    EDITS_UNDOS: [
      "PAYMENT_EDIT",
      "PAYMENT_UNDO",
      "CORPORATE_PAYMENT_EDIT",
      "CORPORATE_PAYMENT_UNDO",
    ],
    CANCELLATIONS: [
      "CANCEL_REQUEST_CREATE",
      "CANCEL_REQUEST_APPROVE",
      "CANCEL_REQUEST_REJECT",
    ],
    CLIENTS: [
      "USER_REGISTER",
      "SUBSCRIPTION_CREATE",
      "CLIENT_DISABLE",
      "CLIENT_ENABLE",
      "REFERRAL_DELIVER",
    ],
    CORPORATE: [
      "CORPORATE_ORDER_CREATE",
      "CORPORATE_ORDER_UPDATE",
      "CORPORATE_PAYMENT_RECORD",
      "CORPORATE_PAYMENT_EDIT",
      "CORPORATE_PAYMENT_UNDO",
    ],
    SITE: ["SITE_CONFIG_UPDATE"],
    MARKETING: [
      "MARKETING_CAMPAIGN_SEND",
      "MARKETING_CONTACTS_IMPORT",
      "MARKETING_UNSUBSCRIBE",
    ],
    TESTIMONIALS: [
      "TESTIMONIAL_CREATE",
      "TESTIMONIAL_APPROVE",
      "TESTIMONIAL_REJECT",
      "TESTIMONIAL_UPDATE",
      "TESTIMONIAL_DELETE",
    ],
  };

  const rows = await prisma.auditLog.findMany({
    where: {
      ...(cleanAction && cleanAction !== "ALL"
        ? actionGroups[cleanAction]
          ? { action: { in: actionGroups[cleanAction] } }
          : { action: cleanAction }
        : {}),
      ...(cleanQ
        ? {
            OR: [
              { actorName: { contains: cleanQ } },
              { actorEmail: { contains: cleanQ } },
              { targetUserName: { contains: cleanQ } },
              { summary: { contains: cleanQ } },
              { entityId: { contains: cleanQ } },
            ],
          }
        : {}),
    },
    orderBy: { createdAt: "desc" },
    take: limit,
  });

  return rows.map((r) => ({
    id: r.id,
    actorUserId: r.actorUserId,
    actorName: r.actorName,
    actorEmail: r.actorEmail,
    actorRole: r.actorRole,
    targetUserId: r.targetUserId,
    targetUserName: r.targetUserName,
    action: r.action,
    entityType: r.entityType,
    entityId: r.entityId,
    summary: r.summary,
    metadataJson: r.metadataJson,
    createdAt: r.createdAt.toISOString(),
  }));
}
