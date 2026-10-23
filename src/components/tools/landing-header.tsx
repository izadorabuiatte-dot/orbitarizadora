import { useCallback, useEffect, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface LandingHeaderProps {
  /** Small logo glyph (white, ~24px) — same visual size as the name. */
  icon: ReactNode;
  /** Product name, shown as text beside the logo. */
  name: string;
  /** Right-aligned actions. */
  actions?: ReactNode;
  /** Scroll offset (px) after which the background + shadow fade in. */
  threshold?: number;
  /** The faded-in background — match the hero (e.g. its top gradient stop). */
  background?: string;
  className?: string;
}

/**
 * Sticky landing header — logo + product name (same size) on the left, actions
 * on the right. Transparent over the hero; after `threshold` px of scroll it
 * fades in a frosted background (`background` + backdrop-blur) and a drop
 * shadow. Header dimensions are a compact bar (44px, 16px padding).
 */
export function LandingHeader({
  icon,
  name,
  actions,
  threshold = 24,
  background = "color-mix(in srgb, var(--tint-from) 72%, transparent)",
  className,
}: LandingHeaderProps) {
  const [scrolled, setScrolled] = useState(false);

  // A boolean threshold — React bails out on same-value setState, so no throttle needed.
  const onScroll = useCallback(() => {
    setScrolled(window.scrollY > threshold);
  }, [threshold]);

  useEffect(() => {
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [onScroll]);

  return (
    <header
      className={cn(
        "sticky top-0 z-50 flex h-11 w-full items-center justify-between px-4 text-white",
        "transition-[background-color,box-shadow,backdrop-filter] duration-300 ease-out",
        className,
      )}
      style={{
        backgroundColor: scrolled ? background : "transparent",
        boxShadow: scrolled ? "0 1px 12px rgba(0,0,0,0.18)" : "none",
        backdropFilter: scrolled ? "blur(14px)" : "none",
        WebkitBackdropFilter: scrolled ? "blur(14px)" : "none",
      }}
    >
      <div className="flex items-center gap-2">
        <span className="flex h-6 w-6 items-center justify-center">{icon}</span>
        <span className="text-[20px] font-semibold leading-none">{name}</span>
      </div>
      {actions ? <div className="flex items-center gap-4">{actions}</div> : null}
    </header>
  );
}
