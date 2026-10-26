import { IconChevronLeft, IconChevronRight } from "@tabler/icons-react";
import { Button } from "@/components/base/button";

export interface WeekHeadingProps {
  /** Hero title, e.g. "Mar 9–15", from `formatWeekTitle`. */
  weekTitle: string;
  /** Shift the viewed week back 7 days. */
  onPrev: () => void;
  /** Shift the viewed week forward 7 days. */
  onNext: () => void;
  /** Jump back to the current week (offset 0). */
  onToday: () => void;
  /** True when already on the current week — disables "Today". */
  isCurrentWeek: boolean;
  /**
   * Show the empty-week hint. True only when the user has started AND there are
   * zero events in the whole store (screenboard: keyed on total events, not the
   * current week). Disappears the moment any event is saved.
   */
  showHint: boolean;
}

/**
 * The hero row above the week grid: huge `.type-h1` week title centered between
 * Previous / Next ghost arrows, with an outline "Today" button at the trailing
 * edge. View state (which week) is React-only (plan D4) — these are pure
 * callbacks up to the page. On the teal canvas, so text is white.
 */
export function WeekHeading({
  weekTitle,
  onPrev,
  onNext,
  onToday,
  isCurrentWeek,
  showHint,
}: WeekHeadingProps) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 sm:gap-x-4">
        <div className="flex min-w-0 items-center gap-1 sm:gap-2">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Semana anterior"
            onClick={onPrev}
            className="size-10 text-white hover:bg-white/10 hover:text-white"
          >
            <IconChevronLeft className="size-6" />
          </Button>
          <h1 className="type-h1 planner-week-title min-w-0 whitespace-nowrap text-white">
            {weekTitle}
          </h1>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Próxima semana"
            onClick={onNext}
            className="size-10 text-white hover:bg-white/10 hover:text-white"
          >
            <IconChevronRight className="size-6" />
          </Button>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={onToday}
          disabled={isCurrentWeek}
          className="ml-auto border-white/30 bg-transparent text-white hover:bg-white/10 hover:text-white disabled:opacity-40"
        >
          Hoje
        </Button>
      </div>
      {showHint ? (
        <p className="text-sm text-white/70">
          Toque em Adicionar ou escolha um dia para criar seu primeiro compromisso
        </p>
      ) : null}
    </div>
  );
}

// Dev-only render audit (src/wdyr.ts).
WeekHeading.whyDidYouRender = true;
