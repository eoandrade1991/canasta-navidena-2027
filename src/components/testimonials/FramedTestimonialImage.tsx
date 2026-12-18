import type { TestimonialPhotoFit } from "@/lib/testimonials";

interface FramedTestimonialImageProps {
  src: string;
  alt: string;
  photoFit?: TestimonialPhotoFit;
  photoPosX?: number;
  photoPosY?: number;
  photoZoom?: number;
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
  className = "",
  imgClassName = "",
  loading = "lazy",
}: FramedTestimonialImageProps) {
  const posX = clamp(Number.isFinite(photoPosX) ? photoPosX : 50, 0, 100);
  const posY = clamp(Number.isFinite(photoPosY) ? photoPosY : 50, 0, 100);
  const zoom = clamp(Number.isFinite(photoZoom) ? photoZoom : 1, 1, 2.5);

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
