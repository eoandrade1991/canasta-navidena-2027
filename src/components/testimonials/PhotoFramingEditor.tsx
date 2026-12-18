"use client";

import { useEffect, useRef, useState } from "react";
import {
  Crop,
  Loader2,
  Maximize2,
  Move,
  RotateCcw,
  RotateCw,
  Scissors,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type { PhotoCropRect, PhotoFramingConfig } from "@/lib/testimonials";
import FramedTestimonialImage from "@/components/testimonials/FramedTestimonialImage";

interface PhotoFramingEditorProps {
  src: string;
  value: PhotoFramingConfig;
  onChange: (next: PhotoFramingConfig) => void;
  onRotate90?: () => void;
  rotating?: boolean;
  compact?: boolean;
}

type CropHandle =
  | "move"
  | "nw"
  | "ne"
  | "sw"
  | "se"
  | "n"
  | "s"
  | "e"
  | "w";

type AspectPreset = "free" | "4:5" | "1:1" | "4:3";

const PRESET_RATIOS: Record<Exclude<AspectPreset, "free">, number> = {
  "4:5": 0.8,
  "1:1": 1,
  "4:3": 4 / 3,
};

function clamp(num: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, num));
}

function round2(num: number): number {
  return Math.round(num * 100) / 100;
}

function computeCropAspect(
  rect: { w: number; h: number },
  natSize: { w: number; h: number } | null
): number | undefined {
  if (!natSize || natSize.w <= 0 || natSize.h <= 0 || rect.h <= 0) {
    return undefined;
  }
  const raw = (natSize.w * rect.w) / (natSize.h * rect.h);
  return Math.round(raw * 10000) / 10000;
}

