import { prisma } from "@/lib/prisma";
import { BASE_BASKET_ITEMS, MEAT_COMBO_INCLUDED_ITEMS } from "@/lib/constants";

export interface CatalogCombo {
  id: string;
  code: string;
  name: string;
  description: string;
  proteinHighlight: string;
  monthlyPrice: number;
  totalMonths: number;
  items: string[];
  category: "CANASTA" | "CARNES";
  isPopular: boolean;
  sortOrder: number;
}

export const FALLBACK_COMBOS_2027: CatalogCombo[] = [
  {
    id: "COMBO-1A",
    code: "COMBO-1A",
    name: "Combo #1A — Pavo",
    description:
      "Canasta navideña completa con 24 productos base de primeras marcas más un Pavo de 7 a 8 kilos.",
    proteinHighlight: "Pavo 7 a 8 kl.",
    monthlyPrice: 10.5,
    totalMonths: 11,
    category: "CANASTA",
    isPopular: false,
    sortOrder: 1,
    items: [...BASE_BASKET_ITEMS, "Pavo 7 a 8 kl."],
  },
  {
    id: "COMBO-1B",
    code: "COMBO-1B",
    name: "Combo #1B — Brazo de Chancho",
    description:
      "Canasta navideña completa con 24 productos base de primeras marcas más un Brazo de chancho de 7 a 8 kilos.",
    proteinHighlight: "Brazo de chancho 7 a 8 kl.",
    monthlyPrice: 10.5,
    totalMonths: 11,
    category: "CANASTA",
    isPopular: false,
    sortOrder: 2,
    items: [...BASE_BASKET_ITEMS, "Brazo de chancho 7 a 8 kl."],
  },
  {
    id: "COMBO-2",
    code: "COMBO-2",
    name: "Combo #2 — Familiar Doble Proteína",
    description:
      "Nuestro combo más elegido: 24 productos base acompañados de Pavo de 10 kilos y Pierna de chancho de 14 kilos.",
    proteinHighlight: "Pavo 10 kl. + Pierna de chancho 14 kl.",
    monthlyPrice: 20.5,
    totalMonths: 11,
    category: "CANASTA",
    isPopular: true,
    sortOrder: 3,
    items: [...BASE_BASKET_ITEMS, "Pavo 10 kl.", "Pierna de chancho 14 kl."],
  },
  {
    id: "COMBO-3",
    code: "COMBO-3",
    name: "Combo #3 — Gran Cena Navideña",
    description:
      "Pensado para grandes reuniones familiares: 24 productos base más Pavo grande de 16 kilos y Pierna de chancho de 14 kilos.",
    proteinHighlight: "Pavo 16 kl. + Pierna de chancho 14 kl.",
    monthlyPrice: 24.5,
    totalMonths: 11,
    category: "CANASTA",
    isPopular: false,
    sortOrder: 4,
    items: [...BASE_BASKET_ITEMS, "Pavo 16 kl.", "Pierna de chancho 14 kl."],
  },
  {
    id: "COMBO-4",
    code: "COMBO-4",
    name: "Combo #4 — Premium Imperial",
    description:
      "La experiencia navideña más exclusiva de INEGO INDUSTRIAS: 24 productos base más Pavo grande de 16 kilos y Lechón entero de 8 kilos.",
    proteinHighlight: "Pavo 16 kl. + Lechón 8 kl.",
    monthlyPrice: 27.5,
    totalMonths: 11,
    category: "CANASTA",
    isPopular: false,
    sortOrder: 5,
    items: [...BASE_BASKET_ITEMS, "Pavo 16 kl.", "Lechón 8 kl."],
  },
  {
    id: "COMBO-5-PIERNA-14-16",
    code: "COMBO-5-PIERNA-14-16",
    name: "Combo #5 — Pierna de Chancho (14-16 kl.)",
    description:
      "Plan Solo Carnes: Pierna de chancho de 14 a 16 kilos lista para hornear.",
    proteinHighlight: "Pierna Chancho 14-16 kilos",
    monthlyPrice: 12.5,
    totalMonths: 11,
    category: "CARNES",
    isPopular: true,
    sortOrder: 6,
    items: ["Pierna de chancho 14-16 kilos", ...MEAT_COMBO_INCLUDED_ITEMS],
  },
  {
    id: "COMBO-5-BRAZO-7-8",
    code: "COMBO-5-BRAZO-7-8",
    name: "Combo #5 — Brazo de Chancho (7-8 kl.)",
    description: "Plan Solo Carnes: Brazo de chancho de 7 a 8 kilos.",
    proteinHighlight: "Brazo Chancho 7-8 kilos",
    monthlyPrice: 6.5,
    totalMonths: 11,
    category: "CARNES",
    isPopular: false,
    sortOrder: 7,
    items: ["Brazo de chancho 7-8 kilos", ...MEAT_COMBO_INCLUDED_ITEMS],
  },
  {
    id: "COMBO-5-PAVO-7-8",
    code: "COMBO-5-PAVO-7-8",
    name: "Combo #5 — Pavo (7-8 kl.)",
    description: "Plan Solo Carnes: Pavo seleccionado de 7 a 8 kilos.",
    proteinHighlight: "Pavo 7-8 kilos",
    monthlyPrice: 6.5,
    totalMonths: 11,
    category: "CARNES",
    isPopular: false,
    sortOrder: 8,
    items: ["Pavo 7-8 kilos", ...MEAT_COMBO_INCLUDED_ITEMS],
  },
  {
    id: "COMBO-5-PAVO-9-10",
    code: "COMBO-5-PAVO-9-10",
    name: "Combo #5 — Pavo (9-10 kl.)",
    description: "Plan Solo Carnes: Pavo seleccionado de 9 a 10 kilos.",
    proteinHighlight: "Pavo 9-10 kilos",
    monthlyPrice: 7.5,
    totalMonths: 11,
    category: "CARNES",
    isPopular: false,
    sortOrder: 9,
    items: ["Pavo 9-10 kilos", ...MEAT_COMBO_INCLUDED_ITEMS],
  },
  {
    id: "COMBO-5-PAVO-13-16",
    code: "COMBO-5-PAVO-13-16",
    name: "Combo #5 — Pavo Grande (13-16 kl.)",
    description: "Plan Solo Carnes: Pavo grande seleccionado de 13 a 16 kilos.",
    proteinHighlight: "Pavo 13-16 kilos",
    monthlyPrice: 11.5,
    totalMonths: 11,
    category: "CARNES",
    isPopular: false,
    sortOrder: 10,
    items: ["Pavo 13-16 kilos", ...MEAT_COMBO_INCLUDED_ITEMS],
  },
];

