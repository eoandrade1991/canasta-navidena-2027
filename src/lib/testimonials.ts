import { prisma } from "@/lib/prisma";
import { ensureCorporateOrderTables } from "@/lib/corporate-orders";
import {
  buildDriveProxyUrl,
  extractDriveFileId,
  isGoogleDriveConfigured,
  uploadImageToGoogleDrive,
} from "@/lib/google-drive";

export type TestimonialCustomerType = "PERSONA" | "EMPRESA";
export type TestimonialStatus = "PENDIENTE" | "APROBADO" | "RECHAZADO" | "OCULTO";
export type TestimonialPhotoFit = "cover" | "contain" | "crop";

export interface PhotoCropRect {
  x: number;
  y: number;
  w: number;
  h: number;
  aspect?: number;
}

export interface PhotoFramingConfig {
  photoFit: TestimonialPhotoFit;
  photoPosX: number;
  photoPosY: number;
  photoZoom: number;
  photoCrop?: PhotoCropRect | null;
}

export function normalizePhotoCrop(raw: unknown): PhotoCropRect | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  const rx = Number(obj.x);
  const ry = Number(obj.y);
  const rw = Number(obj.w);
  const rh = Number(obj.h);
  if (
    !Number.isFinite(rx) ||
    !Number.isFinite(ry) ||
    !Number.isFinite(rw) ||
    !Number.isFinite(rh)
  ) {
    return null;
  }

  const x = Math.min(90, Math.max(0, Math.round(rx * 100) / 100));
  const y = Math.min(90, Math.max(0, Math.round(ry * 100) / 100));
  const maxW = Math.max(10, 100 - x);
  const maxH = Math.max(10, 100 - y);
  const w = Math.min(maxW, Math.max(10, Math.round(rw * 100) / 100));
  const h = Math.min(maxH, Math.max(10, Math.round(rh * 100) / 100));

  const rawAspect = Number(obj.aspect);
  const aspect =
    Number.isFinite(rawAspect) && rawAspect >= 0.15 && rawAspect <= 6
      ? Math.round(rawAspect * 10000) / 10000
      : undefined;

  return aspect ? { x, y, w, h, aspect } : { x, y, w, h };
}

export function normalizePhotoFraming(input?: {
  photoFit?: string | null;
  photoPosX?: number | null;
  photoPosY?: number | null;
  photoZoom?: number | null;
  photoCrop?: unknown;
}): PhotoFramingConfig {
  const fit: TestimonialPhotoFit =
    input?.photoFit === "contain"
      ? "contain"
      : input?.photoFit === "crop"
        ? "crop"
        : "cover";
  const rawX = Number(input?.photoPosX);
  const rawY = Number(input?.photoPosY);
  const rawZoom = Number(input?.photoZoom);

  return {
    photoFit: fit,
    photoPosX: Number.isFinite(rawX)
      ? Math.min(100, Math.max(0, Math.round(rawX * 10) / 10))
      : 50,
    photoPosY: Number.isFinite(rawY)
      ? Math.min(100, Math.max(0, Math.round(rawY * 10) / 10))
      : 50,
    photoZoom: Number.isFinite(rawZoom)
      ? Math.min(2.5, Math.max(1, Math.round(rawZoom * 100) / 100))
      : 1,
    photoCrop: normalizePhotoCrop(input?.photoCrop),
  };
}

export interface TestimonialItem {
  id: string;
  userId: string | null;
  submittedByRole: "ADMIN" | "CLIENTE";
  customerType: TestimonialCustomerType;
  displayName: string;
  city: string | null;
  seasonLabel: string | null;
  comboLabel: string | null;
  rating: number;
  comment: string;
  photoDriveFileId: string | null;
  photoUrl: string;
  storageProvider: string;
  photoFit: TestimonialPhotoFit;
  photoPosX: number;
  photoPosY: number;
  photoZoom: number;
  photoCrop: PhotoCropRect | null;
  status: TestimonialStatus;
  isFeatured: boolean;
  sortOrder: number;
  adminNotes: string | null;
  publishedAt: string | null;
  createdAt: string;
  submitterName?: string | null;
  submitterEmail?: string | null;
}

export interface PublicTestimonialsResponse {
  items: TestimonialItem[];
  stats: {
    totalCount: number;
    averageRating: number;
    familyCount: number;
    corporateCount: number;
  };
}

export interface ClientTestimonialsEligibility {
  eligible: boolean;
  suggestedCombos: string[];
  defaultCustomerType: TestimonialCustomerType;
  defaultCompanyName: string | null;
  myTestimonials: TestimonialItem[];
}

export class TestimonialActionError extends Error {
  statusCode: number;
  constructor(message: string, statusCode: number) {
    super(message);
    this.statusCode = statusCode;
  }
}

