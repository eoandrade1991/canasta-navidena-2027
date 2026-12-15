import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { COMPANY_INFO } from "@/lib/constants";
import {
  getSmtpConfigSummary,
  verifyAndSendTestEmail,
} from "@/lib/mailer";

const smtpTestSchema = z.object({
  to: z.string().trim().email("Correo de destino inválido").optional(),
});

export async function GET() {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }
  if (session.role !== "ADMIN") {
    return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });
  }

  return NextResponse.json({ config: getSmtpConfigSummary() });
}

export async function POST(request: Request) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }
  if (session.role !== "ADMIN") {
    return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });
  }

  try {
    const rawBody = await request.json().catch(() => ({}));
    const parsed = smtpTestSchema.safeParse(rawBody);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Correo inválido" },
        { status: 400 }
      );
    }

    const targetEmail =
      parsed.data.to || session.email || COMPANY_INFO.email;
    const result = await verifyAndSendTestEmail(targetEmail);

    return NextResponse.json(result);
  } catch (error) {
    console.error("Error en /api/admin/smtp-test:", error);
    return NextResponse.json(
      { error: "No se pudo ejecutar la prueba SMTP." },
      { status: 500 }
    );
  }
}
