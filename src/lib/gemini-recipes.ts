import { GoogleGenAI, Type } from "@google/genai";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

export const generatedRecipeSchema = z.object({
  title: z.string().trim().min(4).max(190),
  intro: z.string().trim().min(10),
  ingredients: z.array(z.string().trim().min(2)).min(3),
  steps: z.array(z.string().trim().min(4)).min(2),
  chefTip: z.string().trim().min(6),
});

export type GeneratedRecipe = z.infer<typeof generatedRecipeSchema>;

export interface RecipeGenerationResult {
  recipe: GeneratedRecipe;
  source: "GEMINI" | "FALLBACK";
  fallbackReason?: string;
}

const CANASTA_2027_INGREDIENTS = [
  "pavo",
  "pierna o brazo de chancho",
  "lechón",
  "adobo completo Sazón completo",
  "vino 750ml",
  "jugo de naranja Yiuss",
  "duraznos en almíbar Facundo",
  "pasas Alideli",
  "nueces sin cáscara La Original",
  "arroz",
  "fideo pasta tallarín",
  "atún Real lomitos",
  "sardinas en salsa de tomate",
  "manjar de leche Alpen Swiss",
  "chocolate en polvo Ricacao",
  "pan de pascua La Original",
  "leche entera",
  "aceitunas Monte Verde",
  "mayonesa Marcellos",
  "salsa de tomate",
  "galletas saladas Ricas",
  "aceite vegetal La Favorita",
  "azúcar blanca San Carlos",
  "bandeja de aluminio para hornear",
];

export async function getSentRecipeTitles(): Promise<string[]> {
  const rows = await prisma.recipeCampaign.findMany({
    select: { title: true },
    orderBy: { sentAt: "desc" },
  });
  return rows.map((r) => r.title);
}

async function pickFallbackRecipe(
  sentTitles: string[],
  reason: string
): Promise<RecipeGenerationResult> {
  const normalizedSent = new Set(sentTitles.map((t) => t.trim().toLowerCase()));
  const allFallbacks = await prisma.fallbackRecipe.findMany({
    orderBy: { createdAt: "asc" },
  });

  const unused = allFallbacks.find(
    (r) => !normalizedSent.has(r.title.trim().toLowerCase())
  );
  const chosen = unused || allFallbacks[0];

  if (!chosen) {
    return {
      source: "FALLBACK",
      fallbackReason: reason,
      recipe: {
        title: "Pavo Navideño Ecuatoriano al Vino y Jugo de Naranja",
        intro:
          "Un clásico navideño ecuatoriano jugoso y lleno de aroma preparado con los ingredientes de tu Canasta Navideña 2027.",
        ingredients: [
          "1 Pavo navideño",
          "4 cucharadas de Adobo completo Sazón completo",
          "1 taza de Vino 750ml.",
          "2 tazas de Jugo de naranja Yiuss",
          "3 cucharadas de Aceite vegetal La Favorita y sal al gusto",
        ],
        steps: [
          "Mezcla el adobo completo con el vino, jugo de naranja y aceite vegetal.",
          "Marina el pavo en la bandeja de aluminio durante 12 horas refrigerado.",
          "Hornea tapado con papel aluminio a 180°C y destapa los últimos 30 minutos para dorar.",
        ],
        chefTip:
          "Deja reposar el pavo 20 minutos antes de cortarlo para conservar todos sus jugos.",
      },
    };
  }

  return {
    source: "FALLBACK",
    fallbackReason: reason,
    recipe: {
      title: chosen.title,
      intro: chosen.intro,
      ingredients: Array.isArray(chosen.ingredientsJson)
        ? (chosen.ingredientsJson as string[])
        : [],
      steps: Array.isArray(chosen.stepsJson) ? (chosen.stepsJson as string[]) : [],
      chefTip: chosen.chefTip,
    },
  };
}

