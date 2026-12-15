import { PrismaClient, ComboCategory, Role } from "@prisma/client";
import bcrypt from "bcryptjs";
import { BASE_BASKET_ITEMS, MEAT_COMBO_INCLUDED_ITEMS } from "../src/lib/constants";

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

const FALLBACK_RECIPES_2027 = [
  {
    title: "Pavo Navideño Ecuatoriano al Vino y Jugo de Naranja",
    intro:
      "El clásico indiscutible de la mesa ecuatoriana: pavo jugoso marinado con adobo completo, vino tinto y jugo de naranja, horneado en tu bandeja de aluminio.",
    ingredientsJson: [
      "1 Pavo navideño (7 a 16 kl.)",
      "4 cucharadas de Adobo completo Sazón completo",
      "1 taza de Vino 750ml.",
      "2 tazas de Jugo de naranja Yiuss",
      "3 cucharadas de Aceite vegetal La Favorita",
      "Sal de mesa al gusto",
      "1 Bandeja de aluminio para pavo/horno",
    ],
    stepsJson: [
      "Limpia y seca muy bien el pavo por dentro y por fuera con papel absorbente.",
      "Mezcla el adobo completo, el vino, el jugo de naranja, el aceite vegetal y sal al gusto.",
      "Baña el pavo con la marinada (inyectando la pechuga si es posible) y refrigera mínimo 12 horas en la bandeja de aluminio.",
      "Hornea tapado con papel aluminio a 180°C (calcula 35 minutos por kilo) bañando con sus jugos cada hora.",
      "Destapa los últimos 30 minutos para obtener un dorado crujiente y sirve con el jugo colado.",
    ],
    chefTip:
      "Deja reposar el pavo 20 minutos fuera del horno antes de trincharlo para que los jugos se redistribuyan y la pechuga quede súper tierna.",
  },
  {
    title: "Pierna de Chancho Glaseada con Duraznos en Almíbar",
    intro:
      "Una combinación agridulce espectacular que aprovecha la pierna o brazo de chancho con el almíbar de duraznos Facundo y un toque de vino.",
    ingredientsJson: [
      "1 Pierna o Brazo de chancho navideño",
      "1 lata de Durazno almíbar mitades Facundo 820gr.",
      "4 cucharadas de Adobo completo Sazón completo",
      "1 taza de Vino 750ml.",
      "2 cucharadas de Salsa de tomate",
      "Sal de mesa y Aceite vegetal La Favorita",
    ],
    stepsJson: [
      "Realiza cortes superficiales en rombo sobre la piel del chancho y frota con sal y adobo completo.",
      "Coloca en la bandeja de aluminio, agrega el vino y el almíbar de los duraznos, y marina toda la noche.",
      "Hornea tapado a 180°C durante 3 a 4 horas según el peso hasta que esté suave.",
      "Licúa 3 mitades de durazno con la salsa de tomate, pincela la pierna y hornea destapada 25 minutos más.",
      "Decora con las mitades de durazno restantes al servir.",
    ],
    chefTip:
      "Reserva parte del jugo de cocción, redúcelo 5 minutos en sartén con una pizca de azúcar blanca San Carlos y úsalo como salsa brillante.",
  },
  {
    title: "Arroz Navideño Festivo con Pasas, Nueces y Aceitunas",
    intro:
      "El acompañamiento estrella para pavo, chancho o lechón: graneado, aromático y lleno de texturas crujientes y dulces.",
    ingredientsJson: [
      "3 tazas de Arroz de tu funda 4Lbs.",
      "1/2 taza de Pasas Alideli",
      "1/2 taza de Nuez sin cáscara La Original picada",
      "1/2 frasco de Aceitunas Monte Verde rebanadas",
      "2 cucharadas de Aceite vegetal La Favorita",
      "1 cucharada de Adobo completo y sal de mesa al gusto",
      "1/2 taza de Jugo de naranja Yiuss",
    ],
    stepsJson: [
      "Hidrata las pasas en el jugo de naranja tibio durante 15 minutos.",
      "En una olla, sofríe el arroz lavado con aceite vegetal y una cucharadita de adobo completo por 2 minutos.",
      "Agrega agua caliente (el doble del arroz menos el jugo), sal al gusto y cocina a fuego bajo hasta que seque.",
      "Tuesta ligeramente las nueces en sartén seca por 2 minutos.",
      "Incorpora las pasas escurridas, las aceitunas rebanadas y las nueces al arroz ya graneado y mezcla suavemente.",
    ],
    chefTip:
      "Añade un chorrito del jugo del horneado de tu pavo o chancho al arroz justo antes de servir para un sabor navideño inolvidable.",
  },
  {
    title: "Ensalada Navideña Cremosa de Fideo, Atún y Duraznos",
    intro:
      "Fresca, rendidora y lista en 20 minutos: perfecta para equilibrar los sabores intensos de la cena de Nochebuena.",
    ingredientsJson: [
      "1 paquete de Fideo pasta tallarín 400gr. partido en tercios",
      "1 lata de Atún Real lomitos 350gr. escurrido",
      "4 mitades de Durazno almíbar Facundo picados en cubos",
      "1/2 taza de Mayonesa Marcellos",
      "1/3 taza de Aceitunas Monte Verde picadas",
      "1/4 taza de Pasas Alideli y sal de mesa al gusto",
    ],
    stepsJson: [
      "Cocina el fideo en agua con sal hasta que esté al dente, escurre y enfría bajo agua corriente.",
      "Mezcla la mayonesa Marcellos con 2 cucharadas del almíbar de durazno y una pizca de sal para suavizar el aderezo.",
      "En un tazón grande combina el fideo frío, el atún Real desmenuzado, los duraznos picados, aceitunas y pasas.",
      "Integra el aderezo con movimientos envolventes y refrigera al menos 1 hora antes de servir.",
    ],
    chefTip:
      "Acompaña esta ensalada con Galletas saladas Ricas ligeramente trituradas por encima justo al servir para dar un toque crocante.",
  },
  {
    title: "Chocolate Caliente Ecuatoriano con Pan de Pascua y Manjar",
    intro:
      "La tradición más acogedora de las novenas y la madrugada navideña: chocolate espeso Ricacao servido en tu jarro de cerámica.",
    ingredientsJson: [
      "1 litro de Leche entera",
      "5 cucharadas colmadas de Chocolate en polvo Ricacao",
      "2 cucharadas de Azúcar blanca San Carlos (al gusto)",
      "2 cucharadas de Manjar de leche Alpen Swiss",
      "Rebanadas de Pan de pascua La Original",
    ],
    stepsJson: [
      "Calienta la leche entera a fuego medio sin dejar que se derrame.",
      "Disuelve el chocolate en polvo Ricacao y el azúcar en media taza de leche tibia para evitar grumos.",
      "Vierte la mezcla en la olla junto con el manjar de leche y bate con molinillo o batidor manual durante 5 minutos hasta espumar.",
      "Sirve bien caliente en tu jarro de cerámica acompañado de rebanadas de pan de pascua.",
    ],
    chefTip:
      "Agrega una astilla de canela o una cáscara fina de naranja mientras hierve la leche para perfumar toda la casa.",
  },
  {
    title: "Lechón Horneado al Estilo Criollo con Salsa de Vino",
    intro:
      "Ideal para quienes eligieron el Combo #4: cuero crocante y carne tierna adobada con los productos de tu canasta.",
    ingredientsJson: [
      "1 Lechón de 8 kl.",
      "5 cucharadas de Adobo completo Sazón completo",
      "1 taza de Vino 750ml.",
      "1 taza de Jugo de naranja Yiuss",
      "Aceite vegetal La Favorita y sal de mesa",
      "Bandeja de aluminio para hornear",
    ],
    stepsJson: [
      "Mezcla el adobo completo, el jugo de naranja, el vino y sal abundante.",
      "Frota el interior y la carne del lechón (manteniendo la piel seca) y deja reposar 12 horas refrigerado.",
      "Pincela la piel con aceite vegetal y sal fina para lograr un cuero dorado y crocante.",
      "Hornea a 170°C cubierto con papel aluminio por 2.5 horas, luego destapa y sube a 210°C los últimos 35 minutos.",
    ],
    chefTip:
      "Coloca un poco de agua con vino en el fondo de la bandeja para evitar que los jugos se quemen y obtener una salsa deliciosa.",
  },
  {
    title: "Canapés Festivos de Atún, Aceitunas y Mayonesa",
    intro:
      "Un piqueo elegante y rapidísimo para recibir a tus invitados mientras el pavo termina de dorarse en el horno.",
    ingredientsJson: [
      "1 paquete de Galletas saladas Ricas 232gr.",
      "1 lata de Atún Real lomitos 350gr.",
      "4 cucharadas de Mayonesa Marcellos",
      "1 cucharada de Salsa de tomate",
      "Aceitunas Monte Verde rebanadas para decorar",
    ],
    stepsJson: [
      "Escurre bien el atún Real y desmenúzalo con tenedor en un bowl.",
      "Incorpora la mayonesa Marcellos y la salsa de tomate hasta lograr una crema suave y rosada.",
      "Coloca una cucharadita generosa sobre cada galleta salada Ricas justo antes de servir.",
      "Corona cada canapé con una rodaja de aceituna Monte Verde.",
    ],
    chefTip:
      "Arma los canapés máximo 15 minutos antes de servir para que las galletas saladas se mantengan crujientes.",
  },
  {
    title: "Trifle Navideño de Pan de Pascua, Manjar y Duraznos",
    intro:
      "Transforma tu Pan de pascua La Original en un postre en copas de restaurante sin encender el horno.",
    ingredientsJson: [
      "1 Pan de pascua La Original 420gr. cortado en cubos",
      "1/2 funda de Manjar de leche Alpen Swiss",
      "1/2 lata de Durazno almíbar Facundo picado + su almíbar",
      "1/2 taza de Leche entera",
      "Nueces sin cáscara La Original picadas y pasas Alideli",
    ],
    stepsJson: [
      "Aligera el manjar de leche batiéndolo con un chorrito de leche entera hasta que quede cremoso.",
      "En copas o una fuente transparente, coloca una capa de cubos de pan de pascua humedecidos con el almíbar de durazno.",
      "Añade una capa generosa de crema de manjar y cubitos de durazno.",
      "Repite las capas y decora con nueces picadas y pasas. Refrigera 2 horas.",
    ],
    chefTip:
      "Para adultos, añade 2 cucharadas de Vino 750ml. al almíbar de durazno con el que humedeces el pan de pascua.",
  },
  {
    title: "Tallarín Festivo en Salsa Roja de Sardinas y Aceitunas",
    intro:
      "Una receta práctica y económica para las reuniones previas a Navidad o el almuerzo del 25 de diciembre.",
    ingredientsJson: [
      "1 paquete de Fideo pasta tallarín 400gr.",
      "1 lata de Sardinas en salsa de tomate 225gr.",
      "1/2 frasco de Salsa de tomate 375gr.",
      "1/3 taza de Aceitunas Monte Verde rebanadas",
      "2 cucharadas de Aceite vegetal La Favorita y 1 cucharadita de Adobo completo",
    ],
    stepsJson: [
      "Cocina el tallarín en agua con sal hasta que esté al dente y reserva media taza del agua de cocción.",
      "En una sartén con aceite vegetal sofríe el adobo completo, agrega la salsa de tomate y las sardinas ligeramente troceadas.",
      "Añade las aceitunas y un chorrito del agua de cocción para ligar la salsa durante 4 minutos.",
      "Mezcla el tallarín caliente con la salsa y sirve de inmediato.",
    ],
    chefTip:
      "Espolvorea nueces picadas finamente por encima al servir para un toque gourmet inesperado.",
  },
  {
    title: "Brazo de Chancho al Jugo de Naranja y Adobo Criollo",
    intro:
      "Tierno, jugoso y perfecto para familias medianas: el brazo de chancho de 7 a 8 kl. absorbe maravillosamente los cítricos.",
    ingredientsJson: [
      "1 Brazo de chancho 7-8 kl.",
      "2 tazas de Jugo de naranja Yiuss",
      "4 cucharadas de Adobo completo Sazón completo",
      "1/2 taza de Vino 750ml.",
      "Sal de mesa y aceite vegetal La Favorita",
    ],
    stepsJson: [
      "Realiza incisiones profundas en el brazo de chancho y sazona con sal y adobo completo.",
      "Mezcla el jugo de naranja con el vino y marina la carne en la bandeja de aluminio durante 8 a 12 horas.",
      "Hornea tapado con papel aluminio a 180°C durante 2 horas y media.",
      "Destapa, baña con sus jugos y hornea 30 minutos más hasta dorar.",
    ],
    chefTip:
      "Sirve las lonjas calientes sobre una cama de arroz navideño y baña con la salsa cítrica colada.",
  },
  {
    title: "Ponche Navideño Sin Alcohol de Naranja, Durazno y Canela",
    intro:
      "Una bebida festiva, aromática y apta para toda la familia, perfecta para brindar durante las novenas.",
    ingredientsJson: [
      "1 botella de Jugo de naranja Yiuss 1500ml.",
      "1/2 lata de Durazno almíbar Facundo (fruta y almíbar)",
      "3 cucharadas de Azúcar blanca San Carlos",
      "1/4 taza de Pasas Alideli",
      "Opcional para adultos: 1 taza de Vino 750ml.",
    ],
    stepsJson: [
      "Calienta el jugo de naranja junto con el almíbar de durazno, el azúcar y las pasas a fuego bajo por 10 minutos sin hervir fuerte.",
      "Corta los duraznos en láminas finas y agrégalos a la jarra o ponchera.",
      "Sirve tibio o con abundante hielo; si deseas versión con alcohol, añade el vino justo al retirar del fuego.",
    ],
    chefTip:
      "Decora el borde de los vasos pasándolos por jugo de naranja y luego por azúcar blanca San Carlos.",
  },
  {
    title: "Dip Navideño de Manjar, Chocolate Ricacao y Nueces Crocantes",
    intro:
      "Un postre exprés para compartir al centro de la mesa con galletas saladas Ricas y trozos de pan de pascua.",
    ingredientsJson: [
      "1/2 funda de Manjar de leche Alpen Swiss",
      "3 cucharadas de Chocolate en polvo Ricacao",
      "4 cucharadas de Leche entera",
      "1/2 taza de Nuez sin cáscara La Original picada",
      "Galletas saladas Ricas y Pan de pascua para acompañar",
    ],
    stepsJson: [
      "Calienta suavemente la leche entera y disuelve en ella el chocolate en polvo Ricacao.",
      "Mezcla con el manjar de leche Alpen Swiss hasta obtener una crema brillante tipo ganache.",
      "Vierte en un recipiente bonito y cubre la superficie con nueces picadas tostadas.",
      "Sirve rodeado de galletas saladas Ricas (el contraste dulce-salado es irresistible) y cubos de pan de pascua.",
    ],
    chefTip:
      "Sírvelo ligeramente tibio para que mantenga textura cremosa toda la noche.",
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
