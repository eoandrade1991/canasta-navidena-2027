import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";

const updateQuoteSchema = z.object({
  status: z.enum(["PENDIENTE", "CONTACTADO", "COTIZADO", "CERRADO"]),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSessionUser();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });
  }

  const { id } = await context.params;

  try {
    const body = await request.json();
    const parsed = updateQuoteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Estado inválido" }, { status: 400 });
    }

    const updated = await prisma.corporateQuote.update({
      where: { id },
      data: { status: parsed.data.status },
    });

    return NextResponse.json({ quote: updated });
  } catch (error) {
    console.error("Error en PATCH /api/admin/corporate-quotes/[id]:", error);
    return NextResponse.json(
      { error: "No se pudo actualizar la cotización." },
      { status: 500 }
    );
  }
}
