import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import {
  generateMonthlyRecipe,
  renderRecipeEmailHtml,
} from "@/lib/gemini-recipes";

export async function POST() {
  const session = await getSessionUser();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });
  }

  try {
    const result = await generateMonthlyRecipe();
    const contentHtml = renderRecipeEmailHtml(result.recipe);

    return NextResponse.json({
      recipe: result.recipe,
      source: result.source,
      fallbackReason: result.fallbackReason,
      contentHtml,
    });
  } catch (error) {
    console.error("Error en POST /api/admin/recipes/preview-ai:", error);
    return NextResponse.json(
      { error: "No se pudo generar la vista previa de la receta." },
      { status: 500 }
    );
  }
}
