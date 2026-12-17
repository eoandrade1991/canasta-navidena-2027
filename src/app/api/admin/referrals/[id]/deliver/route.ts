import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import {
  ReferralActionError,
  setReferralRewardDelivery,
} from "@/lib/referrals";
import { logAuditEvent } from "@/lib/audit";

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
    const delivered = body?.delivered;

    if (typeof delivered !== "boolean") {
      return NextResponse.json(
        { error: "El campo 'delivered' debe ser booleano." },
        { status: 400 }
      );
    }

    const result = await setReferralRewardDelivery({
      referralId: id,
      delivered,
      adminUserId: session.userId,
    });

    await logAuditEvent({
      actorUserId: session.userId,
      actorName: session.name,
      actorEmail: session.email,
      actorRole: session.role,
      action: "REFERRAL_DELIVER",
      entityType: "Referral",
      entityId: id,
      summary: delivered
        ? `Confirmó entrega de premio (1 pollo) para referido ${id}.`
        : `Revirtió entrega de premio para referido ${id}.`,
      metadata: { delivered },
    });

    return NextResponse.json({
      ok: true,
      rewardDeliveredAt: result.rewardDeliveredAt
        ? result.rewardDeliveredAt.toISOString()
        : null,
    });
  } catch (error) {
    if (error instanceof ReferralActionError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode }
      );
    }
    console.error("Error en POST /api/admin/referrals/[id]/deliver:", error);
    return NextResponse.json(
      { error: "No se pudo actualizar la entrega del premio." },
      { status: 500 }
    );
  }
}
