import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import {
  MarketingActionError,
  deleteMarketingContactById,
  updateMarketingContactById,
} from "@/lib/email-marketing";

const patchContactSchema = z.object({
  type: z.enum(["EMPRESA", "PERSONA"]).optional(),
  companyName: z.string().trim().max(180).optional().nullable(),
  contactName: z.string().trim().min(2).max(150).optional(),
  whatsapp: z.string().trim().max(40).optional().nullable(),
  subscribed: z.boolean().optional(),
  notes: z.string().trim().max(500).optional().nullable(),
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
    const { id } = await context.params;
    const body = await request.json();
    const parsed = patchContactSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Datos inválidos" },
        { status: 400 }
      );
    }

    const contact = await updateMarketingContactById(id, parsed.data);
    return NextResponse.json({ ok: true, contact });
  } catch (error) {
    if (error instanceof MarketingActionError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode }
      );
    }
    console.error("Error PATCH /api/admin/marketing/contacts/[id]:", error);
    return NextResponse.json(
      { error: "No se pudo actualizar el contacto." },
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
    const { id } = await context.params;
    await deleteMarketingContactById(id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Error DELETE /api/admin/marketing/contacts/[id]:", error);
    return NextResponse.json(
      { error: "No se pudo eliminar el contacto." },
      { status: 500 }
    );
  }
}
