import { useCallback, useState } from "react";
import { cn } from "@/lib/utils";
import { useCardTheme } from "@/components/tools/card-canvas";
import { QuestionCard, type QuestionCardProps } from "@/components/tools/question-card";
import { Confetti } from "@/components/tools/confetti";

/** One question in the assessment — a QuestionCard config, minus flow props. */
export type AssessmentQuestion = Omit<QuestionCardProps, "onSubmit" | "hideRetry" | "className">;

export interface AssessmentProps {
  title: string;
  questions: AssessmentQuestion[];
  /** Minimum correct answers to pass. Default: 60% of the set (rounded up). */
  passingScore?: number;
  onComplete?: (score: number, passed: boolean) => void;
  className?: string;
}

type Phase = "start" | "during" | "result";

/**
 * Assessment — a paged set of questions the learner answers to check their
 * knowledge, ending in a score and pass/fail (confetti on pass). Composes
 * QuestionCard; passing when correct answers reach `passingScore`.
 */
export function Assessment({ title, questions, passingScore, onComplete, className }: AssessmentProps) {
  const theme = useCardTheme();
  const total = questions.length;
  const pass = passingScore ?? Math.ceil(total * 0.6);

  const [phase, setPhase] = useState<Phase>("start");
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<boolean[]>([]);
  const [answered, setAnswered] = useState(false);

  const score = answers.filter(Boolean).length;
  const passed = score >= pass;

  const pill = { backgroundColor: theme.textColor, color: theme.background } as const;
  const tonal = (pct: number) => `color-mix(in srgb, ${theme.textColor} ${pct}%, transparent)`;

  const start = useCallback(() => {
    setPhase("during");
    setIndex(0);
    setAnswers([]);
    setAnswered(false);
  }, []);

  const handleAnswer = useCallback((isCorrect: boolean) => {
    setAnswers((prev) => {
      const next = [...prev];
      next[index] = isCorrect;
      return next;
    });
    setAnswered(true);
  }, [index]);

  const next = useCallback(() => {
    if (index < total - 1) {
      setIndex((i) => i + 1);
      setAnswered(false);
    } else {
      setPhase("result");
      onComplete?.(answers.filter(Boolean).length, answers.filter(Boolean).length >= pass);
    }
  }, [index, total, answers, pass, onComplete]);

  if (phase === "start") {
    return (
      <div className={cn("w-full max-w-2xl text-center", className)}>
        <h1 className="type-h1 mb-3 font-bold tracking-tight">{title}</h1>
        <p className="mb-10 text-lg opacity-70">
          {total} questions · pass with {pass}
        </p>
        <button type="button" onClick={start} className="rounded-full px-10 py-4 text-lg font-semibold shadow-lg transition-transform hover:scale-[1.03] active:scale-95" style={pill}>
          Start assessment
        </button>
      </div>
    );
  }

  if (phase === "result") {
    return (
      <div className={cn("relative w-full max-w-2xl text-center", className)}>
        {passed && <Confetti />}
        <p className="mb-2 text-sm font-medium uppercase tracking-widest opacity-70">
          {passed ? "Passed" : "Keep going"}
        </p>
        <h1 className="type-hsuper mb-2 font-bold">
          {score}
          <span className="opacity-50">/{total}</span>
        </h1>
        <p className="mb-10 text-lg opacity-80">
          {passed ? "You passed the assessment." : `You need ${pass} to pass. Give it another go.`}
        </p>
        <button type="button" onClick={start} className="rounded-full px-10 py-4 text-lg font-semibold shadow-lg transition-transform hover:scale-[1.03] active:scale-95" style={pill}>
          {passed ? "Restart" : "Try again"}
        </button>
      </div>
    );
  }

  // phase === "during"
  return (
    <div className={cn("w-full max-w-2xl", className)}>
      <div className="mb-10">
        <div className="mb-2 text-sm font-medium opacity-70">
          Question {index + 1} of {total}
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full" style={{ backgroundColor: tonal(15) }}>
          <div
            className="h-full rounded-full transition-[width] duration-300 motion-reduce:transition-none"
            style={{ width: `${((index + 1) / total) * 100}%`, backgroundColor: theme.textColor }}
          />
        </div>
      </div>

      <QuestionCard key={index} {...questions[index]} hideRetry onSubmit={handleAnswer} />

      {answered && (
        <button type="button" onClick={next} className="mt-8 rounded-full px-8 py-3 font-semibold shadow-lg transition-transform hover:scale-[1.03] active:scale-95" style={pill}>
          {index < total - 1 ? "Next question" : "See results"}
        </button>
      )}
    </div>
  );
}
