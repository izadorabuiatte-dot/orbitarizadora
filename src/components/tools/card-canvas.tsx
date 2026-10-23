import { createContext, useContext, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface CardTheme {
  /**
   * Screen background — resolves to the `--card-bg` CSS variable the canvas sets.
   * Also the flip tile's TEXT color.
   */
  background: string;
  /**
   * Screen text color (`--card-fg`) — light. Also the flip tile's BACKGROUND:
   * because it's a translucent light, it composites over the screen hue into the
   * tonal tint.
   */
  textColor: string;
}

/**
 * Cards read their colors as `var(--card-*)` references, not raw hex — so the
 * theme flows through CSS variables (fallbacks apply when used outside a canvas).
 */
const CardThemeContext = createContext<CardTheme>({
  background: "var(--card-bg, #000000)",
  textColor: "var(--card-fg, rgba(255, 255, 255, 0.85))",
});

/** The hosting screen's home theme, consumed by cards to derive their colors. */
export const useCardTheme = (): CardTheme => useContext(CardThemeContext);

export interface CardCanvasProps {
  /** Screen background — a solid hue palette token (hex or token value). */
  background: string;
  /** Screen (and tile) light color. Translucent so tiles tint over the hue. */
  textColor?: string;
  children: ReactNode;
  className?: string;
}

/**
 * Full-bleed themed screen that hosts an interactive card — the card's "home"
 * theme. It publishes the theme as two CSS variables — `--card-bg` and
 * `--card-fg` — and cards read them via `var(--card-*)` (token-driven, no inline
 * hex). The screen fills `--card-bg` with `--card-fg` text; blocks inside (the
 * flip tiles) INVERT it — tile background = `--card-fg`, tile text = `--card-bg`
 * — which is why the tiles read as a tonal tint of the screen hue.
 */
export function CardCanvas({
  background,
  textColor = "rgba(255, 255, 255, 0.85)",
  children,
  className,
}: CardCanvasProps) {
  return (
    <CardThemeContext.Provider value={{ background: "var(--card-bg)", textColor: "var(--card-fg)" }}>
      <section
        className={cn(
          "flex min-h-screen w-full flex-col items-center justify-center gap-10 px-6 py-16",
          "bg-[var(--card-bg)] text-[var(--card-fg)]",
          className,
        )}
        style={{ "--card-bg": background, "--card-fg": textColor } as CSSProperties}
      >
        {children}
      </section>
    </CardThemeContext.Provider>
  );
}
