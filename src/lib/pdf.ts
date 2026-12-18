import { PDFDocument, StandardFonts, rgb, PDFFont, PDFPage } from "pdf-lib";
import {
  ContractData,
  getStructuredContractSections,
} from "@/lib/contract";
import { DEFAULT_SITE_CONFIG, SiteConfigData } from "@/lib/constants";

// Convert non-WinAnsi characters safely for pdf-lib StandardFonts
function toWinAnsi(text: string): string {
  return text
    .replace(/[\u2014\u2013]/g, "-")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/\u2022/g, "*")
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, "");
}

function wrapText(
  text: string,
  font: PDFFont,
  fontSize: number,
  maxWidth: number
): string[] {
  const safe = toWinAnsi(text);
  const words = safe.split(/\s+/);
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export async function generateContractPdf(
  data: ContractData
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontItalic = await pdfDoc.embedFont(StandardFonts.TimesRomanItalic);

  const pine = rgb(15 / 255, 61 / 255, 46 / 255);
  const gold = rgb(212 / 255, 175 / 255, 55 / 255);
  const red = rgb(200 / 255, 35 / 255, 51 / 255);
  const ink = rgb(31 / 255, 41 / 255, 51 / 255);
  const muted = rgb(90 / 255, 102 / 255, 114 / 255);

  const pageWidth = 595.28; // A4
  const pageHeight = 841.89;
  const marginX = 48;
  const maxWidth = pageWidth - marginX * 2;

  let page = pdfDoc.addPage([pageWidth, pageHeight]);
  let y = pageHeight - 44;

  // Header Banner
  page.drawRectangle({
    x: 0,
    y: pageHeight - 96,
    width: pageWidth,
    height: 96,
    color: pine,
  });
  page.drawRectangle({
    x: 0,
    y: pageHeight - 100,
    width: pageWidth,
    height: 4,
    color: gold,
  });

  page.drawText(toWinAnsi("INEGO INDUSTRIAS - CAMPAÑA CANASTA NAVIDEÑA 2027"), {
    x: marginX,
    y: pageHeight - 36,
    size: 10,
    font: fontBold,
    color: gold,
  });

  page.drawText(
    toWinAnsi("CONTRATO DIGITAL DE PLAN DE AHORRO Y COMPRAVENTA PROGRAMADA"),
    {
      x: marginX,
      y: pageHeight - 58,
      size: 12.5,
      font: fontBold,
      color: rgb(1, 1, 1),
    }
  );

  page.drawText(
    toWinAnsi(
      `Código: ${data.codigoSuscripcion}   |   Aceptado: ${data.fechaAceptacion}`
    ),
    {
      x: marginX,
      y: pageHeight - 78,
      size: 9.5,
      font: fontRegular,
      color: rgb(0.92, 0.92, 0.92),
    }
  );

  y = pageHeight - 124;

  const ensureSpace = (needed: number) => {
    if (y - needed < 54) {
      page = pdfDoc.addPage([pageWidth, pageHeight]);
      y = pageHeight - 54;
    }
  };

  // Summary box
  page.drawRectangle({
    x: marginX,
    y: y - 54,
    width: maxWidth,
    height: 54,
    color: rgb(250 / 255, 248 / 255, 245 / 255),
    borderColor: gold,
    borderWidth: 1,
  });

  page.drawText(toWinAnsi(`Cliente: ${data.nombreCliente} (C.I. ${data.cedulaCliente})`), {
    x: marginX + 12,
    y: y - 18,
    size: 9.5,
    font: fontBold,
    color: pine,
  });
  page.drawText(toWinAnsi(`Plan: ${data.nombreCombo}`), {
    x: marginX + 12,
    y: y - 33,
    size: 9.5,
    font: fontRegular,
    color: ink,
  });
  page.drawText(
    toWinAnsi(
      `Cuota Mensual: USD $${data.valorMensual} por mes (11 cuotas)   |   Día límite: ${data.diaLimite} de cada mes`
    ),
    {
      x: marginX + 12,
      y: y - 47,
      size: 9,
      font: fontBold,
      color: red,
    }
  );

  y -= 74;

  const sections = getStructuredContractSections(data);

  for (const section of sections) {
    ensureSpace(34);
    page.drawText(toWinAnsi(section.heading), {
      x: marginX,
      y,
      size: 10.5,
      font: fontBold,
      color: pine,
    });
    y -= 6;
    page.drawLine({
      start: { x: marginX, y },
      end: { x: pageWidth - marginX, y },
      thickness: 0.6,
      color: gold,
    });
    y -= 14;

    for (const paragraph of section.paragraphs) {
      const lines = wrapText(paragraph, fontRegular, 9.5, maxWidth);
      for (const line of lines) {
        ensureSpace(15);
        page.drawText(line, {
          x: marginX,
          y,
          size: 9.5,
          font: fontRegular,
          color: ink,
        });
        y -= 13.5;
      }
      y -= 4;
    }

    if (section.bullets) {
      for (const bullet of section.bullets) {
        const lines = wrapText(`- ${bullet}`, fontRegular, 9.5, maxWidth - 14);
        for (const line of lines) {
          ensureSpace(15);
          page.drawText(line, {
            x: marginX + 10,
            y,
            size: 9.5,
            font: fontRegular,
            color: ink,
          });
          y -= 13.5;
        }
      }
      y -= 6;
    }
    y -= 6;
  }

  // Pie de Firma Dual: Proveedor (Inez Espín Ayala) y Cliente
  ensureSpace(145);
  y -= 10;

  page.drawLine({
    start: { x: marginX, y },
    end: { x: pageWidth - marginX, y },
    thickness: 1,
    color: pine,
  });
  y -= 16;

  page.drawText(toWinAnsi("FIRMAS Y CONSTANCIA DE ACEPTACIÓN DIGITAL"), {
    x: marginX,
    y,
    size: 9,
    font: fontBold,
    color: muted,
  });
  y -= 14;

  const boxGap = 18;
  const boxWidth = (maxWidth - boxGap) / 2;
  const boxHeight = 104;
  const boxBottomY = y - boxHeight;

  const leftX = marginX;
  const rightX = marginX + boxWidth + boxGap;

  // Box Izquierdo: EL PROVEEDOR
  page.drawRectangle({
    x: leftX,
    y: boxBottomY,
    width: boxWidth,
    height: boxHeight,
    color: rgb(250 / 255, 248 / 255, 245 / 255),
    borderColor: gold,
    borderWidth: 0.8,
  });

  const cfg = data.siteConfig || DEFAULT_SITE_CONFIG;

  page.drawText(toWinAnsi(cfg.responsibleName), {
    x: leftX + 16,
    y: y - 24,
    size: 14,
    font: fontItalic,
    color: pine,
  });
  page.drawLine({
    start: { x: leftX + 14, y: y - 34 },
    end: { x: leftX + boxWidth - 14, y: y - 34 },
    thickness: 0.7,
    color: pine,
  });
  page.drawText(toWinAnsi("EL PROVEEDOR"), {
    x: leftX + 14,
    y: y - 47,
    size: 8.5,
    font: fontBold,
    color: red,
  });
  page.drawText(toWinAnsi(cfg.responsibleName), {
    x: leftX + 14,
    y: y - 60,
    size: 9.5,
    font: fontBold,
    color: pine,
  });
  page.drawText(toWinAnsi("Representante - INEGO INDUSTRIAS"), {
    x: leftX + 14,
    y: y - 73,
    size: 8.5,
    font: fontRegular,
    color: ink,
  });
  page.drawText(toWinAnsi(`Tel: ${cfg.phone}`), {
    x: leftX + 14,
    y: y - 85,
    size: 8,
    font: fontRegular,
    color: muted,
  });
  page.drawText(toWinAnsi(cfg.email), {
    x: leftX + 14,
    y: y - 96,
    size: 8,
    font: fontRegular,
    color: muted,
  });

  // Box Derecho: EL CLIENTE
  page.drawRectangle({
    x: rightX,
    y: boxBottomY,
    width: boxWidth,
    height: boxHeight,
    color: rgb(250 / 255, 248 / 255, 245 / 255),
    borderColor: gold,
    borderWidth: 0.8,
  });

  page.drawText(toWinAnsi(data.nombreCliente.slice(0, 32)), {
    x: rightX + 16,
    y: y - 24,
    size: 13,
    font: fontItalic,
    color: pine,
  });
  page.drawLine({
    start: { x: rightX + 14, y: y - 34 },
    end: { x: rightX + boxWidth - 14, y: y - 34 },
    thickness: 0.7,
    color: pine,
  });
  page.drawText(toWinAnsi("EL CLIENTE"), {
    x: rightX + 14,
    y: y - 47,
    size: 8.5,
    font: fontBold,
    color: red,
  });
  page.drawText(toWinAnsi(data.nombreCliente.slice(0, 34)), {
    x: rightX + 14,
    y: y - 60,
    size: 9.5,
    font: fontBold,
    color: pine,
  });
  page.drawText(toWinAnsi(`C.I.: ${data.cedulaCliente} | Tel: ${data.telefonoCliente}`), {
    x: rightX + 14,
    y: y - 73,
    size: 8,
    font: fontRegular,
    color: ink,
  });
  page.drawText(toWinAnsi(data.emailCliente.slice(0, 38)), {
    x: rightX + 14,
    y: y - 85,
    size: 8,
    font: fontRegular,
    color: muted,
  });
  page.drawText(toWinAnsi(`Aceptado: ${data.fechaAceptacion.slice(0, 32)}`), {
    x: rightX + 14,
    y: y - 96,
    size: 7.5,
    font: fontBold,
    color: pine,
  });

  // Page numbers
  const pages = pdfDoc.getPages();
  pages.forEach((p, idx) => {
    p.drawText(
      toWinAnsi(
        `INEGO INDUSTRIAS - Canasta Navideña 2027 | Contrato ${data.codigoSuscripcion} | Página ${
          idx + 1
        } de ${pages.length}`
      ),
      {
        x: marginX,
        y: 24,
        size: 8,
        font: fontRegular,
        color: muted,
      }
    );
  });

  return pdfDoc.save();
}

export type ReceiptColorMode = "color" | "bw";

export interface ReceiptPdfData {
  receiptCode: string;
  contractCode: string;
  clientName: string;
  clientCedula: string;
  clientPhone?: string;
  clientEmail: string;
  comboName: string;
  monthName: string;
  monthNumber: number;
  year: number;
  amount: string;
  paymentMethod: string;
  referenceNumber: string;
  paidAt: string;
  paidCount: number;
  totalMonths: number;
  siteConfig?: SiteConfigData;
  colorMode?: ReceiptColorMode;
}

export interface ControlReceiptItem {
  contractCode: string;
  clientName: string;
  clientCedula: string;
  clientPhone: string;
  clientEmail: string;
  comboName: string;
  monthName: string;
  monthNumber: number;
  year: number;
  amount: string;
  totalMonths: number;
  isCorporate?: boolean;
}

const A4_WIDTH = 595.28;
const A4_HEIGHT = 841.89;
const A6_WIDTH = A4_WIDTH / 2; // 297.64 pt (10.5 cm)
const A6_HEIGHT = A4_HEIGHT / 2; // 420.945 pt (14.85 cm)

function wrapTextToWidth(
  text: string,
  font: PDFFont,
  fontSize: number,
  maxWidth: number,
  maxLines = 2
): string[] {
  const safe = toWinAnsi((text || "").trim());
  if (!safe) return ["-"];

  const words = safe.split(/\s+/);
  const lines: string[] = [];
  let current = "";

  const pushTruncated = (value: string) => {
    let trimmed = value;
    const ellipsis = "...";
    while (
      trimmed.length > 1 &&
      font.widthOfTextAtSize(`${trimmed}${ellipsis}`, fontSize) > maxWidth
    ) {
      trimmed = trimmed.slice(0, -1);
    }
    lines.push(`${trimmed}${ellipsis}`);
  };

  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    const candidate = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
      current = candidate;
      continue;
    }

    if (current) {
      lines.push(current);
      if (lines.length === maxLines - 1) {
        const rest = words.slice(i).join(" ");
        if (font.widthOfTextAtSize(rest, fontSize) <= maxWidth) {
          lines.push(rest);
        } else {
          pushTruncated(rest);
        }
        return lines;
      }
      current = word;
    } else {
      // Single long word (e.g. email address)
      let chunk = "";
      for (let c = 0; c < word.length; c++) {
        const test = chunk + word[c];
        if (font.widthOfTextAtSize(test, fontSize) <= maxWidth) {
          chunk = test;
        } else {
          lines.push(chunk);
          if (lines.length === maxLines - 1) {
            const rest = word.slice(c) + (i + 1 < words.length ? ` ${words.slice(i + 1).join(" ")}` : "");
            if (font.widthOfTextAtSize(rest, fontSize) <= maxWidth) {
              lines.push(rest);
            } else {
              pushTruncated(rest);
            }
            return lines;
          }
          chunk = word[c];
        }
      }
      current = chunk;
    }
  }

  if (current) {
    if (lines.length < maxLines) {
      lines.push(current);
    } else {
      const last = `${lines.pop()} ${current}`;
      pushTruncated(last);
    }
  }

  return lines.length > 0 ? lines : ["-"];
}

