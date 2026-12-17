import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { isUserDisabled } from "@/lib/disabled-users";
import {
  CancellationActionError,
  createCancellationRequest,
} from "@/lib/cancellations";
import { logAuditEvent } from "@/lib/audit";
import { sendCancellationRequestEmails } from "@/lib/mailer";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }
  if (session.role !== "ADMIN" && (await isUserDisabled(session.userId))) {
    return NextResponse.json(
      { error: "Tu cuenta está inhabilitada.", code: "ACCOUNT_DISABLED" },
      { status: 403 }
    );
  }

  try {
    const { id } = await context.params;
    const body = await request.json().catch(() => ({}));
    const reason = typeof body?.reason === "string" ? body.reason : null;

    const result = await createCancellationRequest({
      subscriptionId: id,
      userId: session.userId,
      reason,
    });

    await Promise.all([
      logAuditEvent({
        actorUserId: session.userId,
        actorName: session.name,
        actorEmail: session.email,
        actorRole: session.role,
        targetUserId: result.subscription.userId,
        targetUserName: result.subscription.user.name,
        action: "CANCEL_REQUEST_CREATE",
        entityType: "CancellationRequest",
        entityId: result.request.id,
        summary: `Cliente solicitó cancelar ${result.subscription.combo.name} (${result.subscription.contractCode}). Motivo: ${reason?.trim() || "No especificado"}.`,
        metadata: {
          subscriptionId: result.subscription.id,
          contractCode: result.subscription.contractCode,
          reason: reason?.trim() || null,
        },
      }),
      sendCancellationRequestEmails({
        clientName: result.subscription.user.name,
        clientEmail: result.subscription.user.email,
        clientPhone: result.subscription.user.phone,
        contractCode: result.subscription.contractCode,
        comboName: result.subscription.combo.name,
        reason,
      }),
    ]);

    return NextResponse.json(
      {
        message:
          "Tu solicitud de cancelación fue enviada al administrador y se notificó por correo.",
        request: {
          id: result.request.id,
          subscriptionId: result.request.subscriptionId,
          reason: result.request.reason,
          status: result.request.status,
          createdAt: result.request.createdAt.toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof CancellationActionError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode }
      );
    }
    console.error("Error POST /api/subscriptions/[id]/cancel-request:", error);
    return NextResponse.json(
      { error: "No se pudo enviar la solicitud de cancelación." },
      { status: 500 }
    );
  }
}
