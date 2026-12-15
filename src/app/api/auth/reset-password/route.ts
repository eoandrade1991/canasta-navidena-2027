import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { verifyPasswordResetToken } from "@/lib/auth";
import {
  isUserPendingVerification,
  markEmailVerified,
} from "@/lib/email-verification";

const resetSchema = z.object({
  token: z.string().trim().min(10, "Enlace de restablecimiento inválido."),
  uid: z.string().trim().min(1, "Enlace de restablecimiento incompleto."),
  password: z
    .string()
    .min(6, "La nueva contraseña debe tener al menos 6 caracteres."),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = resetSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Datos inválidos." },
        { status: 400 }
      );
    }

    const { token, uid, password } = parsed.data;
    const user = await prisma.user.findUnique({
      where: { id: uid },
      select: { id: true, email: true, passwordHash: true, role: true },
    });

    if (!user) {
      return NextResponse.json(
        {
          error:
            "El enlace de restablecimiento es inválido o ya fue utilizado. Solicita uno nuevo.",
        },
        { status: 400 }
      );
    }

    const verified = await verifyPasswordResetToken(token, user.passwordHash);
    if (
      !verified ||
      verified.userId !== user.id ||
      verified.email.toLowerCase() !== user.email.toLowerCase()
    ) {
      return NextResponse.json(
        {
          error:
            "El enlace de restablecimiento es inválido, expiró o ya fue utilizado. Solicita uno nuevo.",
        },
        { status: 400 }
      );
    }

    const newHash = await bcrypt.hash(password, 12);
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash: newHash },
    });

    // If user verified ownership of their email via reset link, mark pending verification as verified
    if (await isUserPendingVerification(user.id, user.role)) {
      await markEmailVerified(user.id);
    }

    return NextResponse.json({
      ok: true,
      message: "Tu contraseña ha sido restablecida correctamente.",
    });
  } catch (error) {
    console.error("Error en /api/auth/reset-password:", error);
    return NextResponse.json(
      { error: "No se pudo restablecer tu contraseña." },
      { status: 500 }
    );
  }
}
