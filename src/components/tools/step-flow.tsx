import { useCallback, useState, type ReactNode } from "react";
import { IconCheck } from "@tabler/icons-react";
import { cn } from "@/lib/utils";

export interface FlowStep {
  id: string;
  /** Short label shown in the progress rail. */
  label: string;
  /** The step's inputs / body. */
  content: ReactNode;
  /** Block "Continue" until the step is valid (default true). */
  canContinue?: boolean;
}

export interface StepRailProps {
  steps: Pick<FlowStep, "id" | "label">[];
  /** Zero-based index of the active step. */
  current: number;
  className?: string;
}

/** Labeled horizontal progress rail: done = check, active = tint fill, upcoming = muted. */
export function StepRail({ steps, current, className }: StepRailProps) {
  return (
    <ol className={cn("flex items-center gap-2", className)} aria-label="Progress">
      {steps.map((step, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <li key={step.id} className="flex flex-1 items-center gap-2">
            <span
              className={cn(
                "flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-semibold transition-colors",
                (active || done) ? "text-white" : "text-white/50",
              )}
              style={{
                backgroundColor: active || done ? "var(--tint-from)" : "rgba(255,255,255,0.14)",
                boxShadow: active ? "0 0 0 5px rgba(255,255,255,0.18)" : undefined,
              }}
              aria-current={active ? "step" : undefined}
            >
              {done ? <IconCheck size={16} strokeWidth={2.5} /> : i + 1}
            </span>
            <span className={cn("truncate text-sm font-medium", active ? "text-white" : "text-white/60")}>{step.label}</span>
          </li>
        );
      })}
    </ol>
  );
}

export interface StepFlowProps {
  steps: FlowStep[];
  /** Fires when "Continue" is pressed on the last step. */
  onComplete?: () => void;
  className?: string;
}

/**
 * Multi-step wizard shell for step-flow calculators (the debt-payoff shape):
 * a `StepRail` + the current step's content in a frosted panel + Back/Continue
 * nav. Single-page live-recalc calculators (the mortgage shape) don't use this.
 */
export function StepFlow({ steps, onComplete, className }: StepFlowProps) {
  const [index, setIndex] = useState(0);
  const step = steps[index];
  const isLast = index === steps.length - 1;
  const blocked = step?.canContinue === false;

  const back = useCallback(() => setIndex((i) => Math.max(0, i - 1)), []);
  const next = useCallback(() => {
    if (isLast) { onComplete?.(); return; }
    setIndex((i) => Math.min(steps.length - 1, i + 1));
  }, [isLast, onComplete, steps.length]);

  if (!step) return null;

  return (
    <div className={cn("flex flex-col gap-6", className)}>
      <StepRail steps={steps} current={index} />

      <div
        key={step.id}
        className="step-panel rounded-3xl p-6"
        style={{ backgroundColor: "rgba(255,255,255,0.14)", border: "1px solid rgba(255,255,255,0.2)", backdropFilter: "blur(20px)" }}
      >
        {step.content}
      </div>

      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={back}
          disabled={index === 0}
          className="flex h-11 items-center rounded-full px-5 text-[15px] font-semibold text-white/90 transition-opacity disabled:opacity-0"
          style={{ backgroundColor: "rgba(255,255,255,0.14)" }}
        >
          Back
        </button>
        <button
          type="button"
          onClick={next}
          disabled={blocked}
          className="flex h-11 items-center rounded-full bg-white px-7 text-[15px] font-semibold disabled:opacity-50"
          style={{ color: "var(--tint-pill-text)" }}
        >
          {isLast ? "See results" : "Continue"}
        </button>
      </div>
    </div>
  );
}
