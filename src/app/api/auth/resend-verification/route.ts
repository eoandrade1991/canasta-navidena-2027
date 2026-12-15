import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  createEmailVerificationToken,
  getAppBaseUrl,
} from "@/lib/auth";
import { isUserPendingVerification } from "@/lib/email-verification";
import { sendAccountVerificationEmail } from "@/lib/mailer";

const resendSchema = z.object({
  email: z.string().trim().email("Correo electrónico inválido.").toLowerCase(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = resendSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Correo inválido." },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { email: parsed.data.email },
      select: { id: true, email: true, name: true, role: true },
    });

    let devVerificationUrl: string | undefined;

    if (user && (await isUserPendingVerification(user.id, user.role))) {
      const token = await createEmailVerificationToken({
        userId: user.id,
        email: user.email,
      });
      const verificationUrl = `${getAppBaseUrl(
        request
      )}/verify-email?token=${encodeURIComponent(token)}`;
      const mailRes = await sendAccountVerificationEmail({
        clientName: user.name,
        clientEmail: user.email,
        verificationUrl,
      });
      if (process.env.NODE_ENV !== "production" && !mailRes.sent) {
        devVerificationUrl = verificationUrl;
      }
    }

    return NextResponse.json({
      ok: true,
      message:
        "Si tu cuenta está pendiente de confirmación, te hemos reenviado el enlace a tu correo.",
      ...(devVerificationUrl ? { devVerificationUrl } : {}),
    });
  } catch (error) {
    console.error("Error en /api/auth/resend-verification:", error);
    return NextResponse.json(
      { error: "No se pudo reenviar el correo de confirmación." },
      { status: 500 }
    );
  }
}
