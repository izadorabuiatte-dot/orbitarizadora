import type { ReactNode } from "react";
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
  /** Optional brand/logo element placed in this horizontal bar. */
  brand?: ReactNode;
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
  brand,
}: WeekHeadingProps) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 sm:gap-x-4">
        {brand}
        <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Semana anterior"
            onClick={onPrev}
            className="liquid-glass-pill size-9 text-white hover:text-white"
          >
            <IconChevronLeft className="size-5" />
          </Button>
          <h1 className="font-headline min-w-0 whitespace-nowrap text-[24px] font-normal leading-tight tracking-tight text-white sm:text-4xl lg:text-[clamp(44px,4vw,60px)]">
            {weekTitle}
          </h1>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Próxima semana"
            onClick={onNext}
            className="liquid-glass-pill size-9 text-white hover:text-white"
          >
            <IconChevronRight className="size-5" />
          </Button>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={onToday}
          disabled={isCurrentWeek}
          className="liquid-glass-pill ml-auto px-3.5 text-white hover:text-white disabled:opacity-40"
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
