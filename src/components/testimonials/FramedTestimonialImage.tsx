"use client";

import { useState } from "react";
import type { PhotoCropRect, TestimonialPhotoFit } from "@/lib/testimonials";

interface FramedTestimonialImageProps {
  src: string;
  alt: string;
  photoFit?: TestimonialPhotoFit;
  photoPosX?: number;
  photoPosY?: number;
  photoZoom?: number;
  photoCrop?: PhotoCropRect | null;
  containerAspect?: number;
  className?: string;
  imgClassName?: string;
  loading?: "lazy" | "eager";
}

function clamp(num: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, num));
}

export default function FramedTestimonialImage({
  src,
  alt,
  photoFit = "cover",
  photoPosX = 50,
  photoPosY = 50,
  photoZoom = 1,
  photoCrop = null,
  containerAspect = 0.8,
  className = "",
  imgClassName = "",
  loading = "lazy",
}: FramedTestimonialImageProps) {
  const [natSize, setNatSize] = useState<{ w: number; h: number } | null>(null);

  const posX = clamp(Number.isFinite(photoPosX) ? photoPosX : 50, 0, 100);
  const posY = clamp(Number.isFinite(photoPosY) ? photoPosY : 50, 0, 100);
  const zoom = clamp(Number.isFinite(photoZoom) ? photoZoom : 1, 1, 2.5);

  if (photoFit === "crop" && photoCrop && photoCrop.w >= 5 && photoCrop.h >= 5) {
    const cropAspect =
      photoCrop.aspect && Number.isFinite(photoCrop.aspect)
        ? photoCrop.aspect
        : natSize && natSize.w > 0 && natSize.h > 0
          ? (natSize.w * photoCrop.w) / (natSize.h * photoCrop.h)
          : containerAspect;

    const safeContainerAspect =
      containerAspect > 0 ? containerAspect : 0.8;
    const boxW =
      cropAspect >= safeContainerAspect
        ? 100
        : (cropAspect / safeContainerAspect) * 100;
    const boxH =
      cropAspect >= safeContainerAspect
        ? (safeContainerAspect / cropAspect) * 100
        : 100;

    return (
      <div
        className={`relative w-full h-full overflow-hidden bg-[#0F3D2E] flex items-center justify-center ${className}`}
      >
        <img
          src={src}
          alt=""
          aria-hidden="true"
          loading={loading}
          className="absolute inset-0 w-full h-full object-cover scale-110 blur-xl opacity-45 pointer-events-none select-none"
        />
        <div className="absolute inset-0 bg-[#0F3D2E]/20 pointer-events-none" />
        <div
          className="relative z-10 overflow-hidden shrink-0"
          style={{
            width: `${boxW}%`,
            height: `${boxH}%`,
          }}
        >
          <img
            src={src}
            alt={alt}
            loading={loading}
            onLoad={(e) => {
              const img = e.currentTarget;
              if (img.naturalWidth > 0 && img.naturalHeight > 0) {
                setNatSize({ w: img.naturalWidth, h: img.naturalHeight });
              }
            }}
            style={{
              position: "absolute",
              maxWidth: "none",
              maxHeight: "none",
              width: `${(100 / photoCrop.w) * 100}%`,
              height: `${(100 / photoCrop.h) * 100}%`,
              left: `${-(photoCrop.x / photoCrop.w) * 100}%`,
              top: `${-(photoCrop.y / photoCrop.h) * 100}%`,
            }}
            className={`pointer-events-none select-none ${imgClassName}`}
          />
        </div>
      </div>
    );
  }

  if (photoFit === "contain") {
    return (
      <div
        className={`relative w-full h-full overflow-hidden bg-[#0F3D2E] ${className}`}
      >
        <img
          src={src}
          alt=""
          aria-hidden="true"
          loading={loading}
          className="absolute inset-0 w-full h-full object-cover scale-110 blur-xl opacity-45 pointer-events-none select-none"
        />
        <div className="absolute inset-0 bg-[#0F3D2E]/20 pointer-events-none" />
        <img
          src={src}
          alt={alt}
          loading={loading}
          className={`relative z-10 w-full h-full object-contain ${imgClassName}`}
        />
      </div>
    );
  }

  return (
    <div
      className={`relative w-full h-full overflow-hidden bg-[#0F3D2E]/10 ${className}`}
    >
      <img
        src={src}
        alt={alt}
        loading={loading}
        style={{
          objectPosition: `${posX}% ${posY}%`,
          transformOrigin: `${posX}% ${posY}%`,
          transform: zoom > 1 ? `scale(${zoom})` : undefined,
        }}
        className={`w-full h-full object-cover transition-transform duration-300 ${imgClassName}`}
      />
    </div>
  );
}
