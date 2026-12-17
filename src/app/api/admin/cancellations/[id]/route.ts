import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import {
  CancellationActionError,
  resolveCancellationRequest,
} from "@/lib/cancellations";
import { logAuditEvent } from "@/lib/audit";
import { sendCancellationResolutionEmails } from "@/lib/mailer";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSessionUser();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });
  }

  try {
    const { id } = await context.params;
    const body = await request.json();
    const decision = body?.decision;
    const adminNotes =
      typeof body?.adminNotes === "string" ? body.adminNotes : null;

    if (decision !== "approve" && decision !== "reject") {
      return NextResponse.json(
        { error: "Decisión inválida. Usa 'approve' o 'reject'." },
        { status: 400 }
      );
    }

    const result = await resolveCancellationRequest({
      requestId: id,
      decision,
      adminNotes,
      adminUserId: session.userId,
    });

    const approved = decision === "approve";
    await Promise.all([
      logAuditEvent({
        actorUserId: session.userId,
        actorName: session.name,
        actorEmail: session.email,
        actorRole: session.role,
        targetUserId: result.subscription.userId,
        targetUserName: result.subscription.user.name,
        action: approved ? "CANCEL_REQUEST_APPROVE" : "CANCEL_REQUEST_REJECT",
        entityType: "CancellationRequest",
        entityId: result.request.id,
        summary: `${approved ? "Aprobó" : "Rechazó"} la solicitud de cancelación de ${result.subscription.combo.name} (${result.subscription.contractCode}) para ${result.subscription.user.name}.`,
        metadata: {
          subscriptionId: result.subscription.id,
          contractCode: result.subscription.contractCode,
          approved,
          adminNotes: adminNotes?.trim() || null,
        },
      }),
      sendCancellationResolutionEmails({
        clientName: result.subscription.user.name,
        clientEmail: result.subscription.user.email,
        contractCode: result.subscription.contractCode,
        comboName: result.subscription.combo.name,
        approved,
        adminNotes,
      }),
    ]);

    return NextResponse.json({
      ok: true,
      status: result.request.status,
    });
  } catch (error) {
    if (error instanceof CancellationActionError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode }
      );
    }
    console.error("Error POST /api/admin/cancellations/[id]:", error);
    return NextResponse.json(
      { error: "No se pudo resolver la solicitud de cancelación." },
      { status: 500 }
    );
  }
}
