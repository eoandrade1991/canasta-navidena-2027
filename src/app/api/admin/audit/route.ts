import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getAuditLogs } from "@/lib/audit";

export async function GET(request: Request) {
  const session = await getSessionUser();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q") || "";
  const action = searchParams.get("action") || "ALL";
  const limit = Number(searchParams.get("limit") || "200");

  try {
    const logs = await getAuditLogs({ q, action, limit });
    return NextResponse.json({ logs });
  } catch (error) {
    console.error("Error en GET /api/admin/audit:", error);
    return NextResponse.json(
      { error: "No se pudo cargar el historial de auditoría." },
      { status: 500 }
    );
  }
}
