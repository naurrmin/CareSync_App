import Image from "next/image";

type LogoProps = {
  height?: number;
  className?: string;
  invert?: boolean;
};

/**
 * CareSync brand logo — rendered from the original PNG (614x355, transparent).
 * Kept at native aspect ratio (no overlap, no distortion).
 */
export default function Logo({ height = 42, className = "", invert = false }: LogoProps) {
  const width = Math.round((height * 614) / 355);
  return (
    <span
      className={`relative inline-flex items-center ${className}`}
      style={{ width, height }}
    >
      <Image
        src="/images/care-sync-logo.png"
        alt="CareSync — care, synchronised"
        width={width}
        height={height}
        priority
        className={`h-full w-auto select-none ${invert ? "brightness-0 invert" : ""}`}
        style={{ filter: invert ? "brightness(0) invert(1) drop-shadow(0 1px 2px rgba(0,0,0,.15))" : undefined }}
      />
    </span>
  );
}