const ALLOWED_INLINE_MIMES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_INLINE_BASE64_LENGTH = 1_850_000;

let testimonialsTableEnsured = false;

export async function ensureTestimonialsTable(): Promise<void> {
  if (testimonialsTableEnsured) return;

  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS \`delivery_testimonials\` (
      \`id\` VARCHAR(191) NOT NULL,
      \`userId\` VARCHAR(191) NULL,
      \`submittedByRole\` VARCHAR(20) NOT NULL DEFAULT 'ADMIN',
      \`customerType\` VARCHAR(20) NOT NULL DEFAULT 'PERSONA',
      \`displayName\` VARCHAR(150) NOT NULL,
      \`city\` VARCHAR(100) NULL,
      \`seasonLabel\` VARCHAR(60) NULL,
      \`comboLabel\` VARCHAR(120) NULL,
      \`rating\` INTEGER NOT NULL DEFAULT 5,
      \`comment\` TEXT NOT NULL,
      \`photoDriveFileId\` VARCHAR(191) NULL,
      \`photoUrl\` LONGTEXT NOT NULL,
      \`storageProvider\` VARCHAR(30) NOT NULL DEFAULT 'GOOGLE_DRIVE',
      \`photoFit\` VARCHAR(16) NOT NULL DEFAULT 'cover',
      \`photoPosX\` DOUBLE NOT NULL DEFAULT 50,
      \`photoPosY\` DOUBLE NOT NULL DEFAULT 50,
      \`photoZoom\` DOUBLE NOT NULL DEFAULT 1,
      \`photoCropJson\` JSON NULL,
      \`status\` VARCHAR(20) NOT NULL DEFAULT 'APROBADO',
      \`isFeatured\` BOOLEAN NOT NULL DEFAULT false,
      \`sortOrder\` INTEGER NOT NULL DEFAULT 0,
      \`adminNotes\` VARCHAR(400) NULL,
      \`reviewedBy\` VARCHAR(191) NULL,
      \`reviewedAt\` DATETIME(3) NULL,
      \`publishedAt\` DATETIME(3) NULL,
      \`createdAt\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      \`updatedAt\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
      INDEX \`delivery_testimonials_status_isFeatured_sortOrder_createdAt_idx\`(\`status\`, \`isFeatured\`, \`sortOrder\`, \`createdAt\`),
      INDEX \`delivery_testimonials_userId_idx\`(\`userId\`),
      INDEX \`delivery_testimonials_customerType_idx\`(\`customerType\`),
      PRIMARY KEY (\`id\`)
    ) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
  `);

  // Auto-add framing columns if delivery_testimonials already existed before this update
  const existingCols = await prisma.$queryRawUnsafe<Array<{ COLUMN_NAME: string }>>(`
    SELECT COLUMN_NAME
    FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'delivery_testimonials'
  `);
  const colNames = new Set(existingCols.map((c) => c.COLUMN_NAME));
  const missingAlters: Array<[string, string]> = [
    [
      "photoFit",
      "ALTER TABLE `delivery_testimonials` ADD COLUMN `photoFit` VARCHAR(16) NOT NULL DEFAULT 'cover' AFTER `storageProvider`",
    ],
    [
      "photoPosX",
      "ALTER TABLE `delivery_testimonials` ADD COLUMN `photoPosX` DOUBLE NOT NULL DEFAULT 50 AFTER `photoFit`",
    ],
    [
      "photoPosY",
      "ALTER TABLE `delivery_testimonials` ADD COLUMN `photoPosY` DOUBLE NOT NULL DEFAULT 50 AFTER `photoPosX`",
    ],
    [
      "photoZoom",
      "ALTER TABLE `delivery_testimonials` ADD COLUMN `photoZoom` DOUBLE NOT NULL DEFAULT 1 AFTER `photoPosY`",
    ],
    [
      "photoCropJson",
      "ALTER TABLE `delivery_testimonials` ADD COLUMN `photoCropJson` JSON NULL AFTER `photoZoom`",
    ],
  ];
  for (const [col, ddl] of missingAlters) {
    if (!colNames.has(col)) {
      await prisma.$executeRawUnsafe(ddl);
    }
  }

  testimonialsTableEnsured = true;
}

