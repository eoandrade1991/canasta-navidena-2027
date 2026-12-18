"use client";

import { useRef, useState } from "react";
import {
  Crop,
  Loader2,
  Maximize2,
  Move,
  RotateCcw,
  RotateCw,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type { PhotoFramingConfig } from "@/lib/testimonials";
import FramedTestimonialImage from "@/components/testimonials/FramedTestimonialImage";

interface PhotoFramingEditorProps {
  src: string;
  value: PhotoFramingConfig;
  onChange: (next: PhotoFramingConfig) => void;
  onRotate90?: () => void;
  rotating?: boolean;
  compact?: boolean;
}

function clamp(num: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, num));
}

export default function PhotoFramingEditor({
  src,
  value,
  onChange,
  onRotate90,
  rotating = false,
  compact = false,
}: PhotoFramingEditorProps) {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<{
    startClientX: number;
    startClientY: number;
    startPosX: number;
    startPosY: number;
  } | null>(null);
  const [dragging, setDragging] = useState(false);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (value.photoFit !== "cover") return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStateRef.current = {
      startClientX: e.clientX,
      startClientY: e.clientY,
      startPosX: value.photoPosX,
      startPosY: value.photoPosY,
    };
    setDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current || !viewportRef.current) return;
    const rect = viewportRef.current.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const dx = e.clientX - dragStateRef.current.startClientX;
    const dy = e.clientY - dragStateRef.current.startClientY;
    const factor = 100 / Math.max(0.6, value.photoZoom * 0.7);

    const nextX = clamp(
      Math.round((dragStateRef.current.startPosX - (dx / rect.width) * factor) * 10) /
        10,
      0,
      100
    );
    const nextY = clamp(
      Math.round(
        (dragStateRef.current.startPosY - (dy / rect.height) * factor) * 10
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

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStateRef.current) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore if capture already released
      }
    }
    dragStateRef.current = null;
    setDragging(false);
  };

  const handleZoomChange = (nextZoomRaw: number) => {
    const nextZoom = clamp(Math.round(nextZoomRaw * 100) / 100, 1, 2.5);
    onChange({ ...value, photoZoom: nextZoom });
  };

  const handleReset = () => {
    onChange({
      ...value,
      photoPosX: 50,
      photoPosY: 50,
      photoZoom: 1,
    });
  };

  return (
    <div className="rounded-2xl bg-[#FAF8F5] border border-[#D4AF37]/45 p-3 sm:p-4 space-y-3">
      {/* Mode switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#0F3D2E]">
          Cuadrar Fotografía (Marco 4:5)
        </span>
        <div className="grid grid-cols-2 gap-1.5 bg-white p-1 rounded-xl border border-[#0F3D2E]/15">
          <button
            type="button"
            onClick={() => onChange({ ...value, photoFit: "cover" })}
            className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition ${
              value.photoFit === "cover"
                ? "bg-[#0F3D2E] text-white shadow-sm"
                : "text-[#0F3D2E] hover:bg-[#0F3D2E]/5"
            }`}
          >
            <Crop className="w-3.5 h-3.5" />
            Llenar marco
          </button>
          <button
            type="button"
            onClick={() => onChange({ ...value, photoFit: "contain" })}
            className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition ${
              value.photoFit === "contain"
                ? "bg-[#0F3D2E] text-white shadow-sm"
                : "text-[#0F3D2E] hover:bg-[#0F3D2E]/5"
            }`}
          >
            <Maximize2 className="w-3.5 h-3.5" />
            Foto completa
          </button>
        </div>
      </div>

      {/* Live 4:5 Interactive Viewport */}
      <div
        ref={viewportRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={`relative mx-auto w-full ${
          compact ? "max-w-[220px]" : "max-w-[260px]"
        } aspect-[4/5] rounded-2xl overflow-hidden border-2 border-[#D4AF37]/70 shadow-md select-none ${
          value.photoFit === "cover"
            ? dragging
              ? "cursor-grabbing touch-none"
              : "cursor-grab touch-none"
            : "cursor-default"
        }`}
      >
        <FramedTestimonialImage
          src={src}
          alt="Vista previa del encuadre"
          photoFit={value.photoFit}
          photoPosX={value.photoPosX}
          photoPosY={value.photoPosY}
          photoZoom={value.photoZoom}
          loading="eager"
          imgClassName="pointer-events-none select-none transition-none"
        />

        {/* Rule-of-thirds overlay while dragging */}
        {value.photoFit === "cover" && dragging && (
          <div className="absolute inset-0 z-20 pointer-events-none grid grid-cols-3 grid-rows-3">
            {Array.from({ length: 9 }).map((_, idx) => (
              <div key={idx} className="border border-white/35" />
            ))}
          </div>
        )}

        {/* Instructional overlay pill */}
        <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 z-20 pointer-events-none px-2.5 py-1 rounded-full bg-black/65 backdrop-blur-sm text-white text-[10px] font-semibold inline-flex items-center gap-1 whitespace-nowrap">
          {value.photoFit === "cover" ? (
            <>
              <Move className="w-3 h-3 text-[#D4AF37]" />
              {dragging ? "Soltar para fijar" : "Arrastra para cuadrar"}
            </>
          ) : (
            <>
              <Maximize2 className="w-3 h-3 text-[#D4AF37]" />
              Foto completa sin cortes
            </>
          )}
        </div>
      </div>

      {/* Bottom Controls */}
      <div className="space-y-2">
        {value.photoFit === "cover" ? (
          <div className="flex items-center gap-2 bg-white rounded-xl border border-[#0F3D2E]/15 px-2.5 py-2">
            <button
              type="button"
              onClick={() => handleZoomChange(value.photoZoom - 0.1)}
              aria-label="Alejar"
              className="p-1 rounded-lg hover:bg-[#0F3D2E]/10 text-[#0F3D2E]"
            >
              <ZoomOut className="w-4 h-4" />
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
              className="p-1 rounded-lg hover:bg-[#0F3D2E]/10 text-[#0F3D2E]"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <span className="text-[11px] font-bold text-[#0F3D2E] w-11 text-right tabular-nums">
              {Math.round(value.photoZoom * 100)}%
            </span>
          </div>
        ) : (
          <p className="text-[11px] text-[#52606D] text-center bg-white rounded-xl border border-[#0F3D2E]/10 px-3 py-2">
            Muestra la persona y la canasta completas sin recortar los bordes,
            con fondo difuminado elegante.
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2">
          {value.photoFit === "cover" ? (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-[#0F3D2E]/15 text-[11px] font-bold text-[#0F3D2E] hover:border-[#D4AF37]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Centrar
            </button>
          ) : (
            <span />
          )}

          {onRotate90 && (
            <button
              type="button"
              disabled={rotating}
              onClick={onRotate90}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-[#0F3D2E]/15 text-[11px] font-bold text-[#0F3D2E] hover:border-[#D4AF37] disabled:opacity-50"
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
      </div>
    </div>
  );
}
