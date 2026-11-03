import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { isStudyNotebook, subjectFor } from "@/lib/subjects";
import type { Event } from "@/lib/study-planner-store";

export interface EventTileProps {
  event: Pick<Event, "title" | "date" | "isTest">;
  className?: string;
}

/** The square on a card's left: a calendar page for a test, a subject icon for a study block.
 * A test whose title is a study notebook (anatomy, revision, mock exam) shows the notebook glyph. */
export function EventTile({ event, className }: EventTileProps) {
  if (event.isTest && !isStudyNotebook(event.title)) {
    const day = parseISO(event.date);
    return (
      <span
        className={cn(
          "flex size-7 shrink-0 flex-col items-center justify-center rounded-[7px] bg-white leading-none shadow-[0_0_0_1px_rgb(0_0_0/0.08),0_1px_2px_rgb(0_0_0/0.08)]",
          className,
        )}
      >
        <span className="text-[7px] font-bold uppercase tracking-wide text-red-600">
          {format(day, "MMM", { locale: ptBR })}
        </span>
        <span className="mt-px text-[12px] font-semibold tabular-nums text-foreground">
          {format(day, "d")}
        </span>
      </span>
    );
  }

  const subject = subjectFor(event.title);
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
