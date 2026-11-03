import { cn } from "@/lib/utils";

export interface NotebookIconProps {
  size?: number | string;
  className?: string;
  /** Stroke weight, matching Tabler's `stroke` prop. */
  stroke?: number;
}

/**
 * A study notebook — the "notes & study" glyph: a pad of ruled pages held by a
 * spiral spine on the left edge, drawn with Tabler's thin, rounded strokes so it
 * sits next to the other subject icons.
 */
export function NotebookIcon({ size = 24, className, stroke = 1.5 }: NotebookIconProps) {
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
      {/* pages */}
      <rect x="6" y="3" width="14" height="18" rx="2" />
      {/* spiral spine: four rings punched through the left edge */}
      <path d="M4 7h4" />
      <path d="M4 11h4" />
      <path d="M4 15h4" />
      <path d="M4 19h4" />
      {/* ruled lines */}
      <path d="M10.5 8.5h6" />
      <path d="M10.5 12.5h6" />
      <path d="M10.5 16.5h3.5" />
    </svg>
  );
}
