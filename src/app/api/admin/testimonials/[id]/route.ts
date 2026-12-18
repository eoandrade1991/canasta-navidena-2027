import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logAuditEvent } from "@/lib/audit";
import { deleteImageFromGoogleDrive } from "@/lib/google-drive";
import { sendClientTestimonialApprovedEmail } from "@/lib/mailer";
import {
  TestimonialActionError,
  ensureTestimonialsTable,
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

const patchSchema = z.object({
  displayName: z.string().trim().min(2).max(150).optional(),
  customerType: z.enum(["PERSONA", "EMPRESA"]).optional(),
  city: z.string().trim().max(100).optional().nullable(),
  seasonLabel: z.string().trim().max(60).optional().nullable(),
  comboLabel: z.string().trim().max(120).optional().nullable(),
  rating: z.coerce.number().int().min(1).max(5).optional(),
  comment: z.string().trim().min(5).max(600).optional(),
  status: z.enum(["PENDIENTE", "APROBADO", "RECHAZADO", "OCULTO"]).optional(),
  isFeatured: z.boolean().optional(),
  sortOrder: z.coerce.number().int().min(-999).max(9999).optional(),
  adminNotes: z.string().trim().max(400).optional().nullable(),
  photoUpload: photoUploadSchema.optional(),
  driveLink: z.string().trim().max(500).optional(),
  photoFit: z.enum(["cover", "contain", "crop"]).optional(),
  photoPosX: z.coerce.number().min(0).max(100).optional(),
  photoPosY: z.coerce.number().min(0).max(100).optional(),
  photoZoom: z.coerce.number().min(1).max(2.5).optional(),
  photoCrop: photoCropSchema,
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSessionUser();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });
  }

  try {
    await ensureTestimonialsTable();
    const { id } = await context.params;
    const existing = await prisma.deliveryTestimonial.findUnique({
      where: { id },
    });
    if (!existing) {
      return NextResponse.json(
        { error: "Testimonio no encontrado." },
        { status: 404 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Datos inválidos" },
        { status: 400 }
      );
    }

    let photoUpdate: {
      photoDriveFileId: string | null;
      photoUrl: string;
      storageProvider: string;
    } | null = null;
    let driveFallback = false;

    if (parsed.data.photoUpload || parsed.data.driveLink?.trim()) {
      const resolved = await resolveAndStoreTestimonialPhoto({
        photoUpload: parsed.data.photoUpload,
        driveLink: parsed.data.driveLink,
      });
      photoUpdate = {
        photoDriveFileId: resolved.photoDriveFileId,
        photoUrl: resolved.photoUrl,
        storageProvider: resolved.storageProvider,
      };
      driveFallback = resolved.driveFallback;

      if (
        existing.storageProvider === "GOOGLE_DRIVE" &&
        existing.photoDriveFileId &&
        existing.photoDriveFileId !== resolved.photoDriveFileId
      ) {
        await deleteImageFromGoogleDrive(existing.photoDriveFileId);
      }
    }

    const nextStatus = parsed.data.status ?? existing.status;
    const becameApproved =
      existing.status !== "APROBADO" && nextStatus === "APROBADO";
    const becameRejected =
      existing.status !== "RECHAZADO" && nextStatus === "RECHAZADO";
    const now = new Date();

    const normalizedCrop =
      parsed.data.photoCrop !== undefined
        ? normalizePhotoCrop(parsed.data.photoCrop)
        : undefined;

    const updated = await prisma.deliveryTestimonial.update({
      where: { id },
      data: {
        ...(parsed.data.displayName !== undefined
          ? { displayName: parsed.data.displayName }
          : {}),
        ...(parsed.data.customerType !== undefined
          ? { customerType: parsed.data.customerType }
          : {}),
        ...(parsed.data.city !== undefined
          ? { city: parsed.data.city?.trim() || null }
          : {}),
        ...(parsed.data.seasonLabel !== undefined
          ? { seasonLabel: parsed.data.seasonLabel?.trim() || null }
          : {}),
        ...(parsed.data.comboLabel !== undefined
          ? { comboLabel: parsed.data.comboLabel?.trim() || null }
          : {}),
        ...(parsed.data.rating !== undefined
          ? { rating: parsed.data.rating }
          : {}),
        ...(parsed.data.comment !== undefined
          ? { comment: parsed.data.comment }
          : {}),
        ...(parsed.data.isFeatured !== undefined
          ? { isFeatured: parsed.data.isFeatured }
          : {}),
        ...(parsed.data.sortOrder !== undefined
          ? { sortOrder: parsed.data.sortOrder }
          : {}),
        ...(parsed.data.adminNotes !== undefined
          ? { adminNotes: parsed.data.adminNotes?.trim() || null }
          : {}),
        ...(parsed.data.photoFit !== undefined
          ? { photoFit: parsed.data.photoFit }
          : {}),
        ...(parsed.data.photoPosX !== undefined
          ? { photoPosX: parsed.data.photoPosX }
          : {}),
        ...(parsed.data.photoPosY !== undefined
          ? { photoPosY: parsed.data.photoPosY }
          : {}),
        ...(parsed.data.photoZoom !== undefined
          ? { photoZoom: parsed.data.photoZoom }
          : {}),
        ...(normalizedCrop !== undefined
          ? {
              photoCropJson: normalizedCrop
                ? (normalizedCrop as unknown as Prisma.InputJsonValue)
                : Prisma.JsonNull,
            }
          : {}),
        ...(photoUpdate || {}),
        status: nextStatus,
        ...(becameApproved
          ? {
              publishedAt: existing.publishedAt || now,
              reviewedBy: session.userId,
              reviewedAt: now,
            }
          : becameRejected
            ? {
                reviewedBy: session.userId,
                reviewedAt: now,
              }
            : {}),
      },
    });

    const auditAction = becameApproved
      ? "TESTIMONIAL_APPROVE"
      : becameRejected
        ? "TESTIMONIAL_REJECT"
        : "TESTIMONIAL_UPDATE";

    await logAuditEvent({
      actorUserId: session.userId,
      actorName: session.name,
      actorEmail: session.email,
      actorRole: session.role,
      targetUserId: existing.userId,
      action: auditAction,
      entityType: "DeliveryTestimonial",
      entityId: updated.id,
      summary: becameApproved
        ? `Aprobó y publicó testimonio de "${updated.displayName}" (${updated.rating}★).`
        : becameRejected
          ? `Rechazó testimonio de "${updated.displayName}".`
          : `Actualizó testimonio de "${updated.displayName}" (estado ${updated.status}, destacado=${updated.isFeatured}).`,
    });

    if (becameApproved && updated.userId) {
      try {
        const owner = await prisma.user.findUnique({
          where: { id: updated.userId },
          select: { name: true, email: true },
        });
        if (owner) {
          const appUrl =
            process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/$/, "") ||
            "http://localhost:3000";
          await sendClientTestimonialApprovedEmail({
            clientEmail: owner.email,
            clientName: owner.name,
            displayName: updated.displayName,
            rating: updated.rating,
            galleryUrl: `${appUrl}/#entregas`,
          });
        }
      } catch (mailErr) {
        console.warn("[CLIENT TESTIMONIAL APPROVED MAIL WARN]", mailErr);
      }
    }

    return NextResponse.json({
      testimonial: {
        ...updated,
        photoCrop: normalizePhotoCrop(updated.photoCropJson),
        publishedAt: updated.publishedAt
          ? updated.publishedAt.toISOString()
          : null,
        createdAt: updated.createdAt.toISOString(),
      },
      driveFallback,
    });
  } catch (error) {
    if (error instanceof TestimonialActionError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode }
      );
    }
    console.error("Error PATCH /api/admin/testimonials/[id]:", error);
    return NextResponse.json(
      { error: "No se pudo actualizar el testimonio." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSessionUser();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });
  }

  try {
    await ensureTestimonialsTable();
    const { id } = await context.params;
    const existing = await prisma.deliveryTestimonial.findUnique({
      where: { id },
    });
    if (!existing) {
      return NextResponse.json(
        { error: "Testimonio no encontrado." },
        { status: 404 }
      );
    }

    await prisma.deliveryTestimonial.delete({ where: { id } });

    if (
      existing.storageProvider === "GOOGLE_DRIVE" &&
      existing.photoDriveFileId
    ) {
      await deleteImageFromGoogleDrive(existing.photoDriveFileId);
    }

    await logAuditEvent({
      actorUserId: session.userId,
      actorName: session.name,
      actorEmail: session.email,
      actorRole: session.role,
      targetUserId: existing.userId,
      action: "TESTIMONIAL_DELETE",
      entityType: "DeliveryTestimonial",
      entityId: existing.id,
      summary: `Eliminó testimonio "${existing.displayName}" de la galería.`,
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Error DELETE /api/admin/testimonials/[id]:", error);
    return NextResponse.json(
      { error: "No se pudo eliminar el testimonio." },
      { status: 500 }
    );
  }
}
