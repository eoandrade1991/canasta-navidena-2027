import { PrismaClient, ComboCategory, Role } from "@prisma/client";
import bcrypt from "bcryptjs";
import { BASE_BASKET_ITEMS, MEAT_COMBO_INCLUDED_ITEMS } from "../src/lib/constants";
import { FALLBACK_RECIPES_2027 } from "../src/lib/fallback-recipes";

const prisma = new PrismaClient();

const COMBOS_2027 = [
  {
    code: "COMBO-1A",
    name: "Combo #1A — Pavo",
    description:
      "Canasta navideña completa con 24 productos base de primeras marcas más un Pavo de 7 a 8 kilos. Ideal para celebrar en familia con una cuota mensual accesible.",
    proteinHighlight: "Pavo 7 a 8 kl.",
    monthlyPrice: 10.5,
    totalMonths: 11,
    category: ComboCategory.CANASTA,
    isPopular: false,
    sortOrder: 1,
    itemsJson: [...BASE_BASKET_ITEMS, "Pavo 7 a 8 kl."],
  },
  {
    code: "COMBO-1B",
    name: "Combo #1B — Brazo de Chancho",
    description:
      "Canasta navideña completa con 24 productos base de primeras marcas más un Brazo de chancho de 7 a 8 kilos. El sabor tradicional navideño al mejor precio mensual.",
    proteinHighlight: "Brazo de chancho 7 a 8 kl.",
    monthlyPrice: 10.5,
    totalMonths: 11,
    category: ComboCategory.CANASTA,
    isPopular: false,
    sortOrder: 2,
    itemsJson: [...BASE_BASKET_ITEMS, "Brazo de chancho 7 a 8 kl."],
  },
  {
    code: "COMBO-2",
    name: "Combo #2 — Familiar Doble Proteína",
    description:
      "Nuestro combo más elegido: 24 productos base de despensa navideña acompañados de Pavo de 10 kilos y Pierna de chancho de 14 kilos (26 productos en total).",
    proteinHighlight: "Pavo 10 kl. + Pierna de chancho 14 kl.",
    monthlyPrice: 20.5,
    totalMonths: 11,
    category: ComboCategory.CANASTA,
    isPopular: true,
    sortOrder: 3,
    itemsJson: [...BASE_BASKET_ITEMS, "Pavo 10 kl.", "Pierna de chancho 14 kl."],
  },
  {
    code: "COMBO-3",
    name: "Combo #3 — Gran Cena Navideña",
    description:
      "Pensado para grandes reuniones familiares: 24 productos base más Pavo grande de 16 kilos y Pierna de chancho de 14 kilos (26 productos en total).",
    proteinHighlight: "Pavo 16 kl. + Pierna de chancho 14 kl.",
    monthlyPrice: 24.5,
    totalMonths: 11,
    category: ComboCategory.CANASTA,
    isPopular: false,
    sortOrder: 4,
    itemsJson: [...BASE_BASKET_ITEMS, "Pavo 16 kl.", "Pierna de chancho 14 kl."],
  },
  {
    code: "COMBO-4",
    name: "Combo #4 — Premium Imperial",
    description:
      "La experiencia navideña más exclusiva de INEGO INDUSTRIAS: 24 productos base más Pavo grande de 16 kilos y Lechón entero de 8 kilos (26 productos en total).",
    proteinHighlight: "Pavo 16 kl. + Lechón 8 kl.",
    monthlyPrice: 27.5,
    totalMonths: 11,
    category: ComboCategory.CANASTA,
    isPopular: false,
    sortOrder: 5,
    itemsJson: [...BASE_BASKET_ITEMS, "Pavo 16 kl.", "Lechón 8 kl."],
  },
  // Combo #5 — Solo Carnes (5 opciones)
  {
    code: "COMBO-5-PIERNA-14-16",
    name: "Combo #5 — Pierna de Chancho (14-16 kl.)",
    description:
      "Plan Solo Carnes: Pierna de chancho de 14 a 16 kilos lista para hornear. Incluye Adobo completo 400gr., Vino 750ml. y Bandeja de aluminio.",
    proteinHighlight: "Pierna Chancho 14-16 kilos",
    monthlyPrice: 12.5,
    totalMonths: 11,
    category: ComboCategory.CARNES,
    isPopular: true,
    sortOrder: 6,
    itemsJson: ["Pierna de chancho 14-16 kilos", ...MEAT_COMBO_INCLUDED_ITEMS],
  },
  {
    code: "COMBO-5-BRAZO-7-8",
    name: "Combo #5 — Brazo de Chancho (7-8 kl.)",
    description:
      "Plan Solo Carnes: Brazo de chancho de 7 a 8 kilos. Incluye Adobo completo 400gr., Vino 750ml. y Bandeja de aluminio.",
    proteinHighlight: "Brazo Chancho 7-8 kilos",
    monthlyPrice: 6.5,
    totalMonths: 11,
    category: ComboCategory.CARNES,
    isPopular: false,
    sortOrder: 7,
    itemsJson: ["Brazo de chancho 7-8 kilos", ...MEAT_COMBO_INCLUDED_ITEMS],
  },
  {
    code: "COMBO-5-PAVO-7-8",
    name: "Combo #5 — Pavo (7-8 kl.)",
    description:
      "Plan Solo Carnes: Pavo seleccionado de 7 a 8 kilos. Incluye Adobo completo 400gr., Vino 750ml. y Bandeja de aluminio.",
    proteinHighlight: "Pavo 7-8 kilos",
    monthlyPrice: 6.5,
    totalMonths: 11,
    category: ComboCategory.CARNES,
    isPopular: false,
    sortOrder: 8,
    itemsJson: ["Pavo 7-8 kilos", ...MEAT_COMBO_INCLUDED_ITEMS],
  },
  {
    code: "COMBO-5-PAVO-9-10",
    name: "Combo #5 — Pavo (9-10 kl.)",
    description:
      "Plan Solo Carnes: Pavo seleccionado de 9 a 10 kilos. Incluye Adobo completo 400gr., Vino 750ml. y Bandeja de aluminio.",
    proteinHighlight: "Pavo 9-10 kilos",
    monthlyPrice: 7.5,
    totalMonths: 11,
    category: ComboCategory.CARNES,
    isPopular: false,
    sortOrder: 9,
    itemsJson: ["Pavo 9-10 kilos", ...MEAT_COMBO_INCLUDED_ITEMS],
  },
  {
    code: "COMBO-5-PAVO-13-16",
    name: "Combo #5 — Pavo Grande (13-16 kl.)",
    description:
      "Plan Solo Carnes: Pavo grande seleccionado de 13 a 16 kilos. Incluye Adobo completo 400gr., Vino 750ml. y Bandeja de aluminio.",
    proteinHighlight: "Pavo 13-16 kilos",
    monthlyPrice: 11.5,
    totalMonths: 11,
    category: ComboCategory.CARNES,
    isPopular: false,
    sortOrder: 10,
    itemsJson: ["Pavo 13-16 kilos", ...MEAT_COMBO_INCLUDED_ITEMS],
  },
];

