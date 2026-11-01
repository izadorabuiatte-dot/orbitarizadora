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
      <rect x="9.4" y="2.2" width="5.2" height="4" rx="1.4" />
      <path d="M11.1 6.2v1.6l1.6-1.6" />
      {/* left person */}
      <circle cx="7.8" cy="11.4" r="2.5" />
      <path d="M4.5 20.6a3.3 3.3 0 0 1 6.6 0" />
      {/* right person */}
      <circle cx="16.2" cy="11.4" r="2.5" />
      <path d="M12.9 20.6a3.3 3.3 0 0 1 6.6 0" />
    </svg>
  );
}
