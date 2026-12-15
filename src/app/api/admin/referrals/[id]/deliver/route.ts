import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import {
  ReferralActionError,
  setReferralRewardDelivery,
} from "@/lib/referrals";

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
