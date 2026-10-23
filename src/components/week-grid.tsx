import { useCallback, useMemo, useState } from "react";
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
import { DeleteEventDialog } from "@/components/delete-event-dialog";
import {
  useWeekEvents,
  useDayTotals,
  useDeleteEvent,
  useReorderEvents,
  type Event,
} from "@/lib/study-planner-store";
import { formatDayTotal, isToday, type IsoDate } from "@/lib/week-utils";

export interface WeekGridProps {
  /** The 7 ISO dates of the viewed week (from `getWeekDays(offset)`). */
  weekDays: IsoDate[];
  /** Open the Add sheet for a day (empty column space was clicked). */
  onAdd: (date: IsoDate) => void;
  /** Open the Edit sheet for an event. */
  onEdit: (event: Event) => void;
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
export function WeekGrid({ weekDays, onAdd, onEdit, astroByDay }: WeekGridProps & { astroByDay?: Record<IsoDate, DayAstro> }) {
  const { eventsByDay } = useWeekEvents(weekDays);
  const { totalsByDay } = useDayTotals(weekDays);
  const { mutate: deleteEvent } = useDeleteEvent();
  const { mutate: reorder } = useReorderEvents();

  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [activeEvent, setActiveEvent] = useState<Event | null>(null);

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
        <Reveal
          immediate
          className="grid snap-x snap-mandatory grid-flow-col auto-cols-[minmax(17rem,82vw)] gap-3 overflow-x-auto overscroll-x-contain pb-3 pr-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:auto-cols-[minmax(18rem,42vw)] lg:grid-flow-row lg:auto-cols-auto lg:grid-cols-7 lg:overflow-visible lg:pb-0 lg:pr-0"
        >
          {weekDays.map((day) => (
            <RevealItem key={day} className="snap-start">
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

        {createPortal(
          <DragOverlay dropAnimation={dropAnimation}>
            {activeEvent ? (
              <Card className="drag-lift cursor-grabbing gap-2 rounded-xl border-0 p-2.5">
                <div className="grid grid-cols-[auto_1fr] items-start gap-x-2 lg:gap-y-2">
                  <EventTile event={activeEvent} />
                  <div className="min-w-0 lg:col-span-2">
                    <span className="block break-words text-sm font-medium leading-5 text-foreground">
                      {activeEvent.title}
                    </span>
                    {activeEvent.description ? (
                      <p className="mt-0.5 truncate text-xs text-muted-foreground">
                        {activeEvent.description}
                      </p>
                    ) : null}
                    <div className="mt-1.5">
                      {activeEvent.isTest ? (
                        <Badge color="amber">
                          <IconFlag className="size-3" />
                          Test
                        </Badge>
                      ) : (
                        <Badge color="gray" className="whitespace-nowrap">
                          {formatDayTotal(activeEvent.durationMinutes)}
                        </Badge>
                      )}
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
