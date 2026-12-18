import nodemailer from "nodemailer";
import {
  COMPANY_INFO,
  DEFAULT_SITE_CONFIG,
  SiteConfigData,
  buildWhatsappUrl,
} from "@/lib/constants";
import { getSiteConfig } from "@/lib/site-config";
import { ContractData, getContractHtml } from "@/lib/contract";
import {
  generateContractPdf,
  generateReceiptPdf,
  ReceiptPdfData,
} from "@/lib/pdf";

interface MailOptions {
  to: string;
  subject: string;
  html: string;
  headers?: Record<string, string>;
  attachments?: {
    filename: string;
    content: Buffer;
    contentType?: string;
  }[];
}

export interface SmtpConfigSummary {
  configured: boolean;
  host: string;
  port: number;
  secure: boolean;
  protocol: "SSL/TLS" | "STARTTLS";
  user: string;
  from: string;
  hasPassword: boolean;
}

export interface SmtpTestResult {
  ok: boolean;
  stage: "config" | "verify" | "send" | "done";
  message: string;
  error?: string;
  config: SmtpConfigSummary;
}

function getResolvedSmtpParams() {
  const host = (process.env.SMTP_HOST || "smtp.hostinger.com").trim();
  const parsedPort = Number((process.env.SMTP_PORT || "465").trim());
  const port = Number.isFinite(parsedPort) && parsedPort > 0 ? parsedPort : 465;

  let secure = false;
  if (port === 465) {
    secure = true;
  } else if (process.env.SMTP_SECURE !== undefined) {
    secure = process.env.SMTP_SECURE.trim().toLowerCase() === "true";
  }

  const user = process.env.SMTP_USER?.trim() || "";
  const rawPass = process.env.SMTP_PASS?.trim() || "";
  const pass = host.toLowerCase().includes("gmail.com")
    ? rawPass.replace(/\s+/g, "")
    : rawPass;

  const from =
    process.env.SMTP_FROM?.trim() ||
    `${COMPANY_INFO.brandName} - ${COMPANY_INFO.campaignName} <${user || COMPANY_INFO.email}>`;
  const replyTo = process.env.SMTP_REPLY_TO?.trim() || COMPANY_INFO.email;

  return { host, port, secure, user, pass, from, replyTo };
}

export function getSmtpConfigSummary(): SmtpConfigSummary {
  const { host, port, secure, user, pass, from } = getResolvedSmtpParams();
  return {
    configured: Boolean(user && pass),
    host,
    port,
    secure,
    protocol: secure ? "SSL/TLS" : "STARTTLS",
    user,
    from,
    hasPassword: Boolean(pass),
  };
}

function getTransporter() {
  const { host, port, secure, user, pass } = getResolvedSmtpParams();

  if (!user || !pass) {
    return null;
  }

  return nodemailer.createTransport({
    host,
    port,
    secure,
    requireTLS: !secure && port === 587,
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
    auth: { user, pass },
  });
}

export async function sendMailSafe(
  options: MailOptions
): Promise<{ sent: boolean; skipped?: boolean; error?: string }> {
  const transporter = getTransporter();
  const { from, replyTo } = getResolvedSmtpParams();

  if (!transporter) {
    console.info(
      `[SMTP DEV PREVIEW] SMTP_PASS no configurado. Correo omitido -> Para: ${options.to} | Asunto: ${options.subject}`
    );
    return { sent: false, skipped: true };
  }

  try {
    await transporter.sendMail({
      from,
      replyTo,
      to: options.to,
      subject: options.subject,
      html: options.html,
      headers: options.headers,
      attachments: options.attachments,
    });
    return { sent: true };
  } catch (error) {
    console.error(`[SMTP ERROR] Enviando a ${options.to}:`, error);
    return {
      sent: false,
      error: error instanceof Error ? error.message : "Error SMTP",
    };
  }
}

