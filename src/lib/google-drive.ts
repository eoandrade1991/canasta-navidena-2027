const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

const MAX_DECODED_BYTES = 6 * 1024 * 1024; // 6 MB

export interface DriveUploadResult {
  fileId: string;
  proxyUrl: string;
  webViewLink?: string;
}

export interface DrivePingResult {
  configured: boolean;
  ok: boolean;
  folderName?: string;
  message: string;
}

function getDriveConfig() {
  return {
    uploadUrl: process.env.GOOGLE_DRIVE_UPLOAD_URL?.trim() || "",
    secret: process.env.GOOGLE_DRIVE_UPLOAD_SECRET?.trim() || "",
    folderId: process.env.GOOGLE_DRIVE_FOLDER_ID?.trim() || "",
  };
}

export function isGoogleDriveConfigured(): boolean {
  const { uploadUrl, secret } = getDriveConfig();
  return Boolean(uploadUrl && secret);
}

export function extractDriveFileId(input: string): string | null {
  const raw = input.trim();
  if (!raw) return null;

  // Accept direct Drive ID
  if (/^[a-zA-Z0-9_-]{20,80}$/.test(raw)) {
    return raw;
  }

  const patterns = [
    /drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]{10,120})/i,
    /drive\.google\.com\/open\?(?:[^#]*&)?id=([a-zA-Z0-9_-]{10,120})/i,
    /drive\.google\.com\/uc\?(?:[^#]*&)?id=([a-zA-Z0-9_-]{10,120})/i,
    /drive\.google\.com\/thumbnail\?(?:[^#]*&)?id=([a-zA-Z0-9_-]{10,120})/i,
    /lh3\.googleusercontent\.com\/d\/([a-zA-Z0-9_-]{10,120})/i,
  ];

  for (const re of patterns) {
    const m = raw.match(re);
    if (m?.[1]) return m[1];
  }

  return null;
}

export function buildDriveProxyUrl(fileId: string): string {
  return `/api/testimonials/image/${encodeURIComponent(fileId)}`;
}

async function callAppsScript(
  payload: Record<string, unknown>,
  timeoutMs = 25000
): Promise<{ ok: boolean; fileId?: string; webViewLink?: string; folderName?: string; error?: string }> {
  const { uploadUrl } = getDriveConfig();
  const res = await fetch(uploadUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    redirect: "follow",
    signal: AbortSignal.timeout(timeoutMs),
  });

  const text = await res.text();
  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(text) as Record<string, unknown>;
  } catch {
    throw new Error(
      "Google Apps Script no devolvió JSON válido. Verifica que la implementación web esté publicada con acceso para 'Cualquier persona'."
    );
  }

  return {
    ok: Boolean(parsed.ok),
    fileId: typeof parsed.fileId === "string" ? parsed.fileId : undefined,
    webViewLink:
      typeof parsed.webViewLink === "string" ? parsed.webViewLink : undefined,
    folderName:
      typeof parsed.folderName === "string" ? parsed.folderName : undefined,
    error: typeof parsed.error === "string" ? parsed.error : undefined,
  };
}

export async function uploadImageToGoogleDrive(params: {
  base64Data: string;
  mimeType: string;
  fileName?: string;
}): Promise<DriveUploadResult> {
  const { uploadUrl, secret, folderId } = getDriveConfig();
  if (!uploadUrl || !secret) {
    throw new Error(
      "Google Drive Apps Script no está configurado en variables de entorno."
    );
  }

  const mimeType = params.mimeType.trim().toLowerCase();
  if (!ALLOWED_MIME_TYPES.has(mimeType)) {
    throw new Error("Formato de imagen no permitido. Usa JPG, PNG o WebP.");
  }

  const cleanBase64 = params.base64Data
    .replace(/^data:image\/[a-zA-Z0-9.+-]+;base64,/, "")
    .replace(/\s+/g, "");

  if (!cleanBase64) {
    throw new Error("La imagen está vacía.");
  }

  const estimatedBytes = Math.floor((cleanBase64.length * 3) / 4);
  if (estimatedBytes > MAX_DECODED_BYTES) {
    throw new Error("La imagen supera el límite máximo permitido de 6 MB.");
  }

  const ext =
    mimeType === "image/png" ? "png" : mimeType === "image/webp" ? "webp" : "jpg";
  const safeName = (
    params.fileName?.trim() || `canasta-entrega-${Date.now()}.${ext}`
  ).slice(0, 120);

  const data = await callAppsScript({
    secret,
    action: "upload",
    folderId: folderId || undefined,
    fileName: safeName,
    mimeType,
    base64Data: cleanBase64,
  });

  if (!data.ok || !data.fileId) {
    throw new Error(
      data.error || "Google Drive no devolvió el identificador del archivo."
    );
  }

  return {
    fileId: data.fileId,
    proxyUrl: buildDriveProxyUrl(data.fileId),
    webViewLink: data.webViewLink,
  };
}

export async function deleteImageFromGoogleDrive(
  fileId: string | null | undefined
): Promise<void> {
  if (!fileId || !isGoogleDriveConfigured()) return;
  const { secret } = getDriveConfig();
  try {
    await callAppsScript(
      {
        secret,
        action: "delete",
        fileId,
      },
      12000
    );
  } catch (err) {
    console.warn("[GOOGLE DRIVE DELETE WARN]", err);
  }
}

export async function testGoogleDriveConnection(): Promise<DrivePingResult> {
  const { uploadUrl, secret, folderId } = getDriveConfig();
  if (!uploadUrl || !secret) {
    return {
      configured: false,
      ok: false,
      message:
        "Faltan GOOGLE_DRIVE_UPLOAD_URL y/o GOOGLE_DRIVE_UPLOAD_SECRET en las variables de entorno.",
    };
  }

  try {
    const data = await callAppsScript(
      {
        secret,
        action: "ping",
        folderId: folderId || undefined,
      },
      15000
    );

    if (!data.ok) {
      return {
        configured: true,
        ok: false,
        message: data.error || "El script rechazó la verificación.",
      };
    }

    return {
      configured: true,
      ok: true,
      folderName: data.folderName,
      message: `Conexión exitosa con Google Drive${
        data.folderName ? ` (Carpeta: "${data.folderName}")` : ""
      }.`,
    };
  } catch (err) {
    return {
      configured: true,
      ok: false,
      message:
        err instanceof Error ? err.message : "No se pudo conectar con Apps Script.",
    };
  }
}
