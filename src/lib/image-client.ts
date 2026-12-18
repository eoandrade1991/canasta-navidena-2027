export interface CompressedImagePayload {
  base64Data: string;
  mimeType: "image/jpeg" | "image/png" | "image/webp";
  dataUrl: string;
  fileName: string;
  sizeBytes: number;
}

const MAX_INPUT_FILE_BYTES = 15 * 1024 * 1024; // 15 MB

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") resolve(reader.result);
      else reject(new Error("No se pudo leer la imagen."));
    };
    reader.onerror = () => reject(new Error("Error leyendo la imagen."));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("No se pudo decodificar la imagen."));
    img.src = src;
  });
}

export async function compressImageFileToBase64(
  file: File,
  options?: { maxDimension?: number; quality?: number }
): Promise<CompressedImagePayload> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Selecciona un archivo de imagen válido (JPG, PNG o WebP).");
  }
  if (file.size > MAX_INPUT_FILE_BYTES) {
    throw new Error("La imagen original supera 15 MB. Elige una más liviana.");
  }

  const maxDimension = options?.maxDimension ?? 1400;
  const quality = options?.quality ?? 0.82;
  const rawDataUrl = await readFileAsDataUrl(file);

  try {
    const img = await loadImage(rawDataUrl);
    let width = img.naturalWidth || img.width;
    let height = img.naturalHeight || img.height;

    if (width > maxDimension || height > maxDimension) {
      const ratio = Math.min(maxDimension / width, maxDimension / height);
      width = Math.max(1, Math.round(width * ratio));
      height = Math.max(1, Math.round(height * ratio));
    }

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");

    if (!ctx) {
      throw new Error("Canvas no disponible");
    }

    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    const compressedUrl = canvas.toDataURL("image/jpeg", quality);
    const base64Data = compressedUrl.split(",")[1] || "";
    const sizeBytes = Math.floor((base64Data.length * 3) / 4);
    const baseName = file.name.replace(/\.[^.]+$/, "") || "entrega";

    return {
      base64Data,
      mimeType: "image/jpeg",
      dataUrl: compressedUrl,
      fileName: `${baseName}.jpg`,
      sizeBytes,
    };
  } catch {
    // Fallback if canvas compression fails (e.g. unsupported format)
    const fallbackMime: "image/jpeg" | "image/png" | "image/webp" =
      file.type === "image/png"
        ? "image/png"
        : file.type === "image/webp"
          ? "image/webp"
          : "image/jpeg";
    const base64Data = rawDataUrl.split(",")[1] || "";
    return {
      base64Data,
      mimeType: fallbackMime,
      dataUrl: rawDataUrl,
      fileName: file.name || "entrega.jpg",
      sizeBytes: file.size,
    };
  }
}

export async function rotateCompressedImage90(
  payload: CompressedImagePayload,
  quality = 0.85
): Promise<CompressedImagePayload> {
  const img = await loadImage(payload.dataUrl);
  const srcWidth = img.naturalWidth || img.width;
  const srcHeight = img.naturalHeight || img.height;

  const canvas = document.createElement("canvas");
  canvas.width = srcHeight;
  canvas.height = srcWidth;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("No se pudo rotar la imagen en este navegador.");
  }

  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate(Math.PI / 2);
  ctx.drawImage(img, -srcWidth / 2, -srcHeight / 2);

  const rotatedUrl = canvas.toDataURL("image/jpeg", quality);
  const base64Data = rotatedUrl.split(",")[1] || "";
  const sizeBytes = Math.floor((base64Data.length * 3) / 4);
  const baseName = payload.fileName.replace(/\.[^.]+$/, "") || "entrega";

  return {
    base64Data,
    mimeType: "image/jpeg",
    dataUrl: rotatedUrl,
    fileName: `${baseName}.jpg`,
    sizeBytes,
  };
}
