import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { getSiteConfig, updateSiteConfig } from "@/lib/site-config";
import { logAuditEvent } from "@/lib/audit";

const bankAccountSchema = z.object({
  bank: z.string().trim().min(2, "Ingresa el nombre del banco").max(80),
  accountType: z.string().trim().min(2, "Ingresa el tipo de cuenta").max(80),
  accountNumber: z.string().trim().min(3, "Ingresa el número de cuenta").max(50),
  holder: z.string().trim().min(2, "Ingresa el titular").max(120),
});

const siteConfigSchema = z.object({
  phone: z
    .string()
    .trim()
    .min(7, "Ingresa un número celular válido")
    .max(30),
  email: z.string().trim().email("Correo inválido").max(191),
  responsibleName: z
    .string()
    .trim()
    .min(3, "Ingresa el nombre del responsable")
    .max(150),
  bankAccounts: z
    .array(bankAccountSchema)
    .min(1, "Debe existir al menos una cuenta bancaria."),
});

export async function GET() {
  const session = await getSessionUser();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });
  }
  const siteConfig = await getSiteConfig();
  return NextResponse.json({ siteConfig });
}

export async function PATCH(request: Request) {
  const session = await getSessionUser();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const parsed = siteConfigSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Datos inválidos." },
        { status: 400 }
      );
    }

    const previous = await getSiteConfig();
    const siteConfig = await updateSiteConfig(parsed.data);

    await logAuditEvent({
      actorUserId: session.userId,
      actorName: session.name,
      actorEmail: session.email,
      actorRole: session.role,
      action: "SITE_CONFIG_UPDATE",
      entityType: "SiteConfig",
      entityId: "1",
      summary: `Actualizó datos de la página: Teléfono ${previous.phone} → ${siteConfig.phone}, Correo ${siteConfig.email}, ${siteConfig.bankAccounts.length} cuenta(s) bancaria(s).`,
      metadata: {
        previousPhone: previous.phone,
        newPhone: siteConfig.phone,
        newEmail: siteConfig.email,
        responsibleName: siteConfig.responsibleName,
        bankAccountsCount: siteConfig.bankAccounts.length,
      },
    });

    return NextResponse.json({ siteConfig });
  } catch (error) {
    console.error("Error PATCH /api/admin/site-config:", error);
    return NextResponse.json(
      { error: "No se pudo guardar la configuración de la página." },
      { status: 500 }
    );
  }
}