const CANONICAL_ITEMS_BY_CODE = new Map<string, string[]>(
  FALLBACK_COMBOS_2027.map((c) => [c.code, c.items])
);

let comboItemsSynced = false;

export async function getActiveCombos(): Promise<CatalogCombo[]> {
  try {
    const combos = await prisma.combo.findMany({
      where: { active: true },
      orderBy: { sortOrder: "asc" },
    });

    if (!combos.length) {
      return FALLBACK_COMBOS_2027;
    }

    const pendingUpdates: Promise<unknown>[] = [];
    const mapped = combos.map((c) => {
      const currentItems = Array.isArray(c.itemsJson)
        ? (c.itemsJson as string[])
        : [];
      const canonicalItems = CANONICAL_ITEMS_BY_CODE.get(c.code);

      if (
        !comboItemsSynced &&
        canonicalItems &&
        JSON.stringify(currentItems) !== JSON.stringify(canonicalItems)
      ) {
        pendingUpdates.push(
          prisma.combo.update({
            where: { id: c.id },
            data: { itemsJson: canonicalItems },
          })
        );
      }

      return {
        id: c.id,
        code: c.code,
        name: c.name,
        description: c.description,
        proteinHighlight: c.proteinHighlight,
        monthlyPrice: Number(c.monthlyPrice),
        totalMonths: c.totalMonths,
        items: canonicalItems ?? currentItems,
        category: c.category,
        isPopular: c.isPopular,
        sortOrder: c.sortOrder,
      };
    });

    if (!comboItemsSynced) {
      try {
        if (pendingUpdates.length > 0) {
          await Promise.all(pendingUpdates);
        }
        comboItemsSynced = true;
      } catch (syncError) {
        console.warn("[COMBO ITEMS SYNC]", syncError);
      }
    }

    return mapped;
  } catch {
    return FALLBACK_COMBOS_2027;
  }
}