function getReceiptPalette(colorMode: ReceiptColorMode) {
  if (colorMode === "bw") {
    return {
      isBw: true,
      cardBorder: rgb(0.22, 0.22, 0.22),
      headerBg: rgb(1, 1, 1),
      headerAccent: rgb(0.18, 0.18, 0.18),
      headerEyebrow: rgb(0.32, 0.32, 0.32),
      headerTitle: rgb(0.08, 0.08, 0.08),
      headerSub: rgb(0.32, 0.32, 0.32),
      badgeBg: rgb(1, 1, 1),
      badgeBorder: rgb(0.15, 0.15, 0.15),
      badgeText: rgb(0.1, 0.1, 0.1),
      label: rgb(0.12, 0.12, 0.12),
      ink: rgb(0.14, 0.14, 0.14),
      muted: rgb(0.38, 0.38, 0.38),
      highlight: rgb(0.08, 0.08, 0.08),
      boxBg: rgb(1, 1, 1),
      boxBorder: rgb(0.35, 0.35, 0.35),
      divider: rgb(0.65, 0.65, 0.65),
      lineWrite: rgb(0.45, 0.45, 0.45),
      cutLine: rgb(0.62, 0.62, 0.62),
    };
  }

  return {
    isBw: false,
    cardBorder: rgb(212 / 255, 175 / 255, 55 / 255),
    headerBg: rgb(15 / 255, 61 / 255, 46 / 255),
    headerAccent: rgb(212 / 255, 175 / 255, 55 / 255),
    headerEyebrow: rgb(212 / 255, 175 / 255, 55 / 255),
    headerTitle: rgb(1, 1, 1),
    headerSub: rgb(0.9, 0.9, 0.9),
    badgeBg: rgb(16 / 255, 130 / 255, 76 / 255),
    badgeBorder: rgb(16 / 255, 130 / 255, 76 / 255),
    badgeText: rgb(1, 1, 1),
    label: rgb(15 / 255, 61 / 255, 46 / 255),
    ink: rgb(31 / 255, 41 / 255, 51 / 255),
    muted: rgb(90 / 255, 102 / 255, 114 / 255),
    highlight: rgb(16 / 255, 130 / 255, 76 / 255),
    boxBg: rgb(250 / 255, 248 / 255, 245 / 255),
    boxBorder: rgb(212 / 255, 175 / 255, 55 / 255),
    divider: rgb(212 / 255, 175 / 255, 55 / 255),
    lineWrite: rgb(120 / 255, 130 / 255, 140 / 255),
    cutLine: rgb(175 / 255, 182 / 255, 188 / 255),
  };
}