export async function verifyAndSendTestEmail(
  targetEmail: string
): Promise<SmtpTestResult> {
  const config = getSmtpConfigSummary();
  const transporter = getTransporter();
  const { from, replyTo } = getResolvedSmtpParams();

  if (!transporter) {
    return {
      ok: false,
      stage: "config",
      message: "Falta configurar SMTP_USER o SMTP_PASS en las variables de entorno.",
      config,
    };
  }

  try {
    await transporter.verify();
  } catch (error) {
    const msg = error instanceof Error ? error.message : "Error verificando SMTP";
    console.error("[SMTP VERIFY ERROR]:", error);
    return {
      ok: false,
      stage: "verify",
      message: "No se pudo conectar o autenticar con el servidor SMTP.",
      error: msg,
      config,
    };
  }

  try {
    await transporter.sendMail({
      from,
      replyTo,
      to: targetEmail,
      subject: `✅ Prueba SMTP exitosa — ${COMPANY_INFO.brandName} ${COMPANY_INFO.campaignYear}`,
      html: wrapFestiveEmail(
        "Prueba de Correo SMTP Exitosa",
        `${config.host}:${config.port} (${config.protocol})`,
        `
          <p style="font-size:14px;line-height:1.6;margin:0 0 12px 0;">
            ¡Excelente noticia! La configuración de correo electrónico de <strong>${COMPANY_INFO.brandName}</strong> está funcionando correctamente.
          </p>
          <div style="background:#FFFFFF;border:1px solid #D4AF37;border-radius:10px;padding:16px;font-size:13px;line-height:1.8;">
            <div><strong>Servidor SMTP:</strong> ${config.host}</div>
            <div><strong>Puerto / Protocolo:</strong> ${config.port} (${config.protocol})</div>
            <div><strong>Usuario:</strong> ${config.user}</div>
            <div><strong>Remitente:</strong> ${config.from}</div>
          </div>
          <p style="font-size:12px;color:#52606D;margin:14px 0 0 0;">
            Los correos de confirmación de cuenta, recuperación de contraseña, contratos digitales, recibos y recetas navideñas se enviarán por este canal.
          </p>
        `
      ),
    });

    return {
      ok: true,
      stage: "done",
      message: `Conexión SMTP verificada y correo de prueba enviado a ${targetEmail}.`,
      config,
    };
  } catch (error) {
    const msg = error instanceof Error ? error.message : "Error enviando correo";
    console.error("[SMTP TEST SEND ERROR]:", error);
    return {
      ok: false,
      stage: "send",
      message: "La conexión SMTP funcionó, pero falló el envío del correo.",
      error: msg,
      config,
    };
  }
}

function bankAccountsBlockHtml(siteConfig?: SiteConfigData): string {
  const cfg = siteConfig || DEFAULT_SITE_CONFIG;
  const rows = cfg.bankAccounts
    .map(
      (b) =>
        `<li style="margin-bottom:6px;"><strong>${b.bank}</strong> (${b.accountType}): <strong>#${b.accountNumber}</strong> — Titular: ${b.holder}</li>`
    )
    .join("");

  return `
    <div style="background:#FFFFFF;border:1px solid #D4AF37;border-radius:10px;padding:16px;margin:18px 0;">
      <p style="margin:0 0 8px 0;color:#0F3D2E;font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:0.6px;">
        Cuentas Bancarias Oficiales autorizadas
      </p>
      <ul style="margin:0;padding-left:18px;color:#2C3531;font-size:13px;line-height:1.6;">
        ${rows}
      </ul>
      <p style="margin:10px 0 0 0;font-size:12px;color:#52606D;">
        Envía tu comprobante legible al WhatsApp <strong>${cfg.phone}</strong> o responde a <strong>${cfg.email}</strong>.
      </p>
    </div>
  `;
}

function wrapFestiveEmail(
  title: string,
  subtitle: string,
  bodyHtml: string,
  siteConfig?: SiteConfigData
): string {
  const cfg = siteConfig || DEFAULT_SITE_CONFIG;
  return `
    <!DOCTYPE html>
    <html lang="es">
    <head><meta charset="UTF-8" /></head>
    <body style="margin:0;padding:24px 12px;background:#F2EFE9;font-family:Arial,Helvetica,sans-serif;color:#1A2421;">
      <div style="max-width:650px;margin:0 auto;background:#FAF8F5;border-radius:16px;overflow:hidden;border:1px solid #D4AF37;">
        <div style="background:#0F3D2E;padding:26px 24px;text-align:center;border-bottom:4px solid #D4AF37;">
          <p style="margin:0;color:#D4AF37;font-size:11px;font-weight:700;letter-spacing:2px;text-transform:uppercase;">
            ${COMPANY_INFO.brandName} • ${COMPANY_INFO.campaignName}
          </p>
          <h1 style="margin:8px 0 4px 0;color:#FFFFFF;font-size:22px;font-family:Georgia,serif;">
            ${title}
          </h1>
          <p style="margin:0;color:#F3E5AB;font-size:13px;">${subtitle}</p>
        </div>

        <div style="padding:24px;">
          ${bodyHtml}
        </div>

        <div style="background:#09261C;padding:16px 24px;text-align:center;color:#FAF8F5;font-size:11px;line-height:1.6;">
          <strong>${COMPANY_INFO.brandName}</strong> • Responsable: ${cfg.responsibleName}<br/>
          WhatsApp: ${cfg.phone} • Correo: ${cfg.email}
        </div>
      </div>
    </body>
    </html>
  `;
}

