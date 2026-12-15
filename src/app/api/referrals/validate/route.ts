import { NextResponse } from "next/server";
import { validateReferralCode } from "@/lib/referrals";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = (searchParams.get("code") || "").trim();

  if (!code) {
    return NextResponse.json(
      { valid: false, error: "Ingresa un código de referido." },
      { status: 400 }
    );
  }

  try {
    const result = await validateReferralCode(code);
    if (!result.valid) {
      return NextResponse.json(
        { valid: false, error: result.error },
        { status: 400 }
      );
    }

    return NextResponse.json({
      valid: true,
      code: result.code,
      referrerName: result.referrerName,
    });
  } catch (error) {
    console.error("Error validando código de referido:", error);
    return NextResponse.json(
      { valid: false, error: "No se pudo validar el código de referido." },
      { status: 500 }
    );
  }
}
