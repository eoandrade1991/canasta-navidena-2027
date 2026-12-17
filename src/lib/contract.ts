import { DEFAULT_SITE_CONFIG, SiteConfigData } from "@/lib/constants";

export interface ContractData {
  codigoSuscripcion: string;
  fechaAceptacion: string;
  nombreCliente: string;
  cedulaCliente: string;
  direccionCliente: string;
  emailCliente: string;
  telefonoCliente: string;
  nombreCombo: string;
  valorMensual: string;
  valorTotal?: string;
  diaLimite: number | string;
  siteConfig?: SiteConfigData;
}

export interface ContractSection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
}

export const RAW_CONTRACT_TEMPLATE = `# CONTRATO DIGITAL DE PLAN DE AHORRO Y COMPRAVENTA PROGRAMADA
## CAMPAÑA CANASTA NAVIDEÑA 2027

**Código de Suscripción:** {{CODIGO_SUSCRIPCION}}
**Fecha y Hora de Aceptación:** {{FECHA_ACEPTACION}}

### INTERVINIENTES
De una parte, **INEGO INDUSTRIAS**, representada por **Inez Espin Ayala**, con correo electrónico oficial inegoindustrias91@gmail.com y teléfono de contacto 0997829472, en adelante denominado **EL PROVEEDOR**.

De otra parte, **{{NOMBRE_CLIENTE}}**, portador(a) de la cédula de ciudadanía N.º **{{CEDULA_CLIENTE}}**, con domicilio en **{{DIRECCION_CLIENTE}}**, correo electrónico **{{EMAIL_CLIENTE}}** y teléfono **{{TELEFONO_CLIENTE}}**, en adelante denominado **EL CLIENTE**.

Ambas partes acuerdan celebrar el presente contrato digital bajo las siguientes cláusulas:

### PRIMERA: OBJETO DEL CONTRATO
EL PROVEEDOR se compromete a suministrar y entregar a EL CLIENTE el producto contratado correspondiente a la Campaña Navideña 2027, detallado a continuación:
- Plan / Combo seleccionado: {{NOMBRE_COMBO}}
- Detalle de productos: Conforme al catálogo vigente publicado en la plataforma al momento de la suscripción.
- Cantidad: 1 unidad por suscripción (pudiendo EL CLIENTE mantener múltiples suscripciones independientes en su cuenta).

### SEGUNDA: VALOR Y FORMA DE PAGO
El valor del combo se cancelará mediante un plan programado de once (11) cuotas mensuales iguales y consecutivas, correspondientes a los meses de enero a noviembre de 2027:
- Valor de cada cuota mensual: USD \${{VALOR_MENSUAL}}

Los pagos deberán realizarse únicamente mediante depósito o transferencia bancaria a las cuentas oficiales autorizadas por EL PROVEEDOR (Cuentas de Ahorros a nombre de Inez Espin Ayala):
- Banco Bolivariano: #1831022299
- Banco Pichincha: #5563449000
- Banco Guayaquil: #3670843

Para que cada cuota sea registrada como PAGADA en el sistema, EL CLIENTE deberá remitir el comprobante legible vía WhatsApp (0997829472) o por los canales habilitados. Una vez verificado el ingreso en cuenta, EL PROVEEDOR actualizará el estado en la plataforma y el sistema emitirá automáticamente el recibo digital al correo registrado.

### TERCERA: FECHAS LÍMITE Y ATRASOS
1. Cada cuota mensual deberá cancelarse hasta el día {{DIA_LIMITE}} de cada mes.
2. Si transcurrida la fecha límite la cuota no registra pago confirmado, el sistema la marcará automáticamente como ATRASADA y enviará una notificación recordatoria al correo electrónico de EL CLIENTE.
3. EL CLIENTE podrá ponerse al día cancelando las cuotas pendientes en cualquier momento previo a la fecha de cierre de noviembre de 2027. El plan no genera intereses por mora, pero es requisito indispensable haber completado el 100% de las 11 cuotas para acceder a la entrega de la canasta.

### CUARTA: ENTREGA DE LA CANASTA
La entrega de los productos se realizará durante el mes de diciembre de 2027, en las fechas y modalidad (retiro en punto acordado o entrega coordinada) que EL PROVEEDOR comunicará oportunamente a todos los clientes al día a través de correo electrónico y WhatsApp. Al momento de la entrega, EL CLIENTE deberá presentar su documento de identidad o el comprobante digital de sus 11 cuotas canceladas.

### QUINTA: DISPONIBILIDAD Y SUSTITUCIÓN DE PRODUCTOS
EL PROVEEDOR garantiza la calidad y vigencia de todos los alimentos incluidos. En caso de desabastecimiento nacional, fuerza mayor o discontinuación de alguna marca específica del listado, EL PROVEEDOR podrá sustituir dicho artículo por otro de igual o superior calidad y gramaje, manteniendo intacto el valor del combo.

### SEXTA: CANCELACIÓN, DESISTIMIENTO O INCUMPLIMIENTO
1. Desistimiento voluntario: Si EL CLIENTE decide cancelar su participación antes de completar las 11 cuotas, deberá notificarlo por escrito al correo oficial de EL PROVEEDOR. En caso de devolución de dinero, podrá aplicarse un cargo administrativo del 10% sobre lo abonado para cubrir costos operativos y de reserva de inventario, o bien EL CLIENTE podrá optar por recibir el 100% del saldo acumulado en productos equivalentes de la campaña en diciembre, sin penalización.
2. Incumplimiento al cierre de campaña: Si al finalizar noviembre de 2027 EL CLIENTE no ha completado las 11 cuotas y no regulariza su saldo antes de la fecha límite de entrega, el monto abonado se aplicará a la entrega de productos proporcionales al valor pagado, conforme a la disponibilidad de inventario.

### SÉPTIMA: PROTECCIÓN DE DATOS Y COMUNICACIONES
EL CLIENTE autoriza a EL PROVEEDOR a almacenar y utilizar sus datos personales exclusivamente para la gestión de cobros, emisión de recibos, recordatorios de pago, coordinación de entregas y envío de contenido informativo o recetas navideñas relacionadas con la campaña.

### OCTAVA: ACEPTACIÓN DIGITAL
EL CLIENTE declara haber leído, comprendido y aceptado íntegramente los términos de este contrato. La marcación de la casilla "Acepto los términos del Contrato Digital de las 11 mensualidades" y el registro de fecha, hora y correo electrónico en la plataforma constituyen plena prueba de consentimiento y validez entre las partes.

Registro de Aceptación: Aceptado electrónicamente por {{NOMBRE_CLIENTE}} ({{EMAIL_CLIENTE}}) el {{FECHA_ACEPTACION}}.`;