export async function generateMonthlyRecipe(): Promise<RecipeGenerationResult> {
  const sentTitles = await getSentRecipeTitles();
  const apiKey = process.env.GEMINI_API_KEY?.trim();

  if (!apiKey) {
    return pickFallbackRecipe(
      sentTitles,
      "GEMINI_API_KEY no configurada en .env (usando receta precargada de respaldo)."
    );
  }

  try {
    const ai = new GoogleGenAI({ apiKey });

    const previousTitlesList =
      sentTitles.length > 0
        ? sentTitles.map((t, i) => `${i + 1}. ${t}`).join("\n")
        : "Ninguno todavía";

    const prompt = `Eres un chef experto en gastronomía navideña ecuatoriana colaborando con INEGO INDUSTRIAS (Campaña Canasta Navideña 2027).

Crea UNA receta navideña ecuatoriana o festiva nueva, práctica, casera y deliciosa en español.

REGLAS OBLIGATORIAS:
1. Prioriza los ingredientes de la Canasta Navideña 2027: ${CANASTA_2027_INGREDIENTS.join(", ")}.
2. NO repitas ninguno de estos títulos ya enviados anteriormente (ni variaciones casi idénticas):
${previousTitlesList}
3. Devuelve únicamente JSON válido cumpliendo el esquema solicitado: title, intro, ingredients (lista clara con cantidades), steps (pasos numerables claros y prácticos) y chefTip (un consejo útil del chef).`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        temperature: 0.85,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            intro: { type: Type.STRING },
            ingredients: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            steps: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            chefTip: { type: Type.STRING },
          },
          required: ["title", "intro", "ingredients", "steps", "chefTip"],
        },
      },
    });

    const rawText = response.text?.trim();
    if (!rawText) {
      throw new Error("Respuesta vacía de Gemini API");
    }

    const parsedJson = JSON.parse(rawText);
    const validated = generatedRecipeSchema.safeParse(parsedJson);
    if (!validated.success) {
      throw new Error("El JSON devuelto por Gemini no cumplió el esquema esperado");
    }

    const alreadyUsed = sentTitles.some(
      (t) => t.trim().toLowerCase() === validated.data.title.trim().toLowerCase()
    );
    if (alreadyUsed) {
      return pickFallbackRecipe(
        sentTitles,
        "Gemini sugirió un título repetido (usando receta de respaldo única)."
      );
    }

    return {
      recipe: validated.data,
      source: "GEMINI",
    };
  } catch (error) {
    const reason =
      error instanceof Error ? error.message : "Error desconocido llamando a Gemini";
    console.warn("[GEMINI RECIPE FALLBACK]", reason);
    return pickFallbackRecipe(sentTitles, reason);
  }
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function renderRecipeEmailHtml(recipe: GeneratedRecipe): string {
  const ingredientsHtml = recipe.ingredients
    .map(
      (item) =>
        `<li style="margin-bottom:6px;color:#2C3531;">${escapeHtml(item)}</li>`
    )
    .join("");

  const stepsHtml = recipe.steps
    .map(
      (step, idx) => `
      <div style="display:flex;gap:10px;margin-bottom:10px;align-items:flex-start;">
        <span style="display:inline-block;min-width:24px;height:24px;line-height:24px;text-align:center;border-radius:50%;background:#0F3D2E;color:#D4AF37;font-size:12px;font-weight:700;margin-right:8px;">
          ${idx + 1}
        </span>
        <span style="color:#2C3531;font-size:14px;line-height:1.6;">
          ${escapeHtml(step)}
        </span>
      </div>
    `
    )
    .join("");

  return `
    <p style="font-size:15px;line-height:1.7;color:#1A2421;margin:0 0 18px 0;">
      ${escapeHtml(recipe.intro)}
    </p>

    <div style="background:#FFFFFF;border:1px solid #D4AF37;border-radius:12px;padding:18px;margin-bottom:18px;">
      <h2 style="margin:0 0 10px 0;color:#0F3D2E;font-size:16px;font-family:Georgia,serif;border-bottom:1px solid #E5DFD3;padding-bottom:6px;">
        🧺 Ingredientes de tu Canasta Navideña 2027
      </h2>
      <ul style="margin:0;padding-left:20px;font-size:14px;line-height:1.6;">
        ${ingredientsHtml}
      </ul>
    </div>

    <div style="background:#FFFFFF;border:1px solid #0F3D2E20;border-radius:12px;padding:18px;margin-bottom:18px;">
      <h2 style="margin:0 0 12px 0;color:#0F3D2E;font-size:16px;font-family:Georgia,serif;border-bottom:1px solid #E5DFD3;padding-bottom:6px;">
        👨‍🍳 Preparación Paso a Paso
      </h2>
      ${stepsHtml}
    </div>

    <div style="background:#FFF8E7;border-left:4px solid #D4AF37;border-radius:8px;padding:14px 16px;">
      <p style="margin:0 0 4px 0;color:#C82333;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.8px;">
        ✨ Consejo del Chef INEGO
      </p>
      <p style="margin:0;color:#1A2421;font-size:13.5px;line-height:1.6;">
        ${escapeHtml(recipe.chefTip)}
      </p>
    </div>
  `;
}
