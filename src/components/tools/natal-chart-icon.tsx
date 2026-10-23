import { cn } from "@/lib/utils";

export interface NatalChartIconProps {
  /** Rendered size in px (24px viewBox, scales cleanly). */
  size?: number;
  className?: string;
}

/** 12 house cusps: short radial ticks between the two rings, every 30°. */
const TICKS = Array.from({ length: 12 }, (_, i) => {
  const a = (i * 30 * Math.PI) / 180;
  return {
    x1: +(12 + 7.6 * Math.cos(a)).toFixed(2),
    y1: +(12 - 7.6 * Math.sin(a)).toFixed(2),
    x2: +(12 + 9.3 * Math.cos(a)).toFixed(2),
    y2: +(12 - 9.3 * Math.sin(a)).toFixed(2),
  };
});

/** Planets placed on the wheel (angle in deg, distance from centre). */
const PLANETS = [
  { deg: 45, r: 7.4 },
  { deg: 135, r: 7.4 },
  { deg: 250, r: 7.4 },
].map(({ deg, r }) => {
  const a = (deg * Math.PI) / 180;
  return { cx: +(12 + r * Math.cos(a)).toFixed(2), cy: +(12 - r * Math.sin(a)).toFixed(2) };
});

/**
 * Natal-chart glyph — the app's brand symbol: zodiac ring + house ring, twelve
 * house cusps, a trine aspect triangle and three placed planets.
 */
export function NatalChartIcon({ size = 24, className }: NatalChartIconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={cn("shrink-0", className)}
    >
      <circle cx="12" cy="12" r="9.3" />
      <circle cx="12" cy="12" r="6.1" />
      <g strokeWidth={1}>
        {TICKS.map((t, i) => (
          <line key={i} x1={t.x1} y1={t.y1} x2={t.x2} y2={t.y2} />
        ))}
      </g>
      <path d="M12 5.9 L17.28 15.05 L6.72 15.05 Z" strokeWidth={1.2} />
      <g fill="currentColor" stroke="none">
        {PLANETS.map((p, i) => (
          <circle key={i} cx={p.cx} cy={p.cy} r="1.05" />
        ))}
      </g>
    </svg>
  );
}
