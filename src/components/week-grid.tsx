import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  closestCenter,
  defaultDropAnimationSideEffects,
  type DropAnimation,
  type DragStartEvent,
  type DragEndEvent,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { IconFlag } from "@tabler/icons-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/base/badge";
import { Reveal, RevealItem } from "@/components/tools/reveal";
import { DayColumn } from "@/components/day-column";
import type { DayAstro } from "@/lib/use-astro";
import { EventTile } from "@/components/event-tile";
import { PlanetGlyph, planetKeyFromText } from "@/components/astro-glyphs";
import { DeleteEventDialog } from "@/components/delete-event-dialog";
import {
  useWeekEvents,
  useDayTotals,
  useDeleteEvent,
  useReorderEvents,
  type Event,
} from "@/lib/study-planner-store";
import { isToday, type IsoDate } from "@/lib/week-utils";

export interface WeekGridProps {
  /** The 7 ISO dates of the viewed week (from `getWeekDays(offset)`). */
  weekDays: IsoDate[];
  /** Open the Add sheet for a day (empty column space was clicked). */
  onAdd: (date: IsoDate) => void;
  /** Open the Edit sheet for an event. */
  onEdit: (event: Event) => void;
  /** Whether the horizontal floating drift animation is active. */
  autoScroll?: boolean;
}

/**
 * Drop settle: the floating card eases into the slot it was dropped on instead
 * of vanishing, and the dashed origin placeholder fades out with it.
 */
const dropAnimation: DropAnimation = {
  duration: 180,
  easing: "cubic-bezier(0.2, 0, 0, 1)",
  sideEffects: defaultDropAnimationSideEffects({
    styles: { active: { opacity: "0" } },
  }),
};

/**
 * The seven-column week grid (screenboard). A `grid-cols-7` container wrapped in
 * a `@dnd-kit` `DndContext`; each column is a droppable `SortableContext`. Drag
 * within a day reorders, drag across days moves — both committed through
 * `useReorderEvents` in `onDragEnd`. Also owns the card-menu delete confirm and
 * the `Reveal` immediate stagger on entry.
 */
