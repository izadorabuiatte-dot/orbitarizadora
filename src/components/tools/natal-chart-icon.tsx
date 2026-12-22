import { cn } from "@/lib/utils";

export interface NatalChartIconProps {
  /** Rendered size in px. */
  size?: number;
  className?: string;
}

const BRAND_LOGO_SRC = "/assets/aistudio/emblema-orbita-512.webp";

/**
 * Órbita brand emblem — shared across the header, hero, and planner.
 */
export function NatalChartIcon({ size = 24, className }: NatalChartIconProps) {
  return (
    <img
      src={BRAND_LOGO_SRC}
      alt="Órbita"
      width={size}
      height={size}
      style={{ width: size, height: size }}
      draggable={false}
      className={cn(
        "shrink-0 select-none object-contain drop-shadow-[0_0_10px_rgba(167,139,250,0.45)]",
        className,
      )}
    />
  );
}
