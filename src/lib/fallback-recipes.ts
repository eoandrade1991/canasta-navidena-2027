export interface FallbackRecipeSeed {
  title: string;
  intro: string;
  ingredientsJson: string[];
  stepsJson: string[];
  chefTip: string;
}

export const FALLBACK_RECIPES_2027: FallbackRecipeSeed[] = [
  {
    title: "Pavo Navideño Ecuatoriano al Vino y Jugo de Naranja",
    intro:
      "El clásico indiscutible de la mesa ecuatoriana: pavo jugoso marinado con adobo completo, vino tinto y jugo de naranja, horneado en tu bandeja de aluminio.",
    ingredientsJson: [
      "1 Pavo navideño (7 a 16 kl.)",
      "4 cucharadas de Adobo completo",
      "1 taza de Vino 750ml.",
      "2 tazas de Jugo de naranja",
      "3 cucharadas de Aceite vegetal",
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
      "Una combinación agridulce espectacular que aprovecha la pierna o brazo de chancho con el almíbar de duraznos y un toque de vino.",
    ingredientsJson: [
      "1 Pierna o Brazo de chancho navideño",
      "1 lata de Durazno en almíbar mitades 820gr.",
      "4 cucharadas de Adobo completo",
      "1 taza de Vino 750ml.",
      "2 cucharadas de Salsa de tomate",
      "Sal de mesa y Aceite vegetal",
    ],
    stepsJson: [
      "Realiza cortes superficiales en rombo sobre la piel del chancho y frota con sal y adobo completo.",
      "Coloca en la bandeja de aluminio, agrega el vino y el almíbar de los duraznos, y marina toda la noche.",
      "Hornea tapado a 180°C durante 3 a 4 horas según el peso hasta que esté suave.",
      "Licúa 3 mitades de durazno con la salsa de tomate, pincela la pierna y hornea destapada 25 minutos más.",
      "Decora con las mitades de durazno restantes al servir.",
    ],
    chefTip:
      "Reserva parte del jugo de cocción, redúcelo 5 minutos en sartén con una pizca de azúcar blanca y úsalo como salsa brillante.",
  },
  {
    title: "Arroz Navideño Festivo con Pasas, Nueces y Aceitunas",
    intro:
      "El acompañamiento estrella para pavo, chancho o lechón: graneado, aromático y lleno de texturas crujientes y dulces.",
    ingredientsJson: [
      "3 tazas de Arroz de tu funda 4Lbs.",
      "1/2 taza de Pasas",
      "1/2 taza de Nuez sin cáscara picada",
      "1/2 frasco de Aceitunas rebanadas",
      "2 cucharadas de Aceite vegetal",
      "1 cucharada de Adobo completo y sal de mesa al gusto",
      "1/2 taza de Jugo de naranja",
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
      "1 lata de Atún lomitos 350gr. escurrido",
      "4 mitades de Durazno en almíbar picados en cubos",
      "1/2 taza de Mayonesa",
      "1/3 taza de Aceitunas picadas",
      "1/4 taza de Pasas y sal de mesa al gusto",
    ],
    stepsJson: [
      "Cocina el fideo en agua con sal hasta que esté al dente, escurre y enfría bajo agua corriente.",
      "Mezcla la mayonesa con 2 cucharadas del almíbar de durazno y una pizca de sal para suavizar el aderezo.",
      "En un tazón grande combina el fideo frío, el atún desmenuzado, los duraznos picados, aceitunas y pasas.",
      "Integra el aderezo con movimientos envolventes y refrigera al menos 1 hora antes de servir.",
    ],
    chefTip:
      "Acompaña esta ensalada con galletas saladas ligeramente trituradas por encima justo al servir para dar un toque crocante.",
  },
  {
    title: "Chocolate Caliente Ecuatoriano con Pan de Pascua y Manjar",
    intro:
      "La tradición más acogedora de las novenas y la madrugada navideña: chocolate espeso servido en tu jarro de cerámica.",
    ingredientsJson: [
      "1 litro de Leche entera",
      "5 cucharadas colmadas de Chocolate en polvo",
      "2 cucharadas de Azúcar blanca (al gusto)",
      "2 cucharadas de Manjar de leche",
      "Rebanadas de Pan de pascua",
    ],
    stepsJson: [
      "Calienta la leche entera a fuego medio sin dejar que se derrame.",
      "Disuelve el chocolate en polvo y el azúcar en media taza de leche tibia para evitar grumos.",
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
      "5 cucharadas de Adobo completo",
      "1 taza de Vino 750ml.",
      "1 taza de Jugo de naranja",
      "Aceite vegetal y sal de mesa",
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
      "1 paquete de Galletas saladas 232gr.",
      "1 lata de Atún lomitos 350gr.",
      "4 cucharadas de Mayonesa",
      "1 cucharada de Salsa de tomate",
      "Aceitunas rebanadas para decorar",
    ],
    stepsJson: [
      "Escurre bien el atún y desmenúzalo con tenedor en un bowl.",
      "Incorpora la mayonesa y la salsa de tomate hasta lograr una crema suave y rosada.",
      "Coloca una cucharadita generosa sobre cada galleta salada justo antes de servir.",
      "Corona cada canapé con una rodaja de aceituna.",
    ],
    chefTip:
      "Arma los canapés máximo 15 minutos antes de servir para que las galletas saladas se mantengan crujientes.",
  },
  {
    title: "Trifle Navideño de Pan de Pascua, Manjar y Duraznos",
    intro:
      "Transforma tu pan de pascua en un postre en copas de restaurante sin encender el horno.",
    ingredientsJson: [
      "1 Pan de pascua 420gr. cortado en cubos",
      "1/2 funda de Manjar de leche",
      "1/2 lata de Durazno en almíbar picado + su almíbar",
      "1/2 taza de Leche entera",
      "Nueces sin cáscara picadas y pasas",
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
      "1/3 taza de Aceitunas rebanadas",
      "2 cucharadas de Aceite vegetal y 1 cucharadita de Adobo completo",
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
      "2 tazas de Jugo de naranja",
      "4 cucharadas de Adobo completo",
      "1/2 taza de Vino 750ml.",
      "Sal de mesa y aceite vegetal",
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
      "1 botella de Jugo de naranja 1500ml.",
      "1/2 lata de Durazno en almíbar (fruta y almíbar)",
      "3 cucharadas de Azúcar blanca",
      "1/4 taza de Pasas",
      "Opcional para adultos: 1 taza de Vino 750ml.",
    ],
    stepsJson: [
      "Calienta el jugo de naranja junto con el almíbar de durazno, el azúcar y las pasas a fuego bajo por 10 minutos sin hervir fuerte.",
      "Corta los duraznos en láminas finas y agrégalos a la jarra o ponchera.",
      "Sirve tibio o con abundante hielo; si deseas versión con alcohol, añade el vino justo al retirar del fuego.",
    ],
    chefTip:
      "Decora el borde de los vasos pasándolos por jugo de naranja y luego por azúcar blanca.",
  },
  {
    title: "Dip Navideño de Manjar, Chocolate en Polvo y Nueces Crocantes",
    intro:
      "Un postre exprés para compartir al centro de la mesa con galletas saladas y trozos de pan de pascua.",
    ingredientsJson: [
      "1/2 funda de Manjar de leche",
      "3 cucharadas de Chocolate en polvo",
      "4 cucharadas de Leche entera",
      "1/2 taza de Nuez sin cáscara picada",
      "Galletas saladas y Pan de pascua para acompañar",
    ],
    stepsJson: [
      "Calienta suavemente la leche entera y disuelve en ella el chocolate en polvo.",
      "Mezcla con el manjar de leche hasta obtener una crema brillante tipo ganache.",
      "Vierte en un recipiente bonito y cubre la superficie con nueces picadas tostadas.",
      "Sirve rodeado de galletas saladas (el contraste dulce-salado es irresistible) y cubos de pan de pascua.",
    ],
    chefTip:
      "Sírvelo ligeramente tibio para que mantenga textura cremosa toda la noche.",
  },
];
