import { cn } from "@/lib/utils";

export interface HeadlineWordsProps {
  /** The phrase to reveal word by word, Edits-"Headline" style. */
  text: string;
  className?: string;
  wordClassName?: string;
  /** Stagger between words, in ms. */
  stepMs?: number;
}

/**
 * Replicates the Edits app's "Headline" word-by-word animation in the web
 * app: each word pops in right after the previous one, like a title that
 * follows the voice. Pure CSS animation (`.headline-word` in
 * style-pack.css); the global reduced-motion rule neutralizes it.
 */
export function HeadlineWords({ text, className, wordClassName, stepMs = 110 }: HeadlineWordsProps) {
  const words = text.split(/\s+/).filter(Boolean);
  return (
    <span className={className} aria-label={text}>
      <span aria-hidden="true">
        {words.map((word, i) => (
          <span
            key={`${word}-${i}`}
            className={cn("headline-word", wordClassName)}
            style={{ animationDelay: `${i * stepMs}ms` }}
          >
            {word}
          </span>
        ))}
      </span>
    </span>
  );
}
