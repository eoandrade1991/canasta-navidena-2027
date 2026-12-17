import { NextResponse } from "next/server";
import { getSiteConfig } from "@/lib/site-config";

export async function GET() {
  const siteConfig = await getSiteConfig();
  return NextResponse.json({ siteConfig });
}
