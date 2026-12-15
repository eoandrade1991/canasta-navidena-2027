import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { verifyEmailVerificationToken } from "@/lib/auth";
import { markEmailVerified } from "@/lib/email-verification";

const verifySchema = z.object({
  token: z.string().trim().min(10, "Token de confirmación inválido."),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = verifySchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Token inválido." },
        { status: 400 }
      );
    }

    const verified = await verifyEmailVerificationToken(parsed.data.token);
    if (!verified) {
      return NextResponse.json(
        {
          error:
            "El enlace de confirmación es inválido o ha expirado. Solicita uno nuevo.",
        },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { id: verified.userId },
      select: { id: true, email: true, name: true },
    });

    if (!user || user.email.toLowerCase() !== verified.email.toLowerCase()) {
      return NextResponse.json(
        { error: "No se encontró la cuenta asociada a este enlace." },
        { status: 400 }
      );
    }

    await markEmailVerified(user.id);

    return NextResponse.json({
      verified: true,
      email: user.email,
      name: user.name,
    });
  } catch (error) {
    console.error("Error en /api/auth/verify-email:", error);
    return NextResponse.json(
      { error: "No se pudo confirmar tu correo electrónico." },
      { status: 500 }
    );
  }
}
