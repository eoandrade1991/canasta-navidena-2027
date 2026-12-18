import { NextResponse } from "next/server";
import { getPublicTestimonials } from "@/lib/testimonials";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data = await getPublicTestimonials();
    return NextResponse.json(data);
  } catch (error) {
    console.error("Error GET /api/testimonials:", error);
    return NextResponse.json(
      { error: "No se pudieron cargar los testimonios." },
      { status: 500 }
    );
  }
}
