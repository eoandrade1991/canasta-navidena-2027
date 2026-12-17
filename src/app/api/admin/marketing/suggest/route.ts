import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { generateAiMarketingSuggestion } from "@/lib/email-marketing";

const suggestSchema = z.object({
  audience: z.enum(["ALL", "EMPRESA", "PERSONA"]).default("ALL"),
  topic: z.string().trim().max(300).optional(),
});

export async function POST(request: Request) {
  const session = await getSessionUser();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });
  }

  try {
    const body = await request.json().catch(() => ({}));
    const parsed = suggestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Datos inválidos" },
        { status: 400 }
      );
    }

    const result = await generateAiMarketingSuggestion(parsed.data);
    return NextResponse.json(result);
  } catch (error) {
    console.error("Error POST /api/admin/marketing/suggest:", error);
    return NextResponse.json(
      { error: "No se pudo generar la sugerencia promocional." },
      { status: 500 }
    );
  }
}