function drawReceiptCardBase(
  page: PDFPage,
  originX: number,
  originY: number,
  palette: ReturnType<typeof getReceiptPalette>
) {
  const outerPad = 10;
  const cardX = originX + outerPad;
  const cardY = originY + outerPad;
  const cardW = A6_WIDTH - outerPad * 2;
  const cardH = A6_HEIGHT - outerPad * 2;

  page.drawRectangle({
    x: cardX,
    y: cardY,
    width: cardW,
    height: cardH,
    color: rgb(1, 1, 1),
    borderColor: palette.cardBorder,
    borderWidth: 0.9,
  });

  return { cardX, cardY, cardW, cardH, topY: cardY + cardH, innerPad: 11 };
}

function drawCardSignaturesAndFooter(params: {
  page: PDFPage;
  cardX: number;
  cardY: number;
  cardW: number;
  innerPad: number;
  responsibleName: string;
  footerLine1: string;
  footerLine2: string;
  fontRegular: PDFFont;
  fontBold: PDFFont;
  palette: ReturnType<typeof getReceiptPalette>;
}) {
  const {
    page,
    cardX,
    cardY,
    cardW,
    innerPad,
    responsibleName,
    footerLine1,
    footerLine2,
    fontRegular,
    fontBold,
    palette,
  } = params;

  const contentX = cardX + innerPad;
  const contentW = cardW - innerPad * 2;
  const sigGap = 18;
  const sigW = (contentW - sigGap) / 2;
  const sigY = cardY + 52;

  // Left signature (Cliente)
  page.drawLine({
    start: { x: contentX, y: sigY },
    end: { x: contentX + sigW, y: sigY },
    thickness: 0.7,
    color: palette.lineWrite,
  });
  const leftLabel = toWinAnsi("Firma Cliente");
  const leftW = fontBold.widthOfTextAtSize(leftLabel, 6.8);
  page.drawText(leftLabel, {
    x: contentX + (sigW - leftW) / 2,
    y: sigY - 9,
    size: 6.8,
    font: fontBold,
    color: palette.label,
  });

  // Right signature (Inez Espin Ayala)
  const rightX = contentX + sigW + sigGap;
  page.drawLine({
    start: { x: rightX, y: sigY },
    end: { x: rightX + sigW, y: sigY },
    thickness: 0.7,
    color: palette.lineWrite,
  });
  const rightLabel = toWinAnsi(`Firma ${responsibleName}`);
  const rightWrapped = wrapTextToWidth(rightLabel, fontBold, 6.5, sigW + 6, 1)[0];
  const rightW = fontBold.widthOfTextAtSize(rightWrapped, 6.5);
  page.drawText(rightWrapped, {
    x: rightX + (sigW - rightW) / 2,
    y: sigY - 9,
    size: 6.5,
    font: fontBold,
    color: palette.label,
  });

  // Divider + compact footer
  page.drawLine({
    start: { x: contentX, y: cardY + 31 },
    end: { x: contentX + contentW, y: cardY + 31 },
    thickness: 0.6,
    color: palette.divider,
  });

  const f1 = wrapTextToWidth(footerLine1, fontRegular, 6, contentW, 1)[0];
  const f1W = fontRegular.widthOfTextAtSize(f1, 6);
  page.drawText(f1, {
    x: contentX + (contentW - f1W) / 2,
    y: cardY + 21,
    size: 6,
    font: fontRegular,
    color: palette.muted,
  });

  const f2 = wrapTextToWidth(footerLine2, fontRegular, 5.7, contentW, 1)[0];
  const f2W = fontRegular.widthOfTextAtSize(f2, 5.7);
  page.drawText(f2, {
    x: contentX + (contentW - f2W) / 2,
    y: cardY + 12,
    size: 5.7,
    font: fontRegular,
    color: palette.muted,
  });
}

