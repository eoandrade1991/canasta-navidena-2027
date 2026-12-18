import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isUserDisabled } from "@/lib/disabled-users";
import { getSiteConfig } from "@/lib/site-config";
import { logAuditEvent } from "@/lib/audit";
import { sendAdminNewTestimonialEmail } from "@/lib/mailer";
import {
  TestimonialActionError,
  ensureTestimonialsTable,
  getClientTestimonialsAndEligibility,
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

const createClientTestimonialSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(2, "Ingresa el nombre que aparecerá en la publicación.")
    .max(150),
  customerType: z.enum(["PERSONA", "EMPRESA"]).default("PERSONA"),
  city: z.string().trim().max(100).optional().nullable(),
  seasonLabel: z.string().trim().max(60).optional().nullable(),
  comboLabel: z.string().trim().max(120).optional().nullable(),
  rating: z.coerce.number().int().min(1).max(5).default(5),
  comment: z
    .string()
    .trim()
    .min(10, "Escribe un comentario de al menos 10 caracteres.")
    .max(600, "El comentario no puede superar 600 caracteres."),
  photoUpload: photoUploadSchema.optional(),
  driveLink: z.string().trim().max(500).optional(),
  photoFit: z.enum(["cover", "contain", "crop"]).default("cover"),
  photoPosX: z.coerce.number().min(0).max(100).default(50),
  photoPosY: z.coerce.number().min(0).max(100).default(50),
  photoZoom: z.coerce.number().min(1).max(2.5).default(1),
  photoCrop: photoCropSchema,
});

export async function GET() {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { id: true, email: true, role: true },
  });
  if (!user) {
    return NextResponse.json({ error: "Usuario no encontrado" }, { status: 401 });
  }
  if (user.role !== "ADMIN" && (await isUserDisabled(user.id))) {
    return NextResponse.json({ error: "Cuenta inhabilitada" }, { status: 403 });
  }

  try {
    const data = await getClientTestimonialsAndEligibility(user.id, user.email);
    return NextResponse.json(data);
  } catch (error) {
    console.error("Error GET /api/client/testimonials:", error);
    return NextResponse.json(
      { error: "No se pudo cargar tu sección de experiencias." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { id: true, name: true, email: true, role: true },
  });
  if (!user) {
    return NextResponse.json({ error: "Usuario no encontrado" }, { status: 401 });
  }
  if (user.role !== "ADMIN" && (await isUserDisabled(user.id))) {
    return NextResponse.json({ error: "Cuenta inhabilitada" }, { status: 403 });
  }

  try {
    await ensureTestimonialsTable();
    const body = await request.json().catch(() => ({}));
    const parsed = createClientTestimonialSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Datos inválidos" },
        { status: 400 }
      );
    }

    const eligibility = await getClientTestimonialsAndEligibility(
      user.id,
      user.email
    );
    if (!eligibility.eligible) {
      return NextResponse.json(
        {
          error:
            "Necesitas tener al menos una canasta activa o completada para publicar tu testimonio.",
        },
        { status: 403 }
      );
    }

    const pendingCount = eligibility.myTestimonials.filter(
      (t) => t.status === "PENDIENTE"
    ).length;
    if (pendingCount >= 5) {
      return NextResponse.json(
        {
          error:
            "Ya tienes 5 testimonios pendientes de revisión. Espera a que administración los apruebe.",
        },
        { status: 429 }
      );
    }

    const photo = await resolveAndStoreTestimonialPhoto({
      photoUpload: parsed.data.photoUpload,
      driveLink: parsed.data.driveLink,
    });

    const normalizedCrop = normalizePhotoCrop(parsed.data.photoCrop);

    const created = await prisma.deliveryTestimonial.create({
      data: {
        userId: user.id,
        submittedByRole: "CLIENTE",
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
        status: "PENDIENTE",
        isFeatured: false,
        sortOrder: 0,
      },
    });

    await logAuditEvent({
      actorUserId: user.id,
      actorName: user.name,
      actorEmail: user.email,
      actorRole: user.role,
      targetUserId: user.id,
      targetUserName: user.name,
      action: "TESTIMONIAL_CREATE",
      entityType: "DeliveryTestimonial",
      entityId: created.id,
      summary: `Cliente ${user.name} envió foto y comentario "${parsed.data.displayName}" (${parsed.data.rating}★) pendiente de aprobación.`,
      metadata: {
        customerType: parsed.data.customerType,
        rating: parsed.data.rating,
        storageProvider: photo.storageProvider,
      },
    });

    // Notify admin without failing request if SMTP has an issue
    try {
      const siteConfig = await getSiteConfig();
      const adminEmail = process.env.ADMIN_EMAIL || siteConfig.email;
      const appUrl =
        process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/$/, "") ||
        "http://localhost:3000";
      await sendAdminNewTestimonialEmail({
        adminEmail,
        clientName: user.name,
        clientEmail: user.email,
        displayName: created.displayName,
        customerType:
          created.customerType === "EMPRESA" ? "EMPRESA" : "PERSONA",
        rating: created.rating,
        comment: created.comment,
        comboLabel: created.comboLabel,
        adminUrl: `${appUrl}/admin`,
      });
    } catch (mailErr) {
      console.warn("[ADMIN TESTIMONIAL MAIL WARN]", mailErr);
    }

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
    console.error("Error POST /api/client/testimonials:", error);
    return NextResponse.json(
      { error: "No se pudo guardar tu testimonio." },
      { status: 500 }
    );
  }
}
