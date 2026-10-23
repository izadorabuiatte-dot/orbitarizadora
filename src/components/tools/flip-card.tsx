import { useCallback, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useCardTheme } from "@/components/tools/card-canvas";

export interface FlipCardProps {
  /** Content shown on the front (e.g. a question or prompt). */
  front: ReactNode;
  /** Content shown on the back (e.g. the answer). */
  back: ReactNode;
  /** Override the tile background (defaults to the screen theme's text color). */
  background?: string;
  /** Override the tile text color (defaults to the screen theme's background color). */
  textColor?: string;
  /** Controlled flipped state. Omit to run uncontrolled. */
  flipped?: boolean;
  /** Initial flipped state when uncontrolled. */
  defaultFlipped?: boolean;
  /** Fires with the next flipped state whenever the card toggles. */
  onFlippedChange?: (flipped: boolean) => void;
  /** Accessible names for each face, used in the toggle's label. */
  frontLabel?: string;
  backLabel?: string;
  /** Sizing / layout classes for the outer wrapper, e.g. "aspect-[7/9]". */
  className?: string;
}

/**
 * A single flip tile — two-sided, flips in 3D to reveal its back. Click, Enter,
 * or Space toggles it. Honors `prefers-reduced-motion`. Controlled/uncontrolled.
 *
 * Color INVERTS the hosting screen's home theme: `background-color:
 * home.textColor` and `color: home.backgroundColor`. So on a blue screen the
 * tiles are light-blue with blue text — no per-tile color needed.
 *
 * Geometry: portrait, `padding:2rem`, left-aligned (`text-align:start`), a soft
 * `0 8px 16px rgba(0,0,0,.08)` flipper shadow, and a `transform 0.5s` flip.
 */
export function FlipCard({
  front,
  back,
  background,
  textColor,
  flipped,
  defaultFlipped = false,
  onFlippedChange,
  frontLabel = "front",
  backLabel = "back",
  className,
}: FlipCardProps) {
  const theme = useCardTheme();
  const [uncontrolled, setUncontrolled] = useState(defaultFlipped);
  const isControlled = flipped !== undefined;
  const isFlipped = isControlled ? flipped : uncontrolled;

  const tileBg = background ?? theme.textColor;
  const tileText = textColor ?? theme.background;

  const toggle = useCallback(() => {
    const next = !isFlipped;
    if (!isControlled) setUncontrolled(next);
    onFlippedChange?.(next);
  }, [isFlipped, isControlled, onFlippedChange]);

  const onKeyDown = useCallback(
    (e: KeyboardEvent<HTMLButtonElement>) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        toggle();
      }
    },
    [toggle],
  );

  const face =
    "absolute inset-0 flex flex-col items-start justify-start gap-2 rounded-2xl p-8 text-left [backface-visibility:hidden] [-webkit-backface-visibility:hidden]";
  const faceStyle = { backgroundColor: tileBg, color: tileText } as const;

  return (
    <div className={cn("[perspective:1200px]", className)}>
      <button
        type="button"
        onClick={toggle}
        onKeyDown={onKeyDown}
        aria-pressed={isFlipped}
        aria-label={`Showing ${isFlipped ? backLabel : frontLabel}. Activate to flip.`}
        className={cn(
          "relative h-full w-full cursor-pointer rounded-2xl outline-none",
          "transition-transform duration-500 ease-out motion-reduce:transition-none",
          "[transform-style:preserve-3d]",
          "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
        )}
        style={{
          transform: isFlipped ? "rotateY(180deg)" : "rotateY(0deg)",
          boxShadow: "0px 8px 16px 0px rgba(0,0,0,0.08)",
        }}
      >
        <div className={face} style={faceStyle}>
          {front}
        </div>
        <div className={cn(face, "[transform:rotateY(180deg)]")} style={faceStyle}>
          {back}
        </div>
      </button>
    </div>
  );
}