function drawOfficialReceiptCard(params: {
  page: PDFPage;
  originX: number;
  originY: number;
  data: ReceiptPdfData;
  fontRegular: PDFFont;
  fontBold: PDFFont;
  palette: ReturnType<typeof getReceiptPalette>;
}) {
  const { page, originX, originY, data, fontRegular, fontBold, palette } =
    params;
  const receiptCfg = data.siteConfig || DEFAULT_SITE_CONFIG;
  const { cardX, cardY, cardW, topY, innerPad } = drawReceiptCardBase(
    page,
    originX,
    originY,
    palette
  );
  const contentX = cardX + innerPad;
  const contentW = cardW - innerPad * 2;
  const headerH = 54;

  // Header
  page.drawRectangle({
    x: cardX,
    y: topY - headerH,
    width: cardW,
    height: headerH,
    color: palette.headerBg,
  });
  page.drawRectangle({
    x: cardX,
    y: topY - headerH - 2.5,
    width: cardW,
    height: 2.5,
    color: palette.headerAccent,
  });

  page.drawText(toWinAnsi("INEGO INDUSTRIAS - CANASTA NAVIDEÑA 2027"), {
    x: contentX,
    y: topY - 15,
    size: 6.8,
    font: fontBold,
    color: palette.headerEyebrow,
  });
  page.drawText(toWinAnsi("RECIBO OFICIAL DE PAGO"), {
    x: contentX,
    y: topY - 31,
    size: 11.2,
    font: fontBold,
    color: palette.headerTitle,
  });
  page.drawText(toWinAnsi(`N.° de Recibo: ${data.receiptCode}`), {
    x: contentX,
    y: topY - 45,
    size: 7.4,
    font: fontRegular,
    color: palette.headerSub,
  });

  // PAGADO Badge
  const badgeW = 54;
  const badgeH = 17;
  const badgeX = cardX + cardW - innerPad - badgeW;
  const badgeY = topY - 34;
  page.drawRectangle({
    x: badgeX,
    y: badgeY,
    width: badgeW,
    height: badgeH,
    color: palette.badgeBg,
    borderColor: palette.badgeBorder,
    borderWidth: palette.isBw ? 0.9 : 0,
  });
  const badgeText = "PAGADO";
  const badgeTW = fontBold.widthOfTextAtSize(badgeText, 7.6);
  page.drawText(badgeText, {
    x: badgeX + (badgeW - badgeTW) / 2,
    y: badgeY + 5.5,
    size: 7.6,
    font: fontBold,
    color: palette.badgeText,
  });

  let y = topY - headerH - 16;
  const labelW = 68;
  const valueX = contentX + labelW;
  const valueMaxW = contentW - labelW;

  const clientRows: [string, string][] = [
    ["Cliente:", data.clientName],
    ["Cédula:", data.clientCedula],
    ...(data.clientPhone ? ([["Teléfono:", data.clientPhone]] as [string, string][]) : []),
    ["Correo:", data.clientEmail],
    ["Contrato:", data.contractCode],
    ["Plan / Combo:", data.comboName],
    [
      "Cuota:",
      `${data.monthName} ${data.year} (${data.monthNumber} de ${data.totalMonths})`,
    ],
  ];

  for (const [label, value] of clientRows) {
    const lines = wrapTextToWidth(value, fontRegular, 7.6, valueMaxW, 2);
    page.drawText(toWinAnsi(label), {
      x: contentX,
      y,
      size: 7.5,
      font: fontBold,
      color: palette.label,
    });
    for (let li = 0; li < lines.length; li++) {
      page.drawText(lines[li], {
        x: valueX,
        y: y - li * 9.5,
        size: 7.6,
        font: fontRegular,
        color: palette.ink,
      });
    }
    y -= Math.max(13.5, lines.length * 9.5 + 4);
  }

  // Payment confirmation summary box
  y -= 2;
  const boxH = 92;
  const boxY = y - boxH;
  page.drawRectangle({
    x: contentX,
    y: boxY,
    width: contentW,
    height: boxH,
    color: palette.boxBg,
    borderColor: palette.boxBorder,
    borderWidth: 0.75,
  });

  page.drawText(toWinAnsi("DETALLE DEL PAGO CONFIRMADO"), {
    x: contentX + 8,
    y: boxY + boxH - 13,
    size: 6.5,
    font: fontBold,
    color: palette.label,
  });

  const payRows: [string, string, boolean][] = [
    ["Monto Recibido:", `USD $${data.amount}`, true],
    ["Método:", data.paymentMethod, false],
    ["Referencia:", data.referenceNumber, false],
    ["Confirmación:", data.paidAt, false],
    [
      "Progreso:",
      `${data.paidCount} de ${data.totalMonths} cuotas pagadas`,
      false,
    ],
  ];

  let py = boxY + boxH - 27;
  const pLabelW = 68;
  const pValueX = contentX + 8 + pLabelW;
  const pValueMaxW = contentW - 16 - pLabelW;

  for (const [label, value, isAmount] of payRows) {
    page.drawText(toWinAnsi(label), {
      x: contentX + 8,
      y: py,
      size: 7.2,
      font: fontBold,
      color: palette.label,
    });
    const textLine = wrapTextToWidth(
      value,
      isAmount ? fontBold : fontRegular,
      isAmount ? 8.2 : 7.1,
      pValueMaxW,
      1
    )[0];
    page.drawText(textLine, {
      x: pValueX,
      y: py,
      size: isAmount ? 8.2 : 7.1,
      font: isAmount ? fontBold : fontRegular,
      color: isAmount ? palette.highlight : palette.ink,
    });
    py -= 13.8;
  }

  drawCardSignaturesAndFooter({
    page,
    cardX,
    cardY,
    cardW,
    innerPad,
    responsibleName: receiptCfg.responsibleName,
    footerLine1: `INEGO INDUSTRIAS | WhatsApp: ${receiptCfg.phone} | ${receiptCfg.email}`,
    footerLine2:
      "Comprobante digital válido para control de cuotas y entrega diciembre 2027.",
    fontRegular,
    fontBold,
    palette,
  });
}

