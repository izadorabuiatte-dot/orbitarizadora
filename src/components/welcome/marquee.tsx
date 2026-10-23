import { Fragment, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface MarqueeProps {
  children: ReactNode;
  /** Which way the row travels. */
  direction?: "left" | "right";
  /** Seconds for one full pass. Bigger = slower. */
  durationSeconds?: number;
  /**
   * Stretch the row to its container's height. Day columns are only 16rem
   * tall, so without this they sit in the top of a full-height field with the
   * rest of it empty.
   */
  fill?: boolean;
  /**
   * How many times to repeat the set.
   *
   * The track slides exactly one copy and then restarts, so the copies that
   * are NOT sliding away have to cover the screen on their own:
   *
   *     setWidth × (copies − 1)  ≥  widest viewport you care about
   *
   * Two copies is only enough when one set is already wider than the screen.
   * The seven day columns come to about 1456px, so on a 2044px window two
   * copies left 588px of blank canvas on the right at the end of every pass.
   * Four covers a 4368px screen.
   */
  copies?: number;
  className?: string;
}

/**
 * An endless, slow row. The track holds the set TWICE and slides exactly half
 * its width, so the second copy is under the pointer the moment the first one
 * leaves — that is what makes the loop seamless with no JS and no measuring.
 *
 * It is scenery, so it is `aria-hidden` and `pointer-events-none`: a screen
 * reader never meets a drifting card, and neither does a click. The cards
 * inside are the app's real components, which carry menus and drag handles —
 * killing pointer events here is what keeps them from being half-alive.
 *
 * Stops dead under `prefers-reduced-motion` (see motion.css).
 */
export function Marquee({
  children,
  direction = "left",
  durationSeconds = 70,
  fill = false,
  copies = 2,
  className,
}: MarqueeProps) {
  const repeats = Math.max(2, Math.round(copies));

  return (
    <div
      aria-hidden
      // React 18 has no `inert` prop type; the empty string makes the browser skip it for Tab too.
      {...{ inert: "" }}
      className={cn(
        "marquee pointer-events-none select-none",
        fill && "h-full",
        className,
      )}
    >
      <div
        className={cn("marquee-track", fill && "h-full items-stretch")}
        data-direction={direction}
        style={
          {
            "--marquee-duration": `${durationSeconds}s`,
            "--marquee-copies": repeats,
          } as React.CSSProperties
        }
      >
        {Array.from({ length: repeats }, (_, i) => (
          <Fragment key={i}>{children}</Fragment>
        ))}
      </div>
    </div>
  );
}
