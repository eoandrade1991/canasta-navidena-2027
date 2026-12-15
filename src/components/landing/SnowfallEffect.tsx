"use client";

const FLAKES = Array.from({ length: 24 }, (_, idx) => ({
  id: idx,
  left: `${(idx * 4.3 + (idx % 3) * 1.7) % 100}%`,
  size: 4 + (idx % 4) * 2,
  duration: `${11 + (idx % 6) * 2.5}s`,
  delay: `${-(idx * 1.4)}s`,
  opacity: 0.25 + (idx % 4) * 0.12,
}));

export default function SnowfallEffect({ enabled }: { enabled: boolean }) {
  if (!enabled) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-30 overflow-hidden"
    >
      {FLAKES.map((flake) => (
        <span
          key={flake.id}
          className="snowflake absolute top-0 rounded-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.8)]"
          style={{
            left: flake.left,
            width: `${flake.size}px`,
            height: `${flake.size}px`,
            animationDuration: flake.duration,
            animationDelay: flake.delay,
            opacity: flake.opacity,
          }}
        />
      ))}
    </div>
  );
}