function drawControlReceiptCard(params: {
  page: PDFPage;
  originX: number;
  originY: number;
  item: ControlReceiptItem;
  siteConfig: SiteConfigData;
  fontRegular: PDFFont;
  fontBold: PDFFont;
  palette: ReturnType<typeof getReceiptPalette>;
}) {
  const {
    page,
    originX,
    originY,
    item,
    siteConfig,
    fontRegular,
    fontBold,
    palette,
  } = params;
  const { cardX, cardY, cardW, topY, innerPad } = drawReceiptCardBase(
    page,
    originX,
    originY,
    palette
  );
  const contentX = cardX + innerPad;
  const contentW = cardW - innerPad * 2;
  const headerH = 50;

  // Header (no receipt code, no PAGADO stamp)
  page.drawRectangle({
    x: cardX,
    y: topY - headerH,
    width: cardW,
    height: headerH,
    color: palette.headerBg,
  });
  page.drawRectangle({
    x: cardX,
    y: topY - headerH - 2.5,
    width: cardW,
    height: 2.5,
    color: palette.headerAccent,
  });

  page.drawText(toWinAnsi("INEGO INDUSTRIAS - CANASTA NAVIDEÑA 2027"), {
    x: contentX,
    y: topY - 14,
    size: 6.6,
    font: fontBold,
    color: palette.headerEyebrow,
  });
  page.drawText(toWinAnsi("COMPROBANTE DE CONTROL DE CUOTA"), {
    x: contentX,
    y: topY - 29,
    size: 9.8,
    font: fontBold,
    color: palette.headerTitle,
  });
  page.drawText(toWinAnsi("Control físico mensual - Sin pago registrado"), {
    x: contentX,
    y: topY - 42,
    size: 6.8,
    font: fontRegular,
    color: palette.headerSub,
  });

  // Subtle badge ("CONTROL" or "EMPRESA")
  const badgeText = item.isCorporate ? "EMPRESA" : "CONTROL";
  const badgeW = 46;
  const badgeH = 14;
  const badgeX = cardX + cardW - innerPad - badgeW;
  const badgeY = topY - 22;
  page.drawRectangle({
    x: badgeX,
    y: badgeY,
    width: badgeW,
    height: badgeH,
    color: palette.isBw ? rgb(1, 1, 1) : rgb(15 / 255, 61 / 255, 46 / 255),
    borderColor: palette.headerAccent,
    borderWidth: 0.8,
  });
  const badgeTW = fontBold.widthOfTextAtSize(badgeText, 6.2);
  page.drawText(badgeText, {
    x: badgeX + (badgeW - badgeTW) / 2,
    y: badgeY + 4.5,
    size: 6.2,
    font: fontBold,
    color: palette.isBw ? palette.badgeText : palette.headerAccent,
  });

  // Pre-filled customer & basket details
  let y = topY - headerH - 14;
  const labelW = 66;
  const valueX = contentX + labelW;
  const valueMaxW = contentW - labelW;

  const rows: [string, string, boolean][] = [
    ["Cliente:", item.clientName, false],
    ["Cédula / RUC:", item.clientCedula, false],
    ["Teléfono:", item.clientPhone || "-", false],
    ["Correo:", item.clientEmail || "-", false],
    ["Contrato:", item.contractCode, false],
    ["Plan / Combo:", item.comboName, false],
    [
      "Cuota:",
      `${item.monthName} ${item.year} (Cuota ${item.monthNumber} de ${item.totalMonths})`,
      false,
    ],
    ["Valor cuota:", `USD $${item.amount}`, true],
  ];

  for (const [label, value, boldVal] of rows) {
    const f = boldVal ? fontBold : fontRegular;
    const fs = boldVal ? 8.1 : 7.4;
    const lines = wrapTextToWidth(value, f, fs, valueMaxW, 2);
    page.drawText(toWinAnsi(label), {
      x: contentX,
      y,
      size: 7.3,
      font: fontBold,
      color: palette.label,
    });
    for (let li = 0; li < lines.length; li++) {
      page.drawText(lines[li], {
        x: valueX,
        y: y - li * 9,
        size: fs,
        font: f,
        color: boldVal ? palette.highlight : palette.ink,
      });
    }
    y -= Math.max(13, lines.length * 9 + 3.5);
  }

  // Manual Fill-in Box
  y -= 2;
  const boxH = 88;
  const boxY = Math.max(cardY + 95, y - boxH);
  page.drawRectangle({
    x: contentX,
    y: boxY,
    width: contentW,
    height: boxH,
    color: palette.boxBg,
    borderColor: palette.boxBorder,
    borderWidth: 0.75,
  });

  page.drawText(toWinAnsi("REGISTRO MANUAL DE PAGO"), {
    x: contentX + 8,
    y: boxY + boxH - 12,
    size: 6.4,
    font: fontBold,
    color: palette.label,
  });

  // Row 1: Fecha
  const r1Y = boxY + boxH - 29;
  page.drawText(toWinAnsi("Fecha de pago:"), {
    x: contentX + 8,
    y: r1Y,
    size: 7.1,
    font: fontBold,
    color: palette.ink,
  });
  page.drawText(toWinAnsi("______ / ______ / 2027"), {
    x: contentX + 78,
    y: r1Y,
    size: 7.3,
    font: fontRegular,
    color: palette.muted,
  });

  // Row 2: Monto abonado
  const r2Y = boxY + boxH - 46;
  page.drawText(toWinAnsi("Monto abonado:"), {
    x: contentX + 8,
    y: r2Y,
    size: 7.1,
    font: fontBold,
    color: palette.ink,
  });
  page.drawText("USD $", {
    x: contentX + 78,
    y: r2Y,
    size: 7.2,
    font: fontBold,
    color: palette.ink,
  });
  page.drawLine({
    start: { x: contentX + 104, y: r2Y - 1.5 },
    end: { x: contentX + contentW - 10, y: r2Y - 1.5 },
    thickness: 0.65,
    color: palette.lineWrite,
  });

  // Row 3: Método checkboxes
  const r3Y = boxY + boxH - 63;
  page.drawText(toWinAnsi("Método:"), {
    x: contentX + 8,
    y: r3Y,
    size: 7.1,
    font: fontBold,
    color: palette.ink,
  });
  page.drawRectangle({
    x: contentX + 52,
    y: r3Y - 1,
    width: 8,
    height: 8,
    borderColor: palette.ink,
    borderWidth: 0.7,
    color: rgb(1, 1, 1),
  });
  page.drawText("Efectivo", {
    x: contentX + 64,
    y: r3Y,
    size: 7.1,
    font: fontRegular,
    color: palette.ink,
  });
  page.drawRectangle({
    x: contentX + 114,
    y: r3Y - 1,
    width: 8,
    height: 8,
    borderColor: palette.ink,
    borderWidth: 0.7,
    color: rgb(1, 1, 1),
  });
  page.drawText("Transferencia", {
    x: contentX + 126,
    y: r3Y,
    size: 7.1,
    font: fontRegular,
    color: palette.ink,
  });

  // Row 4: Observación
  const r4Y = boxY + boxH - 79;
  page.drawText(toWinAnsi("Observación:"), {
    x: contentX + 8,
    y: r4Y,
    size: 7.1,
    font: fontBold,
    color: palette.ink,
  });
  page.drawLine({
    start: { x: contentX + 62, y: r4Y - 1.5 },
    end: { x: contentX + contentW - 10, y: r4Y - 1.5 },
    thickness: 0.65,
    color: palette.lineWrite,
  });

  drawCardSignaturesAndFooter({
    page,
    cardX,
    cardY,
    cardW,
    innerPad,
    responsibleName: siteConfig.responsibleName,
    footerLine1: `INEGO INDUSTRIAS | WhatsApp: ${siteConfig.phone} | ${siteConfig.email}`,
    footerLine2:
      "Comprobante de control físico (no acredita pago sin firma y confirmación).",
    fontRegular,
    fontBold,
    palette,
  });
}

