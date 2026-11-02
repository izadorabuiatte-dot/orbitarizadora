import { cn } from "@/lib/utils";

export interface NotebookIconProps {
  size?: number | string;
  className?: string;
  /** Stroke weight, matching Tabler's `stroke` prop. */
  stroke?: number;
}

/**
 * A study notebook — the "notes & study" glyph: a covered pad with three spiral
 * rings punched through the top edge and two ruled lines on the page, drawn with
 * Tabler's thin, rounded strokes so it sits next to the other subject icons.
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
      {/* cover */}
      <rect x="4" y="5" width="16" height="15" rx="2" />
      {/* spiral rings punched through the top edge */}
      <path d="M8.4 2.8v4.4" />
      <path d="M12 2.8v4.4" />
      <path d="M15.6 2.8v4.4" />
      {/* ruled lines on the page */}
      <path d="M8 12h8" />
      <path d="M8 15.6h5.4" />
    </svg>
  );
}
