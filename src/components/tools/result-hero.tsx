import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Confetti } from "@/components/tools/confetti";

export interface ResultHeroProps {
  /** Small uppercase eyebrow above the value, e.g. "Debt-free date". */
  label: string;
  /** The big display value. Ignored when `countTo` is set. */
  value?: ReactNode;
  /** Sub-line under the value (e.g. "▲ 14 months sooner"). */
  sub?: ReactNode;
  /** When set, count-up animates 0 → this number and renders it via `format`. */
  countTo?: number;
  /** Formats the counted number (default: locale integer). */
  format?: (n: number) => string;
  /** Fire a one-shot confetti burst on mount — the wizard "reveal" payoff. Default off. */
  celebrate?: boolean;
  className?: string;
}

const DURATION_MS = 900;
const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * The results "reveal" for a step-flow calculator (the debt-payoff shape): one
 * big `tabular-nums` number on the tinted hero panel, optionally counting up,
 * with an optional confetti burst. For a single-page live-recalc calculator
 * (mortgage), use a plain shadcn `card` instead — a celebration on every
 * keystroke would be wrong.
 */
export function ResultHero({ label, value, sub, countTo, format, celebrate = false, className }: ResultHeroProps) {
  const fmt = format ?? ((n: number) => Math.round(n).toLocaleString());
  const [display, setDisplay] = useState<number>(countTo !== undefined && !prefersReducedMotion() ? 0 : (countTo ?? 0));
  const rafRef = useRef<number | null>(null);
  const startRef = useRef<number | null>(null);

  useEffect(() => {
    if (countTo === undefined || prefersReducedMotion()) {
      if (countTo !== undefined) setDisplay(countTo);
      return;
    }
    const tick = (t: number) => {
      if (startRef.current === null) startRef.current = t;
      const progress = Math.min(1, (t - startRef.current) / DURATION_MS);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(countTo * eased);
      if (progress < 1) rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      startRef.current = null;
    };
  }, [countTo]);

  return (
    <div className={cn("relative flex flex-col items-center gap-2 rounded-3xl px-8 py-12 text-center", className)} style={{ background: "linear-gradient(150deg, rgba(255,255,255,0.16), rgba(255,255,255,0.04))" }}>
      {celebrate ? <Confetti /> : null}
      <span className="text-xs font-semibold uppercase tracking-widest text-white/70">{label}</span>
      <span className="type-hsuper tabular-nums text-white">
        {countTo !== undefined ? fmt(display) : value}
      </span>
      {sub ? <span className="text-base font-medium text-white/80">{sub}</span> : null}
    </div>
  );
}
