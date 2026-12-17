import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { logAuditEvent } from "@/lib/audit";
import {
  bulkImportMarketingContacts,
  createOrUpdateMarketingContact,
  listMarketingContacts,
  syncRegisteredClientsToMarketing,
} from "@/lib/email-marketing";

const singleContactSchema = z.object({
  type: z.enum(["EMPRESA", "PERSONA"]).default("PERSONA"),
  email: z.string().trim().email("Correo electrónico inválido"),
  companyName: z.string().trim().max(180).optional().nullable(),
  contactName: z.string().trim().min(2, "Ingresa el nombre del contacto"),
  whatsapp: z.string().trim().max(40).optional().nullable(),
  subscribed: z.boolean().optional(),
  notes: z.string().trim().max(500).optional().nullable(),
});

const importContactsSchema = z.object({
  action: z.literal("import"),
  contacts: z
    .array(
      z.object({
        type: z.enum(["EMPRESA", "PERSONA"]).optional(),
        email: z.string().trim(),
        companyName: z.string().trim().optional().nullable(),
        contactName: z.string().trim().optional().nullable(),
        whatsapp: z.string().trim().optional().nullable(),
      })
    )
    .min(1, "Agrega al menos un contacto para importar."),
});

export async function GET(request: Request) {
  const session = await getSessionUser();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q") || "";
  const type = searchParams.get("type") || "ALL";
  const status = searchParams.get("status") || "ALL";

  try {
    const data = await listMarketingContacts({ q, type, status });
    return NextResponse.json(data);
  } catch (error) {
    console.error("Error GET /api/admin/marketing/contacts:", error);
    return NextResponse.json(
      { error: "No se pudieron cargar los contactos de marketing." },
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
    const body = await request.json();

    if (body?.action === "sync-clients") {
      const syncRes = await syncRegisteredClientsToMarketing();
      await logAuditEvent({
        actorUserId: session.userId,
        actorName: session.name,
        actorEmail: session.email,
        actorRole: session.role,
        action: "MARKETING_CONTACTS_IMPORT",
        entityType: "MarketingContact",
        summary: `Sincronizó clientes registrados a Email Marketing: ${syncRes.addedCount} nuevos agregados (${syncRes.existingCount} ya existían).`,
        metadata: syncRes,
      });
      return NextResponse.json({
        ok: true,
        message: `Sincronización completa: ${syncRes.addedCount} nuevo(s) agregado(s).`,
        ...syncRes,
      });
    }

    if (body?.action === "import") {
      const parsedImport = importContactsSchema.safeParse(body);
      if (!parsedImport.success) {
        return NextResponse.json(
          { error: parsedImport.error.issues[0]?.message || "Datos inválidos" },
          { status: 400 }
        );
      }
      const impRes = await bulkImportMarketingContacts(parsedImport.data.contacts);
      await logAuditEvent({
        actorUserId: session.userId,
        actorName: session.name,
        actorEmail: session.email,
        actorRole: session.role,
        action: "MARKETING_CONTACTS_IMPORT",
        entityType: "MarketingContact",
        summary: `Importación masiva de contactos marketing: ${impRes.createdCount} nuevos, ${impRes.updatedCount} actualizados, ${impRes.skippedCount} omitidos.`,
        metadata: impRes,
      });
      return NextResponse.json({
        ok: true,
        message: `Importados: ${impRes.createdCount} nuevos, ${impRes.updatedCount} actualizados (${impRes.skippedCount} omitidos).`,
        ...impRes,
      });
    }

    const parsed = singleContactSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Datos inválidos" },
        { status: 400 }
      );
    }

    const contact = await createOrUpdateMarketingContact({
      ...parsed.data,
      source: "MANUAL",
    });

    return NextResponse.json({ ok: true, contact }, { status: 201 });
  } catch (error) {
    console.error("Error POST /api/admin/marketing/contacts:", error);
    return NextResponse.json(
      { error: "No se pudo guardar el contacto." },
      { status: 500 }
    );
  }
}
