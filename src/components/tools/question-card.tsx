import { useCallback, useMemo, useState, type ChangeEvent, type MouseEvent } from "react";
import { cn } from "@/lib/utils";
import { palette } from "@/lib/palette";
import { useCardTheme } from "@/components/tools/card-canvas";

const CORRECT = palette.green.bright; // correct answer
const INCORRECT = palette.red.bright; // wrong answer

export interface QuestionOption {
  id: string;
  text: string;
  correct?: boolean;
}

export type QuestionMode = "single" | "multiple" | "free-text" | "numeric";

export interface QuestionCardProps {
  question: string;
  mode?: QuestionMode;
  /** Choice modes (single/multiple). */
  options?: QuestionOption[];
  /** free-text: answers accepted as correct (matched case-insensitively, whitespace-normalized). */
  acceptedAnswers?: string[];
  /** numeric: the correct value. */
  answer?: number;
  /** numeric: allowed absolute deviation from `answer` (default 0). */
  tolerance?: number;
  placeholder?: string;
  onSubmit?: (isCorrect: boolean) => void;
  /** Hide the built-in "Try again" (e.g. inside an assessment that controls the flow). */
  hideRetry?: boolean;
  className?: string;
}

type Status = "correct" | "incorrect" | undefined;

function StatusIcon({ status }: { status: "correct" | "incorrect" }) {
  const color = status === "correct" ? CORRECT : INCORRECT;
  return (
    <span aria-label={status} className="ml-3 flex h-6 w-6 shrink-0 items-center justify-center" style={{ color }}>
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        {status === "correct" ? <path d="M5 13l4 4L19 7" /> : <path d="M6 6l12 12M18 6L6 18" />}
      </svg>
    </span>
  );
}

const normalize = (s: string): string => s.trim().toLowerCase().replace(/\s+/g, " ");

/**
 * Question card — a question the learner answers and checks against the correct
 * answer (a knowledge check, not feedback collection).
 *
 * - `single`/`multiple`: option pills; grading applies a status icon in
 *   green.bright/red.bright.
 * - `free-text`/`numeric`: a typed answer. NOTE — free text has no reliable client-side grader, so this is a client-only
 *   match: free-text matches normalized (case-insensitive, whitespace-
 *   collapsed) against `acceptedAnswers`; numeric checks `|value - answer| <=
 *   tolerance`. Both reveal the correct answer on a miss.
 *
 * Colored from the hosting screen's home theme.
 */
export function QuestionCard({
  question,
  mode = "single",
  options = [],
  acceptedAnswers = [],
  answer,
  tolerance = 0,
  placeholder,
  onSubmit,
  hideRetry = false,
  className,
}: QuestionCardProps) {
  const theme = useCardTheme();
  const isInput = mode === "free-text" || mode === "numeric";
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [value, setValue] = useState("");
  const [result, setResult] = useState<boolean | null>(null);
  const submitted = result !== null;

  const correctIds = useMemo(() => new Set(options.filter((o) => o.correct).map((o) => o.id)), [options]);

  const toggle = useCallback((id: string) => {
    setSelected((prev) => {
      if (mode === "single") return new Set([id]);
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, [mode]);

  const onOptionClick = useCallback((e: MouseEvent<HTMLButtonElement>) => {
    if (submitted) return;
    const id = e.currentTarget.dataset.id;
    if (id) toggle(id);
  }, [submitted, toggle]);

  const onInput = useCallback((e: ChangeEvent<HTMLInputElement>) => setValue(e.target.value), []);

  const canSubmit = isInput ? value.trim() !== "" : selected.size > 0;

  const submit = useCallback(() => {
    if (!canSubmit) return;
    let isCorrect: boolean;
    if (mode === "free-text") {
      isCorrect = acceptedAnswers.some((a) => normalize(a) === normalize(value));
    } else if (mode === "numeric") {
      const v = parseFloat(value);
      isCorrect = !Number.isNaN(v) && answer !== undefined && Math.abs(v - answer) <= tolerance;
    } else {
      isCorrect = correctIds.size === selected.size && [...selected].every((id) => correctIds.has(id));
    }
    setResult(isCorrect);
    onSubmit?.(isCorrect);
  }, [canSubmit, mode, acceptedAnswers, value, answer, tolerance, correctIds, selected, onSubmit]);

  const reset = useCallback(() => {
    setSelected(new Set());
    setValue("");
    setResult(null);
  }, []);

  const revealed = mode === "numeric" ? String(answer ?? "") : acceptedAnswers[0] ?? "";

  return (
    <div className={cn("w-full max-w-2xl", className)}>
      <h2 className="mb-8 text-3xl font-bold tracking-tight">{question}</h2>

      {isInput ? (
        <input
          type={mode === "numeric" ? "number" : "text"}
          value={value}
          onChange={onInput}
          disabled={submitted}
          placeholder={placeholder ?? (mode === "numeric" ? "Enter a number" : "Type your answer")}
          className="min-h-[56px] w-full rounded-2xl p-4 text-base font-medium outline-none transition-shadow placeholder:opacity-40 focus:ring-2 disabled:opacity-70"
          style={{
            backgroundColor: `color-mix(in srgb, ${theme.textColor} 8%, transparent)`,
            color: theme.textColor,
          }}
        />
      ) : (
        <div className="flex flex-col gap-3" role={mode === "single" ? "radiogroup" : "group"}>
          {options.map((opt) => {
            const isSel = selected.has(opt.id);
            const status: Status = submitted ? (opt.correct ? "correct" : isSel ? "incorrect" : undefined) : undefined;
            return (
              <button
                key={opt.id}
                type="button"
                data-id={opt.id}
                onClick={onOptionClick}
                role={mode === "single" ? "radio" : "checkbox"}
                aria-checked={isSel}
                disabled={submitted}
                className="flex min-h-[56px] items-center justify-between rounded-2xl p-4 text-left transition-[transform,background-color] duration-150 active:scale-[0.99] disabled:cursor-default motion-reduce:transition-none"
                style={{
                  backgroundColor: isSel ? theme.textColor : `color-mix(in srgb, ${theme.textColor} 8%, transparent)`,
                  color: isSel ? theme.background : theme.textColor,
                }}
              >
                <span className="text-base font-medium">{opt.text}</span>
                {status && <StatusIcon status={status} />}
              </button>
            );
          })}
        </div>
      )}

      {!submitted ? (
        <button
          type="button"
          onClick={submit}
          disabled={!canSubmit}
          className="mt-8 rounded-full px-8 py-3 font-semibold shadow-lg transition-transform hover:scale-[1.03] active:scale-95 disabled:opacity-50"
          style={{ backgroundColor: theme.textColor, color: theme.background }}
        >
          Check answer
        </button>
      ) : (
        <div className="mt-8 flex flex-wrap items-center gap-4">
          <p className="text-lg font-semibold" style={{ color: result ? CORRECT : INCORRECT }}>
            {result ? "Correct!" : "Not quite."}
          </p>
          {!result && isInput && revealed !== "" && (
            <p className="text-base opacity-80">
              Answer: <span className="font-semibold">{revealed}</span>
            </p>
          )}
          {!hideRetry && (
            <button
              type="button"
              onClick={reset}
              className="rounded-full px-5 py-2 text-sm font-semibold"
              style={{ backgroundColor: `color-mix(in srgb, ${theme.textColor} 12%, transparent)` }}
            >
              Try again
            </button>
          )}
        </div>
      )}
    </div>
  );
}
