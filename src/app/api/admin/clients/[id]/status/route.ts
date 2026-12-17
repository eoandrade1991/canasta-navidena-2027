import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { disableUserAccount, enableUserAccount } from "@/lib/disabled-users";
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
    const action = body?.action;
    const reason = typeof body?.reason === "string" ? body.reason : null;

    if (action !== "disable" && action !== "enable") {
      return NextResponse.json(
        { error: "Acción inválida. Usa 'disable' o 'enable'." },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { id },
      select: { id: true, name: true, role: true },
    });

    if (!user) {
      return NextResponse.json(
        { error: "Usuario no encontrado." },
        { status: 404 }
      );
    }

    if (user.role === "ADMIN") {
      return NextResponse.json(
        { error: "No se puede inhabilitar una cuenta de administrador." },
        { status: 400 }
      );
    }

    if (action === "disable") {
      const info = await disableUserAccount({
        userId: id,
        reason,
        disabledBy: session.userId,
      });
      await logAuditEvent({
        actorUserId: session.userId,
        actorName: session.name,
        actorEmail: session.email,
        actorRole: session.role,
        targetUserId: id,
        targetUserName: user.name,
        action: "CLIENT_DISABLE",
        entityType: "User",
        entityId: id,
        summary: `Inhabilitó a ${user.name}. Motivo: ${info.reason || "No especificado"}.`,
        metadata: { reason: info.reason },
      });
      return NextResponse.json({
        ok: true,
        status: "disabled",
        disabledAt: info.disabledAt.toISOString(),
        reason: info.reason,
      });
    }

    await enableUserAccount(id);
    await logAuditEvent({
      actorUserId: session.userId,
      actorName: session.name,
      actorEmail: session.email,
      actorRole: session.role,
      targetUserId: id,
      targetUserName: user.name,
      action: "CLIENT_ENABLE",
      entityType: "User",
      entityId: id,
      summary: `Reactivó la cuenta de ${user.name}.`,
    });
    return NextResponse.json({
      ok: true,
      status: "active",
    });
  } catch (error) {
    console.error("Admin client status error:", error);
    return NextResponse.json(
      { error: "No se pudo actualizar el estado del cliente." },
      { status: 500 }
    );
  }
}
