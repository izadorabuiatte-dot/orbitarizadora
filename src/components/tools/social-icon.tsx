import { cn } from "@/lib/utils";

export interface SocialIconProps {
  size?: number | string;
  className?: string;
  /** Stroke weight, matching Tabler's `stroke` prop. */
  stroke?: number;
}

/**
 * Two little people chatting — the "dinners & social" glyph: a bust on each
 * side leaning toward one shared speech bubble, drawn with Tabler's thin,
 * rounded strokes so it sits next to the other subject icons.
 */
export function SocialIcon({ size = 24, className, stroke = 1.5 }: SocialIconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={cn("shrink-0", className)}
    >
      {/* shared speech bubble, with a small tail hanging toward the pair */}
      <rect x="9.5" y="2" width="5" height="4" rx="1.5" />
      <path d="M10.7 6v1.5l1.5-1.5" />
      {/* left person */}
      <circle cx="7.4" cy="11.6" r="2.4" />
      <path d="M4.6 20.6a2.8 2.8 0 0 1 5.6 0" />
      {/* right person */}
      <circle cx="16.6" cy="11.6" r="2.4" />
      <path d="M13.8 20.6a2.8 2.8 0 0 1 5.6 0" />
    </svg>
  );
}