export async function sendWelcomeContractEmail(data: ContractData) {
  const siteConfig = data.siteConfig || (await getSiteConfig());
  const enriched = { ...data, siteConfig };
  const contractHtml = getContractHtml(enriched);
  const pdfBytes = await generateContractPdf(enriched);

  const body = `
    <p style="font-size:14px;line-height:1.6;margin:0 0 12px 0;">
      ¡Bienvenido(a), <strong>${data.nombreCliente}</strong>! 🎄
    </p>
    <p style="font-size:14px;line-height:1.6;margin:0 0 14px 0;">
      Tu suscripción al plan <strong>${data.nombreCombo}</strong> (Código: <strong>${data.codigoSuscripcion}</strong>)
      ha sido registrada exitosamente en nuestro plan de ahorro de <strong>11 mensualidades (Enero a Noviembre 2027)</strong>
      de <strong>USD $${data.valorMensual} por mes</strong>.
    </p>
    ${bankAccountsBlockHtml(siteConfig)}
    <p style="font-size:13px;color:#0F3D2E;font-weight:700;margin:18px 0 10px 0;">
      Copia de tu Contrato Digital Aceptado (también adjunto en PDF):
    </p>
    ${contractHtml}
  `;

  return sendMailSafe({
    to: data.emailCliente,
    subject: `🎄 Bienvenido(a) a Canasta Navideña 2027 — Contrato ${data.codigoSuscripcion}`,
    html: wrapFestiveEmail(
      "¡Tu Canasta Navideña 2027 está reservada!",
      `Plan ${data.nombreCombo} • Código ${data.codigoSuscripcion}`,
      body,
      siteConfig
    ),
    attachments: [
      {
        filename: `Contrato-${data.codigoSuscripcion}.pdf`,
        content: Buffer.from(pdfBytes),
        contentType: "application/pdf",
      },
    ],
  });
}

export async function sendPaymentReceiptEmail(data: ReceiptPdfData) {
  const siteConfig = data.siteConfig || (await getSiteConfig());
  const pdfBytes = await generateReceiptPdf({ ...data, siteConfig });

  const body = `
    <p style="font-size:14px;line-height:1.6;margin:0 0 12px 0;">
      Hola <strong>${data.clientName}</strong>,
    </p>
    <p style="font-size:14px;line-height:1.6;margin:0 0 16px 0;">
      Confirmamos que tu cuota de <strong>${data.monthName} ${data.year}</strong> ha sido registrada como
      <strong style="color:#0F7B43;">PAGADA</strong>. Adjuntamos tu Recibo Oficial en PDF.
    </p>
    <div style="background:#FFFFFF;border:1px solid #0F3D2E;border-radius:10px;padding:16px;font-size:13px;line-height:1.8;">
      <div><strong>N.° de Recibo:</strong> ${data.receiptCode}</div>
      <div><strong>Código de Contrato:</strong> ${data.contractCode}</div>
      <div><strong>Combo:</strong> ${data.comboName}</div>
      <div><strong>Cuota:</strong> ${data.monthName} ${data.year} (${data.monthNumber} de ${data.totalMonths})</div>
      <div><strong>Monto Confirmado:</strong> <span style="color:#0F7B43;font-weight:700;">USD $${data.amount}</span></div>
      <div><strong>Método de Pago:</strong> ${data.paymentMethod}</div>
      <div><strong>Comprobante:</strong> ${data.referenceNumber}</div>
      <div><strong>Progreso Acumulado:</strong> ${data.paidCount} de ${data.totalMonths} cuotas pagadas</div>
    </div>
    <p style="font-size:13px;color:#52606D;margin:16px 0 0 0;">
      Puedes revisar tu tablero de 11 cuotas y descargar tus recibos en cualquier momento desde tu Portal del Cliente.
    </p>
  `;

  return sendMailSafe({
    to: data.clientEmail,
    subject: `✅ Recibo de Pago ${data.monthName} ${data.year} — ${data.receiptCode}`,
    html: wrapFestiveEmail(
      "¡Pago Confirmado con Éxito!",
      `Recibo Oficial ${data.receiptCode}`,
      body,
      siteConfig
    ),
    attachments: [
      {
        filename: `Recibo-${data.receiptCode}.pdf`,
        content: Buffer.from(pdfBytes),
        contentType: "application/pdf",
      },
    ],
  });
}

export async function sendOverdueAlertEmail(params: {
  clientName: string;
  clientEmail: string;
  contractCode: string;
  comboName: string;
  monthName: string;
  year: number;
  amount: string;
  dueDay: number;
}) {
  const siteConfig = await getSiteConfig();
  const whatsappUrl = buildWhatsappUrl(
    `Hola INEGO INDUSTRIAS, soy ${params.clientName}. Envío comprobante para ponerme al día con la cuota de ${params.monthName} ${params.year} de mi ${params.comboName} (${params.contractCode}).`,
    siteConfig.whatsappUrl
  );

  const body = `
    <p style="font-size:14px;line-height:1.6;margin:0 0 12px 0;">
      Estimado(a) <strong>${params.clientName}</strong>,
    </p>
    <p style="font-size:14px;line-height:1.6;margin:0 0 14px 0;">
      Te recordamos amablemente que tu cuota correspondiente a <strong>${params.monthName} ${params.year}</strong>
      por <strong>USD $${params.amount}</strong> de tu plan <strong>${params.comboName}</strong>
      (Contrato <strong>${params.contractCode}</strong>) superó el día límite (${params.dueDay} del mes) y figura como
      <strong style="color:#C82333;">ATRASADA</strong>.
    </p>
    <p style="font-size:13px;color:#52606D;margin:0 0 14px 0;">
      Recuerda que nuestro plan <strong>no cobra intereses por mora</strong> y puedes ponerte al día fácilmente realizando tu transferencia:
    </p>
    ${bankAccountsBlockHtml(siteConfig)}
    <div style="text-align:center;margin:20px 0 8px 0;">
      <a href="${whatsappUrl}" style="display:inline-block;background:#25D366;color:#082414;font-weight:700;text-decoration:none;padding:12px 22px;border-radius:10px;font-size:13px;">
        Reportar Comprobante por WhatsApp
      </a>
    </div>
  `;

  return sendMailSafe({
    to: params.clientEmail,
    subject: `⚠️ Recordatorio de Cuota Vencida (${params.monthName} ${params.year}) — INEGO INDUSTRIAS`,
    html: wrapFestiveEmail(
      "Recordatorio de Mensualidad Pendiente",
      `${params.comboName} • ${params.monthName} ${params.year}`,
      body,
      siteConfig
    ),
  });
}

