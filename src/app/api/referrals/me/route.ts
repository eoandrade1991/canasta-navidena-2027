import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { isUserDisabled } from "@/lib/disabled-users";
import { getClientReferralSummary } from "@/lib/referrals";

export async function GET() {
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
    const summary = await getClientReferralSummary(session.userId);
    return NextResponse.json(summary);
  } catch (error) {
    console.error("Error en GET /api/referrals/me:", error);
    return NextResponse.json(
      { error: "No se pudo cargar tu información de referidos." },
      { status: 500 }
    );
  }
}
