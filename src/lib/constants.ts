export interface BankAccountInfo {
  bank: string;
  accountType: string;
  accountNumber: string;
  holder: string;
}

export interface SiteConfigData {
  phone: string;
  whatsappUrl: string;
  email: string;
  responsibleName: string;
  bankAccounts: BankAccountInfo[];
}

export const COMPANY_INFO = {
  brandName: "INEGO INDUSTRIAS",
  campaignName: "Canasta Navideña 2027",
  campaignYear: 2027,
  responsibleName: "Inez Espin Ayala",
  phone: "0997829472",
  whatsappUrl: "https://wa.me/593997829472",
  email: "inegoindustrias91@gmail.com",
  totalInstallments: 11,
} as const;

export const BANK_ACCOUNTS: BankAccountInfo[] = [
  {
    bank: "Banco Bolivariano",
    accountType: "Cuenta de Ahorros",
    accountNumber: "1831022299",
    holder: "Inez Espin Ayala",
  },
  {
    bank: "Banco Pichincha",
    accountType: "Cuenta de Ahorros",
    accountNumber: "5563449000",
    holder: "Inez Espin Ayala",
  },
  {
    bank: "Banco Guayaquil",
    accountType: "Cuenta de Ahorros",
    accountNumber: "3670843",
    holder: "Inez Espin Ayala",
  },
];

export const DEFAULT_SITE_CONFIG: SiteConfigData = {
  phone: COMPANY_INFO.phone,
  whatsappUrl: COMPANY_INFO.whatsappUrl,
  email: COMPANY_INFO.email,
  responsibleName: COMPANY_INFO.responsibleName,
  bankAccounts: BANK_ACCOUNTS,
};

export function normalizeWhatsappUrl(phoneOrUrl: string): string {
  const trimmed = (phoneOrUrl || "").trim();
  if (trimmed.startsWith("https://wa.me/") || trimmed.startsWith("http://wa.me/")) {
    return trimmed;
  }
  const digits = trimmed.replace(/\D/g, "");
  if (!digits) return COMPANY_INFO.whatsappUrl;
  // Convert local Ecuador 09XXXXXXXX mobile format to +5939XXXXXXXX
  const intlDigits =
    digits.startsWith("0") && digits.length === 10
      ? `593${digits.slice(1)}`
      : digits.length === 9
        ? `593${digits}`
        : digits;
  return `https://wa.me/${intlDigits}`;
}

export const INSTALLMENT_MONTHS = [
  { monthNumber: 1, monthName: "Enero" },
  { monthNumber: 2, monthName: "Febrero" },
  { monthNumber: 3, monthName: "Marzo" },
  { monthNumber: 4, monthName: "Abril" },
  { monthNumber: 5, monthName: "Mayo" },
  { monthNumber: 6, monthName: "Junio" },
  { monthNumber: 7, monthName: "Julio" },
  { monthNumber: 8, monthName: "Agosto" },
  { monthNumber: 9, monthName: "Septiembre" },
  { monthNumber: 10, monthName: "Octubre" },
  { monthNumber: 11, monthName: "Noviembre" },
] as const;

export const BASE_BASKET_ITEMS: string[] = [
  "Aceite vegetal 1Lt.",
  "Aceituna 235gr.",
  "Atún lomitos aceite 350gr.",
  "Azúcar blanca 1Kl.",
  "Bandeja de aluminio para pavo/horno",
  "Chocolate en polvo 420gr.",
  "Pasas 200gr.",
  "Adobo completo 400gr.",
  "Manjar de leche 500gr.",
  "Durazno almíbar mitades 820gr.",
  "Fideo pasta tallarín 400gr.",
  "Funda de arroz 4Lbs.",
  "Galletas saladas 232gr.",
  "Jugo de naranja 1500ml.",
  "Leche entera 1Lt.",
  "Mayonesa 280gr.",
  "Nuez sin cáscara 200gr.",
  "Pan de pascua 420gr.",
  "Sal de mesa 1Kl.",
  "Salsa de tomate 375gr.",
  "Sardinas en salsa de tomate 225gr.",
  "Vino 750ml.",
  "Canasta para productos",
  "Jarro de cerámica y funda caramelos",
];

export const MEAT_COMBO_INCLUDED_ITEMS: string[] = [
  "Adobo completo 400gr.",
  "Vino 750ml.",
  "Bandeja de aluminio para pavo/horno",
];

export const DIGITAL_CONTRACT_CLAUSES: string[] = [
  "1. OBJETO DEL PLAN: INEGO INDUSTRIAS (representada por Inez Espin Ayala) se compromete a entregar al suscriptor el combo navideño seleccionado de la Campaña 2027 una vez completadas las 11 cuotas mensuales establecidas de Enero a Noviembre de 2027.",
  "2. PAGOS MENSUALES: El cliente se compromete a realizar sus depósitos o transferencias mensuales en las cuentas bancarias oficiales de ahorros a nombre de Inez Espin Ayala (Banco Bolivariano, Banco Pichincha o Banco Guayaquil) hasta la fecha límite mensual definida por la administración.",
  "3. COMPROBANTES Y RECIBOS: Todo pago deberá reportarse vía WhatsApp (0997829472) o correo electrónico con el número de comprobante. Una vez validado, el sistema actualizará el estado de la cuota y emitirá un recibo digital oficial.",
  "4. ATRASOS Y REGULARIZACIÓN: Las cuotas no cubiertas después de la fecha límite pasarán automáticamente a estado ATRASADO. El cliente podrá ponerse al día en cualquier momento antes del cierre de noviembre de 2027 para garantizar su entrega en diciembre.",
  "5. ENTREGA EN DICIEMBRE 2027: La entrega de las canastas y carnes navideñas se coordinará durante el mes de diciembre de 2027 exclusivamente para suscripciones con las 11 cuotas canceladas al 100%.",
  "6. MODIFICACIONES O CANCELACIONES: En caso de fuerza mayor o solicitud de cambio de combo, el cliente deberá comunicarse directamente con la administración con al menos 30 días de anticipación al cierre de la campaña.",
];

export function buildWhatsappUrl(message: string, phoneOrUrl?: string): string {
  const base = phoneOrUrl
    ? normalizeWhatsappUrl(phoneOrUrl)
    : COMPANY_INFO.whatsappUrl;
  return `${base}?text=${encodeURIComponent(message)}`;
}
