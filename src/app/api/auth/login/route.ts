import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { setSessionCookie } from "@/lib/auth";
import { isUserPendingVerification } from "@/lib/email-verification";
import { isUserDisabled } from "@/lib/disabled-users";

const loginSchema = z.object({
  email: z.string().trim().email("Correo electrónico inválido").toLowerCase(),
  password: z.string().min(1, "Ingresa tu contraseña"),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Credenciales inválidas" },
        { status: 400 }
      );
    }

    const { email, password } = parsed.data;
    const user = await prisma.user.findUnique({ where: { email } });

    if (!user) {
      return NextResponse.json(
        { error: "Correo electrónico o contraseña incorrectos." },
        { status: 401 }
      );
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return NextResponse.json(
        { error: "Correo electrónico o contraseña incorrectos." },
        { status: 401 }
      );
    }

    const pendingVerification = await isUserPendingVerification(user.id, user.role);
    if (pendingVerification) {
      return NextResponse.json(
        {
          error:
            "Debes confirmar tu correo electrónico antes de iniciar sesión. Revisa tu bandeja de entrada o reenvía el enlace.",
          code: "EMAIL_NOT_VERIFIED",
          email: user.email,
        },
        { status: 403 }
      );
    }

    if (user.role !== "ADMIN") {
      const disabledInfo = await isUserDisabled(user.id);
      if (disabledInfo) {
        return NextResponse.json(
          {
            error:
              "Tu cuenta ha sido inhabilitada de la campaña. Tus datos históricos siguen guardados; comunícate con administración si deseas reactivarla.",
            code: "ACCOUNT_DISABLED",
          },
          { status: 403 }
        );
      }
    }

    await setSessionCookie({
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    });

    return NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error("Error en /api/auth/login:", error);
    return NextResponse.json(
      { error: "No se pudo iniciar sesión. Verifica tu conexión a MySQL." },
      { status: 500 }
    );
  }
}
