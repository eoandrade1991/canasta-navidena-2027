import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getAdminReferralsData } from "@/lib/referrals";

export async function GET(request: Request) {
  const session = await getSessionUser();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") || "").trim();

  try {
    const data = await getAdminReferralsData(q);
    return NextResponse.json(data);
  } catch (error) {
    console.error("Error en GET /api/admin/referrals:", error);
    return NextResponse.json(
      { error: "No se pudieron cargar los referidos." },
      { status: 500 }
    );
  }
}
