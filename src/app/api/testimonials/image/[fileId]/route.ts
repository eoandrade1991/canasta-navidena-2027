import { NextResponse } from "next/server";

export async function GET(
  _request: Request,
  context: { params: Promise<{ fileId: string }> }
) {
  const { fileId } = await context.params;
  if (!fileId || !/^[a-zA-Z0-9_-]{10,120}$/.test(fileId)) {
    return NextResponse.json({ error: "Archivo inválido" }, { status: 400 });
  }

  const safeId = encodeURIComponent(fileId);
  const candidates = [
    `https://lh3.googleusercontent.com/d/${safeId}=w1600`,
    `https://drive.google.com/thumbnail?id=${safeId}&sz=w1600`,
    `https://drive.google.com/uc?export=download&id=${safeId}`,
  ];

  for (const url of candidates) {
    try {
      const upstream = await fetch(url, {
        method: "GET",
        redirect: "follow",
        headers: {
          "User-Agent": "INEGO-Canasta-Navidena-ImageProxy/1.0",
        },
        signal: AbortSignal.timeout(12000),
      });

      if (!upstream.ok) continue;

      const contentType =
        upstream.headers.get("content-type")?.toLowerCase() || "";
      if (!contentType.startsWith("image/")) continue;

      const buffer = await upstream.arrayBuffer();
      if (buffer.byteLength === 0) continue;

      return new NextResponse(buffer, {
        status: 200,
        headers: {
          "Content-Type": contentType,
          "Cache-Control":
            "public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800",
        },
      });
    } catch {
      // Try next Google Drive URL candidate
    }
  }

  return NextResponse.json(
    { error: "No se pudo obtener la imagen desde Google Drive" },
    { status: 404 }
  );
}
