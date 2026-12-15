import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { sendCorporateQuoteAdminEmail } from "@/lib/mailer";

const corporateQuoteSchema = z.object({
  companyName: z.string().trim().min(2, "Ingresa el nombre de tu empresa"),
  contactName: z.string().trim().min(2, "Ingresa el nombre de contacto"),
  email: z.string().trim().email("Ingresa un correo electrónico válido"),
  phone: z.string().trim().min(7, "Ingresa un número de teléfono válido"),
  quantity: z.coerce
    .number()
    .int()
    .min(10, "Los pedidos corporativos aplican a partir de 10 canastas"),
  notes: z.string().trim().max(1500).optional().default(""),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = corporateQuoteSchema.safeParse(body);

    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0]?.message || "Datos inválidos";
      return NextResponse.json({ error: firstIssue }, { status: 400 });
    }

    const quote = await prisma.corporateQuote.create({
      data: {
        companyName: parsed.data.companyName,
        contactName: parsed.data.contactName,
        email: parsed.data.email,
        phone: parsed.data.phone,
        quantity: parsed.data.quantity,
        notes: parsed.data.notes || null,
      },
    });

    await sendCorporateQuoteAdminEmail({
      companyName: quote.companyName,
      contactName: quote.contactName,
      email: quote.email,
      phone: quote.phone,
      quantity: quote.quantity,
      notes: quote.notes,
    });

    return NextResponse.json(
      {
        message: "Cotización corporativa registrada con éxito.",
        quoteId: quote.id,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error creando cotización corporativa:", error);
    return NextResponse.json(
      {
        error:
          "No se pudo guardar la cotización en la base de datos. Verifica la conexión o contáctanos por WhatsApp.",
      },
      { status: 500 }
    );
  }
}
