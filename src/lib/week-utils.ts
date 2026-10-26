/**
 * Date math for the Study Planner week grid — the single owner of all calendar
 * logic (cloudboard hard rule 10). `study-planner-store.ts` owns the data; this
 * file owns the dates. Thin wrappers over `date-fns` v4 so the rest of the app
 * never touches raw Date arithmetic.
 *
 * Weeks run Monday → Sunday (matching the Mon–Sun columns in the screenboard).
 * View state (which week offset you are looking at) is React state only, never
 * persisted (plan D4) — these helpers are pure functions of `offset` + today.
 */
import {
  startOfWeek,
  addWeeks,
  addDays,
  format,
  parseISO,
  isSameDay,
} from "date-fns";
import { ptBR } from "date-fns/locale";

const L = { locale: ptBR };

/** ISO date string, "yyyy-MM-dd" — the shape stored on each `Event.date`. */
export type IsoDate = string;

/**
 * The 7 ISO date strings for the week that is `offset` weeks from the current
 * week, Monday-first. `getWeekDays(0)` is this week; `-1` last week; `+1` next.
 */
export function getWeekDays(offset = 0): IsoDate[] {
  const base = startOfWeek(addWeeks(new Date(), offset), { weekStartsOn: 1 });
  return Array.from({ length: 7 }, (_, i) =>
    format(addDays(base, i), "yyyy-MM-dd"),
  );
}

/**
 * The hero week title, e.g. "Mar 9–15" (same month) or "Mar 30 – Apr 5"
 * (spanning two months). Expects the 7-element array from `getWeekDays`.
 */
export function formatWeekTitle(weekDays: IsoDate[]): string {
  if (weekDays.length === 0) return "";
  const start = parseISO(weekDays[0]);
  const end = parseISO(weekDays[weekDays.length - 1]);
  const sameMonth = format(start, "MM") === format(end, "MM");
  return sameMonth
    ? `${format(start, "d")}–${format(end, "d MMM", L)}`
    : `${format(start, "d MMM", L)} – ${format(end, "d MMM", L)}`;
}

/** Short column header label for a day, e.g. "Mon 9". */
export function formatDayHeader(dateISO: IsoDate): string {
  return format(parseISO(dateISO), "EEE d", L);
}

/** Long day label used in the copy-as-text export, e.g. "Monday, Mar 9". */
export function formatDayLong(dateISO: IsoDate): string {
  return format(parseISO(dateISO), "EEEE, d 'de' MMMM", L);
}

/** True when the ISO date is today — used to accent today's column header. */
export function isToday(dateISO: IsoDate): boolean {
  return isSameDay(parseISO(dateISO), new Date());
}

/**
 * Human duration for badges and day-total footers:
 * `0 → "0 min"`, `20 → "20 min"`, `60 → "1h"`, `75 → "1h 15m"`.
 */
export function formatDayTotal(minutes: number): string {
  if (minutes <= 0) return "0 min";
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hours === 0) return `${mins} min`;
  if (mins === 0) return `${hours}h`;
  return `${hours}h ${mins}m`;
}