export async function sendCorporateQuoteAdminEmail(params: {
  companyName: string;
  contactName: string;
  email: string;
  phone: string;
  quantity: number;
  notes?: string | null;
}) {
  const siteConfig = await getSiteConfig();
  const adminEmail = process.env.ADMIN_EMAIL || siteConfig.email;

  const body = `
    <p style="font-size:14px;line-height:1.6;margin:0 0 14px 0;">
      Se ha recibido una nueva solicitud de <strong>Cotización Corporativa</strong> desde la Landing Page 2027:
    </p>
    <div style="background:#FFFFFF;border:1px solid #D4AF37;border-radius:10px;padding:16px;font-size:13px;line-height:1.8;">
      <div><strong>Empresa:</strong> ${params.companyName}</div>
      <div><strong>Contacto:</strong> ${params.contactName}</div>
      <div><strong>Cantidad solicitada:</strong> ${params.quantity} canastas</div>
      <div><strong>Teléfono / WhatsApp:</strong> ${params.phone}</div>
      <div><strong>Correo:</strong> ${params.email}</div>
      <div><strong>Notas:</strong> ${params.notes || "Sin comentarios adicionales"}</div>
    </div>
  `;

  return sendMailSafe({
    to: adminEmail,
    subject: `🏢 Nueva Cotización Corporativa (${params.quantity} canastas) — ${params.companyName}`,
    html: wrapFestiveEmail(
      "Nueva Solicitud Corporativa",
      `${params.companyName} • ${params.quantity} canastas`,
      body,
      siteConfig
    ),
  });
}

export function renderRecipeBroadcastHtml(params: {
  title: string;
  contentHtml: string;
  recipientName: string;
  siteConfig?: SiteConfigData;
}): string {
  return wrapFestiveEmail(
    params.title,
    `Especial para ${params.recipientName} • Campaña Canasta Navideña 2027`,
    `<div style="font-size:14px;line-height:1.7;color:#1A2421;">${params.contentHtml}</div>`,
    params.siteConfig
  );
}

export async function sendRecipeBroadcastEmails(params: {
  title: string;
  contentHtml: string;
  recipients: { email: string; name: string }[];
}): Promise<{ sentCount: number; failedCount: number; skippedCount: number }> {
  let sentCount = 0;
  let failedCount = 0;
  let skippedCount = 0;
  const siteConfig = await getSiteConfig();

  for (const recipient of params.recipients) {
    const html = renderRecipeBroadcastHtml({
      title: params.title,
      contentHtml: params.contentHtml,
      recipientName: recipient.name,
      siteConfig,
    });

    const res = await sendMailSafe({
      to: recipient.email,
      subject: `${params.title} — INEGO INDUSTRIAS`,
      html,
    });

    if (res.sent) sentCount++;
    else if (res.skipped) skippedCount++;
    else failedCount++;
  }

  return { sentCount, failedCount, skippedCount };
}

export async function sendAccountVerificationEmail(params: {
  clientName: string;
  clientEmail: string;
  verificationUrl: string;
}) {
  if (!getTransporter()) {
    console.info(
      `[SMTP DEV PREVIEW] Enlace de confirmación (${params.clientEmail}): ${params.verificationUrl}`
    );
  }

  const body = `
    <p style="font-size:14px;line-height:1.6;margin:0 0 12px 0;">
      ¡Hola, <strong>${params.clientName}</strong>! 🎄
    </p>
    <p style="font-size:14px;line-height:1.6;margin:0 0 16px 0;">
      Gracias por registrarte en <strong>${COMPANY_INFO.brandName} — ${COMPANY_INFO.campaignName}</strong>.
      Para activar tu cuenta y poder ingresar a tu Portal del Cliente, confirma tu dirección de correo electrónico haciendo clic en el siguiente botón:
    </p>
    <div style="text-align:center;margin:24px 0;">
      <a href="${params.verificationUrl}" style="display:inline-block;background:#C82333;color:#FFFFFF;font-weight:700;text-decoration:none;padding:14px 28px;border-radius:12px;font-size:14px;">
        Confirmar mi Cuenta
      </a>
    </div>
    <p style="font-size:12px;color:#52606D;line-height:1.6;margin:0 0 10px 0;">
      Si el botón no funciona, copia y pega este enlace en tu navegador:<br/>
      <a href="${params.verificationUrl}" style="color:#0F3D2E;word-break:break-all;">${params.verificationUrl}</a>
    </p>
    <p style="font-size:12px;color:#52606D;margin:14px 0 0 0;">
      Este enlace es válido por <strong>48 horas</strong>. Si no creaste esta cuenta, puedes ignorar este mensaje.
    </p>
  `;

  return sendMailSafe({
    to: params.clientEmail,
    subject: `✉️ Confirma tu cuenta — ${COMPANY_INFO.brandName} ${COMPANY_INFO.campaignYear}`,
    html: wrapFestiveEmail(
      "Confirma tu Correo Electrónico",
      `Activación de Cuenta • ${COMPANY_INFO.campaignName}`,
      body
    ),
  });
}

