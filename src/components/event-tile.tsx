import { cn } from "@/lib/utils";
import { subjectFor, TEST_SUBJECT } from "@/lib/subjects";
import type { Event } from "@/lib/study-planner-store";

export interface EventTileProps {
  event: Pick<Event, "title" | "isTest">;
  className?: string;
}

/** The square on a card's left: a study notebook for any exam, a subject icon for a study block. */
export function EventTile({ event, className }: EventTileProps) {
  const subject = event.isTest ? TEST_SUBJECT : subjectFor(event.title);

  return (
    <span
      className={cn(
        "flex size-7 shrink-0 items-center justify-center rounded-md shadow-[0_0_12px_-3px_currentColor]",
        subject.className,
        className,
      )}
    >
      <subject.icon className="size-4" stroke={1.75} />
    </span>
  );
}
