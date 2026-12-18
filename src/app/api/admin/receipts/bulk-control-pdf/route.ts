import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { getDisabledUsersMap } from "@/lib/disabled-users";
import { getSiteConfig } from "@/lib/site-config";
import { ensureCorporateOrderTables } from "@/lib/corporate-orders";
import { COMPANY_INFO, INSTALLMENT_MONTHS } from "@/lib/constants";
import {
  ControlReceiptItem,
  ReceiptColorMode,
  generateBulkControlReceiptsPdf,
} from "@/lib/pdf";

export async function GET(request: Request) {
  const session = await getSessionUser();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const mode = searchParams.get("mode") === "client" ? "client" : "month";
    const statusFilter =
      searchParams.get("statusFilter") === "PENDING_ONLY"
        ? "PENDING_ONLY"
        : "ALL_ACTIVE";
    const includeCorporate = searchParams.get("includeCorporate") === "1";
    const colorMode: ReceiptColorMode =
      searchParams.get("colorMode") === "bw" ? "bw" : "color";
    const isPreview = searchParams.get("preview") === "1";

    const rawMonth = Number(searchParams.get("month") || "1");
    const monthNumber = Math.min(
      11,
      Math.max(1, Number.isFinite(rawMonth) ? Math.trunc(rawMonth) : 1)
    );
    const userIdParam = (searchParams.get("userId") || "").trim();

    if (mode === "client" && !userIdParam) {
      return NextResponse.json(
        { error: "Selecciona un cliente para generar su talonario." },
        { status: 400 }
      );
    }

    const [disabledMap, siteConfig] = await Promise.all([
      getDisabledUsersMap(),
      getSiteConfig(),
    ]);
    const disabledIds = Array.from(disabledMap.keys());

    let targetUser: { id: string; name: string; email: string } | null = null;
    if (mode === "client") {
      targetUser = await prisma.user.findUnique({
        where: { id: userIdParam },
        select: { id: true, name: true, email: true },
      });
      if (!targetUser) {
        return NextResponse.json(
          { error: "Cliente no encontrado." },
          { status: 404 }
        );
      }
      if (disabledMap.has(targetUser.id)) {
        return NextResponse.json(
          {
            error:
              "Este cliente se encuentra inhabilitado. Reactívalo si deseas generar comprobantes.",
          },
          { status: 400 }
        );
      }
    }

    const items: ControlReceiptItem[] = [];

    // 1. Personal active subscriptions
    const subscriptions = await prisma.subscription.findMany({
      where: {
        status: "ACTIVA",
        ...(mode === "client" && targetUser
          ? { userId: targetUser.id }
          : disabledIds.length > 0
            ? { userId: { notIn: disabledIds } }
            : {}),
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            cedula: true,
            phone: true,
            email: true,
          },
        },
        combo: {
          select: { name: true, totalMonths: true },
        },
        installments: {
          where: {
            ...(mode === "month" ? { monthNumber } : {}),
            ...(statusFilter === "PENDING_ONLY"
              ? { status: { not: "PAGADO" } }
              : {}),
          },
          orderBy: { monthNumber: "asc" },
        },
      },
    });

    for (const sub of subscriptions) {
      for (const inst of sub.installments) {
        items.push({
          contractCode: sub.contractCode,
          clientName: sub.user.name,
          clientCedula: sub.user.cedula,
          clientPhone: sub.user.phone || "-",
          clientEmail: sub.user.email,
          comboName: sub.combo.name,
          monthName: inst.monthName,
          monthNumber: inst.monthNumber,
          year: sub.year,
          amount: Number(inst.amount).toFixed(2),
          totalMonths: sub.combo.totalMonths,
          isCorporate: false,
        });
      }
    }

    // 2. Corporate orders (optional)
    if (includeCorporate) {
      await ensureCorporateOrderTables();
      const orders = await prisma.corporateOrder.findMany({
        where: {
          status: "ACTIVA",
          ...(mode === "client" && targetUser
            ? {
                OR: [
                  { userId: targetUser.id },
                  { email: targetUser.email },
                ],
              }
            : {}),
        },
      });

      if (orders.length > 0) {
        const orderIds = orders.map((o) => o.id);
        const corpInstallments = await prisma.corporateInstallment.findMany({
          where: {
            orderId: { in: orderIds },
            ...(mode === "month" ? { installmentNumber: monthNumber } : {}),
            ...(statusFilter === "PENDING_ONLY"
              ? { status: { not: "PAGADO" } }
              : {}),
          },
          orderBy: { installmentNumber: "asc" },
        });

        const orderMap = new Map(orders.map((o) => [o.id, o]));
        for (const inst of corpInstallments) {
          const order = orderMap.get(inst.orderId);
          if (!order) continue;
          items.push({
            contractCode: order.orderCode,
            clientName: `${order.companyName} (${order.contactName})`,
            clientCedula: order.ruc || "Empresarial",
            clientPhone: order.phone || "-",
            clientEmail: order.email,
            comboName: `${order.customizationTitle} (${order.basketQuantity} canastas)`,
            monthName: inst.label,
            monthNumber: inst.installmentNumber,
            year: COMPANY_INFO.campaignYear,
            amount: Number(inst.amount).toFixed(2),
            totalMonths: order.totalInstallments,
            isCorporate: true,
          });
        }
      }
    }

    // Sort results
    if (mode === "month") {
      items.sort((a, b) => {
        const nameCmp = a.clientName.localeCompare(b.clientName, "es", {
          sensitivity: "base",
        });
        if (nameCmp !== 0) return nameCmp;
        const codeCmp = a.contractCode.localeCompare(b.contractCode);
        if (codeCmp !== 0) return codeCmp;
        return a.monthNumber - b.monthNumber;
      });
    } else {
      items.sort((a, b) => {
        const codeCmp = a.contractCode.localeCompare(b.contractCode);
        if (codeCmp !== 0) return codeCmp;
        return a.monthNumber - b.monthNumber;
      });
    }

    if (isPreview) {
      return NextResponse.json({
        count: items.length,
        pages: Math.ceil(items.length / 4),
      });
    }

    if (items.length === 0) {
      return NextResponse.json(
        {
          error:
            "No hay comprobantes para generar con los filtros seleccionados.",
        },
        { status: 404 }
      );
    }

    const pdfBytes = await generateBulkControlReceiptsPdf(items, {
      colorMode,
      siteConfig,
    });

    const slugMonth = (
      INSTALLMENT_MONTHS[monthNumber - 1]?.monthName || `Mes-${monthNumber}`
    ).replace(/\s+/g, "-");
    const slugClient = (targetUser?.name || "cliente")
      .replace(/[^a-zA-Z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 35);
    const filename =
      mode === "client"
        ? `Talonario-Control-${slugClient}-4xA4.pdf`
        : `Comprobantes-Control-${slugMonth}-${COMPANY_INFO.campaignYear}-4xA4.pdf`;

    return new NextResponse(Buffer.from(pdfBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (error) {
    console.error("Error GET /api/admin/receipts/bulk-control-pdf:", error);
    return NextResponse.json(
      { error: "No se pudo generar el PDF de comprobantes." },
      { status: 500 }
    );
  }
}
