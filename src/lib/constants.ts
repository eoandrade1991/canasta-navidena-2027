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

export const BANK_ACCOUNTS = [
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
] as const;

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
  "Aceite vegetal La Favorita 1Lt.",
  "Aceituna Monte Verde 235gr.",
  "Atún Real lomitos aceite girasol 350gr.",
  "Azúcar blanca San Carlos 1Kl.",
  "Bandeja de aluminio para pavo/horno",
  "Chocolate en polvo Ricacao 420gr.",
  "Pasas Alideli 200gr.",
  "Adobo completo Sazón completo 400gr.",
  "Manjar de leche Alpen Swiss 500gr.",
  "Durazno almíbar mitades Facundo 820gr.",
  "Fideo pasta tallarín 400gr.",
  "Funda de arroz 4Lbs.",
  "Galletas saladas Ricas 232gr.",
  "Jugo de naranja Yiuss 1500ml.",
  "Leche entera 1Lt.",
  "Mayonesa Marcellos 280gr.",
  "Nuez sin cáscara La Original 200gr.",
  "Pan de pascua La Original 420gr.",
  "Sal de mesa 1Kl.",
  "Salsa de tomate 375gr.",
  "Sardinas en salsa de tomate 225gr.",
  "Vino 750ml.",
  "Canasta para productos",
  "Jarro de cerámica y funda caramelos",
];

export const MEAT_COMBO_INCLUDED_ITEMS: string[] = [
  "Adobo completo Sazón completo 400gr.",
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

export function buildWhatsappUrl(message: string): string {
  return `${COMPANY_INFO.whatsappUrl}?text=${encodeURIComponent(message)}`;
}