async function main() {
  console.log("🎄 Iniciando seed de Canasta Navideña 2027 (INEGO INDUSTRIAS)...");

  // 1. Configuración del sistema
  await prisma.systemSetting.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      dueDayOfMonth: 10,
      campaignYear: 2027,
    },
  });
  console.log("✔ SystemSetting inicializado (día límite: 10, campaña: 2027)");

  // 2. Catálogo exacto de Combos 2027
  for (const combo of COMBOS_2027) {
    await prisma.combo.upsert({
      where: { code: combo.code },
      update: {
        name: combo.name,
        description: combo.description,
        proteinHighlight: combo.proteinHighlight,
        monthlyPrice: combo.monthlyPrice,
        totalMonths: combo.totalMonths,
        itemsJson: combo.itemsJson,
        category: combo.category,
        isPopular: combo.isPopular,
        sortOrder: combo.sortOrder,
        active: true,
      },
      create: combo,
    });
  }
  console.log(`✔ ${COMBOS_2027.length} combos de la Campaña 2027 sincronizados`);

  // 3. Usuario Administrador por defecto
  const adminEmail = process.env.ADMIN_EMAIL || "inegoindustrias91@gmail.com";
  const adminPassword = process.env.ADMIN_PASSWORD || "AdminInego2027!";
  const passwordHash = await bcrypt.hash(adminPassword, 12);

  await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      role: Role.ADMIN,
    },
    create: {
      name: "Inez Espin Ayala (Admin)",
      email: adminEmail,
      phone: "0997829472",
      cedula: "0000000001",
      address: "INEGO INDUSTRIAS — Administración Central",
      passwordHash,
      role: Role.ADMIN,
    },
  });
  console.log(`✔ Usuario ADMIN listo: ${adminEmail}`);

  // 4. Recetas navideñas de respaldo en BD (para cuando Gemini no esté disponible)
  await prisma.fallbackRecipe.deleteMany({
    where: {
      title: { notIn: FALLBACK_RECIPES_2027.map((r) => r.title) },
    },
  });
  for (const recipe of FALLBACK_RECIPES_2027) {
    await prisma.fallbackRecipe.upsert({
      where: { title: recipe.title },
      update: {
        intro: recipe.intro,
        ingredientsJson: recipe.ingredientsJson,
        stepsJson: recipe.stepsJson,
        chefTip: recipe.chefTip,
      },
      create: recipe,
    });
  }
  console.log(
    `✔ ${FALLBACK_RECIPES_2027.length} recetas navideñas de respaldo sincronizadas`
  );

  console.log("🎉 Seed completado con éxito.");
}

main()
  .catch((e) => {
    console.error("❌ Error ejecutando seed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
