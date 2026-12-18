import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logAuditEvent } from "@/lib/audit";
import { testGoogleDriveConnection } from "@/lib/google-drive";
import {
  TestimonialActionError,
  ensureTestimonialsTable,
  getAdminTestimonials,
  normalizePhotoCrop,
  resolveAndStoreTestimonialPhoto,
} from "@/lib/testimonials";

const photoCropSchema = z
  .object({
    x: z.coerce.number().min(0).max(95),
    y: z.coerce.number().min(0).max(95),
    w: z.coerce.number().min(5).max(100),
    h: z.coerce.number().min(5).max(100),
    aspect: z.coerce.number().min(0.15).max(6).optional(),
  })
  .nullable()
  .optional();

const photoUploadSchema = z.object({
  base64Data: z.string().min(20),
  mimeType: z.string().min(5).max(50),
  fileName: z.string().max(150).optional(),
});

const adminCreateSchema = z.object({
  displayName: z.string().trim().min(2, "Ingresa el nombre.").max(150),
  customerType: z.enum(["PERSONA", "EMPRESA"]).default("PERSONA"),
  city: z.string().trim().max(100).optional().nullable(),
  seasonLabel: z.string().trim().max(60).optional().nullable(),
  comboLabel: z.string().trim().max(120).optional().nullable(),
  rating: z.coerce.number().int().min(1).max(5).default(5),
  comment: z
    .string()
    .trim()
    .min(5, "Ingresa una descripción o comentario (mínimo 5 caracteres).")
    .max(600),
  status: z.enum(["APROBADO", "OCULTO", "PENDIENTE"]).default("APROBADO"),
  isFeatured: z.boolean().default(false),
  sortOrder: z.coerce.number().int().min(-999).max(9999).default(0),
  adminNotes: z.string().trim().max(400).optional().nullable(),
  photoUpload: photoUploadSchema.optional(),
  driveLink: z.string().trim().max(500).optional(),
  photoFit: z.enum(["cover", "contain", "crop"]).default("cover"),
  photoPosX: z.coerce.number().min(0).max(100).default(50),
  photoPosY: z.coerce.number().min(0).max(100).default(50),
  photoZoom: z.coerce.number().min(1).max(2.5).default(1),
  photoCrop: photoCropSchema,
});

export async function GET(request: Request) {
  const session = await getSessionUser();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });
  }

  try {
    const { searchParams } = new URL(request.url);
    if (searchParams.get("testDrive") === "1") {
      const ping = await testGoogleDriveConnection();
      return NextResponse.json(ping);
    }

    const statusFilter = searchParams.get("status");
    const data = await getAdminTestimonials(statusFilter);
    return NextResponse.json(data);
  } catch (error) {
    console.error("Error GET /api/admin/testimonials:", error);
    return NextResponse.json(
      { error: "No se pudieron cargar los testimonios." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const session = await getSessionUser();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });
  }

  try {
    await ensureTestimonialsTable();
    const body = await request.json().catch(() => ({}));
    const parsed = adminCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Datos inválidos" },
        { status: 400 }
      );
    }

    const photo = await resolveAndStoreTestimonialPhoto({
      photoUpload: parsed.data.photoUpload,
      driveLink: parsed.data.driveLink,
    });

    const now = new Date();
    const normalizedCrop = normalizePhotoCrop(parsed.data.photoCrop);

    const created = await prisma.deliveryTestimonial.create({
      data: {
        userId: null,
        submittedByRole: "ADMIN",
        customerType: parsed.data.customerType,
        displayName: parsed.data.displayName,
        city: parsed.data.city?.trim() || null,
        seasonLabel: parsed.data.seasonLabel?.trim() || "Navidad 2026",
        comboLabel: parsed.data.comboLabel?.trim() || null,
        rating: parsed.data.rating,
        comment: parsed.data.comment,
        photoDriveFileId: photo.photoDriveFileId,
        photoUrl: photo.photoUrl,
        storageProvider: photo.storageProvider,
        photoFit: parsed.data.photoFit,
        photoPosX: parsed.data.photoPosX,
        photoPosY: parsed.data.photoPosY,
        photoZoom: parsed.data.photoZoom,
        photoCropJson: normalizedCrop
          ? (normalizedCrop as unknown as Prisma.InputJsonValue)
          : Prisma.JsonNull,
        status: parsed.data.status,
        isFeatured: parsed.data.isFeatured,
        sortOrder: parsed.data.sortOrder,
        adminNotes: parsed.data.adminNotes?.trim() || null,
        reviewedBy: session.userId,
        reviewedAt: now,
        publishedAt: parsed.data.status === "APROBADO" ? now : null,
      },
    });

    await logAuditEvent({
      actorUserId: session.userId,
      actorName: session.name,
      actorEmail: session.email,
      actorRole: session.role,
      action: "TESTIMONIAL_CREATE",
      entityType: "DeliveryTestimonial",
      entityId: created.id,
      summary: `Publicó entrega/testimonio de "${created.displayName}" (${created.rating}★, estado ${created.status}).`,
      metadata: {
        customerType: created.customerType,
        storageProvider: created.storageProvider,
        isFeatured: created.isFeatured,
      },
    });

    return NextResponse.json(
      {
        testimonial: {
          ...created,
          photoCrop: normalizedCrop,
          publishedAt: created.publishedAt
            ? created.publishedAt.toISOString()
            : null,
          createdAt: created.createdAt.toISOString(),
        },
        driveFallback: photo.driveFallback,
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof TestimonialActionError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode }
      );
    }
    console.error("Error POST /api/admin/testimonials:", error);
    return NextResponse.json(
      { error: "No se pudo crear la publicación." },
      { status: 500 }
    );
  }
}
