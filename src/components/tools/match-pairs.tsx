import { useCallback, useState } from "react";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { cn } from "@/lib/utils";
import { palette } from "@/lib/palette";
import { useCardTheme } from "@/components/tools/card-canvas";

const CORRECT = palette.green.bright; // correct answer
const INCORRECT = palette.red.bright; // wrong answer

export interface Pair {
  /** The fixed prompt (left column). */
  left: string;
  /** Its correct match (right column). */
  right: string;
}

export interface MatchPairsProps {
  question: string;
  pairs: Pair[];
  onSubmit?: (isCorrect: boolean) => void;
  className?: string;
}

type Status = "correct" | "incorrect" | undefined;

function StatusIcon({ status }: { status: "correct" | "incorrect" }) {
  const color = status === "correct" ? CORRECT : INCORRECT;
  return (
    <span aria-label={status} className="ml-2 flex h-5 w-5 shrink-0 items-center justify-center" style={{ color }}>
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        {status === "correct" ? <path d="M5 13l4 4L19 7" /> : <path d="M6 6l12 12M18 6L6 18" />}
      </svg>
    </span>
  );
}

const tileClass =
  "flex min-h-[56px] items-center justify-between rounded-2xl p-4 text-base font-medium";

function SortableRight({ id, status, disabled, theme }: {
  id: string;
  status: Status;
  disabled: boolean;
  theme: { background: string; textColor: string };
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id, disabled });
  return (
    <div
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      className={cn(tileClass, !disabled && "cursor-grab active:cursor-grabbing", "touch-none select-none")}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.6 : 1,
        backgroundColor: `color-mix(in srgb, ${theme.textColor} 8%, transparent)`,
        color: theme.textColor,
      }}
    >
      <span>{id}</span>
      {status && <StatusIcon status={status} />}
    </div>
  );
}

/**
 * Match the pairs — a 2-column grid (left prompts fixed, right answers) where
 * the learner arranges the right column so each answer lines up with its left
 * prompt, then checks against the correct pairing.
 *
 * Grading model: (`{ left, right, correctAnswers }`, `match-pairs-*`
 * status). The interaction is drag-to-reorder the right column via @dnd-kit
 * (a common drag lib); the layout is a 2-column grid.
 */
export function MatchPairs({ question, pairs, onSubmit, className }: MatchPairsProps) {
  const theme = useCardTheme();
  // right column starts reversed (a deterministic scramble) so it isn't pre-solved
  const [order, setOrder] = useState<string[]>(() => pairs.map((p) => p.right).reverse());
  const [result, setResult] = useState<boolean | null>(null);
  const submitted = result !== null;

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const onDragEnd = useCallback((e: DragEndEvent) => {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    setOrder((prev) => {
      const from = prev.indexOf(String(active.id));
      const to = prev.indexOf(String(over.id));
      return from < 0 || to < 0 ? prev : arrayMove(prev, from, to);
    });
  }, []);

  const submit = useCallback(() => {
    const isCorrect = pairs.every((p, i) => order[i] === p.right);
    setResult(isCorrect);
    onSubmit?.(isCorrect);
  }, [pairs, order, onSubmit]);

  const reset = useCallback(() => {
    setOrder(pairs.map((p) => p.right).reverse());
    setResult(null);
  }, [pairs]);

  return (
    <div className={cn("w-full max-w-2xl", className)}>
      <h2 className="mb-8 text-3xl font-bold tracking-tight">{question}</h2>

      <div className="flex gap-4" aria-label="Match the pairs" aria-rowcount={pairs.length} aria-colcount={2}>
        {/* left prompts — fixed */}
        <div className="flex flex-1 flex-col gap-3">
          {pairs.map((p) => (
            <div
              key={p.left}
              className={tileClass}
              style={{ backgroundColor: theme.textColor, color: theme.background }}
            >
              <span>{p.left}</span>
            </div>
          ))}
        </div>

        {/* right answers — reorder to match */}
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
          <SortableContext items={order} strategy={verticalListSortingStrategy}>
            <div className="flex flex-1 flex-col gap-3">
              {order.map((id, i) => (
                <SortableRight
                  key={id}
                  id={id}
                  disabled={submitted}
                  status={submitted ? (id === pairs[i].right ? "correct" : "incorrect") : undefined}
                  theme={theme}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      </div>

      {!submitted ? (
        <button
          type="button"
          onClick={submit}
          className="mt-8 rounded-full px-8 py-3 font-semibold shadow-lg transition-transform hover:scale-[1.03] active:scale-95"
          style={{ backgroundColor: theme.textColor, color: theme.background }}
        >
          Check answer
        </button>
      ) : (
        <div className="mt-8 flex items-center gap-4">
          <p className="text-lg font-semibold" style={{ color: result ? CORRECT : INCORRECT }}>
            {result ? "All pairs matched!" : "Not quite."}
          </p>
          <button
            type="button"
            onClick={reset}
            className="rounded-full px-5 py-2 text-sm font-semibold"
            style={{ backgroundColor: `color-mix(in srgb, ${theme.textColor} 12%, transparent)` }}
          >
            Try again
          </button>
        </div>
      )}
    </div>
  );
}
