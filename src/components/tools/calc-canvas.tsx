import { GravityStars } from "@/components/gravity-stars";
import { type ReactNode } from "react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

export interface CalcCanvasProps {
  /** Product name shown in the sticky top bar. */
  appName: string;
  /** Icon rendered left of the name (a Tabler icon). */
  icon?: ReactNode;
  /**
   * Right-aligned top-bar actions — varies by tool (a Share button for a
   * single-page calc, a Reset link for a wizard). Wire Share to
   * `useUrlState().copyShareLink`.
   */
  actions?: ReactNode;
  /**
   * Identity tint (one of the names in `tints.css`: green/crimson/plum/indigo/
   * azure/teal). Sets `data-tint`; the canvas fills `var(--tint-gradient)`.
   */
  tint?: string;
  children: ReactNode;
  className?: string;
}

/**
 * Full-bleed calculator page host — the calculator equivalent of `CardCanvas`.
 * Fills the chosen identity-tint gradient with white on-canvas text and hosts
 * frosted `.card-tonal` panels that lift off it. A minimal sticky top bar
 * carries the wordmark + a per-tool `actions` slot. Unlike `CardCanvas` (a
 * centered single card), this is a scrolling multi-panel layout for an input
 * panel + live outputs, or a `StepFlow` wizard. No context — panels read the
 * tint tokens directly.
 */
export function CalcCanvas({ appName, icon, actions, tint = "green", children, className }: CalcCanvasProps) {
  return (
    <div data-tint={tint} className="min-h-screen w-full overflow-x-hidden bg-fixed text-white" style={{ backgroundImage: "var(--tint-gradient)", backgroundColor: "var(--tint-from)" }}>
      <GravityStars />
      <header className="sticky top-0 z-40 flex h-14 items-center justify-between gap-2 px-4 border-b border-white/10 backdrop-blur-[24px] backdrop-saturate-150 sm:px-6" style={{ backgroundColor: "color-mix(in srgb, var(--tint-from) 45%, transparent)" }}>
        <Link to="/" className="flex min-w-0 items-center gap-2 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70">
          {icon}
          <span className="truncate whitespace-nowrap text-[15px] font-semibold tracking-tight sm:text-[17px]">{appName}</span>
        </Link>
        {actions ? <div className="flex shrink-0 items-center gap-1 sm:gap-2 lg:gap-3">{actions}</div> : null}
      </header>

      <main className={cn("relative z-10 mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 py-10 sm:px-6", className)}>
        {children}
      </main>
    </div>
  );
}
