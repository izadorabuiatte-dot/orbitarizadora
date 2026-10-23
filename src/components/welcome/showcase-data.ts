import { getWeekDays, type IsoDate } from "@/lib/week-utils";
import type { Event } from "@/lib/study-planner-store";

/**
 * The week the welcome marquee shows. Not seed data for the app — the store
 * still starts empty (plan D1) — this is scenery, built so the row reads like
 * somebody's real week: two busy days, a quiet one, one flagged test, and a
 * day with nothing on it at all.
 *
 * Dates come from `getWeekDays(0)`, so the columns always say this week and a
 * screenshot never goes stale.
 */

interface Draft {
  /** Index into the Monday-first week. */
  day: number;
  title: string;
  /** Minutes. Tests use 0 by convention and are left out of day totals. */
  durationMinutes: number;
  isTest?: boolean;
  description?: string;
}

const DRAFTS: Draft[] = [
  { day: 0, title: "Biology ch. 4 — photosynthesis", durationMinutes: 45, description: "Light reactions, Calvin cycle" },
  { day: 0, title: "Reading notes", durationMinutes: 30 },
  { day: 1, title: "Chemistry equations", durationMinutes: 30 },
  { day: 2, title: "Maths past paper", durationMinutes: 60, description: "2023 paper 2, timed" },
  { day: 2, title: "Flashcards", durationMinutes: 20 },
  { day: 3, title: "History essay plan", durationMinutes: 90, description: "Causes of WW1 — three points" },
  { day: 4, title: "Biology recap", durationMinutes: 45 },
  { day: 4, title: "Chemistry test", durationMinutes: 0, isTest: true },
  { day: 5, title: "Light review", durationMinutes: 25 },
  { day: 5, title: "Chemistry notes", durationMinutes: 20 },
  // Day 6 is deliberately empty — a week with no gaps looks invented.
];

export interface ShowcaseDay {
  date: IsoDate;
  events: Event[];
  /** Non-test minutes, the same sum `useDayTotals` produces. */
  totalMinutes: number;
}

export function buildShowcaseWeek(): ShowcaseDay[] {
  const days = getWeekDays(0);

  return days.map((date, dayIndex) => {
    const events = DRAFTS.filter((d) => d.day === dayIndex).map<Event>(
      (draft, order) => ({
        id: `showcase-${dayIndex}-${order}`,
        date,
        title: draft.title,
        durationMinutes: draft.durationMinutes,
        isTest: draft.isTest ?? false,
        description: draft.description,
        order,
      }),
    );

    return {
      date,
      events,
      totalMinutes: events
        .filter((e) => !e.isTest)
        .reduce((sum, e) => sum + e.durationMinutes, 0),
    };
  });
}
