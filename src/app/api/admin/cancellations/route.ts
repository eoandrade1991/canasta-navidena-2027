import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getCancellationRequestsForAdmin } from "@/lib/cancellations";

export async function GET() {
  const session = await getSessionUser();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });
  }

  try {
    const requests = await getCancellationRequestsForAdmin();
    return NextResponse.json({ requests });
  } catch (error) {
    console.error("Error GET /api/admin/cancellations:", error);
    return NextResponse.json(
      { error: "No se pudieron cargar las solicitudes de cancelación." },
      { status: 500 }
    );
  }
}
