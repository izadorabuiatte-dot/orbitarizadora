import { type MouseEvent } from "react";
import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { Card } from "@/components/ui/card";
import { EventCard } from "@/components/event-card";
import { cn } from "@/lib/utils";
import { formatDayHeader, type IsoDate } from "@/lib/week-utils";
import type { Event } from "@/lib/study-planner-store";
import type { DayAstro } from "@/lib/use-astro";
import { formatShort, formatTime } from "@/lib/astro";
import { AspectGlyph, PlanetGlyph } from "@/components/astro-glyphs";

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
    <Card className="card-tonal flex h-full min-h-[18.5rem] sm:min-h-[24rem] [@media(orientation:landscape)_and_(max-height:560px)]:min-h-[15.5rem] flex-col gap-0 border-0 p-0 text-white transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_18px_44px_-12px_rgba(0,0,0,0.65)]">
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
              <span key={g.name} className="inline-flex items-center gap-1 truncate" title={formatShort(g.at)}>
                <PlanetGlyph planet={g.name} className="size-3.5 text-white/90" />
                <span className="truncate">entrou em {g.sign} · {formatTime(g.at)}</span>
              </span>
            ))}
            {astro.highlights?.exact ? (
              <span className="inline-flex items-center gap-1 truncate text-sm text-white/85" title={`${astro.highlights.exact.label} — exato ${formatShort(astro.highlights.exact.at)}`}>
                <PlanetGlyph planet={astro.highlights.exact.a} className="size-3.5" />
                <AspectGlyph aspect={astro.highlights.exact.ag} className="size-3.5 text-white/75" />
                <PlanetGlyph planet={astro.highlights.exact.b} className="size-3.5" />
                <span className="text-[10px] text-white/55">{formatTime(astro.highlights.exact.at)}</span>
              </span>
            ) : null}
          </div>
        ) : null}
      </div>

      <div
        ref={setNodeRef}
        onClick={handleBodyClick}
        className={cn(
          "flex flex-1 cursor-pointer flex-col gap-2 border border-transparent px-3 pb-3 transition-colors",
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

    </Card>
  );
}

// Dev-only render audit (src/wdyr.ts).
DayColumn.whyDidYouRender = true;