function formatTestimonial(row: {
  id: string;
  userId: string | null;
  submittedByRole: string;
  customerType: string;
  displayName: string;
  city: string | null;
  seasonLabel: string | null;
  comboLabel: string | null;
  rating: number;
  comment: string;
  photoDriveFileId: string | null;
  photoUrl: string;
  storageProvider: string;
  photoFit: string;
  photoPosX: number;
  photoPosY: number;
  photoZoom: number;
  photoCropJson?: unknown;
  status: string;
  isFeatured: boolean;
  sortOrder: number;
  adminNotes: string | null;
  publishedAt: Date | null;
  createdAt: Date;
}): TestimonialItem {
  const framing = normalizePhotoFraming({
    photoFit: row.photoFit,
    photoPosX: row.photoPosX,
    photoPosY: row.photoPosY,
    photoZoom: row.photoZoom,
    photoCrop: row.photoCropJson,
  });

  return {
    id: row.id,
    userId: row.userId,
    submittedByRole: row.submittedByRole === "CLIENTE" ? "CLIENTE" : "ADMIN",
    customerType: row.customerType === "EMPRESA" ? "EMPRESA" : "PERSONA",
    displayName: row.displayName,
    city: row.city,
    seasonLabel: row.seasonLabel,
    comboLabel: row.comboLabel,
    rating: Math.min(5, Math.max(1, Number(row.rating) || 5)),
    comment: row.comment,
    photoDriveFileId: row.photoDriveFileId,
    photoUrl: row.photoUrl,
    storageProvider: row.storageProvider,
    photoFit: framing.photoFit,
    photoPosX: framing.photoPosX,
    photoPosY: framing.photoPosY,
    photoZoom: framing.photoZoom,
    photoCrop: framing.photoCrop || null,
    status: (row.status as TestimonialStatus) || "PENDIENTE",
    isFeatured: Boolean(row.isFeatured),
    sortOrder: Number(row.sortOrder) || 0,
    adminNotes: row.adminNotes,
    publishedAt: row.publishedAt ? row.publishedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
  };
}

export async function resolveAndStoreTestimonialPhoto(input: {
  photoUpload?: {
    base64Data: string;
    mimeType: string;
    fileName?: string;
  };
  driveLink?: string;
}): Promise<{
  photoDriveFileId: string | null;
  photoUrl: string;
  storageProvider: "GOOGLE_DRIVE" | "GOOGLE_DRIVE_LINK" | "INLINE_FALLBACK";
  driveFallback: boolean;
}> {
  const cleanDriveLink = input.driveLink?.trim();
  if (cleanDriveLink) {
    const fileId = extractDriveFileId(cleanDriveLink);
    if (!fileId) {
      throw new TestimonialActionError(
        "El enlace de Google Drive no es válido. Usa el enlace para compartir de la foto o su ID.",
        400
      );
    }
    return {
      photoDriveFileId: fileId,
      photoUrl: buildDriveProxyUrl(fileId),
      storageProvider: "GOOGLE_DRIVE_LINK",
      driveFallback: false,
    };
  }

  if (input.photoUpload) {
    const mimeType = input.photoUpload.mimeType.trim().toLowerCase();
    if (!ALLOWED_INLINE_MIMES.has(mimeType)) {
      throw new TestimonialActionError(
        "Formato de imagen no válido. Usa JPG, PNG o WebP.",
        400
      );
    }

    const cleanBase64 = input.photoUpload.base64Data
      .replace(/^data:image\/[a-zA-Z0-9.+-]+;base64,/, "")
      .replace(/\s+/g, "");

    if (!cleanBase64) {
      throw new TestimonialActionError("La imagen subida está vacía.", 400);
    }

    if (isGoogleDriveConfigured()) {
      try {
        const uploaded = await uploadImageToGoogleDrive({
          base64Data: cleanBase64,
          mimeType,
          fileName: input.photoUpload.fileName,
        });
        return {
          photoDriveFileId: uploaded.fileId,
          photoUrl: uploaded.proxyUrl,
          storageProvider: "GOOGLE_DRIVE",
          driveFallback: false,
        };
      } catch (err) {
        throw new TestimonialActionError(
          err instanceof Error
            ? err.message
            : "Error al guardar la fotografía en Google Drive.",
          502
        );
      }
    }

    if (cleanBase64.length > MAX_INLINE_BASE64_LENGTH) {
      throw new TestimonialActionError(
        "La foto es demasiado pesada para el modo temporal sin Google Drive configurado. Reduce su tamaño o conecta tu Google Drive.",
        400
      );
    }

    return {
      photoDriveFileId: null,
      photoUrl: `data:${mimeType};base64,${cleanBase64}`,
      storageProvider: "INLINE_FALLBACK",
      driveFallback: true,
    };
  }

  throw new TestimonialActionError(
    "Debes subir una foto o pegar un enlace de Google Drive.",
    400
  );
}