export function interpolateContract(
  template: string,
  data: ContractData
): string {
  const map: Record<string, string> = {
    "{{CODIGO_SUSCRIPCION}}": data.codigoSuscripcion,
    "{{FECHA_ACEPTACION}}": data.fechaAceptacion,
    "{{NOMBRE_CLIENTE}}": data.nombreCliente,
    "{{CEDULA_CLIENTE}}": data.cedulaCliente,
    "{{DIRECCION_CLIENTE}}": data.direccionCliente,
    "{{EMAIL_CLIENTE}}": data.emailCliente,
    "{{TELEFONO_CLIENTE}}": data.telefonoCliente,
    "{{NOMBRE_COMBO}}": data.nombreCombo,
    "{{VALOR_MENSUAL}}": data.valorMensual,
    "{{VALOR_TOTAL}}": data.valorTotal ?? "",
    "{{DIA_LIMITE}}": String(data.diaLimite),
  };

  let output = template;
  for (const [token, value] of Object.entries(map)) {
    output = output.split(token).join(value);
  }
  return output;
}

export function getContractPlainText(data: ContractData): string {
  return interpolateContract(RAW_CONTRACT_TEMPLATE, data)
    .replace(/^#+\s*/gm, "")
    .replace(/\*\*/g, "");
}

export function getStructuredContractSections(data: ContractData): ContractSection[] {
  const r = (text: string) => interpolateContract(text, data);
  const cfg = data.siteConfig || DEFAULT_SITE_CONFIG;
  const bankBullets = cfg.bankAccounts.map(
    (b) => `${b.bank} (${b.accountType} — ${b.holder}): #${b.accountNumber}`
  );

  return [
    {
      heading: "INTERVINIENTES",
      paragraphs: [
        `De una parte, INEGO INDUSTRIAS, representada por ${cfg.responsibleName}, con correo electrónico oficial ${cfg.email} y teléfono de contacto ${cfg.phone}, en adelante denominado EL PROVEEDOR.`,
        r(
          "De otra parte, {{NOMBRE_CLIENTE}}, portador(a) de la cédula de ciudadanía N.º {{CEDULA_CLIENTE}}, con domicilio en {{DIRECCION_CLIENTE}}, correo electrónico {{EMAIL_CLIENTE}} y teléfono {{TELEFONO_CLIENTE}}, en adelante denominado EL CLIENTE."
        ),
        "Ambas partes acuerdan celebrar el presente contrato digital bajo las siguientes cláusulas:",
      ],
    },
    {
      heading: "PRIMERA: OBJETO DEL CONTRATO",
      paragraphs: [
        "EL PROVEEDOR se compromete a suministrar y entregar a EL CLIENTE el producto contratado correspondiente a la Campaña Navideña 2027, detallado a continuación:",
      ],
      bullets: [
        r("Plan / Combo seleccionado: {{NOMBRE_COMBO}}"),
        "Detalle de productos: Conforme al catálogo vigente publicado en la plataforma al momento de la suscripción.",
        "Cantidad: 1 unidad por suscripción (pudiendo EL CLIENTE mantener múltiples suscripciones independientes en su cuenta).",
      ],
    },
    {
      heading: "SEGUNDA: VALOR Y FORMA DE PAGO",
      paragraphs: [
        "El valor del combo se cancelará mediante un plan programado de once (11) cuotas mensuales iguales y consecutivas, correspondientes a los meses de enero a noviembre de 2027:",
      ],
      bullets: [
        r("Valor de cada cuota mensual: USD ${{VALOR_MENSUAL}}"),
        ...bankBullets,
      ],
    },
    {
      heading: "VERIFICACIÓN DE COMPROBANTES",
      paragraphs: [
        `Para que cada cuota sea registrada como PAGADA en el sistema, EL CLIENTE deberá remitir el comprobante legible vía WhatsApp (${cfg.phone}) o por los canales habilitados. Una vez verificado el ingreso en cuenta, EL PROVEEDOR actualizará el estado en la plataforma y el sistema emitirá automáticamente el recibo digital al correo registrado.`,
      ],
    },
    {
      heading: "TERCERA: FECHAS LÍMITE Y ATRASOS",
      paragraphs: [
        r("1. Cada cuota mensual deberá cancelarse hasta el día {{DIA_LIMITE}} de cada mes."),
        "2. Si transcurrida la fecha límite la cuota no registra pago confirmado, el sistema la marcará automáticamente como ATRASADA y enviará una notificación recordatoria al correo electrónico de EL CLIENTE.",
        "3. EL CLIENTE podrá ponerse al día cancelando las cuotas pendientes en cualquier momento previo a la fecha de cierre de noviembre de 2027. El plan no genera intereses por mora, pero es requisito indispensable haber completado el 100% de las 11 cuotas para acceder a la entrega de la canasta.",
      ],
    },
    {
      heading: "CUARTA: ENTREGA DE LA CANASTA",
      paragraphs: [
        "La entrega de los productos se realizará durante el mes de diciembre de 2027, en las fechas y modalidad (retiro en punto acordado o entrega coordinada) que EL PROVEEDOR comunicará oportunamente a todos los clientes al día a través de correo electrónico y WhatsApp. Al momento de la entrega, EL CLIENTE deberá presentar su documento de identidad o el comprobante digital de sus 11 cuotas canceladas.",
      ],
    },
    {
      heading: "QUINTA: DISPONIBILIDAD Y SUSTITUCIÓN DE PRODUCTOS",
      paragraphs: [
        "EL PROVEEDOR garantiza la calidad y vigencia de todos los alimentos incluidos. En caso de desabastecimiento nacional, fuerza mayor o discontinuación de alguna marca específica del listado, EL PROVEEDOR podrá sustituir dicho artículo por otro de igual o superior calidad y gramaje, manteniendo intacto el valor del combo.",
      ],
    },
    {
      heading: "SEXTA: CANCELACIÓN, DESISTIMIENTO O INCUMPLIMIENTO",
      paragraphs: [
        "1. Desistimiento voluntario: Si EL CLIENTE decide cancelar su participación antes de completar las 11 cuotas, deberá notificarlo por escrito al correo oficial de EL PROVEEDOR. En caso de devolución de dinero, podrá aplicarse un cargo administrativo del 10% sobre lo abonado para cubrir costos operativos y de reserva de inventario, o bien EL CLIENTE podrá optar por recibir el 100% del saldo acumulado en productos equivalentes de la campaña en diciembre, sin penalización.",
        "2. Incumplimiento al cierre de campaña: Si al finalizar noviembre de 2027 EL CLIENTE no ha completado las 11 cuotas y no regulariza su saldo antes de la fecha límite de entrega, el monto abonado se aplicará a la entrega de productos proporcionales al valor pagado, conforme a la disponibilidad de inventario.",
      ],
    },
    {
      heading: "SÉPTIMA: PROTECCIÓN DE DATOS Y COMUNICACIONES",
      paragraphs: [
        "EL CLIENTE autoriza a EL PROVEEDOR a almacenar y utilizar sus datos personales exclusivamente para la gestión de cobros, emisión de recibos, recordatorios de pago, coordinación de entregas y envío de contenido informativo o recetas navideñas relacionadas con la campaña.",
      ],
    },
    {
      heading: "OCTAVA: ACEPTACIÓN DIGITAL",
      paragraphs: [
        "EL CLIENTE declara haber leído, comprendido y aceptado íntegramente los términos de este contrato. La marcación de la casilla \"Acepto los términos del Contrato Digital de las 11 mensualidades\" y el registro de fecha, hora y correo electrónico en la plataforma constituyen plena prueba de consentimiento y validez entre las partes.",
        r(
          "Registro de Aceptación: Aceptado electrónicamente por {{NOMBRE_CLIENTE}} ({{EMAIL_CLIENTE}}) el {{FECHA_ACEPTACION}}."
        ),
      ],
    },
  ];
}

export function getContractHtml(data: ContractData): string {
  const sections = getStructuredContractSections(data);
  const cfg = data.siteConfig || DEFAULT_SITE_CONFIG;

  const sectionsHtml = sections
    .map(
      (sec) => `
      <div style="margin-bottom:16px;">
        <h3 style="color:#0F3D2E;font-size:14px;font-weight:700;margin:0 0 6px 0;border-bottom:1px solid #E5DFD3;padding-bottom:4px;">
          ${sec.heading}
        </h3>
        ${sec.paragraphs
          .map(
            (p) =>
              `<p style="color:#2C3531;font-size:13px;line-height:1.6;margin:0 0 8px 0;">${p}</p>`
          )
          .join("")}
        ${
          sec.bullets && sec.bullets.length > 0
            ? `<ul style="color:#2C3531;font-size:13px;line-height:1.6;margin:4px 0 8px 18px;padding:0;">
                ${sec.bullets.map((b) => `<li style="margin-bottom:4px;">${b}</li>`).join("")}
              </ul>`
            : ""
        }
      </div>
    `
    )
    .join("");

  return `
    <div style="font-family:Georgia,serif;background:#FAF8F5;border:1px solid #D4AF37;border-radius:12px;padding:24px;color:#1F2933;">
      <div style="text-align:center;border-bottom:2px solid #0F3D2E;padding-bottom:14px;margin-bottom:18px;">
        <p style="margin:0;font-size:11px;letter-spacing:2px;color:#C82333;font-weight:700;font-family:Arial,sans-serif;">
          INEGO INDUSTRIAS — CAMPAÑA CANASTA NAVIDEÑA 2027
        </p>
        <h2 style="margin:6px 0 4px 0;color:#0F3D2E;font-size:18px;">
          CONTRATO DIGITAL DE PLAN DE AHORRO Y COMPRAVENTA PROGRAMADA
        </h2>
        <p style="margin:0;font-size:12px;color:#52606D;font-family:Arial,sans-serif;">
          <strong>Código de Suscripción:</strong> ${data.codigoSuscripcion} &nbsp;|&nbsp;
          <strong>Fecha y Hora de Aceptación:</strong> ${data.fechaAceptacion}
        </p>
      </div>
      ${sectionsHtml}

      <div style="margin-top:26px;padding-top:18px;border-top:2px solid #0F3D2E;">
        <table width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">
          <tr>
            <td width="48%" valign="top" style="padding:12px;background:#FFFFFF;border:1px solid #E5DFD3;border-radius:10px;text-align:center;">
              <p style="margin:0 0 6px 0;font-family:Georgia,serif;font-style:italic;font-size:18px;color:#0F3D2E;">
                ${cfg.responsibleName}
              </p>
              <div style="border-top:1px solid #0F3D2E;margin:8px 14px 10px 14px;"></div>
              <p style="margin:0;font-family:Arial,sans-serif;font-size:11px;font-weight:700;color:#C82333;text-transform:uppercase;letter-spacing:0.8px;">
                EL PROVEEDOR
              </p>
              <p style="margin:4px 0 2px 0;font-family:Arial,sans-serif;font-size:13px;font-weight:700;color:#0F3D2E;">
                ${cfg.responsibleName}
              </p>
              <p style="margin:0;font-family:Arial,sans-serif;font-size:11px;color:#52606D;line-height:1.5;">
                Representante — INEGO INDUSTRIAS<br/>
                Tel: ${cfg.phone}<br/>
                ${cfg.email}
              </p>
            </td>
            <td width="4%"></td>
            <td width="48%" valign="top" style="padding:12px;background:#FFFFFF;border:1px solid #E5DFD3;border-radius:10px;text-align:center;">
              <p style="margin:0 0 6px 0;font-family:Georgia,serif;font-style:italic;font-size:18px;color:#0F3D2E;">
                ${data.nombreCliente}
              </p>
              <div style="border-top:1px solid #0F3D2E;margin:8px 14px 10px 14px;"></div>
              <p style="margin:0;font-family:Arial,sans-serif;font-size:11px;font-weight:700;color:#C82333;text-transform:uppercase;letter-spacing:0.8px;">
                EL CLIENTE
              </p>
              <p style="margin:4px 0 2px 0;font-family:Arial,sans-serif;font-size:13px;font-weight:700;color:#0F3D2E;">
                ${data.nombreCliente}
              </p>
              <p style="margin:0;font-family:Arial,sans-serif;font-size:11px;color:#52606D;line-height:1.5;">
                C.I.: ${data.cedulaCliente}<br/>
                Tel: ${data.telefonoCliente}<br/>
                ${data.emailCliente}<br/>
                <span style="color:#0F3D2E;font-weight:600;">Aceptado: ${data.fechaAceptacion}</span>
              </p>
            </td>
          </tr>
        </table>
      </div>
    </div>
  `;
}

export function formatDateTimeEcuador(date: Date = new Date()): string {
  return new Intl.DateTimeFormat("es-EC", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "America/Guayaquil",
  }).format(date);
}
