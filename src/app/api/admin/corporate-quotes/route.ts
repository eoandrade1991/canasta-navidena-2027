import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";

export async function GET() {
  const session = await getSessionUser();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });
  }

  try {
    const quotes = await prisma.corporateQuote.findMany({
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({
      quotes: quotes.map((q) => ({
        ...q,
        createdAt: q.createdAt.toISOString(),
        updatedAt: q.updatedAt.toISOString(),
      })),
    });
  } catch (error) {
    console.error("Error en GET /api/admin/corporate-quotes:", error);
    return NextResponse.json(
      { error: "No se pudieron cargar las cotizaciones." },
      { status: 500 }
    );
  }
}
