import { cn } from "@/lib/utils";
import { getEventSubject } from "@/lib/subjects";
import type { Event } from "@/lib/study-planner-store";

export interface EventTileProps {
  event: Pick<Event, "title"> & Partial<Pick<Event, "isTest" | "customIcon" | "customColor">>;
  className?: string;
}

/** The square on a card's left: displays user-customized icon/color or auto-detected subject glyph. */
export function EventTile({ event, className }: EventTileProps) {
  const subject = getEventSubject(event);

  return (
    <span
      className={cn(
        "flex size-7 shrink-0 items-center justify-center rounded-md shadow-[0_0_16px_-1px_currentColor] transition-all",
        subject.className,
        className,
      )}
    >
      <subject.icon className="size-4" stroke={1.75} />
    </span>
  );
}
