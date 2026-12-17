import { PDFDocument, StandardFonts, rgb, PDFFont } from "pdf-lib";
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

export interface ReceiptPdfData {
  receiptCode: string;
  contractCode: string;
  clientName: string;
  clientCedula: string;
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
}

export async function generateReceiptPdf(
  data: ReceiptPdfData
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const pine = rgb(15 / 255, 61 / 255, 46 / 255);
  const gold = rgb(212 / 255, 175 / 255, 55 / 255);
  const green = rgb(16 / 255, 130 / 255, 76 / 255);
  const ink = rgb(31 / 255, 41 / 255, 51 / 255);
  const muted = rgb(90 / 255, 102 / 255, 114 / 255);

  const pageWidth = 595.28;
  const pageHeight = 460;
  const marginX = 48;

  const page = pdfDoc.addPage([pageWidth, pageHeight]);

  // Header
  page.drawRectangle({
    x: 0,
    y: pageHeight - 92,
    width: pageWidth,
    height: 92,
    color: pine,
  });
  page.drawRectangle({
    x: 0,
    y: pageHeight - 96,
    width: pageWidth,
    height: 4,
    color: gold,
  });

  page.drawText(toWinAnsi("INEGO INDUSTRIAS - CANASTA NAVIDEÑA 2027"), {
    x: marginX,
    y: pageHeight - 36,
    size: 10,
    font: fontBold,
    color: gold,
  });
  page.drawText(toWinAnsi("RECIBO OFICIAL DE PAGO MENSUAL"), {
    x: marginX,
    y: pageHeight - 58,
    size: 16,
    font: fontBold,
    color: rgb(1, 1, 1),
  });
  page.drawText(toWinAnsi(`N.° de Recibo: ${data.receiptCode}`), {
    x: marginX,
    y: pageHeight - 78,
    size: 10,
    font: fontRegular,
    color: rgb(0.92, 0.92, 0.92),
  });

  // Paid Badge
  page.drawRectangle({
    x: pageWidth - marginX - 110,
    y: pageHeight - 66,
    width: 110,
    height: 28,
    color: green,
  });
  page.drawText("PAGADO", {
    x: pageWidth - marginX - 80,
    y: pageHeight - 56,
    size: 11,
    font: fontBold,
    color: rgb(1, 1, 1),
  });

  let y = pageHeight - 130;

  const rows: [string, string][] = [
    ["Cliente:", `${data.clientName} (C.I. ${data.clientCedula})`],
    ["Correo:", data.clientEmail],
    ["Código de Contrato:", data.contractCode],
    ["Plan / Combo:", data.comboName],
    [
      "Cuota Correspondiente:",
      `${data.monthName} ${data.year} (Cuota ${data.monthNumber} de ${data.totalMonths})`,
    ],
    ["Monto Recibido:", `USD $${data.amount}`],
    ["Método de Pago:", data.paymentMethod],
    ["N.° de Comprobante:", data.referenceNumber],
    ["Fecha de Confirmación:", data.paidAt],
    ["Progreso Acumulado:", `${data.paidCount} de ${data.totalMonths} cuotas pagadas`],
  ];

  for (const [label, value] of rows) {
    page.drawText(toWinAnsi(label), {
      x: marginX,
      y,
      size: 10,
      font: fontBold,
      color: pine,
    });
    page.drawText(toWinAnsi(value), {
      x: marginX + 155,
      y,
      size: 10,
      font: label === "Monto Recibido:" ? fontBold : fontRegular,
      color: label === "Monto Recibido:" ? green : ink,
    });
    y -= 23;
  }

  // Footer
  const receiptCfg = data.siteConfig || DEFAULT_SITE_CONFIG;
  page.drawLine({
    start: { x: marginX, y: 66 },
    end: { x: pageWidth - marginX, y: 66 },
    thickness: 0.7,
    color: gold,
  });
  page.drawText(
    toWinAnsi(
      `INEGO INDUSTRIAS | Responsable: ${receiptCfg.responsibleName} | WhatsApp: ${receiptCfg.phone} | ${receiptCfg.email}`
    ),
    {
      x: marginX,
      y: 46,
      size: 8.5,
      font: fontRegular,
      color: muted,
    }
  );
  page.drawText(
    toWinAnsi("Este comprobante digital es válido para control de cuotas y entrega en diciembre 2027."),
    {
      x: marginX,
      y: 32,
      size: 8,
      font: fontRegular,
      color: muted,
    }
  );

  return pdfDoc.save();
}
