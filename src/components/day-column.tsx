import { type MouseEvent } from "react";
import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { EventCard } from "@/components/event-card";
import { cn } from "@/lib/utils";
import { formatDayHeader, formatDayTotal, type IsoDate } from "@/lib/week-utils";
import type { Event } from "@/lib/study-planner-store";
import type { DayAstro } from "@/lib/use-astro";
import { formatShort, formatTime, signOf } from "@/lib/astro";

export interface DayColumnProps {
  date: IsoDate;
  events: Event[];
  /** Sum of non-test minutes for this day (from `useDayTotals`). */
  totalMinutes: number;
  isToday: boolean;
  /** Moon phase + transit aspects to the user's chart for this day. */
  astro?: DayAstro;
  /** Clicking empty space in the column opens the Add Event sheet for `date`. */
  onAddClick: (date: IsoDate) => void;
  /** Clicking a card (or its menu Edit) opens the Edit sheet. */
  onEventClick: (event: Event) => void;
  /** Delete a card via its menu. */
  onEventDelete: (id: string) => void;
}

/**
 * One frosted `.card-tonal` day column: header (day name + date, teal accent
 * when it's today), a `@dnd-kit` `SortableContext` stack of event cards, and a
 * `separator` + day-total footer. Clicking empty space in the body opens the
 * Add Event sheet (screenboard: "Clicking empty space in a column opens the Add
 * Event sheet for that day").
 */
export function DayColumn({
  date,
  events,
  totalMinutes,
  isToday,
  astro,
  onAddClick,
  onEventClick,
  onEventDelete,
}: DayColumnProps) {
  const { setNodeRef, isOver } = useDroppable({
    id: `day:${date}`,
    data: { type: "column", date },
  });

  // Open Add only when the click landed on empty column space, not on a card.
  const handleBodyClick = (e: MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    // Clicks in a card's portalled menu still bubble here through React; they are not column clicks.
    if (!e.currentTarget.contains(target)) return;
    if (target.closest("[data-event-card]")) return;
    onAddClick(date);
  };

  return (
    <Card className="card-tonal flex min-h-[28rem] flex-col gap-0 border-0 p-0 text-white sm:min-h-[24rem] lg:min-h-[16rem]">
      <div className="px-3 pb-2 pt-3">
        <div className="flex items-center gap-1.5">
          {isToday ? (
            <span
              aria-hidden
              className="size-1.5 rounded-full"
              style={{ backgroundColor: "var(--color-primary)" }}
            />
          ) : null}
          <span
            className={cn(
              "text-sm",
              isToday ? "font-semibold text-white" : "font-medium text-white/80",
            )}
          >
            {formatDayHeader(date)}
          </span>
        </div>
        {astro ? (
          <div className="mt-1.5 flex flex-col gap-0.5 text-xs text-white/70">
            <span>{astro.phase.name}</span>
            {astro.highlights?.retroStarts.map((r) => (
              <span key={r.name} className="truncate" title={formatShort(r.at)}>℞ Começo da retrogradação de {r.name} · {formatTime(r.at)}</span>
            ))}
            {astro.highlights?.ingresses.map((g) => (
              <span key={g.name} className="truncate" title={formatShort(g.at)}>{g.glyph} entrou em {g.sign} · {formatTime(g.at)}</span>
            ))}
            {astro.highlights?.exact ? (
              <span className="truncate text-sm text-white/85" title={`${astro.highlights.exact.label} — exato ${formatShort(astro.highlights.exact.at)}`}>
                {astro.highlights.exact.a} {astro.highlights.exact.ag} {astro.highlights.exact.b} <span className="text-[10px] text-white/55">{formatTime(astro.highlights.exact.at)}</span>
              </span>
            ) : null}
          </div>
        ) : null}
      </div>

      <div
        ref={setNodeRef}
        onClick={handleBodyClick}
        className={cn(
          "flex flex-1 cursor-pointer flex-col gap-2 px-3 pb-3 transition-colors",
          isOver && "bg-white/10",
        )}
      >
        <SortableContext
          items={events.map((e) => e.id)}
          strategy={verticalListSortingStrategy}
        >
          {events.map((event) => (
            <EventCard
              key={event.id}
              event={event}
              onEdit={onEventClick}
              onDelete={onEventDelete}
            />
          ))}
        </SortableContext>
      </div>

      <div className="mt-auto px-3 pb-3">
        <Separator className="mb-2 bg-white/20" />
        <p className="text-sm tabular-nums text-white/70">
          {formatDayTotal(totalMinutes)}
        </p>
      </div>
    </Card>
  );
}

// Dev-only render audit (src/wdyr.ts).
DayColumn.whyDidYouRender = true;