export async function getPublicTestimonials(): Promise<PublicTestimonialsResponse> {
  await ensureTestimonialsTable();

  const rows = await prisma.deliveryTestimonial.findMany({
    where: { status: "APROBADO" },
    orderBy: [
      { isFeatured: "desc" },
      { sortOrder: "asc" },
      { publishedAt: "desc" },
      { createdAt: "desc" },
    ],
  });

  const items = rows.map(formatTestimonial);
  const totalCount = items.length;
  const sumRating = items.reduce((acc, item) => acc + item.rating, 0);
  const averageRating =
    totalCount > 0 ? Math.round((sumRating / totalCount) * 10) / 10 : 5.0;
  const familyCount = items.filter((i) => i.customerType === "PERSONA").length;
  const corporateCount = items.filter(
    (i) => i.customerType === "EMPRESA"
  ).length;

  return {
    items,
    stats: {
      totalCount,
      averageRating,
      familyCount,
      corporateCount,
    },
  };
}

export async function getAdminTestimonials(statusFilter?: string | null) {
  await ensureTestimonialsTable();

  const [allRows] = await Promise.all([
    prisma.deliveryTestimonial.findMany({
      orderBy: [
        { status: "asc" },
        { isFeatured: "desc" },
        { sortOrder: "asc" },
        { createdAt: "desc" },
      ],
    }),
  ]);

  const userIds = Array.from(
    new Set(allRows.map((r) => r.userId).filter((v): v is string => Boolean(v)))
  );
  const users =
    userIds.length > 0
      ? await prisma.user.findMany({
          where: { id: { in: userIds } },
          select: { id: true, name: true, email: true },
        })
      : [];
  const userMap = new Map(users.map((u) => [u.id, u]));

  const counts = {
    total: allRows.length,
    pending: allRows.filter((r) => r.status === "PENDIENTE").length,
    approved: allRows.filter((r) => r.status === "APROBADO").length,
    hidden: allRows.filter((r) => r.status === "OCULTO").length,
    rejected: allRows.filter((r) => r.status === "RECHAZADO").length,
  };

  const cleanStatus = (statusFilter || "").trim().toUpperCase();
  const filteredRows =
    cleanStatus && cleanStatus !== "ALL"
      ? cleanStatus === "HIDDEN_REJECTED"
        ? allRows.filter((r) => r.status === "OCULTO" || r.status === "RECHAZADO")
        : allRows.filter((r) => r.status === cleanStatus)
      : allRows;

  // Put PENDIENTE first in "ALL" view for faster moderation
  const sortedRows =
    !cleanStatus || cleanStatus === "ALL"
      ? [...filteredRows].sort((a, b) => {
          if (a.status === "PENDIENTE" && b.status !== "PENDIENTE") return -1;
          if (a.status !== "PENDIENTE" && b.status === "PENDIENTE") return 1;
          if (a.isFeatured !== b.isFeatured) return a.isFeatured ? -1 : 1;
          if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
          return b.createdAt.getTime() - a.createdAt.getTime();
        })
      : filteredRows;

  return {
    items: sortedRows.map((r) => {
      const submitter = r.userId ? userMap.get(r.userId) : null;
      return {
        ...formatTestimonial(r),
        submitterName: submitter?.name || null,
        submitterEmail: submitter?.email || null,
      };
    }),
    counts,
    driveConfigured: isGoogleDriveConfigured(),
  };
}

export async function getClientTestimonialsAndEligibility(
  userId: string,
  userEmail: string
): Promise<ClientTestimonialsEligibility> {
  await Promise.all([ensureTestimonialsTable(), ensureCorporateOrderTables()]);

  const [activeSubs, activeCorpOrders, ownRows] = await Promise.all([
    prisma.subscription.findMany({
      where: {
        userId,
        status: { in: ["ACTIVA", "COMPLETADA"] },
      },
      include: { combo: { select: { name: true } } },
    }),
    prisma.corporateOrder.findMany({
      where: {
        OR: [{ userId }, { email: userEmail }],
        status: { in: ["ACTIVA", "COMPLETADA", "ACTIVO", "COMPLETADO"] },
      },
      select: {
        companyName: true,
        customizationTitle: true,
        basketQuantity: true,
      },
    }),
    prisma.deliveryTestimonial.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const eligible = activeSubs.length > 0 || activeCorpOrders.length > 0;

  const comboSet = new Set<string>();
  for (const s of activeSubs) {
    if (s.combo?.name) comboSet.add(s.combo.name);
  }
  for (const o of activeCorpOrders) {
    if (o.customizationTitle) {
      comboSet.add(
        `${o.customizationTitle} (${o.basketQuantity} canastas)`
      );
    }
  }

  const defaultCustomerType: TestimonialCustomerType =
    activeCorpOrders.length > 0 && activeSubs.length === 0
      ? "EMPRESA"
      : "PERSONA";

  return {
    eligible,
    suggestedCombos: Array.from(comboSet),
    defaultCustomerType,
    defaultCompanyName: activeCorpOrders[0]?.companyName || null,
    myTestimonials: ownRows.map(formatTestimonial),
  };
}
