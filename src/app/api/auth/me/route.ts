import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isUserDisabled } from "@/lib/disabled-users";

export async function GET() {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ user: null }, { status: 401 });
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: session.userId },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        cedula: true,
        address: true,
        role: true,
        createdAt: true,
      },
    });

    if (!user) {
      return NextResponse.json({ user: null }, { status: 401 });
    }

    if (user.role !== "ADMIN" && (await isUserDisabled(user.id))) {
      return NextResponse.json(
        { user: null, code: "ACCOUNT_DISABLED" },
        { status: 403 }
      );
    }

    return NextResponse.json({ user });
  } catch {
    return NextResponse.json({ error: "Error consultando perfil" }, { status: 500 });
  }
}