export async function sendPasswordResetEmail(params: {
  clientName: string;
  clientEmail: string;
  resetUrl: string;
}) {
  if (!getTransporter()) {
    console.info(
      `[SMTP DEV PREVIEW] Enlace de restablecimiento (${params.clientEmail}): ${params.resetUrl}`
    );
  }

  const body = `
    <p style="font-size:14px;line-height:1.6;margin:0 0 12px 0;">
      Hola, <strong>${params.clientName}</strong>:
    </p>
    <p style="font-size:14px;line-height:1.6;margin:0 0 16px 0;">
      Recibimos una solicitud para restablecer la contraseña de tu cuenta en <strong>${COMPANY_INFO.brandName}</strong>.
      Haz clic en el siguiente botón para crear una nueva contraseña:
    </p>
    <div style="text-align:center;margin:24px 0;">
      <a href="${params.resetUrl}" style="display:inline-block;background:#C82333;color:#FFFFFF;font-weight:700;text-decoration:none;padding:14px 28px;border-radius:12px;font-size:14px;">
        Restablecer Contraseña
      </a>
    </div>
    <p style="font-size:12px;color:#52606D;line-height:1.6;margin:0 0 10px 0;">
      Si el botón no funciona, copia y pega este enlace en tu navegador:<br/>
      <a href="${params.resetUrl}" style="color:#0F3D2E;word-break:break-all;">${params.resetUrl}</a>
    </p>
    <p style="font-size:12px;color:#52606D;margin:14px 0 0 0;">
      Este enlace es de un solo uso y caduca en <strong>1 hora</strong>. Si no solicitaste este cambio, puedes ignorar este correo de forma segura.
    </p>
  `;

  return sendMailSafe({
    to: params.clientEmail,
    subject: `🔐 Restablecer contraseña — ${COMPANY_INFO.brandName} ${COMPANY_INFO.campaignYear}`,
    html: wrapFestiveEmail(
      "Restablecimiento de Contraseña",
      `Solicitud de Seguridad • ${COMPANY_INFO.campaignName}`,
      body,
      await getSiteConfig()
    ),
  });
}

export async function sendPartialPaymentEmail(
  data: ReceiptPdfData & {
    totalQuotaAmount: string;
    totalPaidAmount: string;
    remainingAmount: string;
  }
) {
  const siteConfig = data.siteConfig || (await getSiteConfig());
  const pdfBytes = await generateReceiptPdf({ ...data, siteConfig });

  const body = `
    <p style="font-size:14px;line-height:1.6;margin:0 0 12px 0;">
      Hola <strong>${data.clientName}</strong>,
    </p>
    <p style="font-size:14px;line-height:1.6;margin:0 0 16px 0;">
      Hemos registrado un <strong>abono parcial</strong> a tu cuota de <strong>${data.monthName} ${data.year}</strong>. Adjuntamos el comprobante PDF de este abono.
    </p>
    <div style="background:#FFFFFF;border:1px solid #D4AF37;border-radius:10px;padding:16px;font-size:13px;line-height:1.8;">
      <div><strong>N.° de Comprobante / Recibo:</strong> ${data.receiptCode}</div>
      <div><strong>Código de Contrato:</strong> ${data.contractCode}</div>
      <div><strong>Combo:</strong> ${data.comboName}</div>
      <div><strong>Cuota:</strong> ${data.monthName} ${data.year} (Valor cuota: USD $${data.totalQuotaAmount})</div>
      <div><strong>Abono Registrado Hoy:</strong> <span style="color:#0F7B43;font-weight:700;">USD $${data.amount}</span></div>
      <div><strong>Total Abonado en esta Cuota:</strong> USD $${data.totalPaidAmount}</div>
      <div><strong>Saldo Pendiente de la Cuota:</strong> <span style="color:#C82333;font-weight:700;">USD $${data.remainingAmount}</span></div>
      <div><strong>Método de Pago:</strong> ${data.paymentMethod}</div>
      <div><strong>Referencia:</strong> ${data.referenceNumber}</div>
    </div>
  `;

  return sendMailSafe({
    to: data.clientEmail,
    subject: `💵 Abono registrado en ${data.monthName} ${data.year} — ${data.receiptCode}`,
    html: wrapFestiveEmail(
      "Abono Parcial Registrado",
      `Cuota ${data.monthName} ${data.year} • Saldo pendiente USD $${data.remainingAmount}`,
      body,
      siteConfig
    ),
    attachments: [
      {
        filename: `Recibo-${data.receiptCode}.pdf`,
        content: Buffer.from(pdfBytes),
        contentType: "application/pdf",
      },
    ],
  });
}

