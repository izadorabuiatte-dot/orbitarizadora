import { type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * The flip-cards container — a responsive grid holding a SET of flip tiles,
 * via `grid-template-columns:repeat(auto-fill,minmax(240px,1fr))` so tiles wrap
 * gracefully.
 */
export function FlipCardSet({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn("grid w-full max-w-5xl gap-6", className)}
      style={{ gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))" }}
    >
      {children}
    </div>
  );
}