export async function generateReceiptPdf(
  data: ReceiptPdfData
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const palette = getReceiptPalette(data.colorMode || "color");

  // Single A6 vertical page (10.5 x 14.85 cm — exact 1/4 of A4 vertical)
  const page = pdfDoc.addPage([A6_WIDTH, A6_HEIGHT]);
  drawOfficialReceiptCard({
    page,
    originX: 0,
    originY: 0,
    data,
    fontRegular,
    fontBold,
    palette,
  });

  return pdfDoc.save();
}

export async function generateBulkControlReceiptsPdf(
  items: ControlReceiptItem[],
  options?: {
    colorMode?: ReceiptColorMode;
    siteConfig?: SiteConfigData;
  }
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const palette = getReceiptPalette(options?.colorMode || "color");
  const siteConfig = options?.siteConfig || DEFAULT_SITE_CONFIG;

  const quadrants: Array<{ x: number; y: number }> = [
    { x: 0, y: A6_HEIGHT }, // Top-Left
    { x: A6_WIDTH, y: A6_HEIGHT }, // Top-Right
    { x: 0, y: 0 }, // Bottom-Left
    { x: A6_WIDTH, y: 0 }, // Bottom-Right
  ];

  for (let i = 0; i < items.length; i += 4) {
    const page = pdfDoc.addPage([A4_WIDTH, A4_HEIGHT]);

    // Dashed cut guides splitting A4 vertical into 4 exact A6 vertical cards
    page.drawLine({
      start: { x: A6_WIDTH, y: 0 },
      end: { x: A6_WIDTH, y: A4_HEIGHT },
      thickness: 0.6,
      color: palette.cutLine,
      dashArray: [4, 4],
    });
    page.drawLine({
      start: { x: 0, y: A6_HEIGHT },
      end: { x: A4_WIDTH, y: A6_HEIGHT },
      thickness: 0.6,
      color: palette.cutLine,
      dashArray: [4, 4],
    });

    const chunk = items.slice(i, i + 4);
    for (let j = 0; j < chunk.length; j++) {
      const q = quadrants[j];
      drawControlReceiptCard({
        page,
        originX: q.x,
        originY: q.y,
        item: chunk[j],
        siteConfig,
        fontRegular,
        fontBold,
        palette,
      });
    }
  }

  return pdfDoc.save();
}
