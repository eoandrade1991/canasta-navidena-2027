import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  createPasswordResetToken,
  getAppBaseUrl,
} from "@/lib/auth";
import { sendPasswordResetEmail } from "@/lib/mailer";

const forgotSchema = z.object({
  email: z.string().trim().email("Correo electrónico inválido.").toLowerCase(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = forgotSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Correo inválido." },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { email: parsed.data.email },
      select: { id: true, email: true, name: true, passwordHash: true },
    });

    let devResetUrl: string | undefined;

    if (user) {
      const token = await createPasswordResetToken({
        userId: user.id,
        email: user.email,
        passwordHash: user.passwordHash,
      });
      const resetUrl = `${getAppBaseUrl(
        request
      )}/reset-password?token=${encodeURIComponent(token)}&uid=${encodeURIComponent(
        user.id
      )}`;
      const mailRes = await sendPasswordResetEmail({
        clientName: user.name,
        clientEmail: user.email,
        resetUrl,
      });
      if (process.env.NODE_ENV !== "production" && !mailRes.sent) {
        devResetUrl = resetUrl;
      }
    }

    return NextResponse.json({
      ok: true,
      message:
        "Si el correo está registrado, enviamos un enlace para restablecer tu contraseña (válido por 1 hora).",
      ...(devResetUrl ? { devResetUrl } : {}),
    });
  } catch (error) {
    console.error("Error en /api/auth/forgot-password:", error);
    return NextResponse.json(
      { error: "No se pudo procesar tu solicitud de restablecimiento." },
      { status: 500 }
    );
  }
}