export default function PhotoFramingEditor({
  src,
  value,
  onChange,
  onRotate90,
  rotating = false,
  compact = false,
}: PhotoFramingEditorProps) {
  // Cover mode drag state
  const coverViewportRef = useRef<HTMLDivElement | null>(null);
  const coverDragRef = useRef<{
    startClientX: number;
    startClientY: number;
    startPosX: number;
    startPosY: number;
  } | null>(null);
  const [coverDragging, setCoverDragging] = useState(false);

  // Manual crop mode stage + drag state
  const cropStageRef = useRef<HTMLDivElement | null>(null);
  const cropImgRef = useRef<HTMLImageElement | null>(null);
  const [natSize, setNatSize] = useState<{ w: number; h: number } | null>(null);
  const [aspectPreset, setAspectPreset] = useState<AspectPreset>("free");
  const cropDragRef = useRef<{
    handle: CropHandle;
    startClientX: number;
    startClientY: number;
    startRect: PhotoCropRect;
  } | null>(null);
  const [cropDragging, setCropDragging] = useState(false);

  // Ensure natSize is captured if image is already cached
  useEffect(() => {
    const img = cropImgRef.current;
    if (img && img.complete && img.naturalWidth > 0 && img.naturalHeight > 0) {
      setNatSize({ w: img.naturalWidth, h: img.naturalHeight });
    }
  }, [src, value.photoFit]);

  const activeCrop: PhotoCropRect = value.photoCrop || {
    x: 8,
    y: 5,
    w: 84,
    h: 90,
    aspect: computeCropAspect({ w: 84, h: 90 }, natSize),
  };

  // Switch helpers
  const selectMode = (mode: PhotoFramingConfig["photoFit"]) => {
    if (mode === "crop") {
      const base = value.photoCrop || {
        x: 8,
        y: 5,
        w: 84,
        h: 90,
      };
      const aspect =
        value.photoCrop?.aspect || computeCropAspect(base, natSize);
      onChange({
        ...value,
        photoFit: "crop",
        photoCrop: { ...base, ...(aspect ? { aspect } : {}) },
      });
      return;
    }
    onChange({ ...value, photoFit: mode });
  };

  // Cover drag handlers
  const handleCoverPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (value.photoFit !== "cover") return;
    e.currentTarget.setPointerCapture(e.pointerId);
    coverDragRef.current = {
      startClientX: e.clientX,
      startClientY: e.clientY,
      startPosX: value.photoPosX,
      startPosY: value.photoPosY,
    };
    setCoverDragging(true);
  };

  const handleCoverPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!coverDragRef.current || !coverViewportRef.current) return;
    const rect = coverViewportRef.current.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const dx = e.clientX - coverDragRef.current.startClientX;
    const dy = e.clientY - coverDragRef.current.startClientY;
    const factor = 100 / Math.max(0.6, value.photoZoom * 0.7);

    const nextX = clamp(
      Math.round(
        (coverDragRef.current.startPosX - (dx / rect.width) * factor) * 10
      ) / 10,
      0,
      100
    );
    const nextY = clamp(
      Math.round(
        (coverDragRef.current.startPosY - (dy / rect.height) * factor) * 10
      ) / 10,
      0,
      100
    );

    onChange({
      ...value,
      photoPosX: nextX,
      photoPosY: nextY,
    });
  };

  const handleCoverPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (coverDragRef.current) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore if capture already released
      }
    }
    coverDragRef.current = null;
    setCoverDragging(false);
  };

  // Manual Crop handlers (4 corners + 4 edges + move)
  const startCropDrag = (
    handle: CropHandle,
    e: React.PointerEvent<HTMLElement>
  ) => {
    e.stopPropagation();
    e.preventDefault();
    const stage = cropStageRef.current;
    if (stage) {
      try {
        stage.setPointerCapture(e.pointerId);
      } catch {
        // Fallback if pointer capture unavailable
      }
    }
    cropDragRef.current = {
      handle,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startRect: { ...activeCrop },
    };
    setCropDragging(true);
  };

  const handleCropPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = cropDragRef.current;
    const stage = cropStageRef.current;
    if (!drag || !stage) return;

    const bounds = stage.getBoundingClientRect();
    if (bounds.width <= 0 || bounds.height <= 0) return;

    const dxPct = ((e.clientX - drag.startClientX) / bounds.width) * 100;
    const dyPct = ((e.clientY - drag.startClientY) / bounds.height) * 100;
    const s = drag.startRect;
    const MIN_SIZE = 10;

    let x = s.x;
    let y = s.y;
    let w = s.w;
    let h = s.h;

    if (drag.handle === "move") {
      x = clamp(s.x + dxPct, 0, 100 - s.w);
      y = clamp(s.y + dyPct, 0, 100 - s.h);
    } else {
      const isEdgeOnly =
        drag.handle === "n" ||
        drag.handle === "s" ||
        drag.handle === "e" ||
        drag.handle === "w";
      if (isEdgeOnly && aspectPreset !== "free") {
        setAspectPreset("free");
      }

      if (drag.handle.includes("w")) {
        const right = s.x + s.w;
        const newX = clamp(s.x + dxPct, 0, right - MIN_SIZE);
        w = right - newX;
        x = newX;
      } else if (drag.handle.includes("e")) {
        w = clamp(s.w + dxPct, MIN_SIZE, 100 - s.x);
      }

      if (drag.handle.includes("n")) {
        const bottom = s.y + s.h;
        const newY = clamp(s.y + dyPct, 0, bottom - MIN_SIZE);
        h = bottom - newY;
        y = newY;
      } else if (drag.handle.includes("s")) {
        h = clamp(s.h + dyPct, MIN_SIZE, 100 - s.y);
      }

      // Enforce aspect ratio on corner drags when a locked preset is chosen
      if (!isEdgeOnly && aspectPreset !== "free" && natSize) {
        const targetRatio = PRESET_RATIOS[aspectPreset];
        const imgAspect = natSize.w / natSize.h;
        // (w * imgAspect) / h = targetRatio  =>  h = (w * imgAspect) / targetRatio
        let lockedH = (w * imgAspect) / targetRatio;
        let lockedW = w;

        if (drag.handle.includes("n")) {
          const bottom = s.y + s.h;
          if (bottom - lockedH < 0) {
            lockedH = bottom;
            lockedW = (lockedH * targetRatio) / imgAspect;
          }
          if (drag.handle.includes("w")) {
            const right = s.x + s.w;
            if (right - lockedW < 0) {
              lockedW = right;
              lockedH = (lockedW * imgAspect) / targetRatio;
            }
            x = right - lockedW;
          } else {
            if (x + lockedW > 100) {
              lockedW = 100 - x;
              lockedH = (lockedW * imgAspect) / targetRatio;
            }
          }
          y = bottom - lockedH;
        } else {
          if (y + lockedH > 100) {
            lockedH = 100 - y;
            lockedW = (lockedH * targetRatio) / imgAspect;
          }
          if (drag.handle.includes("w")) {
            const right = s.x + s.w;
            if (right - lockedW < 0) {
              lockedW = right;
              lockedH = (lockedW * imgAspect) / targetRatio;
            }
            x = right - lockedW;
          } else {
            if (x + lockedW > 100) {
              lockedW = 100 - x;
              lockedH = (lockedW * imgAspect) / targetRatio;
            }
          }
        }
        if (lockedW >= MIN_SIZE && lockedH >= MIN_SIZE) {
          w = lockedW;
          h = lockedH;
        }
      }
    }

    const nextRect: PhotoCropRect = {
      x: round2(x),
      y: round2(y),
      w: round2(w),
      h: round2(h),
    };
    const aspect = computeCropAspect(nextRect, natSize);
    if (aspect) nextRect.aspect = aspect;

    onChange({
      ...value,
      photoFit: "crop",
      photoCrop: nextRect,
    });
  };

  const handleCropPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (cropDragRef.current && cropStageRef.current) {
      try {
        cropStageRef.current.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore
      }
    }
    cropDragRef.current = null;
    setCropDragging(false);
  };

  const applyPreset = (preset: AspectPreset) => {
    setAspectPreset(preset);
    if (preset === "free" || !natSize) return;

    const targetRatio = PRESET_RATIOS[preset];
    const imgAspect = natSize.w / natSize.h;
    const cx = activeCrop.x + activeCrop.w / 2;
    const cy = activeCrop.y + activeCrop.h / 2;

    let w = activeCrop.w;
    let h = (w * imgAspect) / targetRatio;
    if (h > 96) {
      h = 96;
      w = (h * targetRatio) / imgAspect;
    }
    if (w > 96) {
      w = 96;
      h = (w * imgAspect) / targetRatio;
    }
    w = clamp(w, 12, 100);
    h = clamp(h, 12, 100);
    const x = clamp(cx - w / 2, 0, 100 - w);
    const y = clamp(cy - h / 2, 0, 100 - h);

    const nextRect: PhotoCropRect = {
      x: round2(x),
      y: round2(y),
      w: round2(w),
      h: round2(h),
      aspect: computeCropAspect({ w, h }, natSize),
    };
    onChange({
      ...value,
      photoFit: "crop",
      photoCrop: nextRect,
    });
  };

  const resetCropFull = () => {
    setAspectPreset("free");
    const aspect = computeCropAspect({ w: 100, h: 100 }, natSize);
    onChange({
      ...value,
      photoFit: "crop",
      photoCrop: {
        x: 0,
        y: 0,
        w: 100,
        h: 100,
        ...(aspect ? { aspect } : {}),
      },
    });
  };

  const handleZoomChange = (nextZoomRaw: number) => {
    const nextZoom = clamp(round2(nextZoomRaw), 1, 2.5);
    onChange({ ...value, photoZoom: nextZoom });
  };

  return (
    <div className="rounded-2xl bg-[#FAF8F5] border border-[#D4AF37]/45 p-3 sm:p-4 space-y-3">
      {/* Top 3-mode switcher */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#0F3D2E]">
            Cuadrar Fotografía (Marco 4:5)
          </span>
          {onRotate90 && (
            <button
              type="button"
              disabled={rotating}
              onClick={onRotate90}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-[#0F3D2E]/15 text-[11px] font-bold text-[#0F3D2E] hover:border-[#D4AF37] disabled:opacity-50"
            >
              {rotating ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <RotateCw className="w-3.5 h-3.5" />
              )}
              Rotar 90°
            </button>
          )}
        </div>

        <div className="grid grid-cols-3 gap-1 bg-white p-1 rounded-xl border border-[#0F3D2E]/15">
          <button
            type="button"
            onClick={() => selectMode("crop")}
            className={`inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-bold transition ${
              value.photoFit === "crop"
                ? "bg-[#C82333] text-white shadow-sm"
                : "text-[#0F3D2E] hover:bg-[#0F3D2E]/5"
            }`}
          >
            <Scissors className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Recorte manual</span>
          </button>
          <button
            type="button"
            onClick={() => selectMode("cover")}
            className={`inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-bold transition ${
              value.photoFit === "cover"
                ? "bg-[#0F3D2E] text-white shadow-sm"
                : "text-[#0F3D2E] hover:bg-[#0F3D2E]/5"
            }`}
          >
            <Crop className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Llenar marco</span>
          </button>
          <button
            type="button"
            onClick={() => selectMode("contain")}
            className={`inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-bold transition ${
              value.photoFit === "contain"
                ? "bg-[#0F3D2E] text-white shadow-sm"
                : "text-[#0F3D2E] hover:bg-[#0F3D2E]/5"
            }`}
          >
            <Maximize2 className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Foto completa</span>
          </button>
        </div>
      </div>

      {/* MODE 1: MANUAL 4-CORNER + 4-EDGE CROP */}
      {value.photoFit === "crop" && (
        <div className="space-y-3">
          {/* Aspect presets */}
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <div className="flex flex-wrap gap-1">
              {(
                [
                  { id: "free", label: "Libre" },
                  { id: "4:5", label: "4:5 Tarjeta" },
                  { id: "1:1", label: "1:1 Cuadrado" },
                  { id: "4:3", label: "4:3" },
                ] as const
              ).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => applyPreset(p.id)}
                  className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition ${
                    aspectPreset === p.id
                      ? "bg-[#0F3D2E] text-white border-[#0F3D2E]"
                      : "bg-white text-[#0F3D2E] border-[#0F3D2E]/15 hover:border-[#D4AF37]"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={resetCropFull}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white border border-[#0F3D2E]/15 text-[10px] font-bold text-[#0F3D2E] hover:border-[#D4AF37]"
            >
              <RotateCcw className="w-3 h-3" />
              Seleccionar todo
            </button>
          </div>

          <div
            className={`grid gap-3 items-start ${
              compact ? "grid-cols-1 sm:grid-cols-12" : "grid-cols-1 md:grid-cols-12"
            }`}
          >
            {/* Interactive Crop Canvas over Original Image */}
            <div className="sm:col-span-7 flex flex-col items-center">
              <div className="w-full rounded-xl bg-black/90 p-2 flex items-center justify-center">
                <div
                  ref={cropStageRef}
                  onPointerMove={handleCropPointerMove}
                  onPointerUp={handleCropPointerUp}
                  onPointerCancel={handleCropPointerUp}
                  className="relative inline-block overflow-hidden select-none touch-none"
                >
                  <img
                    ref={cropImgRef}
                    src={src}
                    alt="Imagen original para recortar"
                    onLoad={(e) => {
                      const img = e.currentTarget;
                      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
                        const nat = { w: img.naturalWidth, h: img.naturalHeight };
                        setNatSize(nat);
                        if (value.photoCrop && !value.photoCrop.aspect) {
                          const aspect = computeCropAspect(value.photoCrop, nat);
                          if (aspect) {
                            onChange({
                              ...value,
                              photoCrop: { ...value.photoCrop, aspect },
                            });
                          }
                        }
                      }
                    }}
                    draggable={false}
                    className="block max-h-[320px] w-auto max-w-full pointer-events-none select-none"
                  />

                  {/* Crop rectangle */}
                  <div
                    onPointerDown={(e) => startCropDrag("move", e)}
                    style={{
                      left: `${activeCrop.x}%`,
                      top: `${activeCrop.y}%`,
                      width: `${activeCrop.w}%`,
                      height: `${activeCrop.h}%`,
                      boxShadow: "0 0 0 9999px rgba(0, 0, 0, 0.58)",
                    }}
                    className={`absolute border-2 border-[#D4AF37] ${
                      cropDragging ? "cursor-grabbing" : "cursor-grab"
                    }`}
                  >
                    {/* Rule of thirds grid */}
                    <div className="absolute inset-0 pointer-events-none grid grid-cols-3 grid-rows-3">
                      {Array.from({ length: 9 }).map((_, i) => (
                        <div key={i} className="border border-white/25" />
                      ))}
                    </div>

                    {/* 4 Corner Handles */}
                    <div
                      onPointerDown={(e) => startCropDrag("nw", e)}
                      title="Esquina superior izquierda"
                      className="absolute -top-2.5 -left-2.5 w-5 h-5 rounded-full bg-[#D4AF37] border-2 border-white shadow cursor-nwse-resize z-20"
                    />
                    <div
                      onPointerDown={(e) => startCropDrag("ne", e)}
                      title="Esquina superior derecha"
                      className="absolute -top-2.5 -right-2.5 w-5 h-5 rounded-full bg-[#D4AF37] border-2 border-white shadow cursor-nesw-resize z-20"
                    />
                    <div
                      onPointerDown={(e) => startCropDrag("sw", e)}
                      title="Esquina inferior izquierda"
                      className="absolute -bottom-2.5 -left-2.5 w-5 h-5 rounded-full bg-[#D4AF37] border-2 border-white shadow cursor-nesw-resize z-20"
                    />
                    <div
                      onPointerDown={(e) => startCropDrag("se", e)}
                      title="Esquina inferior derecha"
                      className="absolute -bottom-2.5 -right-2.5 w-5 h-5 rounded-full bg-[#D4AF37] border-2 border-white shadow cursor-nwse-resize z-20"
                    />

                    {/* 4 Edge Handles */}
                    <div
                      onPointerDown={(e) => startCropDrag("n", e)}
                      title="Borde superior"
                      className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-8 h-3 rounded-full bg-white/95 border border-[#0F3D2E] shadow cursor-ns-resize z-10"
                    />
                    <div
                      onPointerDown={(e) => startCropDrag("s", e)}
                      title="Borde inferior"
                      className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-8 h-3 rounded-full bg-white/95 border border-[#0F3D2E] shadow cursor-ns-resize z-10"
                    />
                    <div
                      onPointerDown={(e) => startCropDrag("w", e)}
                      title="Borde izquierdo"
                      className="absolute top-1/2 -left-1.5 -translate-y-1/2 w-3 h-8 rounded-full bg-white/95 border border-[#0F3D2E] shadow cursor-ew-resize z-10"
                    />
                    <div
                      onPointerDown={(e) => startCropDrag("e", e)}
                      title="Borde derecho"
                      className="absolute top-1/2 -right-1.5 -translate-y-1/2 w-3 h-8 rounded-full bg-white/95 border border-[#0F3D2E] shadow cursor-ew-resize z-10"
                    />
                  </div>
                </div>
              </div>
              <p className="text-[10px] text-[#52606D] mt-1.5 text-center">
                Arrastra las <strong>4 esquinas</strong> o <strong>bordes</strong>{" "}
                para recortar exactamente el área que quieres mostrar.
              </p>
            </div>

            {/* Live 4:5 Card Preview */}
            <div className="sm:col-span-5 flex flex-col items-center space-y-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#0F3D2E]">
                Así se verá en la tarjeta (4:5)
              </span>
              <div className="w-full max-w-[200px] aspect-[4/5] rounded-2xl overflow-hidden border-2 border-[#D4AF37]/70 shadow-md">
                <FramedTestimonialImage
                  src={src}
                  alt="Vista previa recorte manual"
                  photoFit="crop"
                  photoCrop={activeCrop}
                  loading="eager"
                />
              </div>
              <p className="text-[10px] text-[#52606D] text-center leading-snug">
                Tu foto original queda intacta en Google Drive y se ve entera al
                ampliarla.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* MODE 2: COVER WITH DRAG + MANUAL X/Y/ZOOM SLIDERS */}
      {value.photoFit === "cover" && (
        <div className="space-y-3">
          <div
            ref={coverViewportRef}
            onPointerDown={handleCoverPointerDown}
            onPointerMove={handleCoverPointerMove}
            onPointerUp={handleCoverPointerUp}
            onPointerCancel={handleCoverPointerUp}
            className={`relative mx-auto w-full ${
              compact ? "max-w-[210px]" : "max-w-[250px]"
            } aspect-[4/5] rounded-2xl overflow-hidden border-2 border-[#D4AF37]/70 shadow-md select-none ${
              coverDragging ? "cursor-grabbing touch-none" : "cursor-grab touch-none"
            }`}
          >
            <FramedTestimonialImage
              src={src}
              alt="Vista previa del encuadre"
              photoFit="cover"
              photoPosX={value.photoPosX}
              photoPosY={value.photoPosY}
              photoZoom={value.photoZoom}
              loading="eager"
              imgClassName="pointer-events-none select-none transition-none"
            />

            {coverDragging && (
              <div className="absolute inset-0 z-20 pointer-events-none grid grid-cols-3 grid-rows-3">
                {Array.from({ length: 9 }).map((_, idx) => (
                  <div key={idx} className="border border-white/35" />
                ))}
              </div>
            )}

            <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 z-20 pointer-events-none px-2.5 py-1 rounded-full bg-black/65 backdrop-blur-sm text-white text-[10px] font-semibold inline-flex items-center gap-1 whitespace-nowrap">
              <Move className="w-3 h-3 text-[#D4AF37]" />
              {coverDragging ? "Soltar para fijar" : "Arrastra o usa deslizadores"}
            </div>
          </div>

          {/* Quick vertical focus buttons */}
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            <button
              type="button"
              onClick={() => onChange({ ...value, photoPosY: 8 })}
              className="px-2.5 py-1 rounded-lg bg-white border border-[#0F3D2E]/15 text-[10px] font-bold text-[#0F3D2E] hover:border-[#D4AF37]"
            >
              Arriba (cabeza)
            </button>
            <button
              type="button"
              onClick={() =>
                onChange({ ...value, photoPosX: 50, photoPosY: 50, photoZoom: 1 })
              }
              className="px-2.5 py-1 rounded-lg bg-white border border-[#0F3D2E]/15 text-[10px] font-bold text-[#0F3D2E] hover:border-[#D4AF37]"
            >
              Centro
            </button>
            <button
              type="button"
              onClick={() => onChange({ ...value, photoPosY: 92 })}
              className="px-2.5 py-1 rounded-lg bg-white border border-[#0F3D2E]/15 text-[10px] font-bold text-[#0F3D2E] hover:border-[#D4AF37]"
            >
              Abajo (canasta)
            </button>
          </div>

          {/* Manual X / Y / Zoom Sliders */}
          <div className="space-y-2 bg-white rounded-xl border border-[#0F3D2E]/15 p-2.5">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold text-[#0F3D2E] w-24 shrink-0">
                Izq ↔ Der
              </span>
              <input
                type="range"
                min={0}
                max={100}
                step={1}
                value={value.photoPosX}
                onChange={(e) =>
                  onChange({ ...value, photoPosX: Number(e.target.value) })
                }
                aria-label="Posición horizontal"
                className="flex-1 accent-[#0F3D2E]"
              />
              <span className="text-[10px] font-bold text-[#52606D] w-9 text-right tabular-nums">
                {Math.round(value.photoPosX)}%
              </span>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold text-[#0F3D2E] w-24 shrink-0">
                Arriba ↕ Abajo
              </span>
              <input
                type="range"
                min={0}
                max={100}
                step={1}
                value={value.photoPosY}
                onChange={(e) =>
                  onChange({ ...value, photoPosY: Number(e.target.value) })
                }
                aria-label="Posición vertical"
                className="flex-1 accent-[#0F3D2E]"
              />
              <span className="text-[10px] font-bold text-[#52606D] w-9 text-right tabular-nums">
                {Math.round(value.photoPosY)}%
              </span>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold text-[#0F3D2E] w-24 shrink-0">
                Zoom
              </span>
              <button
                type="button"
                onClick={() => handleZoomChange(value.photoZoom - 0.1)}
                aria-label="Alejar"
                className="p-0.5 rounded hover:bg-[#0F3D2E]/10 text-[#0F3D2E]"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <input
                type="range"
                min={1}
                max={2.5}
                step={0.05}
                value={value.photoZoom}
                onChange={(e) => handleZoomChange(Number(e.target.value))}
                aria-label="Nivel de zoom"
                className="flex-1 accent-[#0F3D2E]"
              />
              <button
                type="button"
                onClick={() => handleZoomChange(value.photoZoom + 0.1)}
                aria-label="Acercar"
                className="p-0.5 rounded hover:bg-[#0F3D2E]/10 text-[#0F3D2E]"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <span className="text-[10px] font-bold text-[#0F3D2E] w-9 text-right tabular-nums">
                {Math.round(value.photoZoom * 100)}%
              </span>
            </div>
          </div>
        </div>
      )}

      {/* MODE 3: CONTAIN (FULL IMAGE WITHOUT CROPPING) */}
      {value.photoFit === "contain" && (
        <div className="space-y-2.5">
          <div
            className={`relative mx-auto w-full ${
              compact ? "max-w-[210px]" : "max-w-[250px]"
            } aspect-[4/5] rounded-2xl overflow-hidden border-2 border-[#D4AF37]/70 shadow-md`}
          >
            <FramedTestimonialImage
              src={src}
              alt="Vista previa foto completa"
              photoFit="contain"
              loading="eager"
            />
          </div>
          <p className="text-[11px] text-[#52606D] text-center bg-white rounded-xl border border-[#0F3D2E]/10 px-3 py-2">
            Muestra la fotografía completa sin recortar nada, con fondo
            difuminado elegante a los lados.
          </p>
        </div>
      )}
    </div>
  );
}
