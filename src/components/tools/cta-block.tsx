import { cn } from "@/lib/utils";

const TILE_SHADOW = "17px 20px 40px rgba(0,0,0,0.16)";
const CTA_GRADIENT = "var(--tint-gradient)";

export interface CtaBlockProps {
  heading: string;
  subheading?: string;
  /** Primary (auth) CTA label. */
  primaryLabel: string;
  /** Secondary (demo) link label. */
  secondaryLabel?: string;
  /** Gradient background of the wide tile. */
  background?: string;
  /** Text color for the white pill (match the hero hue). */
  pillTextColor?: string;
  className?: string;
}

/**
 * Closing CTA — a wide, gradient-filled tile (rounded, soft shadow) on a white
 * section, holding a centered heading + the two actions (white pill auth +
 * white demo link). Built on the landing tile shape.
 */
export function CtaBlock({
  heading,
  subheading,
  primaryLabel,
  secondaryLabel,
  background = CTA_GRADIENT,
  pillTextColor = "var(--tint-pill-text)",
  className,
}: CtaBlockProps) {
  return (
    <section className={cn("w-full bg-white px-6 py-24", className)}>
      <div
        className="mx-auto max-w-5xl rounded-[24px] px-8 py-20 text-center"
        style={{ backgroundImage: background, boxShadow: TILE_SHADOW }}
      >
        <h2 className="mx-auto max-w-2xl font-semibold tracking-tight text-white" style={{ fontSize: "clamp(32px, 4vw, 48px)", lineHeight: 1.08 }}>
          {heading}
        </h2>
        {subheading ? (
          <p className="mx-auto mt-4 max-w-md text-xl leading-relaxed text-white/70">{subheading}</p>
        ) : null}
        <div className="mt-8 flex items-center justify-center gap-6">
          <button
            type="button"
            className="flex h-11 items-center rounded-full bg-white px-[30px] text-[19px] font-semibold"
            style={{ color: pillTextColor }}
          >
            {primaryLabel}
          </button>
          {secondaryLabel ? (
            <a href="#" className="text-[17px] font-medium text-white/85">
              {secondaryLabel} ↗
            </a>
          ) : null}
        </div>
      </div>
    </section>
  );
}
