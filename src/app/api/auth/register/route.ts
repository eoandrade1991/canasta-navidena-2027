import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  createEmailVerificationToken,
  getAppBaseUrl,
} from "@/lib/auth";
import { createPendingVerification } from "@/lib/email-verification";
import { createSubscriptionWithInstallments } from "@/lib/subscriptions";
import { formatDateTimeEcuador } from "@/lib/contract";
import {
  sendAccountVerificationEmail,
  sendWelcomeContractEmail,
} from "@/lib/mailer";
import {
  getOrCreateReferralCode,
  registerReferral,
  validateReferralCode,
} from "@/lib/referrals";
import { logAuditEvent } from "@/lib/audit";

const registerSchema = z.object({
  name: z.string().trim().min(3, "Ingresa tu nombre completo"),
  email: z.string().trim().email("Correo electrónico inválido").toLowerCase(),
  phone: z.string().trim().min(7, "Ingresa un teléfono válido"),
  cedula: z
    .string()
    .trim()
    .min(6, "Ingresa tu número de cédula")
    .max(20, "Cédula demasiado larga"),
  address: z.string().trim().min(5, "Ingresa tu dirección de domicilio"),
  password: z
    .string()
    .min(6, "La contraseña debe tener al menos 6 caracteres"),
  comboCode: z.string().trim().optional(),
  contractAccepted: z.boolean().optional(),
  referralCode: z.string().trim().max(32).optional(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = registerSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Datos inválidos" },
        { status: 400 }
      );
    }

    const {
      name,
      email,
      phone,
      cedula,
      address,
      password,
      comboCode,
      contractAccepted,
      referralCode,
    } = parsed.data;

    if (comboCode && !contractAccepted) {
      return NextResponse.json(
        {
          error:
            "Debes aceptar los términos del Contrato Digital antes de confirmar tu suscripción.",
        },
        { status: 400 }
      );
    }

    const cleanReferralCode = (referralCode || "").trim();
    let validatedReferral: {
      referrerUserId: string;
      referrerName: string;
      code: string;
    } | null = null;

    if (cleanReferralCode) {
      if (!comboCode) {
        return NextResponse.json(
          {
            error: "Para usar un código de referido debes elegir tu primer combo.",
          },
          { status: 400 }
        );
      }
      const refCheck = await validateReferralCode(cleanReferralCode, {
        email,
        cedula,
      });
      if (!refCheck.valid) {
        return NextResponse.json(
          { error: refCheck.error },
          { status: 400 }
        );
      }
      validatedReferral = {
        referrerUserId: refCheck.referrerUserId,
        referrerName: refCheck.referrerName,
        code: refCheck.code,
      };
    }

    const existingEmail = await prisma.user.findUnique({ where: { email } });
    if (existingEmail) {
      return NextResponse.json(
        { error: "Ya existe una cuenta registrada con este correo electrónico." },
        { status: 409 }
      );
    }

    const existingCedula = await prisma.user.findUnique({ where: { cedula } });
    if (existingCedula) {
      return NextResponse.json(
        { error: "Ya existe una cuenta registrada con esta cédula." },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const user = await prisma.user.create({
      data: {
        name,
        email,
        phone,
        cedula,
        address,
        passwordHash,
        role: "CLIENTE",
      },
    });

    let createdSubscription = null;
    if (comboCode) {
      const result = await createSubscriptionWithInstallments({
        userId: user.id,
        comboIdentifier: comboCode,
      });
      createdSubscription = result.subscription;

      if (validatedReferral) {
        await registerReferral({
          referrerUserId: validatedReferral.referrerUserId,
          referredUserId: user.id,
          firstSubscriptionId: createdSubscription.id,
          codeUsed: validatedReferral.code,
        });
      }

      await getOrCreateReferralCode(user.id);

      const monthlyPrice = Number(createdSubscription.combo.monthlyPrice);
      await sendWelcomeContractEmail({
        codigoSuscripcion: createdSubscription.contractCode,
        fechaAceptacion: formatDateTimeEcuador(
          createdSubscription.contractAcceptedAt
        ),
        nombreCliente: user.name,
        cedulaCliente: user.cedula,
        direccionCliente: user.address,
        emailCliente: user.email,
        telefonoCliente: user.phone,
        nombreCombo: createdSubscription.combo.name,
        valorMensual: monthlyPrice.toFixed(2),
        valorTotal: (
          monthlyPrice * createdSubscription.combo.totalMonths
        ).toFixed(2),
        diaLimite: result.dueDay,
      });
    }

    await createPendingVerification(user.id);
    const verificationToken = await createEmailVerificationToken({
      userId: user.id,
      email: user.email,
    });
    const verificationUrl = `${getAppBaseUrl(request)}/verify-email?token=${encodeURIComponent(
      verificationToken
    )}`;
    const verifyMail = await sendAccountVerificationEmail({
      clientName: user.name,
      clientEmail: user.email,
      verificationUrl,
    });

    await logAuditEvent({
      actorUserId: user.id,
      actorName: user.name,
      actorEmail: user.email,
      actorRole: user.role,
      targetUserId: user.id,
      targetUserName: user.name,
      action: "USER_REGISTER",
      entityType: "User",
      entityId: user.id,
      summary: `Se registró nuevo cliente${
        createdSubscription
          ? ` con ${createdSubscription.combo.name} (${createdSubscription.contractCode})`
          : ""
      }${validatedReferral ? ` usando código referido ${validatedReferral.code}` : ""}.`,
      metadata: {
        email: user.email,
        cedula: user.cedula,
        subscriptionId: createdSubscription?.id || null,
        contractCode: createdSubscription?.contractCode || null,
        referralCodeUsed: validatedReferral?.code || null,
      },
    });

    return NextResponse.json(
      {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
        subscriptionId: createdSubscription?.id ?? null,
        requiresVerification: true,
        emailSent: verifyMail.sent,
        ...(process.env.NODE_ENV !== "production" && !verifyMail.sent
          ? { devVerificationUrl: verificationUrl }
          : {}),
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error en /api/auth/register:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "No se pudo completar el registro.",
      },
      { status: 500 }
    );
  }
}