export async function sendPaymentModifiedEmail(params: {
  clientName: string;
  clientEmail: string;
  contractCode: string;
  comboName: string;
  monthName: string;
  year: number;
  receiptCode: string;
  amount: string;
  paymentMethod: string;
  referenceNumber: string;
  remainingAmount: string;
  quotaStatus: string;
}) {
  const siteConfig = await getSiteConfig();
  const body = `
    <p style="font-size:14px;line-height:1.6;margin:0 0 12px 0;">
      Hola <strong>${params.clientName}</strong>,
    </p>
    <p style="font-size:14px;line-height:1.6;margin:0 0 16px 0;">
      Te informamos que la administración actualizó los datos de un pago/abono de tu cuota de <strong>${params.monthName} ${params.year}</strong>.
    </p>
    <div style="background:#FFFFFF;border:1px solid #0F3D2E;border-radius:10px;padding:16px;font-size:13px;line-height:1.8;">
      <div><strong>Contrato:</strong> ${params.contractCode} (${params.comboName})</div>
      <div><strong>Recibo:</strong> ${params.receiptCode}</div>
      <div><strong>Monto Actualizado:</strong> USD $${params.amount}</div>
      <div><strong>Método:</strong> ${params.paymentMethod}</div>
      <div><strong>Comprobante:</strong> ${params.referenceNumber}</div>
      <div><strong>Estado de la Cuota:</strong> ${params.quotaStatus}</div>
      <div><strong>Saldo Pendiente en Cuota:</strong> USD $${params.remainingAmount}</div>
    </div>
  `;

  return sendMailSafe({
    to: params.clientEmail,
    subject: `✏️ Pago actualizado (${params.monthName} ${params.year}) — ${params.contractCode}`,
    html: wrapFestiveEmail(
      "Actualización de Pago Registrado",
      `${params.comboName} • ${params.monthName} ${params.year}`,
      body,
      siteConfig
    ),
  });
}

export async function sendPaymentUndoneEmail(params: {
  clientName: string;
  clientEmail: string;
  contractCode: string;
  comboName: string;
  monthName: string;
  year: number;
  voidedAmount: string;
  voidReason: string;
  remainingAmount: string;
  quotaStatus: string;
}) {
  const siteConfig = await getSiteConfig();
  const body = `
    <p style="font-size:14px;line-height:1.6;margin:0 0 12px 0;">
      Hola <strong>${params.clientName}</strong>,
    </p>
    <p style="font-size:14px;line-height:1.6;margin:0 0 16px 0;">
      Te notificamos que un registro de pago en tu cuota de <strong>${params.monthName} ${params.year}</strong> fue anulado/revertido por la administración.
    </p>
    <div style="background:#FFFFFF;border:1px solid #C82333;border-radius:10px;padding:16px;font-size:13px;line-height:1.8;">
      <div><strong>Contrato:</strong> ${params.contractCode} (${params.comboName})</div>
      <div><strong>Monto Revertido:</strong> USD $${params.voidedAmount}</div>
      <div><strong>Motivo:</strong> ${params.voidReason}</div>
      <div><strong>Estado Actual de la Cuota:</strong> ${params.quotaStatus}</div>
      <div><strong>Saldo Pendiente Actual:</strong> USD $${params.remainingAmount}</div>
    </div>
    <p style="font-size:12px;color:#52606D;margin:14px 0 0 0;">
      Si tienes alguna duda, contáctanos por WhatsApp al <strong>${siteConfig.phone}</strong>.
    </p>
  `;

  return sendMailSafe({
    to: params.clientEmail,
    subject: `↩️ Pago revertido (${params.monthName} ${params.year}) — ${params.contractCode}`,
    html: wrapFestiveEmail(
      "Reversión de Pago",
      `${params.comboName} • ${params.monthName} ${params.year}`,
      body,
      siteConfig
    ),
  });
}