export function WeekGrid({ weekDays, onAdd, onEdit, astroByDay, autoScroll = true }: WeekGridProps & { astroByDay?: Record<IsoDate, DayAstro> }) {
  const { eventsByDay } = useWeekEvents(weekDays);
  const { totalsByDay } = useDayTotals(weekDays);
  const { mutate: deleteEvent } = useDeleteEvent();
  const { mutate: reorder } = useReorderEvents();

  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [activeEvent, setActiveEvent] = useState<Event | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const pausedRef = useRef(false);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el || !autoScroll) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let raf = 0;
    let last = performance.now();
    let acc = el.scrollLeft;
    let dir = 1;

    const tick = (now: number) => {
      const dt = Math.min(64, now - last);
      last = now;
      const max = el.scrollWidth - el.clientWidth;
      if (!pausedRef.current && !activeEvent && max > 4) {
        acc += dir * (dt * 0.032);
        if (acc >= max) {
          acc = max;
          dir = -1;
        } else if (acc <= 0) {
          acc = 0;
          dir = 1;
        }
        el.scrollLeft = acc;
      } else {
        acc = el.scrollLeft;
      }
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [autoScroll, activeEvent]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  // Flat id → event lookup across the visible week (for drag resolution).
  const eventsById = useMemo(() => {
    const map: Record<string, Event> = {};
    for (const day of weekDays) {
      for (const ev of eventsByDay[day] ?? []) map[ev.id] = ev;
    }
    return map;
  }, [eventsByDay, weekDays]);

  const handleDeleteOpenChange = useCallback((open: boolean) => {
    if (!open) setPendingDeleteId(null);
  }, []);

  const handleDeleteConfirm = useCallback(() => {
    if (pendingDeleteId) deleteEvent(pendingDeleteId);
    setPendingDeleteId(null);
  }, [pendingDeleteId, deleteEvent]);

  const handleDragStart = (e: DragStartEvent) => {
    setActiveEvent(eventsById[e.active.id as string] ?? null);
  };

  const handleDragEnd = (e: DragEndEvent) => {
    setActiveEvent(null);
    const { active, over } = e;
    if (!over) return;

    const activeId = active.id as string;
    // Dropped on itself with no movement → no-op (don't shove it to the end).
    if (activeId === over.id) return;
    const overData = over.data.current as
      { type: string; date: IsoDate } | undefined;
    if (!overData) return;

    const targetDate = overData.date;
    // Target day's events, excluding the dragged card, in order.
    const targetList = (eventsByDay[targetDate] ?? []).filter(
      (ev) => ev.id !== activeId,
    );

    let newIndex: number;
    if (overData.type === "event") {
      const overId = over.id as string;
      // Same day: take the hovered card's slot in the full list, so moving down works too.
      const list =
        eventsById[activeId]?.date === targetDate
          ? (eventsByDay[targetDate] ?? [])
          : targetList;
      const idx = list.findIndex((ev) => ev.id === overId);
      newIndex = idx === -1 ? targetList.length : idx;
    } else {
      // Dropped on empty column space → append to the end.
      newIndex = targetList.length;
    }

    reorder(activeId, targetDate, newIndex);
  };

  return (
    <>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <div
          ref={scrollRef}
          onMouseEnter={() => { pausedRef.current = true; }}
          onMouseLeave={() => { pausedRef.current = false; }}
          onPointerDown={() => { pausedRef.current = true; }}
          onPointerUp={() => { pausedRef.current = false; }}
          onFocusCapture={() => { pausedRef.current = true; }}
          onBlurCapture={() => { pausedRef.current = false; }}
          style={{
            WebkitMaskImage: "linear-gradient(90deg, transparent 0%, #000 36px, #000 calc(100% - 48px), transparent 100%)",
            maskImage: "linear-gradient(90deg, transparent 0%, #000 36px, #000 calc(100% - 48px), transparent 100%)",
          }}
          className="glass-week-grid-bleed -ml-4 -mr-16 overflow-x-auto overscroll-x-contain pb-4 pl-4 pt-1 pr-16 [scrollbar-width:thin] sm:-ml-6 sm:pl-6 sm:-mr-20 sm:pr-20"
        >
          <Reveal
            immediate
            className="flex w-max items-stretch gap-4"
          >
            {weekDays.map((day) => (
              <RevealItem key={day} className="flex w-[260px] shrink-0 flex-col sm:w-[272px] [&>*]:flex-1">
                <DayColumn
                  date={day}
                  events={eventsByDay[day] ?? []}
                  totalMinutes={totalsByDay[day] ?? 0}
                  isToday={isToday(day)}
                  astro={astroByDay?.[day]}
                  onAddClick={onAdd}
                  onEventClick={onEdit}
                  onEventDelete={setPendingDeleteId}
                />
              </RevealItem>
            ))}
          </Reveal>
        </div>

        {createPortal(
          <DragOverlay dropAnimation={dropAnimation}>
            {activeEvent ? (
              <Card className="card-glass drag-lift cursor-grabbing gap-2 rounded-xl border-0 p-2.5 text-white">
                <div className="grid grid-cols-[auto_1fr] items-start gap-x-2 lg:gap-y-2">
                  <EventTile event={activeEvent} />
                  <div className="min-w-0 lg:col-span-2">
                    <span className="block break-words text-sm font-medium leading-5 text-white">
                      {activeEvent.title}
                    </span>
                    {activeEvent.description ? (
                      <p className="mt-0.5 truncate text-xs text-white/65">
                        {activeEvent.description}
                      </p>
                    ) : null}
                    {activeEvent.attention ? (
                      <div className="relative mt-1.5 flex items-start gap-1.5 pl-2 text-[11px] font-light leading-4 text-slate-200/85 before:absolute before:inset-y-0.5 before:left-0 before:w-px before:bg-gradient-to-b before:from-white/85 before:via-slate-200/55 before:to-transparent before:shadow-[0_0_8px_rgba(255,255,255,0.65)]">
                        <span
                          aria-hidden
                          className="flex h-4 w-3.5 shrink-0 items-center justify-center text-white/95 drop-shadow-[0_0_5px_rgba(255,255,255,0.75)]"
                        >
                          <PlanetGlyph planet={planetKeyFromText(activeEvent.attention)} className="size-3.5" />
                        </span>
                        <span className="min-w-0 flex-1">{activeEvent.attention}</span>
                      </div>
                    ) : null}
                    <div className="mt-1.5">
                      {activeEvent.isTest ? (
                        <Badge color="amber" className="bg-amber-500/20 text-amber-200 ring-1 ring-amber-400/25">
                          <IconFlag className="size-3" />
                          Prova
                        </Badge>
                      ) : activeEvent.time ? (
                        <Badge color="gray" className="whitespace-nowrap bg-white/10 text-white/85 tabular-nums">{activeEvent.time}</Badge>
                      ) : null}
                    </div>
                  </div>
                </div>
              </Card>
            ) : null}
          </DragOverlay>,
          document.body,
        )}
      </DndContext>

      <DeleteEventDialog
        open={pendingDeleteId !== null}
        onOpenChange={handleDeleteOpenChange}
        onConfirm={handleDeleteConfirm}
      />
    </>
  );
}

// Dev-only render audit (src/wdyr.ts).
WeekGrid.whyDidYouRender = true;
