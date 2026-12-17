import { NextResponse } from "next/server";
import {
  getContactByUnsubscribeToken,
  setSubscriptionByToken,
} from "@/lib/email-marketing";

function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!domain) return email;
  const visible = local.slice(0, 2);
  return `${visible}${"*".repeat(Math.max(local.length - 2, 2))}@${domain}`;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const token = (searchParams.get("token") || "").trim();

  if (!token) {
    return NextResponse.json(
      { error: "Falta el token de desuscripción." },
      { status: 400 }
    );
  }

  try {
    const contact = await getContactByUnsubscribeToken(token);
    if (!contact) {
      return NextResponse.json(
        { error: "Enlace de desuscripción inválido o expirado." },
        { status: 404 }
      );
    }
    return NextResponse.json({
      contactName: contact.contactName,
      maskedEmail: maskEmail(contact.email),
      subscribed: contact.subscribed,
    });
  } catch (error) {
    console.error("Error GET /api/marketing/unsubscribe:", error);
    return NextResponse.json(
      { error: "No se pudo verificar el estado de suscripción." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const { searchParams } = new URL(request.url);
  const queryToken = (searchParams.get("token") || "").trim();
  const body = await request.json().catch(() => ({}));
  const token = (typeof body?.token === "string" ? body.token : queryToken).trim();
  const action = body?.action === "resubscribe" ? "resubscribe" : "unsubscribe";

  if (!token) {
    return NextResponse.json(
      { error: "Falta el token de desuscripción." },
      { status: 400 }
    );
  }

  try {
    const updated = await setSubscriptionByToken(
      token,
      action === "resubscribe"
    );
    if (!updated) {
      return NextResponse.json(
        { error: "Enlace de desuscripción inválido." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      ok: true,
      subscribed: updated.subscribed,
      contactName: updated.contactName,
      maskedEmail: maskEmail(updated.email),
      message: updated.subscribed
        ? "Te has vuelto a suscribir a nuestros boletines navideños."
        : "Has sido dado de baja de nuestros boletines promocionales.",
    });
  } catch (error) {
    console.error("Error POST /api/marketing/unsubscribe:", error);
    return NextResponse.json(
      { error: "No se pudo actualizar tu preferencia de correos." },
      { status: 500 }
    );
  }
}
