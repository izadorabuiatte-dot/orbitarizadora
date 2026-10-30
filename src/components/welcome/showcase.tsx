import { useEffect, useMemo, useState } from "react";
import { computeTransits, dayHighlights, enrichTimings, moonPhase, skyAspects, zonedToUtc } from "@/lib/astro";
import type { DayAstro } from "@/lib/use-astro";
import { DndContext } from "@dnd-kit/core";
import { DayColumn } from "@/components/day-column";
import { getWeekDays, isToday } from "@/lib/week-utils";
import { buildShowcaseWeek } from "./showcase-data";

/**
 * The welcome marquee's contents: the app's OWN `DayColumn`, drawn exactly as
 * the week grid draws it. Showing the real component means there is no mockup
 * or screenshot to keep in sync when a column changes — the same reason the
 * journal template's showcase works this way.
 *
 * `DayColumn` reaches for `@dnd-kit` (`useDroppable`, and `useSortable` in the
 * cards inside it), which needs a context above it. It gets an inert
 * `DndContext` with no sensors: the hooks resolve, nothing can drag. Clicks are
 * already dead via `pointer-events-none` on the `Marquee`, so the noop handlers
 * below are belt and braces rather than the only guard.
 */

const noop = () => undefined;

/** One pass of the row. The `Marquee` renders this twice to close the loop. */
export function DayColumnSet() {
  const days = useMemo(() => getWeekDays(0), []);
  const [sky, setSky] = useState<Record<string, DayAstro>>({});
  const week = useMemo(() => buildShowcaseWeek(sky), [sky]);

  // The real sky of each day this week: moon phase, retrogrades and the
  // aspects the planets make to each other (no natal chart on the welcome page).
  useEffect(() => {
    let alive = true;
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    (async () => {
      const out: Record<string, DayAstro> = {};
      for (const d of days) {
        const transits = await computeTransits(d, tz);
        const aspects = skyAspects(transits);
        await enrichTimings(transits, aspects, zonedToUtc(d, "12:00", tz));
        out[d] = { transits, phase: moonPhase(transits), aspects, highlights: await dayHighlights(d, tz) };
      }
      if (alive) setSky(out);
    })().catch(() => undefined);
    return () => { alive = false; };
  }, [days]);

  return (
    <DndContext>
      {/* `items-stretch` + `h-full` lets each column grow to the field's height
          instead of stopping at its own 16rem minimum — the day total then sits
          at the bottom of a tall column, as it does in the app. */}
      <div className="flex h-full shrink-0 items-stretch gap-4 pr-4">
        {week.map((day) => (
          /* `[&>*]:flex-1` reaches the DayColumn's own Card: stretching this
             wrapper is not enough, because the Card sizes to its 16rem minimum
             unless it is told to grow. Done here so DayColumn stays untouched
             and the real week grid is unaffected. */
          /* 272px, not the ~170px the real grid gives a column: at that width
             most card titles wrap to two lines and the row reads as clutter.
             This is scenery, so it can be wider than the app's own layout. */
          <div
            key={day.date}
            className="flex w-[272px] shrink-0 flex-col [&>*]:!min-h-0 [&>*]:flex-1"
          >
            <DayColumn
              date={day.date}
              events={day.events}
              totalMinutes={day.totalMinutes}
              isToday={isToday(day.date)}
              astro={sky[day.date]}
              onAddClick={noop}
              onEventClick={noop}
              onEventDelete={noop}
            />
          </div>
        ))}
      </div>
    </DndContext>
  );
}