export async function sendCancellationRequestEmails(params: {
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  contractCode: string;
  comboName: string;
  reason?: string | null;
}) {
  const siteConfig = await getSiteConfig();
  const adminEmail = process.env.ADMIN_EMAIL || siteConfig.email;

  const clientBody = `
    <p style="font-size:14px;line-height:1.6;margin:0 0 12px 0;">
      Hola <strong>${params.clientName}</strong>,
    </p>
    <p style="font-size:14px;line-height:1.6;margin:0 0 16px 0;">
      Hemos recibido tu solicitud para cancelar el pedido <strong>${params.comboName}</strong> (Contrato <strong>${params.contractCode}</strong>).
      Tu solicitud está <strong>pendiente de aprobación por administración</strong> y todo tu historial de cuotas y recibos permanece guardado.
    </p>
    <div style="background:#FFFFFF;border:1px solid #D4AF37;border-radius:10px;padding:14px;font-size:13px;line-height:1.7;">
      <div><strong>Contrato:</strong> ${params.contractCode}</div>
      <div><strong>Canasta:</strong> ${params.comboName}</div>
      <div><strong>Motivo ingresado:</strong> ${params.reason || "No especificado"}</div>
    </div>
  `;

  const adminBody = `
    <p style="font-size:14px;line-height:1.6;margin:0 0 12px 0;">
      El cliente <strong>${params.clientName}</strong> solicitó cancelar una canasta desde el Portal del Cliente:
    </p>
    <div style="background:#FFFFFF;border:1px solid #C82333;border-radius:10px;padding:14px;font-size:13px;line-height:1.7;">
      <div><strong>Cliente:</strong> ${params.clientName} (${params.clientEmail} • ${params.clientPhone})</div>
      <div><strong>Contrato:</strong> ${params.contractCode}</div>
      <div><strong>Combo:</strong> ${params.comboName}</div>
      <div><strong>Motivo:</strong> ${params.reason || "No especificado"}</div>
    </div>
    <p style="font-size:12px;color:#52606D;margin:14px 0 0 0;">
      Ingresa al Panel Admin (/admin) en "Clientes y Pagos" para aprobar o rechazar la solicitud.
    </p>
  `;

  await Promise.all([
    sendMailSafe({
      to: params.clientEmail,
      subject: `📩 Solicitud de cancelación recibida — ${params.contractCode}`,
      html: wrapFestiveEmail(
        "Solicitud de Cancelación Recibida",
        `Contrato ${params.contractCode} • Pendiente de revisión`,
        clientBody,
        siteConfig
      ),
    }),
    sendMailSafe({
      to: adminEmail,
      subject: `🚨 Solicitud de cancelación (${params.contractCode}) — ${params.clientName}`,
      html: wrapFestiveEmail(
        "Nueva Solicitud de Cancelación",
        `${params.clientName} • ${params.contractCode}`,
        adminBody,
        siteConfig
      ),
    }),
  ]);
}

export async function sendCancellationResolutionEmails(params: {
  clientName: string;
  clientEmail: string;
  contractCode: string;
  comboName: string;
  approved: boolean;
  adminNotes?: string | null;
}) {
  const siteConfig = await getSiteConfig();
  const adminEmail = process.env.ADMIN_EMAIL || siteConfig.email;

  const clientBody = `
    <p style="font-size:14px;line-height:1.6;margin:0 0 12px 0;">
      Hola <strong>${params.clientName}</strong>,
    </p>
    <p style="font-size:14px;line-height:1.6;margin:0 0 16px 0;">
      Tu solicitud de cancelación para <strong>${params.comboName}</strong> (Contrato <strong>${params.contractCode}</strong>) ha sido
      <strong style="color:${params.approved ? "#C82333" : "#0F7B43"};">${
    params.approved ? "APROBADA (Pedido Cancelado)" : "RECHAZADA (Pedido Sigue Activo)"
  }</strong>.
      Tu historial de cuotas y recibos anteriores permanece guardado en tu cuenta.
    </p>
    ${
      params.adminNotes
        ? `<div style="background:#FFFFFF;border:1px solid #D4AF37;border-radius:10px;padding:14px;font-size:13px;"><strong>Observación de administración:</strong> ${params.adminNotes}</div>`
        : ""
    }
  `;

  const sends = [
    sendMailSafe({
      to: params.clientEmail,
      subject: `${params.approved ? "❌ Pedido Cancelado" : "✅ Solicitud Revisada"} — ${params.contractCode}`,
      html: wrapFestiveEmail(
        params.approved ? "Cancelación Aprobada" : "Solicitud de Cancelación Rechazada",
        `${params.comboName} • ${params.contractCode}`,
        clientBody,
        siteConfig
      ),
    }),
  ];

  if (params.approved) {
    sends.push(
      sendMailSafe({
        to: adminEmail,
        subject: `📋 Respaldo: Cancelación Aprobada (${params.contractCode}) — ${params.clientName}`,
        html: wrapFestiveEmail(
          "Respaldo de Cancelación Aprobada",
          `${params.clientName} • ${params.contractCode}`,
          clientBody,
          siteConfig
        ),
      })
    );
  }

  await Promise.all(sends);
}

export async function sendCorporatePaymentEmail(params: {
  companyName: string;
  contactName: string;
  email: string;
  orderCode: string;
  installmentLabel: string;
  actionLabel: string;
  amount: string;
  remainingAmount: string;
  statusLabel: string;
  notes?: string | null;
}) {
  const siteConfig = await getSiteConfig();
  const body = `
    <p style="font-size:14px;line-height:1.6;margin:0 0 12px 0;">
      Estimado(a) <strong>${params.contactName}</strong> (${params.companyName}),
    </p>
    <p style="font-size:14px;line-height:1.6;margin:0 0 16px 0;">
      Se ha registrado una actualización en la cuota empresarial <strong>${params.installmentLabel}</strong> de su pedido <strong>${params.orderCode}</strong>:
    </p>
    <div style="background:#FFFFFF;border:1px solid #0F3D2E;border-radius:10px;padding:16px;font-size:13px;line-height:1.8;">
      <div><strong>Movimiento:</strong> ${params.actionLabel}</div>
      <div><strong>Monto:</strong> USD $${params.amount}</div>
      <div><strong>Estado de la Cuota:</strong> ${params.statusLabel}</div>
      <div><strong>Saldo Pendiente en esta Cuota:</strong> USD $${params.remainingAmount}</div>
      ${params.notes ? `<div><strong>Detalle:</strong> ${params.notes}</div>` : ""}
    </div>
  `;

  return sendMailSafe({
    to: params.email,
    subject: `🏢 ${params.actionLabel} (${params.installmentLabel}) — ${params.orderCode}`,
    html: wrapFestiveEmail(
      `Pedido Empresarial • ${params.actionLabel}`,
      `${params.companyName} (${params.orderCode})`,
      body,
      siteConfig
    ),
  });
}

function escapeMailHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderStarsText(rating: number): string {
  const safeRating = Math.min(5, Math.max(1, Math.round(rating)));
  return "★".repeat(safeRating) + "☆".repeat(5 - safeRating);
}

export async function sendAdminNewTestimonialEmail(params: {
  adminEmail: string;
  clientName: string;
  clientEmail: string;
  displayName: string;
  customerType: "PERSONA" | "EMPRESA";
  rating: number;
  comment: string;
  comboLabel?: string | null;
  adminUrl: string;
}) {
  const siteConfig = await getSiteConfig();
  const typeLabel =
    params.customerType === "EMPRESA" ? "Empresa / Corporativo" : "Familia / Persona";

  const body = `
    <p style="font-size:14px;line-height:1.6;margin:0 0 12px 0;">
      Un cliente ha enviado una nueva foto y comentario para la sección <strong>Entregas Reales</strong> y espera tu aprobación:
    </p>
    <div style="background:#FFFFFF;border:1px solid #D4AF37;border-radius:10px;padding:16px;font-size:13px;line-height:1.75;margin-bottom:16px;">
      <div><strong>Cuenta que envía:</strong> ${escapeMailHtml(params.clientName)} (${escapeMailHtml(params.clientEmail)})</div>
      <div><strong>Nombre público sugerido:</strong> ${escapeMailHtml(params.displayName)}</div>
      <div><strong>Tipo:</strong> ${typeLabel}</div>
      ${params.comboLabel ? `<div><strong>Canasta / Combo:</strong> ${escapeMailHtml(params.comboLabel)}</div>` : ""}
      <div><strong>Calificación:</strong> <span style="color:#D4AF37;font-size:15px;">${renderStarsText(params.rating)}</span> (${params.rating}/5)</div>
      <div style="margin-top:8px;padding-top:8px;border-top:1px solid #E5DFD3;">
        <strong>Comentario:</strong><br/>
        <span style="font-style:italic;color:#2C3531;">"${escapeMailHtml(params.comment)}"</span>
      </div>
    </div>
    <div style="text-align:center;margin:20px 0 8px 0;">
      <a href="${params.adminUrl}" style="display:inline-block;background:#0F3D2E;color:#FFFFFF;font-weight:700;text-decoration:none;padding:12px 24px;border-radius:10px;font-size:13px;">
        Revisar y Aprobar en Panel Admin
      </a>
    </div>
  `;

  return sendMailSafe({
    to: params.adminEmail,
    subject: `📸 Nuevo testimonio por aprobar — ${params.displayName}`,
    html: wrapFestiveEmail(
      "Nueva Foto de Entrega por Aprobar",
      `Moderación de Galería • ${COMPANY_INFO.campaignName}`,
      body,
      siteConfig
    ),
  });
}

export async function sendClientTestimonialApprovedEmail(params: {
  clientEmail: string;
  clientName: string;
  displayName: string;
  rating: number;
  galleryUrl: string;
}) {
  const siteConfig = await getSiteConfig();

  const body = `
    <p style="font-size:14px;line-height:1.6;margin:0 0 12px 0;">
      ¡Hola, <strong>${escapeMailHtml(params.clientName)}</strong>! 🎄
    </p>
    <p style="font-size:14px;line-height:1.6;margin:0 0 16px 0;">
      Tu foto y testimonio como <strong>${escapeMailHtml(params.displayName)}</strong> (${renderStarsText(params.rating)}) ya han sido aprobados y publicados en nuestra página oficial de <strong>Entregas Reales</strong>.
    </p>
    <p style="font-size:13px;line-height:1.6;color:#52606D;margin:0 0 18px 0;">
      Muchas gracias por compartir tu experiencia y ayudarnos a inspirar confianza a más familias y empresas ecuatorianas.
    </p>
    <div style="text-align:center;margin:20px 0 8px 0;">
      <a href="${params.galleryUrl}" style="display:inline-block;background:#C82333;color:#FFFFFF;font-weight:700;text-decoration:none;padding:12px 26px;border-radius:10px;font-size:13px;">
        Ver mi Testimonio Publicado
      </a>
    </div>
  `;

  return sendMailSafe({
    to: params.clientEmail,
    subject: `🌟 ¡Tu testimonio ya fue publicado! — ${COMPANY_INFO.brandName}`,
    html: wrapFestiveEmail(
      "¡Tu Experiencia Ya Está Publicada!",
      `Gracias por confiar en nosotros • ${COMPANY_INFO.campaignName}`,
      body,
      siteConfig
    ),
  });
}
