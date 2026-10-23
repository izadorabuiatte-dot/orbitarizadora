import { useCallback, useMemo, useState } from "react";
import { NatalChartIcon } from "@/components/tools/natal-chart-icon";
import { CalcCanvas } from "@/components/tools/calc-canvas";
import { AppIcon } from "@/components/tools/app-icon";
import { WeekHeading } from "@/components/week-heading";
import { WeekGrid } from "@/components/week-grid";
import { WeekToolbar } from "@/components/week-toolbar";
import { EventSheet } from "@/components/event-sheet";
import { useStudyPlannerStore, type Event } from "@/lib/study-planner-store";
import { getWeekDays, formatWeekTitle, isToday, type IsoDate } from "@/lib/week-utils";

interface SheetState {
  open: boolean;
  mode: "add" | "edit";
  date: IsoDate;
  event?: Event;
}

/**
 * Week Planner (`/plan`) — the whole product (calculator shape). The welcome
 * page at `/` leads here. The viewed-week offset is React-only state, never
 * persisted (plan D4); the app always opens on the current week.
 */
export default function PlanPage() {
  const { events } = useStudyPlannerStore();
  const [offset, setOffset] = useState(0);

  const weekDays = useMemo(() => getWeekDays(offset), [offset]);
  const weekTitle = useMemo(() => formatWeekTitle(weekDays), [weekDays]);
  const [sheet, setSheet] = useState<SheetState>({
    open: false,
    mode: "add",
    date: weekDays[0],
  });

  const openAdd = useCallback(
    (date: IsoDate) => setSheet({ open: true, mode: "add", date }),
    [],
  );
  const openAddFromToolbar = useCallback(
    () => openAdd(weekDays.find(isToday) ?? weekDays[0]),
    [openAdd, weekDays],
  );
  const openEdit = useCallback(
    (event: Event) =>
      setSheet({ open: true, mode: "edit", date: event.date, event }),
    [],
  );
  const handleSheetOpenChange = useCallback(
    (open: boolean) => setSheet((prev) => ({ ...prev, open })),
    [],
  );

  const showHint = events.length === 0;

  return (
    <CalcCanvas
      appName="Study Planner"
      tint="teal"
      icon={<AppIcon bare icon={<NatalChartIcon size={22} />} className="size-6" />}
      actions={
        <WeekToolbar
          weekDays={weekDays}
          weekTitle={weekTitle}
          onAdd={openAddFromToolbar}
        />
      }
      className="max-w-7xl gap-6"
    >
      <WeekHeading
        weekTitle={weekTitle}
        onPrev={() => setOffset((o) => o - 1)}
        onNext={() => setOffset((o) => o + 1)}
        onToday={() => setOffset(0)}
        isCurrentWeek={offset === 0}
        showHint={showHint}
      />
      <WeekGrid weekDays={weekDays} onAdd={openAdd} onEdit={openEdit} />
      <EventSheet
        open={sheet.open}
        onOpenChange={handleSheetOpenChange}
        mode={sheet.mode}
        date={sheet.date}
        weekDays={weekDays}
        event={sheet.event}
      />
    </CalcCanvas>
  );
}

// Dev-only render audit (src/wdyr.ts).
PlanPage.whyDidYouRender = true;
